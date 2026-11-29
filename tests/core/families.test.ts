// T-104: family rules (plan 4 Task 1). Fake data only.
import { parseFamily, familiesOf, notYetBelievers, withoutFamily, addMember, endMember, moveChiPhai } from '../../src/core/families'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import { parseNote, serializeNote } from '../../src/core/note'
import type { NoteRec } from '../../src/core/records'

const lists = readStatusLists(undefined)
const fam = (data: Record<string, unknown>, name = 'Gia đình Trần Văn Hùng'): NoteRec => ({ rel: `Gia đình/${name}.md`, name, data, body: '', mtimeMs: 0 })
const person = (name: string, status: string) => parsePerson({ rel: `Người/${name}.md`, name, data: { ho_ten: name.replace(/ \(\d+\)$/, ''), trang_thai: [{ ten: status, tu: '2020' }] }, body: '', mtimeMs: 0 }, lists)
const hung = {
  ten: 'Gia đình Trần Văn Hùng', dia_chi: '12 Lê Lợi',
  chi_phai: [{ ten: '[[Chi phái 1]]', tu: 2019 }],
  thanh_vien: [
    { nguoi: '[[A]]', vai: 'Chủ hộ', tu: '2019' },
    { nguoi: '[[B]]', vai: 'Vợ', tu: '2019', den: null },
    { nguoi: '[[C]]', vai: 'Con', tu: '2019', den: '2025' }
  ]
}

test('parseFamily: current members have no den, past ones have den', () => {
  const f = parseFamily(fam(hung))
  expect(f).toMatchObject({ name: 'Gia đình Trần Văn Hùng', address: '12 Lê Lợi', chiPhai: 'Chi phái 1', ended: false })
  expect(f.members).toEqual([{ person: 'A', role: 'Chủ hộ', since: '2019' }, { person: 'B', role: 'Vợ', since: '2019' }])
  expect(f.past).toEqual([{ person: 'C', role: 'Con', since: '2019', until: '2025' }])
})

test('parseFamily: every member ended means ended; no chi_phai means no Chi phái, not dropped', () => {
  const f = parseFamily(fam({ ten: 'Gia đình X', thanh_vien: [{ nguoi: '[[A]]', vai: 'Chủ hộ', den: '2024' }] }, 'Gia đình X'))
  expect(f.ended).toBe(true)
  expect(f.chiPhai).toBeNull()
  expect(f.address).toBe('')
  expect(parseFamily(fam({}, 'Gia đình Y'))).toMatchObject({ name: 'Gia đình Y', ended: true, members: [], chiPhai: null })
})

test('parseFamily: the current Chi phái is the open entry with the latest tu', () => {
  const f = parseFamily(fam({ ...hung, chi_phai: [{ ten: '[[Chi phái 1]]', tu: '2019', den: '2022' }, { ten: '[[Chi phái 2]]', tu: '2022' }] }))
  expect(f.chiPhai).toBe('Chi phái 2')
  expect(parseFamily(fam({ ...hung, chi_phai: [{ ten: '[[Chi phái 1]]', tu: '2019', den: '2022' }] })).chiPhai).toBeNull()
})

test('familiesOf: a past member has the family under past; a person in two families has two current', () => {
  const f1 = parseFamily(fam(hung))
  const f2 = parseFamily(fam({ ten: 'Gia đình B', thanh_vien: [{ nguoi: '[[A]]', vai: 'Con', tu: '2010' }] }, 'Gia đình B'))
  expect(familiesOf('C', [f1, f2])).toEqual({ current: [], past: [f1] })
  expect(familiesOf('A', [f1, f2]).current).toHaveLength(2)
  expect(familiesOf('Z', [f1, f2])).toEqual({ current: [], past: [] })
})

test('familiesOf matches NFD links by note name', () => {
  const f = parseFamily(fam({ thanh_vien: [{ nguoi: '[[Nguyễn Văn An (1985)]]'.normalize('NFD'), vai: 'Chủ hộ' }] }))
  expect(familiesOf('Nguyễn Văn An (1985)', [f]).current).toEqual([f])
})

test('notYetBelievers: members in ngoai or dang_den; a member with no file is skipped', () => {
  const f = parseFamily(fam({ thanh_vien: [{ nguoi: '[[A]]', vai: 'Chủ hộ' }, { nguoi: '[[B]]', vai: 'Vợ' }, { nguoi: '[[D]]', vai: 'Con' }, { nguoi: '[[E]]', vai: 'Con' }, { nguoi: '[[C]]', vai: 'Con', den: '2025' }] }))
  const people = new Map([person('A', 'Tín hữu'), person('B', 'Thân hữu'), person('D', 'Khách'), person('C', 'Liên hệ')].map(p => [p.rec.name, p]))
  expect(notYetBelievers(f, people)).toEqual(['B', 'D'])
})

test('withoutFamily: Inside people in no current family', () => {
  const f = parseFamily(fam(hung))
  const ended = parseFamily(fam({ thanh_vien: [{ nguoi: '[[D]]', vai: 'Chủ hộ', den: '2020' }] }, 'Gia đình D'))
  const ps = [person('A', 'Tín hữu'), person('C', 'Tín hữu'), person('D', 'Tân tín hữu'), person('E', 'Thân hữu')]
  expect(withoutFamily(ps, [f, ended]).map(p => p.rec.name)).toEqual(['C', 'D'])
})

