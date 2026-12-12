import { readFile, rename, mkdir, appendFile, stat, open } from 'node:fs/promises'
import { writeFileSync, renameSync, unlinkSync, mkdirSync } from 'node:fs'
import { dirname, basename, join, posix } from 'node:path'
import { randomUUID } from 'node:crypto'
import { parseNote, serializeNote, type Note } from '../core/note'
import { nfc, noteName, renameLinks } from '../core/links'
import { readTextSync, SKIP, type VaultStore } from './vault'
import type { NoteRec } from '../core/records'
import { personNameError } from '../core/people'

// The file's mtime and size right after the app wrote it (null while the write runs), so markOutsideEdits
// can tell our writes from outside ones: an outside edit changes them, however soon it comes.
type Stamp = { mtimeMs: number; size: number } | null
const ourWrites = new WeakMap<VaultStore, Map<string, Stamp>>()
// Renames that moved the file but could not fix every link: old rel -> new rel, so the same rename again finishes them.
const unfinished = new WeakMap<VaultStore, Map<string, string>>()
const mapOf = <V>(m: WeakMap<VaultStore, Map<string, V>>, store: VaultStore) => { if (!m.has(store)) m.set(store, new Map()); return m.get(store)! }

// The file calls on the save path are sync, so a long batch lets the main loop run (watcher, screen calls) every few notes.
const tick = () => new Promise<void>(r => setImmediate(r))

const pad = (n: number) => String(n).padStart(2, '0')

const logRel = (now: Date) => `_log/${now.getFullYear()}-${pad(now.getMonth() + 1)}.md`

// Log lines whose file another program held. The note itself is saved by then, so the save must not be reported as failed:
// the lines wait here and go in with the next log line, or when the church or the app closes (flushLog).
// shortcut: kept in memory only, so a log file held until the app has closed loses them; keep them in the Hub if that happens.
type LogLine = { rel: string; text: string }
const waiting = new WeakMap<VaultStore, LogLine[]>()

export async function log(store: VaultStore, lines: string[], now: Date): Promise<void> {
  if (!lines.length) return
  const rel = logRel(now)
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  waiting.set(store, [...(waiting.get(store) ?? []), ...lines.map(t => ({ rel, text: `- ${stamp} · ${t.replace(/\s*[\r\n]+\s*/g, ' ')}` }))])
  await flushLog(store)
}

/** Writes the log lines still waiting; never throws. Lines that cannot be written yet keep waiting. */
export async function flushLog(store: VaultStore): Promise<void> {
  const todo = waiting.get(store) ?? []
  waiting.delete(store) // taken now, so a call meanwhile cannot write them twice
  for (const rel of new Set(todo.map(l => l.rel))) {
    const mine = todo.filter(l => l.rel === rel), abs = store.abs(rel)
    let text: string
    try {
      await mkdir(dirname(abs), { recursive: true })
      const old = await readFile(abs, 'utf8').catch((e: any) => { if (e.code === 'ENOENT') return ''; throw e })
      const eol = old.includes('\r\n') ? '\r\n' : '\n' // keep the log file's own line ending
      const add = mine.map(l => l.text + eol).join('')
      await appendFile(abs, add, 'utf8')
      text = old + add
    } catch (e) {
      console.error('log line not written yet', rel, e)
      waiting.set(store, [...mine, ...(waiting.get(store) ?? [])])
      continue
    }
    await store.put(rel, text).catch(e => console.error('log not re-read', rel, e)) // written: the watcher reads it later
  }
}

// Sync, like the other file calls on the save path: an awaited call costs the Electron main loop a round trip each (T-100).
async function readDisk(abs: string): Promise<string | null> {
  try { return readTextSync(abs) } catch (e: any) { if (e.code === 'ENOENT') return null; throw e }
}

// Logged batches that stopped part-way, keyed by logText and the batch's LAST note, so the same batch finished with Thử lại
// logs no second line. Callers that resend only what is left keep the same last note (ListsPage: the list file); a different
// batch with the same text (another visit to the same person: its new visit file is last) logs its own line (T-179 finding 2).
// A batch stopped part-way after logging: the notes it left, each with its text at the stop. Its resend logs no second line (T-342);
// a left note changed in between (another save) is no resend, so it gets a new line (T-345).
const partLogged = new WeakMap<VaultStore, Map<string, Map<string, string | null>>>()

