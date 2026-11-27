import { watch } from 'node:fs'
import type { VaultStore } from './vault'
import { markOutsideEdits } from './writer'

export type VaultDiff = { added: string[]; changed: string[]; removed: string[] }

const IGNORE = /(^|[\\/])(\.git|\.obsidian)([\\/]|$)|\.tmp$/i

/** Watch the vault; after events go quiet for debounceMs, refresh once and report a non-empty diff. Returns stop. */
export function watchVault(store: VaultStore, onChange: (diff: VaultDiff) => void, debounceMs = 300): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false, again = false, stopped = false

  const schedule = () => { clearTimeout(timer); timer = setTimeout(run, debounceMs) }

  async function run() {
    if (running) { again = true; return } // one refresh at a time; run once more after it
    running = true
    try {
      const diff = await store.refresh()
      if (stopped || !(diff.added.length || diff.changed.length || diff.removed.length)) return
      // New files count as outside edits too (Done check 5). Our own writes and _log/ are filtered inside.
      await markOutsideEdits(store, [...diff.added, ...diff.changed]).catch(e => console.error('watch: log failed', e))
      onChange(diff)
    } catch (e) {
      console.error('watch: refresh failed', e) // shortcut: console only; show it in the screens when there is a place for it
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
