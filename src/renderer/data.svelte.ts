// One shared note cache per vault folder. Refetched when the vault changes under that folder,
// or after a save through the helpers below (the watcher may be slower than the screen).
import type { NoteRec, NoteItem } from '../shared/api'

type Entry = { list: NoteRec[]; loading: boolean; load: () => void; stop: () => void }
const cache = new Map<string, Entry>()

const under = (rel: string, folder: string) => rel.normalize('NFC').startsWith(folder.normalize('NFC') + '/')

function entry(folder: string): Entry {
  const old = cache.get(folder)
  if (old) return old
  let run = 0
  const e: Entry = $state({
    list: [],
    loading: true,
    load: () => {
      const mine = ++run // a later load wins
      e.loading = true
      window.church.notes(folder).then(
        list => { if (mine === run) { e.list = list; e.loading = false } },
        () => { if (mine === run) e.loading = false }, // shortcut: a failed read keeps the last list; show an error when a page needs one
      )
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

/** Drops every cached folder (the church was closed). */
export function clearNotes(): void {
  for (const e of cache.values()) e.stop()
  cache.clear()
}

const refresh = (rels: string[]) => {
  for (const [folder, e] of cache) if (rels.some(r => under(r, folder))) e.load()
}

export async function saveNote(rel: string, data: Record<string, unknown>, body: string, logText: string): Promise<'written' | 'unchanged'> {
  try { return await window.church.saveNote(rel, $state.snapshot(data), body, logText) } finally { refresh([rel]) }
}

export async function createNote(rel: string, data: Record<string, unknown>, body: string, logText: string): Promise<void> {
  try { await window.church.createNote(rel, $state.snapshot(data), body, logText) } finally { refresh([rel]) }
}

export async function saveMany(items: NoteItem[], logText: string): Promise<number> {
  // Cached notes are $state proxies, which IPC cannot copy: send plain snapshots.
  // A part-way stop wrote some files: refresh on failure too, so Thử lại starts from what is on disk.
  try { return await window.church.saveMany($state.snapshot(items), logText) } finally { refresh(items.map(i => i.rel)) }
}