/** `mtimeMs`: the copy the screen holds (null: it saw no file); a different file in main is refused. Undefined: no such check. */
export async function writeNote(store: VaultStore, rel: string, data: Record<string, unknown>, body: string, logText: string, now = new Date(), mtimeMs?: number | null): Promise<'written' | 'unchanged'> {
  const r = await writeOne(store, rel, data, body, now, mtimeMs)
  if (r === 'written') await log(store, [logText], now)
  return r
}

// Checks the note on disk against the cache: throws note_has_error (broken) or note_changed (edited outside).
// `known`: this file's text and its parse from writeMany's first pass; the same text parses the same, so it is not parsed twice.
async function checkOne(store: VaultStore, rel: string, now: Date, mtimeMs?: number | null, known?: { raw: string | null; old: Note | null }): Promise<{ abs: string; raw: string | null; old: Note | null }> {
  checkName(rel)
  const abs = await store.realAbs(rel)
  // Read the file again: the cache may be stale, and its note may have been edited in place (T-14 finding 4).
  let raw: string | null
  try { raw = await readDisk(abs) } catch (e: any) {
    if (e.code !== 'not_utf8') throw e
    await store.reread(rel) // not UTF-8: writing it back would destroy letters, so it stays read-only
    throw new Error('note_has_error')
  }
  const old: Note | null = raw === null ? null : known && known.raw === raw ? known.old : parseNote(raw)
  if (old?.error || store.get(rel)?.note?.error) throw new Error('note_has_error')
  if (raw !== (store.get(rel)?.note?.raw ?? null)) {
    // Changed outside the app since we read it: never write over that edit.
    await store.reread(rel)
    await markOutsideEdits(store, [rel], now) // refresh will not see this edit any more, so log it now
    throw new Error('note_changed')
  }
  // Main already read an outside edit the screen has not seen (the watcher is ~300 ms behind): never write the older copy over it (T-75 finding 1).
  if (mtimeMs !== undefined && (store.get(rel)?.mtimeMs ?? null) !== mtimeMs) throw new Error('note_changed')
  return { abs, raw, old }
}

// `pre`: the text writeMany already built and passed through the write guard from this same file text; used only while the file is still that text.
async function writeOne(store: VaultStore, rel: string, data: Record<string, unknown>, body: string, now: Date, mtimeMs?: number | null, pre?: { raw: string | null; old: Note | null; out: string }): Promise<'written' | 'unchanged'> {
  rel = nfc(rel)
  const { abs, raw, old } = await checkOne(store, rel, now, mtimeMs, pre)
  const out = pre && pre.raw === raw ? pre.out : named(rel, () => serializeNote(old, data, body))
  if (out === raw) return 'unchanged'
  if (raw === null) mkdirSync(dirname(abs), { recursive: true }) // a file that is there has its folder
  // A unique hidden temp name, so a user's own file is never overwritten or removed.
  const tmp = join(dirname(abs), `.${basename(abs)}.${randomUUID()}.tmp`)
  const before = mapOf(ourWrites, store).get(rel)
  mapOf(ourWrites, store).set(rel, null) // a refresh that sees the file before put() must not log it
  try {
    writeFileSync(tmp, out, { encoding: 'utf8', flag: 'wx' })
    renameSync(tmp, abs)
  } catch (e) {
    try { unlinkSync(tmp) } catch { /* never made */ }
    if (before === undefined) mapOf(ourWrites, store).delete(rel); else mapOf(ourWrites, store).set(rel, before)
    throw e
  }
  await store.put(rel, out)
  mark(store, rel)
  return 'written'
}

// A guard refusal names its note, so the screen can say which one (T-96 must-fix 2).
function named<T>(rel: string, f: () => T): T {
  try { return f() } catch (e: any) { throw e?.message === 'note_unsafe' ? Object.assign(e, { notes: [rel] }) : e }
}

export function mark(store: VaultStore, rel: string) {
  const f = store.get(rel)
  mapOf(ourWrites, store).set(nfc(rel), f ? { mtimeMs: f.mtimeMs, size: f.size } : null)
}