test('addMember appends, keeps every old entry and unknown key in place, never changes the input', () => {
  const data = { ten: 'G', ghi: 'x', thanh_vien: [{ nguoi: '[[A]]', vai: 'Chủ hộ', tu: '2019', y: 1 }, { nguoi: '[[C]]', vai: 'Con', tu: '2019', den: '2025' }], cuoi: true }
  const before = structuredClone(data)
  const next = addMember(data, 'Nguyễn Văn An (1985)', 'Con', '2026-11')
  expect(data).toEqual(before)
  expect(Object.keys(next)).toEqual(['ten', 'ghi', 'thanh_vien', 'cuoi'])
  expect(next.thanh_vien).toEqual([...before.thanh_vien, { nguoi: '[[Nguyễn Văn An (1985)]]', vai: 'Con', tu: '2026-11' }])
  expect(addMember({}, 'A', 'Chủ hộ', '2026').thanh_vien).toEqual([{ nguoi: '[[A]]', vai: 'Chủ hộ', tu: '2026' }])
})

test('endMember sets den only on that person\'s open entry; closed entries and other keys stay', () => {
  const data = { thanh_vien: [{ nguoi: '[[A]]', vai: 'Con', tu: '2000', den: '2010' }, { nguoi: '[[B]]', vai: 'Vợ', tu: '2019' }, { nguoi: '[[A]]', x: 1, vai: 'Chủ hộ', tu: '2019', den: null, y: 2 }] }
  const next = endMember(data, 'A', '2026-11')
  const tv = next.thanh_vien as Record<string, unknown>[]
  expect(tv).toEqual([data.thanh_vien[0], data.thanh_vien[1], { nguoi: '[[A]]', x: 1, vai: 'Chủ hộ', tu: '2019', den: '2026-11', y: 2 }])
  expect(Object.keys(tv[2])).toEqual(['nguoi', 'x', 'vai', 'tu', 'den', 'y'])
  expect(data.thanh_vien[2].den).toBeNull()
  expect(endMember(data, 'Z', '2026')).toEqual(data)
})

test('moveChiPhai closes the open entry with den and appends; length grows by 1', () => {
  const data = { ...hung, chi_phai: [{ ten: '[[Chi phái 0]]', tu: '2010', den: '2019' }, { ten: '[[Chi phái 1]]', tu: 2019, ghi: 'k' }] }
  const next = moveChiPhai(data, 'Chi phái 2', '2026-11')
  expect(next.chi_phai).toEqual([{ ten: '[[Chi phái 0]]', tu: '2010', den: '2019' }, { ten: '[[Chi phái 1]]', tu: 2019, ghi: 'k', den: '2026-11' }, { ten: '[[Chi phái 2]]', tu: '2026-11' }])
  expect(next.thanh_vien).toBe(data.thanh_vien)
  expect(parseFamily(fam(next)).chiPhai).toBe('Chi phái 2')
  expect(moveChiPhai({ ten: 'G' }, 'Chi phái 1', '2026').chi_phai).toEqual([{ ten: '[[Chi phái 1]]', tu: '2026' }])
})

test('GOAL check 9: a save through serializeNote changes only the touched lines; unknown fields and history stay', () => {
  const raw = '---\nten: Gia đình Trần Văn Hùng\nkhac: giữ\ndia_chi: 12 Lê Lợi\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: 2019\nthanh_vien:\n  - nguoi: "[[A]]"\n    vai: Chủ hộ\n    tu: "2019"\n  - nguoi: "[[C]]"\n    vai: Con\n    tu: "2019"\n    den: "2025"\nmoi: 1\n---\nThân.\n'
  const n = parseNote(raw)
  const data = moveChiPhai(endMember(addMember(n.data, 'D', 'Con', '2026-11'), 'A', '2026-11'), 'Chi phái 2', '2026-11')
  const out = serializeNote(n, data, n.body)
  const lines = out.split('\n')
  for (const l of raw.split('\n')) expect(lines).toContain(l)
  expect(out).toContain('khac: giữ\ndia_chi: 12 Lê Lợi')
  const back = parseFamily(fam(parseNote(out).data))
  expect(back.chiPhai).toBe('Chi phái 2')
  expect(back.members.map(m => m.person)).toEqual(['D'])
  expect(back.past).toEqual([{ person: 'A', role: 'Chủ hộ', since: '2019', until: '2026-11' }, { person: 'C', role: 'Con', since: '2019', until: '2025' }])
})

// T-125 (T-121 finding 3): an end date earlier than the start of the entry it closes is refused on the pages.
import { endsBefore, openSince } from '../../src/core/families'
test('endsBefore compares at the precision both dates have; odd text is never compared', () => {
  expect(endsBefore('2019', '2020')).toBe(true)
  expect(endsBefore('2020-04', '2020-05')).toBe(true)
  expect(endsBefore('2020-05-01', '2020-05-02')).toBe(true)
  expect(endsBefore('2020', '2020-05')).toBe(false) // the same year: not before
  expect(endsBefore('2020-05', '2020')).toBe(false)
  expect(endsBefore('2020-05', '2020-05')).toBe(false)
  expect(endsBefore('2021', '2020-12-31')).toBe(false)
  expect(endsBefore('2019', '')).toBe(false)
  expect(endsBefore('2019', '?')).toBe(false)
  expect(endsBefore('2019', '31/12/2020')).toBe(false)
})
test('openSince is the tu of the entry moveEntry closes (a bare YAML year too)', () => {
  expect(openSince({ chi_phai: [{ ten: 'a', tu: 2010, den: 2015 }, { ten: 'b', tu: 2015 }] }, 'chi_phai')).toBe('2015')
  expect(openSince({ truong: [] }, 'truong')).toBe('')
  expect(openSince({}, 'chi_phai')).toBe('')
})
