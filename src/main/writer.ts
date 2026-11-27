import { readFile, writeFile, rename, unlink, mkdir, appendFile, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { parseNote, serializeNote, type Note } from '../core/note'
import { nfc, noteName, renameLinks } from '../core/links'
import type { VaultStore } from './vault'

// When the app last wrote each file (ms), so markOutsideEdits can tell our writes from outside ones.
const ourWrites = new WeakMap<VaultStore, Map<string, number>>()
const OWN_WINDOW_MS = 5000

const pad = (n: number) => String(n).padStart(2, '0')

async function log(store: VaultStore, lines: string[], now: Date): Promise<void> {
  if (!lines.length) return
  const rel = `_log/${now.getFullYear()}-${pad(now.getMonth() + 1)}.md`
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  const abs = store.abs(rel)
  await mkdir(dirname(abs), { recursive: true })
  await appendFile(abs, lines.map(t => `- ${stamp} · ${t.replace(/\s*[\r\n]+\s*/g, ' ')}\n`).join(''), 'utf8')
  await store.put(rel, await readFile(abs, 'utf8'))
}

async function readDisk(abs: string): Promise<string | null> {
  try { return await readFile(abs, 'utf8') } catch (e: any) { if (e.code === 'ENOENT') return null; throw e }
}

export async function writeNote(store: VaultStore, rel: string, data: Record<string, unknown>, body: string, logText: string, now = new Date()): Promise<'written' | 'unchanged'> {
  rel = nfc(rel)
  const abs = store.abs(rel)
  // Read the file again: the cache may be stale, and its note may have been edited in place (T-14 finding 4).
  const raw = await readDisk(abs)
  const old: Note | null = raw === null ? null : parseNote(raw)
  if (old?.error || store.get(rel)?.note?.error) throw new Error('note_has_error')
  if (raw !== (store.get(rel)?.note?.raw ?? null)) {
    // Changed outside the app since we read it: never write over that edit.
    if (raw === null) store.drop(rel); else await store.put(rel, raw)
    throw new Error('note_changed')
  }
  const out = serializeNote(old, data, body)
  if (out === raw) return 'unchanged'
  await mkdir(dirname(abs), { recursive: true })
  const tmp = abs + '.tmp'
  try {
    await writeFile(tmp, out, 'utf8')
    await rename(tmp, abs)
  } catch (e) {
    await unlink(tmp).catch(() => {})
    throw e
  }
  await store.put(rel, out)
  mark(store, rel, now)
  await log(store, [logText], now)
  return 'written'
}

function mark(store: VaultStore, rel: string, now: Date) {
  if (!ourWrites.has(store)) ourWrites.set(store, new Map())
  ourWrites.get(store)!.set(nfc(rel), now.getTime())
}

/** A name must work inside `[[...]]` and as a Windows file name. */
function checkName(rel: string): string {
  const name = noteName(rel)
  if (!/\.md$/i.test(rel) || rel.includes('\\') || !name.trim() || /[\[\]#|^]/.test(name)) throw new Error('bad_name')
  return name
}

export async function renameNote(store: VaultStore, oldRel: string, newRel: string, now = new Date()): Promise<string[]> {
  oldRel = nfc(oldRel); newRel = nfc(newRel)
  const newName = checkName(newRel)
  const oldName = noteName(oldRel)
  const from = store.abs(oldRel), to = store.abs(newRel)
  if (!store.get(oldRel)) throw new Error('not_found')
  const caseOnly = oldRel.toLowerCase() === newRel.toLowerCase()
  if (oldRel === newRel) return []
  if (store.get(newRel) || (!caseOnly && await stat(to).then(() => true, () => false))) throw new Error('exists')
  await mkdir(dirname(to), { recursive: true })
  await rename(from, to)
  const raw = await readFile(to, 'utf8')
  store.drop(oldRel)
  await store.put(newRel, raw)
  mark(store, newRel, now)
  const text = `Đổi tên ${oldName} → ${newName}`
  await log(store, [text], now)

  const changed: string[] = []
  for (const rel of store.backlinks(oldName)) {
    const note = store.get(rel)!.note!
    if (note.error) continue // broken notes are read-only
    const fix = (v: unknown): unknown =>
      typeof v === 'string' ? renameLinks(v, oldName, newName)
        : Array.isArray(v) ? v.map(fix)
          : v && typeof v === 'object' && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))
            : v
    const data = fix(note.data) as Record<string, unknown>
    if (await writeNote(store, rel, data, renameLinks(note.body, oldName, newName), `${text} trong [[${noteName(rel)}]]`, now) === 'written') changed.push(rel)
  }
  return changed
}

export async function markOutsideEdits(store: VaultStore, changed: string[], now = new Date()): Promise<void> {
  const ours = ourWrites.get(store)
  const lines = changed
    .map(nfc)
    .filter(rel => /\.md$/i.test(rel) && !rel.startsWith('_log/'))
    .filter(rel => !(now.getTime() - (ours?.get(rel) ?? -Infinity) < OWN_WINDOW_MS))
    .map(rel => `Sửa ngoài ứng dụng: [[${noteName(rel)}]]`)
  await log(store, lines, now)
}
