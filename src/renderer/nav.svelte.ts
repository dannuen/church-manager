// The page router: which page shows, with a history stack for Quay lại and Alt+←. Standard library only.
import type { StatusGroup } from '../core/lists'
import { nfc } from '../core/links'
// y: where the page scroller should stand once the move lands (0 for a new page, the remembered spot for Quay lại);
// n counts moves, so the same y twice still scrolls (T-164).
export const nav = $state<{ page: string; arg?: string; y: number; n: number }>({ page: 'home', y: 0, n: 0 })

// The People filter and search text, kept while the church is open so Quay lại and the rail find the same rows (plan 6 decision 16b).
// peopleChiPhai (gop-y-1 decision 2): no text value stands for "all" or "none", so a Chi phái may have any name; `name` (NFC) counts only with 'one'.
export type ChiPhaiPick = { pick: 'all' | 'none' | 'one'; name: string }
export const kept = $state<{ peopleGroup: StatusGroup | 'all'; peopleQuery: string; peopleChiPhai: ChiPhaiPick }>({ peopleGroup: 'trong', peopleQuery: '', peopleChiPhai: { pick: 'all', name: '' } })

const history: { page: string; arg?: string; y: number }[] = []
const scrollY = () => document.querySelector('.page')?.scrollTop ?? 0

// Each part with typed text holds the way out while `dirty()`; `ask` shows its question and gets the move to run on a yes.
// quit: closing the window asks too (typed text); false for a running Xoá, which must not hold the window (T-388).
type Guard = { dirty: () => boolean; ask: (proceed: () => void) => void; quit: boolean }
const guards = new Set<Guard>()

/** Set by a page (or a part of it) that can hold unsaved edits; returns the remover (call it when the page goes away). */
export function holdLeave(dirty: Guard['dirty'], ask: Guard['ask'], quit = true): () => void {
  const g = { dirty, ask, quit }
  guards.add(g)
  return () => { guards.delete(g) }
}

/** True while the open page holds typed text not yet saved (closing the window asks then). */
export const unsaved = (): boolean => [...guards].some(g => g.quit && g.dirty())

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

/** A note was renamed: `page`, if it still shows `arg`, shows `to` (no history entry, no question), and Quay lại finds `to` where it
 *  had `from`. False: the pastor is on another page by now, which stays as it is. */
export function replaceArg(page: string, arg: string, from: string, to: string): boolean {
  for (const h of history) if (h.arg && nfc(h.arg) === nfc(from)) h.arg = to // note names are unique in the vault, so any page
  if (nav.page !== page || nfc(nav.arg ?? '') !== nfc(arg)) return false
  nav.arg = to
  nav.y = scrollY(); nav.n++ // the page is re-made for the new name, the scroller stays where it was
  return true
}

/** The open `page` now shows `arg` without a move: no history entry, no question, and the page is NOT re-made (Page.svelte
 *  re-makes on `nav.n`), so it keeps what is on screen; Quay lại and a later go() see the arg it really shows (T-314 finding 1). */
export function showArg(page: string, arg: string): void {
  if (nav.page === page) nav.arg = arg
}

/** The open page is gone (an album moved or deleted away): show `page` in its place with no history entry, so Quay lại
 *  does not lead back to it (plan 9 decision 14). */
export function goInstead(page: string, arg?: string): void {
  nav.page = page
  nav.arg = arg
  nav.y = 0
  nav.n++
}

/** Leaving the church:the next one starts on its dashboard. */
export function reset(): void {
  history.length = 0
  guards.clear()
  kept.peopleGroup = 'trong'
  kept.peopleQuery = ''
  kept.peopleChiPhai = { pick: 'all', name: '' }
  nav.page = 'home'
  nav.arg = undefined
  nav.y = 0
  nav.n++
}
