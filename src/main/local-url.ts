// Dev reload server only: never load a page from another computer, even if the variable says so.
export function isLocalUrl(url: string): boolean {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) && (u.hostname === '127.0.0.1' || u.hostname === 'localhost') } catch { return false }
}

// The window may only show the app's own page (T-46): same address as the start page, only the #part may differ.
export function isAppPage(url: string, start: string): boolean {
  try { const a = new URL(url), b = new URL(start); a.hash = b.hash = ''; return a.href === b.href } catch { return false }
}

// openWeb's rule lives in core so the renderer's markdown and the video rule use the same one (T-363).
export { isWebLink } from '../core/links'
