import { readdir, readFile, stat } from 'node:fs/promises'
import { join, resolve, relative, isAbsolute } from 'node:path'
import { parseNote, type Note } from '../core/note'
import { nfc, noteName, extractLinks } from '../core/links'

export type VaultFile = { rel: string /* posix, NFC */; mtimeMs: number; size: number; note: Note | null /* null for non-.md */ }

const SKIP = new Set(['.obsidian', '.git', '.trash'])
const isMd = (rel: string) => /\.md$/i.test(rel)

// Run fn over items with at most `limit` running at once.
async function pool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let i = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) await fn(items[i++])
  }))
}

export class VaultStore {
  private files = new Map<string, VaultFile>()
  private disk = new Map<string, string>() // NFC rel -> rel as spelled on disk (may be NFD)

  constructor(readonly vaultDir: string) {}

  /** Kept as a method so tests can count reads. */
  read(absPath: string): Promise<string> {
    return readFile(absPath, 'utf8')
  }

  /** Absolute path for a vault rel path; refuses anything outside the vault. */
  abs(rel: string): string {
    const key = nfc(rel)
    const p = resolve(this.vaultDir, this.disk.get(key) ?? key)
    const r = relative(this.vaultDir, p)
    if (rel.includes('\\') || !r || r.startsWith('..') || isAbsolute(r)) throw new Error('bad_path')
    return p
  }

  async load(): Promise<void> {
    this.files.clear()
    this.disk.clear()
    await this.refresh()
  }

  async refresh(): Promise<{ added: string[]; changed: string[]; removed: string[] }> {
    const found = await this.walk('')
    const added: string[] = [], changed: string[] = []
    const seen = new Set<string>()
    await pool(found, 32, async diskRel => {
      const rel = nfc(diskRel)
      let s, note: Note | null = null
      try {
        s = await stat(join(this.vaultDir, diskRel))
        const old = this.files.get(rel)
        seen.add(rel)
        this.disk.set(rel, diskRel)
        if (old && old.mtimeMs === s.mtimeMs && old.size === s.size) return
        if (isMd(rel)) note = parseNote(await this.read(join(this.vaultDir, diskRel)))
        ;(old ? changed : added).push(rel)
      } catch (e: any) {
        if (e.code === 'ENOENT') { seen.delete(rel); return } // deleted while we walked (e.g. a git pull)
        throw e
      }
      this.files.set(rel, { rel, mtimeMs: s.mtimeMs, size: s.size, note })
    })
    const removed = [...this.files.keys()].filter(rel => !seen.has(rel))
    for (const rel of removed) this.drop(rel)
    return { added: added.sort(), changed: changed.sort(), removed: removed.sort() }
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
    const s = await stat(this.abs(key))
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
    return [...this.files.values()].filter(f => f.rel.startsWith(prefix))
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
