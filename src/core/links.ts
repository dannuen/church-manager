// Wikilinks and note names. Pure core: no Node, Electron or renderer imports (CONSTITUTION rule 11).

// [[target#heading|alias]]: 1 = target (may hold folders), 2 = #heading, 3 = |alias
const LINK = /\[\[([^\]|#]+)(#[^\]|]*)?(\|[^\]]*)?\]\]/g

export const nfc = (s: string): string => s.normalize('NFC')

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

export function noteName(relPath: string): string {
  return nfc(baseName(relPath.replace(/\\/g, '/')).replace(/\.md$/i, ''))
}

export function extractLinks(text: string): string[] {
  return [...nfc(text).matchAll(LINK)].map((m) => baseName(m[1]))
}

export function renameLinks(text: string, oldName: string, newName: string): string {
  const from = nfc(oldName)
  return nfc(text).replace(LINK, (whole, target: string, heading = '', alias = '') => {
    if (baseName(target) !== from) return whole
    return `[[${target.slice(0, target.length - from.length)}${nfc(newName)}${heading}${alias}]]`
  })
}
