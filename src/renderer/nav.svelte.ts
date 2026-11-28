// The page router: which page shows, with a history stack for Quay lại and Alt+←. Standard library only.
export const nav = $state<{ page: string; arg?: string }>({ page: 'home' })

const history: { page: string; arg?: string }[] = []

export function go(page: string, arg?: string): void {
  if (page === nav.page && arg === nav.arg) return
  history.push({ page: nav.page, arg: nav.arg })
  nav.page = page
  nav.arg = arg
}

export function back(): void {
  const prev = history.pop() ?? { page: 'home' }
  nav.page = prev.page
  nav.arg = prev.arg
}

/** Leaving the church: the next one starts on its dashboard. */
export function reset(): void {
  history.length = 0
  nav.page = 'home'
  nav.arg = undefined
}