/** A name must work inside `[[...]]` and as a Windows file name. */
export function checkName(rel: string): string {
  const name = noteName(rel)
  const parts = rel.split('/')
  // Windows refuses these in any file or folder name (a Mac takes them, but the church may move to a Windows PC): refuse first, so no raw error and no empty folder (T-70).
  if (/[<>:"?*|\x00-\x1f]/.test(rel)) throw new Error('bad_name')
  // Windows ignores letter case and drops a trailing dot or space, so `.GIT/` and `.git./` are `.git/`.
  if (parts[0].toLowerCase() === '_app' || parts.slice(0, -1).some(s => SKIP.has(s.toLowerCase()) || /[. ]$/.test(s))) throw new Error('bad_path')
  if (!/\.md$/i.test(rel) || rel.includes('\\') || !name.trim() || /[\[\]#|^]/.test(name)) throw new Error('bad_name')
  return name
}

export async function renameNote(store: VaultStore, oldRel: string, newRel: string, now = new Date()): Promise<string[]> {
  oldRel = nfc(oldRel); newRel = nfc(newRel)
  const newName = checkName(newRel)
  const oldName = noteName(oldRel)
  const from = await store.realAbs(oldRel), to = await store.realAbs(newRel)
  // The same rename again after links_not_fixed: the file has moved, so only fix the links still left.
  const resume = !store.get(oldRel) && mapOf(unfinished, store).get(oldRel) === newRel && !!store.get(newRel)
  if (!store.get(oldRel) && !resume) throw new Error('not_found')
  const caseOnly = oldRel.toLowerCase() === newRel.toLowerCase()
  if (oldRel === newRel) return []
  if (!resume && (store.get(newRel) || (!caseOnly && await stat(to).then(() => true, () => false)))) throw new Error('exists')
  // A family or Chi phái takes no name another note uses (createNote's rule, T-120): bare [[links]] to both would merge.
  const low = newName.toLowerCase()
  if (!resume && GROUP_DIR.test(newRel) && store.list('').some(f => f.note && f.rel !== oldRel && noteName(f.rel).toLowerCase() === low)) throw new Error('exists')
  // Only links that point to this note change: a path link to another note with the same name stays.
  const swap = (s: string) => renameLinks(s, oldName, newName, { from: oldRel.replace(/\.md$/i, ''), to: newRel.replace(/\.md$/i, '') })
  // A note we could not read may link here: read it again, and refuse while another program still holds it.
  for (const f of store.list('')) if (f.note?.error === 'unreadable') await store.reread(f.rel)
  if (store.list('').some(f => f.note?.error === 'unreadable')) throw new Error('note_locked')
  const links = store.backlinks(oldName).filter(rel => { const n = store.get(rel)!.note!; return swap(n.raw) !== n.raw })
  const todo = links.filter(rel => !store.get(rel)!.note!.error)
  // Broken notes (bad YAML, not UTF-8) are read-only: left unwritten, but named below so no dead link goes unsaid.
  const broken = links.filter(rel => store.get(rel)!.note!.error).map(rel => rel === oldRel ? newRel : rel)
  // Check every note to fix, and the log, BEFORE moving: a refusal then leaves no dead links, and a retry works.
  const stale: string[] = [], locked: string[] = []
  for (const rel of todo) {
    const abs = store.abs(rel)
    try {
      if (rel !== oldRel) {
        const raw = await readDisk(abs).catch((e: any) => { if (e.code === 'not_utf8') return undefined; throw e })
        if (raw !== store.get(rel)!.note!.raw) { stale.push(rel); await store.reread(rel); continue }
      }
      await (await open(abs, 'r+')).close() // fails when the note is read-only or another program holds it
    } catch { locked.push(rel) }
  }
  // On a resume the file has already moved: a refusal is still "links not fixed", naming every note left (T-86 finding 3).
  const refuse = (e: Error) => (resume ? Object.assign(new Error('links_not_fixed'), { notes: [...todo, ...broken] }) : e)
  if (stale.length) {
    await markOutsideEdits(store, stale, now) // refresh will not see these edits any more, so log them now
    throw refuse(new Error('note_changed'))
  }
  await open(store.abs(logRel(now)), 'r+').then(h => h.close(), (e: any) => { if (e.code !== 'ENOENT') locked.push(logRel(now)) })
  if (locked.length) throw refuse(Object.assign(new Error('note_locked'), { notes: locked }))
  const text = `Đổi tên ${oldName} → ${newName}`
  if (!resume) {
    await mkdir(dirname(to), { recursive: true })
    mapOf(ourWrites, store).set(newRel, null) // a refresh during the move must not log it as an outside edit
    await rename(from, to).catch(e => { mapOf(ourWrites, store).delete(newRel); throw e }) // a failed move must not hide later outside edits
    store.drop(oldRel)
    await store.reread(newRel) // read again, so a not-UTF-8 note stays marked read-only
    mark(store, newRel)
    await log(store, [text], now)
  }

  const changed: string[] = [], unfixed: string[] = [], unsafe: string[] = []
  for (const before of todo) {
    const rel = before === oldRel ? newRel : before // the note may link to itself
    const note = store.get(rel)!.note!
    const fix = (v: unknown): unknown =>
      typeof v === 'string' ? swap(v)
        : Array.isArray(v) ? v.map(fix)
          : v && typeof v === 'object' && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))
            : v
    const data = fix(note.data) as Record<string, unknown>
    // The file has moved: one note that cannot be written must not stop the others (T-32 finding 1).
    try {
      if (await writeNote(store, rel, data, swap(note.body), `${text} trong [[${noteName(rel)}]]`, now) === 'written') changed.push(rel)
    } catch (e: any) { (e?.message === 'note_unsafe' ? unsafe : unfixed).push(rel) } // T-98: a guard refusal cannot be fixed by Thử lại
  }
  // Never say "all fixed" on trust: read each note again, and one that still links to the old name is not fixed (T-94).
  for (const before of todo) {
    const rel = before === oldRel ? newRel : before
    if (unfixed.includes(rel) || unsafe.includes(rel)) continue
    const raw = await readDisk(store.abs(rel)).catch(() => null)
    if (raw === null || swap(raw) !== raw) unfixed.push(rel)
  }
  // The same rename again finishes what is left: unwritable notes, and broken ones once the pastor has repaired them (T-83 finding 2).
  if (unfixed.length || broken.length || unsafe.length) mapOf(unfinished, store).set(oldRel, newRel); else mapOf(unfinished, store).delete(oldRel)
  const left = [...unfixed, ...broken]
  if (left.length || unsafe.length) {
    await log(store, [`${text}: chưa sửa được liên kết trong ${[...left, ...unsafe].map(r => `[[${noteName(r)}]]`).join(', ')}`], now) // the error below still names them
    throw Object.assign(new Error('links_not_fixed'), { notes: left, unsafe })
  }
  return changed
}

export async function markOutsideEdits(store: VaultStore, changed: string[], now = new Date()): Promise<void> {
  const ours = ourWrites.get(store)
  const lines = changed
    .map(nfc)
    .filter(rel => /\.md$/i.test(rel) && !rel.startsWith('_log/'))
    .filter(rel => {
      if (!ours?.has(rel)) return true
      const mine = ours.get(rel), f = store.get(rel)
      return mine !== null && !(f && f.mtimeMs === mine!.mtimeMs && f.size === mine!.size)
    })
    .map(rel => `Sửa ngoài ứng dụng: [[${noteName(rel)}]]`)
  await log(store, lines, now)
}

// Group folders (family, Chi phái, ministry, term): person name rules and no name another note uses (plan 5 decision 11).
const GROUP_DIR = /^(gia đình|chi phái|ban ngành|ban chấp sự)\//i

/** The note-path check for the screens' note calls (docs/plans/plan-3.md decision 1): NFC, normalized, inside the vault, a `.md` outside `_log/` and `_app/`. */
// No `:` anywhere: it is a drive letter or, on Windows, an NTFS stream name that leaves a stray file.
export function checkNotePath(rel: string): string {
  const p = posix.normalize(nfc(String(rel)))
  if (p.includes('\\') ||p.startsWith('..') || p.startsWith('/') || p.includes(':') || /^_(log|app)\//i.test(p) || !/\.md$/i.test(p)) throw new Error('bad_path')
  return p
}

/** The screens' save: `mtimeMs` of the copy they hold (null for no file); anything else counts as null, so it is refused when a file is there. */
export const saveNote = async (store: VaultStore, rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null, now = new Date()) =>
  writeNote(store, checkNotePath(rel), data, body, logText, now, typeof mtimeMs === 'number' ? mtimeMs : null)

/** A new note; `exists` when a file is already there (any letter case), and then nothing changes. */
export async function createNote(store: VaultStore, rel: string, data: Record<string, unknown>, body: string, logText: string, now = new Date()): Promise<void> {
  const raw = nfc(String(rel))
  rel = checkNotePath(rel)
  // A `.`/`..` step never builds a create path, and a person file sits directly in Người/ (T-80 finding 2).
  if (rel !== raw || (/^người\//i.test(rel) && rel.split('/').length !== 2)) throw new Error('bad_path')
  // A person's file name follows the Thêm người rules: no dot-only, Windows device or over-long name (T-81 findings 2-3).
  // A family or Chi phái directly in its folder follows the same rules (docs/plans/plan-4.md decision 9).
  const bad = /^người\//i.test(rel) || (GROUP_DIR.test(rel) && rel.split('/').length === 2) ? personNameError(noteName(rel)) : null
  if (bad) throw new Error(bad)
  // A family or Chi phái must not share its name with any other note: a later rename would move every bare [[link]] to it (T-117 finding 2).
  const group = GROUP_DIR.test(rel), low = noteName(rel).toLowerCase()
  if (group && store.list('').some(f => f.note && noteName(f.rel).toLowerCase() === low)) throw new Error('exists')
  if (store.get(rel)|| await stat(await store.realAbs(rel)).then(() => true, () => false)) throw new Error('exists')
  await writeNote(store, rel, data, body, logText, now)
}

/** The `.md` notes under a folder, sorted by name the Vietnamese way. */
export function listNotes(store: VaultStore, folder: string): NoteRec[] {
  return store.list(String(folder))
    .filter(f => f.note)
    .map(f => ({ rel: f.rel, name: noteName(f.rel), data: f.note!.data, body: f.note!.body, mtimeMs: f.mtimeMs, ...(f.note!.error ? { error: f.note!.error } : {}) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
}

/**
 * Writes many notes with ONE log line; returns how many were written. Every target is checked first:
 * a bad path, a broken note or one changed outside the app stops it with 0 files written.
 * A write that fails part-way (a file held by another program) keeps what was written, still logs,
 * and throws note_locked naming the rest; the same call again finishes it (docs/plans/plan-3.md decision 6) without a second log line.
 * Each item's `mtimeMs` (as in writeNote) is checked before the batch and again right before its own write.
 */
export async function writeMany(store: VaultStore, items: { rel: string; data: Record<string, unknown>; body: string; mtimeMs?: number | null }[], logText: string, now = new Date()): Promise<number> {
  const todo = items.map(it => ({ ...it, rel: checkNotePath(it.rel) }))
  // Every target is checked, and its new text built and passed through the write guard, before the first is written.
  // Every refused note is named, the first one first, so the screen can say which and how many (T-96 must-fix 2).
  const unsafe: string[] = [], pre: { raw: string | null; old: Note | null; out: string }[] = []
  for (let i = 0; i < todo.length; i++) {
    const it = todo[i]
    if (i % 25 === 24) await tick()
    let got: { raw: string | null; old: Note | null }
    try { got = await checkOne(store, it.rel, now, it.mtimeMs) } catch (e: any) {
      // Nothing written yet: name the changed note first, then every other note of the batch (gop-y-1 decision 6).
      if (e?.message === 'note_changed') throw Object.assign(e, { notes: [it.rel, ...todo.filter((_, j) => j !== i).map(t => t.rel)] })
      throw e
    }
    const { raw, old } = got
    try { pre[i] = { raw, old, out: serializeNote(old, it.data, it.body) } } catch (e: any) { if (e?.message !== 'note_unsafe') throw e; unsafe.push(it.rel) }
  }
  if (unsafe.length) throw Object.assign(new Error('note_unsafe'), { notes: unsafe })
  const logged = mapOf(partLogged, store), key = `${logText}|${todo[todo.length - 1]?.rel}`
  // Logged already only if this call wrote nothing but notes the stopped batch left, each still as it was at the stop (a true resend); else a new line (T-342, T-345).
  const left = logged.get(key), written: number[] = [], resend = () => !!left && written.every(i => left.has(todo[i].rel) && left.get(todo[i].rel) === pre[i].raw)
  let n = 0
  for (let i = 0; i < todo.length; i++) {
    try {
      if (i % 25 === 24) await tick()
      // A file written earlier in this batch (the same note twice) has new text, so its own check builds it again.
      if (await writeOne(store, todo[i].rel, todo[i].data, todo[i].body, now, todo[i].mtimeMs, pre[i]) === 'written') { n++; written.push(i) }
    } catch (e: any) {
      if (n && !resend()) { await log(store, [logText], now); logged.set(key, new Map(todo.slice(i).map((t, k) => [t.rel, pre[i + k].raw]))) } // the error below still names what is left
      // A resend that stops again: the notes it wrote are no longer left, so a later write of one is not a resend (T-347 finding 1).
      else if (left) for (const j of written) left.delete(todo[j].rel)
      // Stopped by an outside edit after some files were written: name the notes left, so the screen says "saved in part".
      if (e?.message === 'note_changed' && n) throw Object.assign(e, { notes: todo.slice(i).map(t => t.rel) })
      if (!['EBUSY', 'EPERM', 'EACCES'].includes(e?.code)) throw e
      throw Object.assign(new Error('note_locked'), { notes: todo.slice(i).map(t => t.rel) })
    }
  }
  if (n && !resend()) await log(store, [logText], now)
  logged.delete(key)
  return n
}
