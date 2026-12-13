// Dev reload server only: never load a page from another computer, even if the variable says so.
export function isLocalUrl(url: string): boolean {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) && (u.hostname === '127.0.0.1' || u.hostname === 'localhost') } catch { return false }
}

// The window may only show the app's own page (T-46): same address as the start page, only the #part may differ.
export function isAppPage(url: string, start: string): boolean {
  try { const a = new URL(url), b = new URL(start); a.hash = b.hash = ''; return a.href === b.href } catch { return false }
}

/** openWeb (docs/plans/plan-9.md decision 5): an http(s) address with no user name or password may open the pastor's own
 *  browser; anything else is bad_link. */
export function isWebLink(url: unknown): url is string {
  if (typeof url !== 'string') return false
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username && !u.password } catch { return false }
}
