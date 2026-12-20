// Wikilinks and note names. Pure core: no Node, Electron or renderer imports (CONSTITUTION rule 11).

// [[target#heading|alias]]: 1 = target (may hold folders), 2 = #heading, 3 = |alias (`\|alias` inside a table cell, T-462)
const LINK = /\[\[([^\]|#]+?)(#[^\]|]*?)?(\\?\|[^\]]*)?\]\]/g

export const nfc = (s: string): string => s.normalize('NFC')

/** openWeb (docs/plans/plan-9.md decision 5): an http(s) address with no user name or password may open the pastor's own
 *  browser; anything else is bad_link. The article's links and the video rule use the same rule. */
export function isWebLink(url: unknown): url is string {
  if (typeof url !== 'string') return false
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username && !u.password } catch { return false }
}

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

export function noteName(relPath: string): string {
  return nfc(baseName(relPath.replace(/\\/g, '/')).replace(/\.md$/i, ''))
}

export function extractLinks(text: string): string[] {
  return [...nfc(text).matchAll(LINK)].map((m) => baseName(m[1]))
}

/** `paths` (vault paths without `.md`): a link with a folder changes only when it is exactly `paths.from`. */
export function renameLinks(text: string, oldName: string, newName: string, paths?: { from: string; to: string }): string {
  const from = nfc(oldName)
  // Match in NFC but keep the text as it is: only a changed link is rewritten (rule 12).
  return text.replace(LINK, (whole, target: string, heading = '', alias = '') => {
    if (nfc(baseName(target)) !== from) return whole
    if (paths && target.includes('/')) return nfc(target) === nfc(paths.from) ? `[[${nfc(paths.to)}${heading}${alias}]]` : whole
    return `[[${target.slice(0, target.lastIndexOf('/') + 1)}${nfc(newName)}${heading}${alias}]]`
  })
}

const pointsTo = (target: string, path: string) => nfc(target) === nfc(target.includes('/') ? path : baseName(path))
/** Does `text` hold a link to the note at `path` (vault path without `.md`; a link with a folder must be exactly it)? `bare`: one
 *  with no shown words of its own, so it shows the note's name. */
export const linksTo = (text: string, path: string, bare = false): boolean =>
  [...text.matchAll(LINK)].some(m => pointsTo(m[1], path) && !(bare && m[3]))
/** The shown words of links to the note at `path`: whole old words are replaced by the new ones; the link itself stays. A `to` a link cannot
 *  hold (a bracket, `|` or `\\`) changes nothing. */
export function renameShown(text: string, path: string, from: string, to: string): string {
  if (/[[\]|\\\n]/.test(to)) return text
  return text.replace(LINK, (whole, target: string, heading = '', alias = '') => {
    const bar = alias.startsWith('\\') ? 2 : 1
    return alias && pointsTo(target, path) && nfc(alias.slice(bar)) === nfc(from) ? `[[${target}${heading}${alias.slice(0, bar)}${to}]]` : whole
  })
}
