// One shared note cache per vault folder. Refetched when the vault changes under that folder,
// or after a save through the helpers below (the watcher may be slower than the screen).
import type { NoteRec, NoteItem } from '../shared/api'
import type { Plain } from '../shared/errors'

type Entry = { list: NoteRec[]; loading: boolean; load: () => Promise<void>; stop: () => void }
const cache = new Map<string, Entry>()

const under = (rel: string, folder: string) => rel.normalize('NFC').startsWith(folder.normalize('NFC') + '/')

function entry(folder: string): Entry {
  const old = cache.get(folder)
  if (old) return old
  let run = 0, latest: Promise<void> = Promise.resolve()
  const e: Entry = $state({
    list: [],
    loading: true,
    load: () => {
      const mine = ++run // a later load wins; an earlier one resolves only when the later one is in (T-454: a press right
      // after an outside edit must see the list the watcher's load brings, not resolve on a read that was dropped)
      e.loading = true
      return (latest = window.church.notes(folder).then(
        list => { if (mine === run) { e.list = list; e.loading = false } else return latest },
        () => { if (mine === run) e.loading = false; else return latest }, // shortcut: a failed read keeps the last list; show an error when a page needs one
      ))
    },
    stop: () => {},
  })
  cache.set(folder, e)
  e.load()
  e.stop = window.church.onVaultChange(d => {
    if ([...d.added, ...d.changed, ...d.removed].some(p => under(p, folder))) e.load()
  })
  return e
}

export function useNotes(folder: string): { readonly list: NoteRec[]; readonly loading: boolean } {
  const e = entry(folder)
  return { get list() { return e.list }, get loading() { return e.loading } }
}

/** The note a page shows. While a form is open (`holding`), a note that cannot be read for a moment (half saved by Obsidian,
 *  locked) keeps its last good copy, so the form and its typed text stay; `broken` is true then and Lưu must be off. */
export function heldNote(find: () => NoteRec | undefined, holding: () => boolean): { readonly rec: NoteRec | undefined; readonly broken: boolean } {
  let good: NoteRec | undefined
  const live = $derived(find())
  const rec = $derived.by(() => {
    if (live && !live.error) return (good = live)
    return holding() ? good ?? live : live
  })
  const broken = $derived(!!rec && rec !== live)
  return { get rec() { return rec }, get broken() { return broken } }
}

/** Drops every cached folder (the church was closed). */
export function clearNotes(): void {
  for (const e of cache.values()) e.stop()
  cache.clear()
  for (const k of Object.keys(pendingRenames)) delete pendingRenames[k]
  for (const k of Object.keys(pendingRoster)) delete pendingRoster[k]
}

/** Name changes whose file rename is not finished, keyed by the person's current rel (NFC); Thử lại runs `from → to` again (T-83 findings 1, 2). */
export const pendingRenames: Record<string, { from: string; to: string; error: Plain }> = $state({})

/** New names that stopped part way in the roster files (T-462), keyed by the person's rel (NFC). The person's note still has the old
 *  name; `ten` is the new roster name, `names` the name fields and `file` the note name to save with Thử lại. */
export type RosterHalf = { ten: string; names: Record<string, unknown>; file: string; copied: Record<string, number | null>; error: Plain }
export const pendingRoster: Record<string, RosterHalf> = $state({})

// Awaited by the save helpers: the next save must send the mtimeMs of the app's own write, or main refuses it as note_changed.
const refresh = (rels: string[]) => Promise.all([...cache].filter(([folder]) => rels.some(r => under(r, folder))).map(([, e]) => e.load()))
/** Re-reads the cached folders that hold these rels: for a change main made outside the save helpers (Xoá biên bản, Thêm biên bản). */
export { refresh as refreshNotes }

/** `mtimeMs`: of the cached copy the change was made from (`NoteRec.mtimeMs`), null for no file. */
export async function saveNote(rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null): Promise<'written' | 'unchanged'> {
  try { return await window.church.saveNote(rel, $state.snapshot(data), body, logText, mtimeMs) } finally { await refresh([rel]) }
}

export async function createNote(rel: string, data: Record<string, unknown>, body: string, logText: string): Promise<void> {
  try { await window.church.createNote(rel, $state.snapshot(data), body, logText) } finally { await refresh([rel]) }
}

export async function saveMany(items: NoteItem[], logText: string): Promise<number> {
  // Cached notes are $state proxies, which IPC cannot copy: send plain snapshots.
  // A part-way stop wrote some files: refresh on failure too, so Thử lại starts from what is on disk.
  try { return await window.church.saveMany($state.snapshot(items), logText) } finally { await refresh(items.map(i => i.rel)) }
}

/** Renames a note (its [[links]] and private note follow in main); both folders are read again before it returns. */
export async function renameNote(oldRel: string, newRel: string): Promise<string[]> {
  // The watcher skips the app's own writes, so the notes whose links were fixed are read again here too (a Chi phái
  // rename rewrites family files, T-109). A part-way stop does not say which: every cached folder is read again.
  let fixed: string[] | null = null
  try { return (fixed = await window.church.renameNote(oldRel, newRel)) }
  finally { await (fixed ? refresh([oldRel, newRel, ...fixed]) : Promise.all([...cache.values()].map(e => e.load()))) }
}
