import { watch } from 'node:fs'
import type { VaultStore } from './vault'
import { markOutsideEdits } from './writer'

export type VaultDiff = { added: string[]; changed: string[]; removed: string[] }

const IGNORE = /(^|[\\/])(\.git|\.obsidian)([\\/]|$)|\.tmp$/i

const MAX_WAIT_MS = 1500 // GOAL US3: a change shows within 2 s, even while other files keep changing
const MAX_RETRIES = 5 // shortcut: a refresh or log write that keeps failing stops retrying until the next file event

/** Watch the vault; after events go quiet for debounceMs (at most MAX_WAIT_MS after the first one), refresh once and report a non-empty diff. Returns stop. */
export function watchVault(store: VaultStore, onChange: (diff: VaultDiff) => void, debounceMs = 300): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false, again = false, stopped = false
  let first = 0, fails = 0
  let unlogged: string[] = [] // outside edits whose log line could not be written yet

  const schedule = () => {
    first ||= Date.now()
    clearTimeout(timer)
    timer = setTimeout(run, Math.max(0, Math.min(debounceMs, first + MAX_WAIT_MS - Date.now())))
  }
  const retry = (what: string, e: unknown) => {
    console.error(`watch: ${what} failed`, e) // shortcut: console only; show it in the screens when there is a place for it
    if (++fails <= MAX_RETRIES) again = true
  }

  async function run() {
    if (running) { again = true; return } // one refresh at a time; run once more after it
    running = true
    first = 0
    try {
      const diff = await store.refresh()
      if (stopped) return
      // New files count as outside edits too (Done check 5). Our own writes and _log/ are filtered inside.
      const rels = [...new Set([...unlogged, ...diff.added, ...diff.changed])]
      unlogged = []
      let ok = true
      if (rels.length) await markOutsideEdits(store, rels).catch(e => { unlogged = rels; ok = false; retry('log', e) })
      if (ok) fails = 0
      if (!stopped && (diff.added.length || diff.changed.length || diff.removed.length)) onChange(diff)
    } catch (e) {
      retry('refresh', e)
    } finally {
      running = false
      if (again && !stopped) { again = false; schedule() }
    }
  }

  const w = watch(store.vaultDir, { recursive: true }, (_event, name) => {
    if (name && IGNORE.test(String(name))) return
    schedule()
  })
  w.on('error', e => console.error('watch: watcher failed', e))

  return () => { stopped = true; clearTimeout(timer); w.close() }
}
