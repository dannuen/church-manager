// T-104: Chi phái rules (plan 4 Task 1). Fake data only.
import { gatherChiPhai, setLeader, peopleChiPhai } from '../../src/core/chiphai'
import { parseFamily } from '../../src/core/families'
import { parseNote, serializeNote } from '../../src/core/note'
import type { NoteRec } from '../../src/core/records'

const rec = (folder: string, name: string, data: Record<string, unknown>): NoteRec => ({ rel: `${folder}/${name}.md`, name, data, body: '', mtimeMs: 0 })
const family = (name: string, cp: string | null, members: string[], extra: Record<string, unknown> = {}) =>
  parseFamily(rec('Gia đình', name, { ten: name, ...(cp ? { chi_phai: [{ ten: `[[${cp}]]`, tu: '2019' }] } : {}), thanh_vien: members.map(m => ({ nguoi: `[[${m}]]`, vai: 'Con', tu: '2019' })), ...extra }))

test('gatherChiPhai: families and distinct people per Chi phái; a link with no file still shows', () => {
  const cp1 = rec('Chi phái', 'Chi phái 1', { ten: 'Chi phái 1', truong: [{ nguoi: '[[A]]', tu: '2018', den: '2022' }, { nguoi: '[[B]]', tu: '2022' }] })
  const f1 = family('Gia đình 1', 'Chi phái 1', ['A', 'B'])
  const f2 = family('Gia đình 2', 'Chi phái 1', ['B', 'C'])
  const f3 = family('Gia đình 3', 'Chi phái 9', ['D'])
  const ended = family('Gia đình 4', 'Chi phái 1', [], { thanh_vien: [{ nguoi: '[[E]]', vai: 'Con', den: '2020' }] })
  const none = family('Gia đình 5', null, ['F'])
  const g = gatherChiPhai([cp1], [f1, f2, f3, ended, none])
  expect(g.map(x => x.cp.name)).toEqual(['Chi phái 1', 'Chi phái 9'])
  expect(g[0].cp).toEqual({ rec: cp1, name: 'Chi phái 1', leader: 'B', leaders: [{ person: 'A', since: '2018', until: '2022' }, { person: 'B', since: '2022' }] })
  expect(g[0].families).toEqual([f1, f2])
  expect(g[0].people).toEqual(['A', 'B', 'C'])
  expect(g[1].cp).toEqual({ rec: undefined, name: 'Chi phái 9', leader: null, leaders: [] })
  expect(g[1].families).toEqual([f3])
  expect(g[1].people).toEqual(['D'])
})

test('gatherChiPhai: a Chi phái note with no families is listed; a closed chi_phai entry counts nowhere; NFD links match', () => {
  const cp2 = rec('Chi phái', 'Chi phái 2', { ten: 'Chi phái 2', truong: [] })
  const moved = parseFamily(rec('Gia đình', 'G', { chi_phai: [{ ten: '[[Chi phái 2]]', tu: '2010', den: '2019' }, { ten: '[[Chi phái Đông]]'.normalize('NFD'), tu: '2019' }], thanh_vien: [{ nguoi: '[[A]]', vai: 'Chủ hộ' }] }))
  const g = gatherChiPhai([cp2, rec('Chi phái', 'Chi phái Đông', {})], [moved])
  expect(g.map(x => [x.cp.name, x.families.length])).toEqual([['Chi phái 2', 0], ['Chi phái Đông', 1]])
})

test('setLeader closes the open Trưởng with den and appends; history and unknown keys stay', () => {
  const data = { ten: 'Chi phái 1', truong: [{ nguoi: '[[A]]', tu: '2018', den: '2020' }, { nguoi: '[[B]]', tu: '2020', ghi: 'k' }], khac: 1 }
  const next = setLeader(data, 'C', '2026-11')
  expect(Object.keys(next)).toEqual(['ten', 'truong', 'khac'])
  expect(next.truong).toEqual([{ nguoi: '[[A]]', tu: '2018', den: '2020' }, { nguoi: '[[B]]', tu: '2020', ghi: 'k', den: '2026-11' }, { nguoi: '[[C]]', tu: '2026-11' }])
  expect(data.truong[1]).toEqual({ nguoi: '[[B]]', tu: '2020', ghi: 'k' })
  expect(setLeader({ ten: 'Chi phái 1', truong: [] }, 'A', '2026').truong).toEqual([{ nguoi: '[[A]]', tu: '2026' }])
})

test('GOAL check 9: setLeader through serializeNote keeps every old line', () => {
  const raw = '---\nten: Chi phái 1\nx: giữ\ntruong:\n  - nguoi: "[[A]]"\n    tu: "2018"\n---\nGhi chú.\n'
  const n = parseNote(raw)
  const out = serializeNote(n, setLeader(n.data, 'B', '2026-11'), n.body)
  const lines = out.split('\n')
  for (const l of raw.split('\n')) expect(lines).toContain(l)
  expect(gatherChiPhai([rec('Chi phái', 'Chi phái 1', parseNote(out).data)], [])[0].cp.leader).toBe('B')
})

// T-331 (gop-y-1 decision 1): who is in which Chi phái, the same rule gatherChiPhai uses for `people`.
test('peopleChiPhai: current members of families not ended; two Chi phái for a person in two families; none for a family with no Chi phái', () => {
  const f1 = family('Gia đình 1', 'Chi phái 1', ['A', 'B'])
  const f2 = family('Gia đình 2', 'Chi phái 2', ['B', 'C'])
  const none = family('Gia đình 3', null, ['D', 'C'])
  const ended = family('Gia đình 4', 'Chi phái 1', [], { thanh_vien: [{ nguoi: '[[E]]', vai: 'Con', den: '2020' }] })
  const left = family('Gia đình 5', 'Chi phái 2', ['F'], { thanh_vien: [{ nguoi: '[[F]]', vai: 'Con', tu: '2019' }, { nguoi: '[[G]]', vai: 'Con', tu: '2019', den: '2021' }] })
  const nfd = family('Gia đình 6', 'Chi phái Đông'.normalize('NFD'), ['Hà'.normalize('NFD')])
  const fams = [f1, f2, none, ended, left, nfd]
  const m = peopleChiPhai(fams)
  expect([...m.get('B')!]).toEqual(['Chi phái 1', 'Chi phái 2'])
  expect([...m.get('C')!]).toEqual(['Chi phái 2']) // in a family with no Chi phái too: not "Chưa có Chi phái"
  expect(m.get('D')?.size ?? 0).toBe(0)
  expect(m.get('E')?.size ?? 0).toBe(0)
  expect(m.get('G')?.size ?? 0).toBe(0)
  expect([...m.get('Hà')!]).toEqual(['Chi phái Đông'])
  // Equality with gatherChiPhai: for every name, the people whose set has it are exactly that Chi phái's people.
  for (const g of gatherChiPhai([], fams)) {
    const inIt = [...m].filter(([, s]) => s.has(g.cp.name)).map(([p]) => p).sort()
    expect(inIt).toEqual([...g.people].sort())
  }
})
