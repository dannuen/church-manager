import { readdir, readFile, stat } from 'node:fs/promises'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { join, resolve, relative, isAbsolute, dirname, sep } from 'node:path'
import { parseNote, type Note } from '../core/note'
import { nfc, noteName, extractLinks } from '../core/links'

export type VaultFile = { rel: string /* posix, NFC */; mtimeMs: number; size: number; note: Note | null /* null for non-.md */ }

export const SKIP = new Set(['.obsidian', '.git', '.trash'])
const isMd = (rel: string) => /\.md$/i.test(rel)

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

/** Read a file as UTF-8. Bytes that are not UTF-8 throw code `not_utf8` (with the lossy `text` for showing), so nothing writes the damage back. */
export async function readText(absPath: string): Promise<string> {
  return decode(await readFile(absPath))
}

/** readText without waiting on the event loop: a save batch of 751 files waited on it ~10 times per file (T-100). */
export const readTextSync = (absPath: string): string => decode(readFileSync(absPath))

function decode(buf: Buffer): string {
  try { return utf8.decode(buf) } catch { throw Object.assign(new Error('not_utf8'), { code: 'not_utf8', text: buf.toString('utf8') }) }
}

// Run fn over items with at most `limit` running at once.
async function pool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let i = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) await fn(items[i++])
  }))
}

// The app's own folders, as the app spells them. Windows names ignore case, so a church folder spelled in another case
// (`Roster/lịch phục vụ/`) is that same folder: its files are keyed under the app's spelling, or the app's own write came back
// from the walk as an outside file and the next save was refused as note_changed (T-417, from T-458).
const APP_DIRS = process.platform === 'linux' ? [] : ['Roster/Lịch phục vụ']

export class VaultStore {
  private files = new Map<string, VaultFile>()
  private disk = new Map<string, string>() // NFC rel -> rel as spelled on disk (may be NFD)
  private dirs = new Map(APP_DIRS.map(d => [d.toLowerCase(), d]))

  /** NFC rel with an app folder spelled the app's way. */
  private key(diskRel: string): string {
    const rel = nfc(diskRel), i = rel.lastIndexOf('/')
    const dir = i < 0 ? undefined : this.dirs.get(rel.slice(0, i).toLowerCase())
    return dir ? dir + rel.slice(i) : rel
  }

  constructor(readonly vaultDir: string) {}

  /** Kept as a method so tests can count reads. */
  read(absPath: string): Promise<string> {
    return readText(absPath)
  }

  /** Absolute path for a vault rel path; refuses anything outside the vault. */
  abs(rel: string): string {
    const key = nfc(rel)
    const p = resolve(this.vaultDir, this.disk.get(key) ?? key)
    const r = relative(this.vaultDir, p)
    if (rel.includes('\\') || /^[a-z]:/i.test(rel) || rel.split('/').some(s => s === '.' || s === '..') || !r || r === '..' || r.startsWith('..' + sep) || isAbsolute(r)) throw new Error('bad_path')
    return p
  }

  /** Like abs, and also refuses a path that a junction or symlink inside the vault sends outside it. */
  async realAbs(rel: string): Promise<string> {
    const p = this.abs(rel)
    // Sync (the same native call the promise version makes): each awaited file call costs the Electron main loop a round trip (T-100).
    const root = realpathSync.native(this.vaultDir)
    for (let dir = dirname(p); ; dir = dirname(dir)) {
      let real: string
      try { real = realpathSync.native(dir) } catch (e: any) {
        if (e.code === 'ENOENT' && dirname(dir) !== dir) continue // not made yet: check the folder above
        throw e
      }
      const r = relative(root, real)
      if (r === '..' || r.startsWith('..' + sep) || isAbsolute(r)) throw new Error('bad_path')
      return p
    }
  }

  async load(): Promise<void> {
    this.files.clear()
    this.disk.clear()
    await this.refresh()
  }

