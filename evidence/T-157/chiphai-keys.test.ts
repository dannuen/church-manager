// T-157 review probe: can hand-edited data repeat the keys of ChiPhaiListPage (g.cp.name) or ChiPhaiPage (r.name)? Reads only src/core.
import { parseNote } from '../../src/core/note'
import { parseFamily } from '../../src/core/families'
import { gatherChiPhai } from '../../src/core/chiphai'
const rec = (rel: string, raw: string) => { const n = parseNote(raw); return { rel, name: rel.slice(rel.lastIndexOf('/') + 1).replace(/\.md$/, ''), data: n.data, body: n.body, mtimeMs: 1, ...(n.error ? { error: n.error } : {}) } as any }
const C = 'Chi phái Giê-ru', NFC = C.normalize('NFC'), NFD = C.normalize('NFD')
const fam = (name: string, cp: string, people: string[]) => parseFamily(rec(`Gia đình/${name}.md`,
  `---\nchi_phai:\n  - ten: ${cp}\n    tu: 2020-01\nthanh_vien:\n${people.map(p => `  - nguoi: "[[${p}]]"\n    vai: Con\n`).join('')}---\n`))

test('hostile hand edits: Chi phái names and people stay distinct', () => {
  const cps = [rec(`Chi phái/${NFC}.md`, '---\ntruong: []\n---\n'), rec(`Chi phái/cũ/${NFC}.md`, '---\ntruong: []\n---\n'), rec(`Chi phái/${NFD}.md`, '---\ntruong: []\n---\n')]
  const An = 'Nguyễn Văn Ân'
  const fams = [
    fam('A', `"[[${NFC}]]"`, [An.normalize('NFC'), An.normalize('NFC'), An.normalize('NFD'), `Người/${An}`, `${An}|bí danh`]), // same person 5 ways in one family
    fam('B', `"[[${NFD}]]"`, [An]),              // same person in a second family, link in the other Unicode form
    fam('C', NFD, [An]),                          // plain text, not a link
    fam('D', `"[[Chi phái/cũ/${NFC}|x]]"`, [An]), // path and alias in the link
    fam('E', `"[[${NFC.toLowerCase()}]]"`, [An])  // other letter case
  ]
  const groups = gatherChiPhai(cps, fams)
  const names = groups.map(g => g.cp.name)
  console.log('GROUP KEYS', JSON.stringify(names))
  for (const g of groups) console.log('PEOPLE KEYS', g.cp.name, JSON.stringify(g.people))
  expect(new Set(names).size).toBe(names.length)
  for (const g of groups) expect(new Set(g.people).size).toBe(g.people.length)
})
