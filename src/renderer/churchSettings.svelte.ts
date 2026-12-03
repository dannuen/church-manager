// The open church's settings from the Hub (PLAN plan 6 decision 6): loaded once per open church.
// `movedTo` (a broken file was moved aside) is kept per church until the app is closed.
import { plainError, type Plain } from '../shared/errors'
import { isObj } from '../core/people'

const s = $state({ church: null as string | null, values: {} as Record<string, unknown>, loaded: false, error: null as Plain | null })
const moved: Record<string, string> = $state({})
let loading: Promise<void> | null = null

export const settingsStore = {
  get loaded() { return s.loaded },
  /** A read that failed (for example the file is held open by another program); the values are then the defaults. */
  get error() { return s.error },
  get movedTo(): string | null { return s.church ? moved[s.church] ?? null : null },

  /** Call when a church opens (null when it closes): the next read loads that church's settings. */
  open(church: string | null): void {
    if (church === s.church) return
    s.church = church; s.values = {}; s.loaded = false; s.error = null; loading = null
  },

  /** Reads the file once for the open church; later calls give the same promise. Never rejects (see `error`). */
  load(): Promise<void> {
    const church = s.church
    if (!church) return Promise.resolve()
    return (loading ??= window.church.churchSettings().then(
      r => { if (church !== s.church) return; s.values = r.values; if (church && r.movedTo) moved[church] = r.movedTo },
      e => { if (church === s.church) s.error = plainError(e) },
    ).finally(() => { if (church === s.church) s.loaded = true }))
  },

  get<T>(key: string, fallback: T): T {
    void settingsStore.load()
    return key in s.values ? (s.values[key] as T) : fallback
  },

  /**
   * Saves `{ [key]: value }` to the Hub, then shows it. It reads the file first (T-187 findings 1 and 4): a file that broke
   * meanwhile is moved aside there and `movedTo` is kept, so the page says so; a read that fails stops the save; and a map
   * value is laid over the file's own map, so keys inside it that the screen does not show stay. Rejects with the bridge error.
   */
  async set(key: string, value: unknown): Promise<void> {
    const church = s.church
    const v: unknown = $state.snapshot(value)
    const now = await window.church.churchSettings()
    if (church && now.movedTo) moved[church] = now.movedTo
    const old = now.values[key]
    const next = isObj(v) && isObj(old) ? { ...old, ...v } : v
    await window.church.saveChurchSettings({ [key]: next })
    if (church !== s.church) return
    s.values = { ...now.values, [key]: next }; s.error = null; s.loaded = true
  },
}
