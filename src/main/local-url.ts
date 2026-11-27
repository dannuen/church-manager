// Dev reload server only: never load a page from another computer, even if the variable says so.
export function isLocalUrl(url: string): boolean {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) && (u.hostname === '127.0.0.1' || u.hostname === 'localhost') } catch { return false }
}
