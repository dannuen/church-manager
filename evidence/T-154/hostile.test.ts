// T-154 review probes: hostile hand-edited term files. Reads only src/core.
import { parseNote } from '../../src/core/note'
import { parseTerm, currentTerm, nextTerm, deaconHistory, readableTerms, endingSoon, missingPositions } from '../../src/core/bcs'
const rec = (name: string, raw: string) => { const n = parseNote(raw); return { rel: `Ban Chấp sự/${name}.md`, name, data: n.data, body: n.body, mtimeMs: 1, ...(n.error ? { error: n.error } : {}) } as any }
const day = new Date(2026, 11, 3)

test('unquoted months typed in Obsidian are readable', () => {
  const t = parseTerm(rec('A', '---\nten: A\ntu: 2025-01\nden: 2027-01\nthanh_vien:\n  - nguoi: "[[An]]"\n    vi_tri: Thư ký\n---\n'))
  console.log('unquoted', t.from, t.to, t.readable)
  expect(t.readable).toBe(true)
})
test('bare link list members', () => {
  const t = parseTerm(rec('A', '---\ntu: 2025-01\nden: 2027-01\nthanh_vien:\n  - "[[An]]"\n  - "[[Bình]]"\n---\n'))
  console.log('bare list members', JSON.stringify(t.members), 'next', JSON.stringify(nextTerm(t).data))
})
test('odd shapes do not throw', () => {
  for (const y of ['thanh_vien: 5', 'thanh_vien: {a: 1}', 'thanh_vien: [[1,2],null,{nguoi: {x: 1}},{nguoi: "[[An]]", vi_tri: [1]}]', 'tu: [2025-01]\nden: {a: 1}', 'tu: 2025-01\nden: 2024-01', 'tu: !!binary aGk=', 'thanh_vien: "[[An]]"', 'ten: 5']) {
    const t = parseTerm(rec('X', `---\n${y}\n---\n`))
    console.log(y.replace(/\n/g, ' | '), '=>', t.readable, JSON.stringify(t.members))
    currentTerm([t], day); endingSoon(t, day); missingPositions(t); deaconHistory([t]); readableTerms([t]); if (t.readable) nextTerm(t)
  }
})
test('same name twice (NFC and NFD file names): history lists the term name twice for one person', () => {
  const raw = '---\ntu: 2025-01\nden: 2027-01\nthanh_vien:\n  - nguoi: "[[An]]"\n---\n'
  const a = parseTerm(rec('Nhiệm kỳ'.normalize('NFC'), raw)), b = parseTerm(rec('Nhiệm kỳ'.normalize('NFD'), raw))
  console.log('dup', JSON.stringify(deaconHistory([a, b])), JSON.stringify(currentTerm([a, b], day).overlap))
})
test('backwards term is latest: defaults', () => {
  const t = parseTerm(rec('B', '---\ntu: 2030-01\nden: 2020-01\n---\n'))
  console.log('backwards readable', t.readable, 'next', JSON.stringify(nextTerm(t)))
})
