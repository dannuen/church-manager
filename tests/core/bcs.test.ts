// Ban Chấp sự rules (plan 5 Task 3, T-145; docs/plans/plan-5.md decisions 12, 15; GOAL check 5; review focus 3 and 4).
import { parseTerm, currentTerm, endingSoon, missingPositions, nextTerm, deaconSets, deaconHistory, byPosition, termName, termData, termDatesError, addYears } from '../../src/core/bcs'
import type { NoteRec } from '../../src/core/records'

const rec = (name: string, data: Record<string, unknown>, error?: string): NoteRec => ({ rel: `Ban Chấp sự/${name}.md`, name, data, body: '', mtimeMs: 1, ...(error ? { error } : {}) })
const T = (name: string, tu: unknown, den: unknown, members: [string, string?][] = []) =>
  parseTerm(rec(name, { ten: name, tu, den, thanh_vien: members.map(([p, v]) => ({ nguoi: `[[${p}]]`, ...(v ? { vi_tri: v } : {}) })) }))

const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }

test('endingSoon: from the month before den, until den', () => {
  const t = T('Nhiệm kỳ 2025-2027', '2025-01', '2027-01')
  expect(endingSoon(t, day('2026-11-28'))).toBe(false)
  expect(endingSoon(t, day('2026-12-15'))).toBe(true)
  expect(endingSoon(t, day('2027-01-02'))).toBe(false)
})

test('nextTerm: 2 years from the old end, same members and positions', () => {
  const t = T('Nhiệm kỳ 2025-2027', '2025-01', '2027-01', [['An', 'Thư ký'], ['Bình', 'Thủ quỹ'], ['Chi']])
  const n = nextTerm(t)
  expect(n.name).toBe('Nhiệm kỳ 2027-2029')
  expect(n.data).toEqual({ ten: 'Nhiệm kỳ 2027-2029', tu: '2027-01', den: '2029-01', thanh_vien: [
    { nguoi: '[[An]]', vi_tri: 'Thư ký' }, { nguoi: '[[Bình]]', vi_tri: 'Thủ quỹ' }, { nguoi: '[[Chi]]', vi_tri: 'Ủy viên' }] })
  expect(Object.keys(n.data)).toEqual(['ten', 'tu', 'den', 'thanh_vien'])
})

test('missingPositions: a term with no Thủ quỹ; a missing vi_tri reads as Ủy viên', () => {
  const t = T('X', '2025-01', '2027-01', [['An', 'Thư ký'], ['Bình']])
  expect(t.members[1].position).toBe('Ủy viên')
  expect(missingPositions(t)).toEqual(['Thủ quỹ'])
  expect(missingPositions(T('Y', '2025-01', '2027-01'))).toEqual(['Thư ký', 'Thủ quỹ'])
})

test('currentTerm: the latest start that contains today; overlap only when two contain today', () => {
  const a = T('A', '2025-01', '2027-01'), b = T('B', '2026-06', '2028-06'), old = T('Old', '2023-01', '2025-01')
  expect(currentTerm([old, a, b], day('2026-12-03'))).toEqual({ term: b, overlap: true })
  expect(currentTerm([old, a], day('2026-12-03'))).toEqual({ term: a, overlap: false })
  // back to back: den = next tu is not an overlap
  expect(currentTerm([old, a], day('2025-01-10'))).toEqual({ term: a, overlap: false })
  expect(currentTerm([old], day('2026-12-03'))).toEqual({ term: null, overlap: false })
})

test('unreadable dates: never current, never ending soon, nobody a deacon', () => {
  const bad = [T('Năm', '2025', '2027', [['An']]), T('Ngày', '2025-01-01', '2027-01-01'), T('Hỏi', '?', '2027-01'), T('Tháng 13', '2025-13', '2027-01'), T('Thiếu', undefined, undefined)]
  for (const t of bad) expect(t.readable).toBe(false)
  expect(currentTerm(bad, day('2026-12-03')).term).toBeNull()
  expect(endingSoon(bad[0], day('2026-12-15'))).toBe(false)
  expect(deaconSets(bad, day('2026-12-03'))).toEqual({ current: new Set(), former: new Set() })
  expect(parseTerm(rec('Hỏng', {}, 'yaml')).readable).toBe(false)
})

test('deaconSets: current = current term; former = ended terms minus current; future-only is neither', () => {
  const terms = [T('Old', '2021-01', '2023-01', [['An'], ['Bình']]), T('Now', '2025-01', '2027-01', [['Bình'], ['Chi']]), T('Next', '2027-01', '2029-01', [['Dũng']])]
  const s = deaconSets(terms, day('2026-12-03'))
  expect([...s.current].sort()).toEqual(['Bình', 'Chi'])
  expect([...s.former]).toEqual(['An'])
})

test('deaconHistory: each person once, terms newest first, people by newest term then name', () => {
  const terms = [T('Nhiệm kỳ 2021-2023', '2021-01', '2023-01', [['An'], ['Bình'], ['An']]), T('Nhiệm kỳ 2023-2025', '2023-01', '2025-01', [['Bình'], ['Ánh']]), T('Hỏng', '2025', '2027', [['Zô']])]
  expect(deaconHistory(terms)).toEqual([
    { person: 'Ánh', terms: ['Nhiệm kỳ 2023-2025'] },
    { person: 'Bình', terms: ['Nhiệm kỳ 2023-2025', 'Nhiệm kỳ 2021-2023'] },
    { person: 'An', terms: ['Nhiệm kỳ 2021-2023'] }
  ])
})

test('byPosition: Thư ký, Phó thư ký, Phó thư ký 2, Thủ quỹ, Phó thủ quỹ, Phó thủ quỹ 2, then Ủy viên by name', () => {
  const t = T('X', '2025-01', '2027-01', [['Yến'], ['Bảo', 'Phó thủ quỹ'], ['An'], ['Cúc', 'Thủ quỹ'], ['Dũng', 'Phó thư ký 2'], ['Em', 'Thư ký'], ['Giang', 'Phó thư ký']])
  expect(byPosition(t.members).map(m => m.person)).toEqual(['Em', 'Giang', 'Dũng', 'Cúc', 'Bảo', 'An', 'Yến'])
})

test('termName, termData, addYears, termDatesError', () => {
  expect(termName('2027-01', '2029-01')).toBe('Nhiệm kỳ 2027-2029')
  expect(addYears('2026-12', 2)).toBe('2028-12')
  expect(Object.keys(termData('2027-01', '2029-01', []))).toEqual(['ten', 'tu', 'den', 'thanh_vien'])
  expect(termDatesError('2025-13', '2027-01')).toBe('month')
  expect(termDatesError('2025-1', '2027-01')).toBe('month')
  expect(termDatesError('2025-01', '2025-01')).toBe('order')
  expect(termDatesError('2025-01', '2027-01')).toBeNull()
})
