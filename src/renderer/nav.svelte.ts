// The page router: which page shows, with a history stack for Quay lại and Alt+←. Standard library only.
export const nav = $state<{ page: string; arg?: string }>({ page: 'home' })

const history: { page: string; arg?: string }[] = []

// A page with unsaved typed text holds the way out: it gets the move and returns true when it asks first.
let guard: ((proceed: () => void) => boolean) | null = null

/** Set by a page with unsaved edits; returns the remover (call it when the page goes away). */
export function holdLeave(g: (proceed: () => void) => boolean): () => void {
  guard = g
  return () => { if (guard === g) guard = null }
}

/** Runs `fn` (a move away from the page) unless the page asks first; then the page runs it when the pastor agrees. */
export function leave(fn: () => void): void {
  if (!guard?.(fn)) fn()
}

export function go(page: string, arg?: string): void {
  if (page === nav.page && arg === nav.arg) return
  leave(() => {
    history.push({ page: nav.page, arg: nav.arg })
    nav.page = page
    nav.arg = arg
  })
}

export function back(): void {
  leave(() => {
    const prev = history.pop() ?? { page: 'home' }
    nav.page = prev.page
    nav.arg = prev.arg
  })
}

/** The same page shows another note (a person renamed): no history entry, no question. */
export function replaceArg(arg: string): void {
  nav.arg = arg
}

/** Leaving the church: the next one starts on its dashboard. */
export function reset(): void {
  history.length = 0
  guard = null
  nav.page = 'home'
  nav.arg = undefined
}