  async refresh(): Promise<{ added: string[]; changed: string[]; removed: string[] }> {
    const found = (await this.walk('')).sort()
    const added: string[] = [], changed: string[] = []
    const seen = new Set<string>()
    // Two files whose names differ only in NFC/NFD are one note: the first in sort order wins every pass, so the note
    // does not flip between them and report "changed" each refresh, which looped the watcher (T-324). Claimed before the await.
    const claimed = new Set<string>()
    await pool(found, 32, async diskRel => {
      const rel = this.key(diskRel)
      if (claimed.has(rel)) return
      claimed.add(rel)
      const old = this.files.get(rel)
      const f = await this.readOne(diskRel, old)
      if (!f) return // deleted while we walked (e.g. a git pull)
      seen.add(rel)
      this.disk.set(rel, diskRel)
      if (f === old) return
      ;(old ? changed : added).push(rel)
      this.files.set(rel, f)
    })
    // Not in the walk: look once more, as the app's own rename may have put it in after the walk listed its folder (T-319).
    // Not when the walk listed it in another letter case: Windows names ignore case, so the old name of an outside
    // case-only rename is still "found" (T-322). Keys are NFC already; NTFS keeps NFC and NFD apart, so case is all to fold.
    const removed: string[] = []
    const seenLow = new Set([...seen].map(r => r.toLowerCase()))
    for (const rel of [...this.files.keys()].filter(rel => !seen.has(rel))) {
      if (!seenLow.has(rel.toLowerCase()) && await this.readOne(this.disk.get(rel) ?? rel, this.files.get(rel))) continue
      removed.push(rel); this.drop(rel)
    }
    return { added: added.sort(), changed: changed.sort(), removed: removed.sort() }
  }

  /** Read one file again now (after an outside edit was seen), without a full refresh. */
  async reread(rel: string): Promise<void> {
    const key = nfc(rel)
    const f = await this.readOne(this.disk.get(key) ?? key)
    if (f) this.files.set(key, f); else this.drop(key)
  }

  /** null: the file is gone. `old` comes back as is when the file did not change. */
  private async readOne(diskRel: string, old?: VaultFile): Promise<VaultFile | null> {
    const rel = this.key(diskRel), abs = join(this.vaultDir, diskRel)
    // A file we cannot read now (held by another program) is kept read-only and read again on the next refresh (mtime -1).
    const unreadable: VaultFile = old?.mtimeMs === -1 ? old : { rel, mtimeMs: -1, size: -1, note: isMd(rel) ? { data: {}, body: '', raw: '', eol: '\n', error: 'unreadable' } : null }
    let s
    try { s = await stat(abs) } catch (e: any) { return e.code === 'ENOENT' ? null : unreadable }
    if (old && old.mtimeMs === s.mtimeMs && old.size === s.size) return old
    let note: Note | null = null
    if (isMd(rel)) {
      try { note = parseNote(await this.read(abs)) } catch (e: any) {
        if (e.code === 'ENOENT') return null
        if (e.code !== 'not_utf8') return unreadable
        note = { ...parseNote(e.text), error: 'not_utf8' } // shown, never written
      }
    }
    return { rel, mtimeMs: s.mtimeMs, size: s.size, note }
  }

  private async walk(dirRel: string): Promise<string[]> {
    const out: string[] = []
    for (const e of await readdir(join(this.vaultDir, dirRel), { withFileTypes: true })) {
      const rel = dirRel ? `${dirRel}/${e.name}` : e.name
      if (e.isDirectory()) { if (!SKIP.has(e.name)) out.push(...await this.walk(rel)) }
      else if (e.isFile() && !e.name.endsWith('.tmp')) out.push(rel)
    }
    return out
  }

  /** Record a file the app just wrote, so refresh does not see it as changed. */
  async put(rel: string, raw: string): Promise<void> {
    const key = nfc(rel)
    const s = statSync(this.abs(key))
    if (!this.disk.has(key)) this.disk.set(key, key)
    this.files.set(key, { rel: key, mtimeMs: s.mtimeMs, size: s.size, note: isMd(key) ? parseNote(raw) : null })
  }

  drop(rel: string): void {
    this.files.delete(nfc(rel))
    this.disk.delete(nfc(rel))
  }

  get(rel: string): VaultFile | undefined {
    return this.files.get(nfc(rel))
  }

  list(folder: string): VaultFile[] {
    const prefix = nfc(folder).replace(/\/+$/, '') + '/'
    return [...this.files.values()].filter(f => prefix === '/' || f.rel.startsWith(prefix)) // '' = the whole vault
  }

  byName(name: string): VaultFile[] {
    const n = nfc(name)
    return [...this.files.values()].filter(f => f.note && noteName(f.rel) === n)
  }

  backlinks(name: string): string[] {
    const n = nfc(name)
    return [...this.files.values()].filter(f => f.note && extractLinks(f.note.raw).includes(n)).map(f => f.rel)
  }
}
