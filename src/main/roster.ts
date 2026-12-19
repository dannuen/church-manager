// trashRoster (plan 10a "Main and bridge", T-413): the one roster call main adds. Only the app's own roster files: in
// `Roster/Lịch phục vụ/` with the app's `loai` in the front part (else bad_path). `move` sends the files to the Windows Recycle
// Bin (Xoá lịch năm); `copy` writes the current text to `<tmp>/<name> (trước khi đổi YYYY-MM-DD HHmm).md` and sends that copy
// to the Recycle Bin, leaving the file (before a setup change). The drive check of plan 9 (no_recycle) runs before anything is
// touched. One log line. `trash` is shell.trashItem, looked up at call time by index.ts so e2e can replace it.
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { parseNote } from '../core/note'
import { nfc } from '../core/links'
import { VaultStore } from './vault'
import { checkNotePath, log, markOutsideEdits } from './writer'
import { recycleOk } from './photos'

const DIR = 'Roster/Lịch phục vụ/'
const MARKERS = new Set(['lich-phuc-vu', 'lich-phuc-vu-nam'])
export type RosterTrashDeps = { trash(abs: string): Promise<void>; driveType(letter: string): Promise<number | null>; tmp: string; now?: Date }

const pad = (n: number) => String(n).padStart(2, '0')

export async function trashRoster(store: VaultStore, rels: unknown, mode: unknown, logText: unknown, d: RosterTrashDeps): Promise<void> {
  if (!Array.isArray(rels) || !rels.length || rels.length > 20 || (mode !== 'move' && mode !== 'copy') || typeof logText !== 'string' || !logText.trim() || logText.length > 500) throw new Error('bad_path')
  const now = d.now ?? new Date()
  const files: { rel: string; abs: string; raw: string }[] = []
  for (const r of rels) {
    if (typeof r !== 'string') throw new Error('bad_path')
    const rel = checkNotePath(r)
    // One level inside the folder, spelled as sent (no `..` step that normalize would hide).
    if (rel !== nfc(r) || !rel.startsWith(DIR) || rel.slice(DIR.length).includes('/')) throw new Error('bad_path')
    const abs = await store.realAbs(rel)
    const raw = await store.read(abs).catch(() => { throw new Error('bad_path') })
    const note = parseNote(raw)
    if (note.error || typeof note.data.loai !== 'string' || !MARKERS.has(note.data.loai)) throw new Error('bad_path')
    files.push({ rel, abs, raw })
  }
  // Edited outside the app since main read it (the watcher is behind): the question on screen counted the older text, so
  // nothing is sent; the cache reads the edit at once, so the screen can ask again with it (T-454, like writer's checkOne).
  const outside = files.filter(f => f.raw !== store.get(f.rel)?.note?.raw).map(f => f.rel)
  if (outside.length) {
    for (const rel of outside) await store.reread(rel)
    await markOutsideEdits(store, outside, now)
    throw new Error('note_changed')
  }
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}${pad(now.getMinutes())}`
  if (mode === 'copy') {
    await mkdir(d.tmp, { recursive: true })
    if ((await recycleOk(d.tmp, d.driveType)) !== true) throw new Error('no_recycle')
    for (const f of files) {
      const stem = f.rel.slice(DIR.length, -3)
      const copy = join(d.tmp, `${stem} (trước khi đổi ${stamp}).md`)
      await writeFile(copy, f.raw)
      // A refused copy does not stay readable in the temp folder (T-446).
      try { await d.trash(copy) } catch { await rm(copy, { force: true }); throw new Error('trash_failed') }
    }
  } else {
    for (const f of files) if ((await recycleOk(f.abs, d.driveType)) !== true) throw new Error('no_recycle')
    for (const f of files) {
      try { await d.trash(f.abs) } catch { throw new Error('trash_failed') }
      store.drop(f.rel)
    }
  }
  await log(store, [logText], now)
}
