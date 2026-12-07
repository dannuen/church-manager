// The page router: which page shows, with a history stack for Quay lại and Alt+←. Standard library only.
import type { StatusGroup } from '../core/lists'
// y: where the page scroller should stand once the move lands (0 for a new page, the remembered spot for Quay lại);
// n counts moves, so the same y twice still scrolls (T-164).
export const nav = $state<{ page: string; arg?: string; y: number; n: number }>({ page: 'home', y: 0, n: 0 })

// The People filter and search text, kept while the church is open so Quay lại and the rail find the same rows (plan 6 decision 16b).
export const kept = $state<{ peopleGroup: StatusGroup | 'all'; peopleQuery: string }>({ peopleGroup: 'trong', peopleQuery: '' })

const history: { page: string; arg?: string; y: number }[] = []
const scrollY = () => document.querySelector('.page')?.scrollTop ?? 0

// Each part with typed text holds the way out while `dirty()`; `ask` shows its question and gets the move to run on a yes.
type Guard = { dirty: () => boolean; ask: (proceed: () => void) => void }
const guards = new Set<Guard>()

/** Set by a page (or a part of it) that can hold unsaved edits; returns the remover (call it when the page goes away). */
export function holdLeave(dirty: Guard['dirty'], ask: Guard['ask']): () => void {
  const g = { dirty, ask }
  guards.add(g)
  return () => { guards.delete(g) }
}

/** True while the open page holds typed text not yet saved (closing the window asks then). */
export const unsaved = (): boolean => [...guards].some(g => g.dirty())

/** Runs `fn` (a move away from the page) unless the page asks first; then the page runs it when the pastor agrees. */
export function leave(fn: () => void): void {
  const next = (left: Guard[]): void => {
    const i = left.findIndex(g => g.dirty())
    if (i < 0) fn(); else left[i].ask(() => next(left.slice(i + 1)))
  }
  next([...guards])
}

export function go(page: string, arg?: string): void {
  if (page === nav.page && arg === nav.arg) return
  leave(() => {
    history.push({ page: nav.page, arg: nav.arg, y: scrollY() })
    nav.page = page
    nav.arg = arg
    nav.y = 0
    nav.n++
  })
}

export function back(): void {
  leave(() => {
    const prev = history.pop() ?? { page: 'home', y: 0 }
    nav.page = prev.page
    nav.arg = prev.arg
    nav.y = prev.y
    nav.n++
  })
}

/** The same page shows another note (a person renamed): no history entry, no question. */
export function replaceArg(arg: string): void {
  nav.arg = arg
}

/** Leaving the church: the next one starts on its dashboard. */
export function reset(): void {
  history.length = 0
  guards.clear()
  kept.peopleGroup = 'trong'
  kept.peopleQuery = ''
  nav.page = 'home'
  nav.arg = undefined
  nav.y = 0
  nav.n++
}
