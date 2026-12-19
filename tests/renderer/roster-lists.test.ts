// Step 4 `Danh sách` (T-412; GOAL US4, checks 8 and 9; plan 10a lists and parts): what each change writes, read back through
// readSetup. Made-up names only (CONSTITUTION 13).
import { describe, expect, it } from 'vitest'
import { readSetup, setupData, columnsOf, columnTitle, changeFrom, type RosterSetup } from '../../src/core/roster'
import { writeYear, readYear, cellKey } from '../../src/core/roster-file'
import type { NoteRec } from '../../src/core/records'
import {
  addPerson, removePerson, setSplit, splitOf, listsOfItem, partFor, setPart, addGroup, removeGroup, awayOn, startLeave, endLeave,
  openLeave, personEntry, matchPeople, genderIn, listsPlan, listProblems, sameGroup, copiesOf, hiddenIn,
} from '../../src/renderer/roster-lists'
import { savePlan, newDraft, addService, toggleItem } from '../../src/renderer/roster-setup'
import { setupData as fakeData } from '../roster-fake'

const person = (name: string, data: Record<string, unknown>): NoteRec => ({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 1 })
const PEOPLE = [
  person('Đinh Văn Giả', { ho_ten: 'Đinh Văn Giả', gioi_tinh: 'nam' }),
  person('Hồ Văn Mẫu', { ho_ten: 'Hồ Văn Mẫu', gioi_tinh: 'nam' }),
  person('Lâm Thị Thử', { ho_ten: 'Lâm Thị Thử', ten_goi: 'Chị Thử', gioi_tinh: 'nữ' }),
  person('Vũ Thị Nháp', { ho_ten: 'Vũ Thị Nháp', gioi_tinh: 'nữ' }),
  person('Kha Minh Chưa', { ho_ten: 'Kha Minh Chưa' }), // no gender written
]
const rec = (n: string) => PEOPLE.find(r => r.name === n)!
const reread = (d: RosterSetup) => readSetup(setupData(d))
/** A draft: one Sunday service with Dâng hiến (2 people). */
function draft() {
  const d = newDraft(2027)
  const s = addService(d)
  s.ten = 'Chúa nhật'
  toggleItem(d, s, 'Dâng hiến')
  return { d, s, t: s.tiet_muc[0] }
}
const gender = (p: { nguoi?: string }) => genderIn(p as never, PEOPLE)

describe('lists', () => {
  it('a person from Người, a deacon with where they came from, and a free name: one list, written only on the first person', () => {
    const { d, t } = draft()
    expect(d.danh_sach).toEqual([])
    expect(addPerson(d, t.id, personEntry(rec('Lâm Thị Thử')))).toBe(true)
    expect(addPerson(d, t.id, personEntry(rec('Đinh Văn Giả'), 'Nhiệm kỳ Giả 2027-2029'))).toBe(true)
    expect(addPerson(d, t.id, { ten: 'MSQN' })).toBe(true)
    expect(addPerson(d, t.id, personEntry(rec('Lâm Thị Thử')))).toBe(false) // already in
    expect(addPerson(d, t.id, { ten: 'msqn' })).toBe(false)
    expect(d.danh_sach).toEqual([{ id: 'd1', ten: 'Dâng hiến', nguoi: [
      { nguoi: '[[Lâm Thị Thử]]', ten: 'Chị Thử' },
      { nguoi: '[[Đinh Văn Giả]]', ten: 'Đinh Văn Giả', nguon: '[[Nhiệm kỳ Giả 2027-2029]]' },
      { ten: 'MSQN' }] }])
    expect(t.danh_sach).toBe('d1')
    expect(reread(d).problems).toEqual([])
    removePerson(d, 'd1', 2)
    expect(d.danh_sach[0].nguoi.map(p => p.ten)).toEqual(['Chị Thử', 'Đinh Văn Giả'])
  })

  it('a typed name: every person whose note name, nickname or full name it is (two or more: ask, never pick), else a free name', () => {
    const twins = [...PEOPLE, person('Hồ Văn Mẫu (1999)', { ho_ten: 'Hồ Văn Mẫu' })]
    expect(matchPeople('Đinh Văn Giả', twins).map(r => r.name)).toEqual(['Đinh Văn Giả'])
    expect(matchPeople('chị thử', twins).map(r => r.name)).toEqual(['Lâm Thị Thử'])
    // T-441 (T-439 finding 3): two people with one name are asked about, never picked by the note's file name.
    expect(matchPeople('Hồ Văn Mẫu', twins).map(r => r.name)).toEqual(['Hồ Văn Mẫu', 'Hồ Văn Mẫu (1999)'])
    expect(matchPeople('Hồ Văn Mẫu'.normalize('NFD'), twins)).toHaveLength(2)
    expect(matchPeople('Hồ Văn Mẫu (1999)', twins).map(r => r.name)).toEqual(['Hồ Văn Mẫu (1999)']) // the picked file name: one
    const same = [person('Tô Văn Trùng', { ho_ten: 'Tô Văn Trùng' }), person('Tô Văn Trùng 2', { ho_ten: 'Tô Văn Trùng' })]
    expect(matchPeople('tô văn trùng', same)).toHaveLength(2)
    expect(matchPeople('Khách lạ', twins)).toEqual([])
    const two = [person('A1', { ho_ten: 'Tô Văn Trùng' }), person('A2', { ho_ten: 'Tô Văn Trùng' })]
    expect(matchPeople('Tô Văn Trùng', two)).toHaveLength(2)
  })
})

describe('Nam và nữ (check 8)', () => {
  it('splits by the gender field, asks about the one without, each side its own count; columns Dâng hiến · Nam and · Nữ', () => {
    const { d, s, t } = draft()
    for (const n of ['Đinh Văn Giả', 'Lâm Thị Thử', 'Kha Minh Chưa', 'Hồ Văn Mẫu', 'Vũ Thị Nháp']) addPerson(d, t.id, personEntry(rec(n)))
    const wait = setSplit(d, t.id, 'gender', gender)
    expect(wait.map(p => p.ten)).toEqual(['Kha Minh Chưa'])
    expect(splitOf(t)).toBe('gender')
    expect(t.phan!.map(p => [p.ten, p.so_nguoi, p.loc])).toEqual([['Nam', 2, { gioi_tinh: 'nam' }], ['Nữ', 2, { gioi_tinh: 'nữ' }]])
    expect(t.danh_sach).toBeUndefined()
    const sides = listsOfItem(d, t).map(x => x.list!.nguoi.map(p => p.ten))
    expect(sides).toEqual([['Đinh Văn Giả', 'Hồ Văn Mẫu'], ['Chị Thử', 'Vũ Thị Nháp']])
    expect(d.danh_sach.map(l => l.id)).toEqual(['d2', 'd3']) // the old one-list is gone: empty and used by no item
    // The answer: nữ.
    addPerson(d, t.id, wait[0], partFor(t, 'nữ'))
    expect(listsOfItem(d, t)[1].list!.nguoi.map(p => p.ten)).toEqual(['Chị Thử', 'Vũ Thị Nháp', 'Kha Minh Chưa'])
    const back = reread(d)
    expect(back.problems).toEqual([])
    const sv = back.setup!.phien[0].buoi[0]
    expect(columnsOf(sv).main.map(k => columnTitle(sv, k))).toEqual(['Dâng hiến · Nam', 'Dâng hiến · Nữ'])
    // Each side its own count.
    setPart(d, t.id, t.phan![1].id, { so_nguoi: 3 })
    expect(t.phan!.map(p => p.so_nguoi)).toEqual([2, 3])
    expect(s.tiet_muc[0].phan![1].so_nguoi).toBe(3)
  })

  it('a gender written with a capital (Nam, NỮ) is read, never asked again (T-439 finding 7)', () => {
    const recs = [person('Cao Văn Hoa', { gioi_tinh: 'Nam' }), person('Cao Thị Hoa', { gioi_tinh: 'NỮ' })]
    expect(genderIn({ nguoi: '[[Cao Văn Hoa]]', ten: 'x' }, recs)).toBe('nam')
    expect(genderIn({ nguoi: '[[Cao Thị Hoa]]', ten: 'x' }, recs)).toBe('nữ')
  })

  it('back to one list: nobody is dropped', () => {
    const { d, t } = draft()
    setSplit(d, t.id, 'gender', gender)
    addPerson(d, t.id, personEntry(rec('Đinh Văn Giả')), partFor(t, 'nam'))
    addPerson(d, t.id, personEntry(rec('Vũ Thị Nháp')), partFor(t, 'nữ'))
    expect(setSplit(d, t.id, 'one', gender)).toEqual([])
    expect(t.phan).toBeUndefined()
    expect(listsOfItem(d, t)[0].list!.nguoi.map(p => p.ten)).toEqual(['Đinh Văn Giả', 'Vũ Thị Nháp'])
    expect(d.danh_sach).toHaveLength(1)
    expect(reread(d).problems).toEqual([])
  })
})

describe('Nhóm tự đặt', () => {
  it('any names, any number of groups; a removed group\'s people go to another group', () => {
    const { d, t } = draft()
    addPerson(d, t.id, { ten: 'Ban A' })
    setSplit(d, t.id, 'groups', gender)
    expect(t.phan!.map(p => p.ten)).toEqual(['Nhóm 1', 'Nhóm 2'])
    expect(t.phan!.every(p => !p.loc)).toBe(true)
    addGroup(d, t.id)
    addGroup(d, t.id)
    setPart(d, t.id, t.phan![2].id, { ten: 'Thanh niên' })
    addPerson(d, t.id, { ten: 'Ban B' }, t.phan![2].id)
    expect(t.phan!.map(p => p.ten)).toEqual(['Nhóm 1', 'Nhóm 2', 'Thanh niên', 'Nhóm 4'])
    expect(listsOfItem(d, t)[2].list!.ten).toBe('Dâng hiến · Thanh niên')
    removeGroup(d, t.id, t.phan![2].id)
    expect(t.phan!.map(p => p.ten)).toEqual(['Nhóm 1', 'Nhóm 2', 'Nhóm 4'])
    expect(listsOfItem(d, t)[0].list!.nguoi.map(p => p.ten)).toEqual(['Ban A', 'Ban B'])
    removeGroup(d, t.id, t.phan![1].id); removeGroup(d, t.id, t.phan![1].id); removeGroup(d, t.id, t.phan![0].id)
    expect(t.phan).toHaveLength(1) // the last group stays
    expect(reread(d).problems).toEqual([])
    setPart(d, t.id, t.phan![0].id, { ten: '  ' })
    expect(listProblems(d)).toEqual(['Chúa nhật · Dâng hiến: Tên nhóm phải có từ 1 đến 60 chữ.'])
  })

  it('T-417 (T-440 finding 2): two groups of one item with the same name stop Lưu, named once', () => {
    const { d, t } = draft()
    setSplit(d, t.id, 'groups', gender)
    addGroup(d, t.id)
    setPart(d, t.id, t.phan![1].id, { ten: ' nhóm 1 ' })
    setPart(d, t.id, t.phan![2].id, { ten: 'NHÓM 1' })
    expect(listProblems(d)).toEqual(['Chúa nhật · Dâng hiến: Hai nhóm cùng tên "nhóm 1". Hãy đổi tên một nhóm.'])
    expect(sameGroup(t, t.phan![0])).toBe(false)
    expect(sameGroup(t, t.phan![1])).toBe(true)
  })

  it('a split is the same in every version that has the item', () => {
    const base = readSetup(fakeData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến', so_nguoi: 2 }] }])).setup!
    const d = changeFrom(base, '2027-04-04', v => { v.buoi[0].ten = 'Chúa nhật mới' })
    setSplit(d, 't1', 'gender', gender)
    expect(copiesOf(d, 't1').map(t => t.phan!.map(p => p.id))).toEqual([['p1', 'p2'], ['p1', 'p2']])
    expect(reread(d).problems).toEqual([])
  })
})

describe('Nghỉ (check 9)', () => {
  it('from a day, until Cho phục vụ lại; entries are appended, never deleted', () => {
    const p = personEntry(rec('Đinh Văn Giả'))
    startLeave(p, '2027-07-01')
    startLeave(p, '2027-08-01') // already on leave: nothing
    expect(p.nghi).toEqual([{ tu: '2027-07-01' }])
    expect([awayOn(p, '2027-06-30'), awayOn(p, '2027-07-01'), awayOn(p, '2028-01-01')]).toEqual([false, true, true])
    expect(endLeave(p, '2027-07-01')).toBe('Ngày phục vụ lại phải sau ngày bắt đầu nghỉ.')
    expect(endLeave(p, '2027-09-05')).toBeNull()
    expect([awayOn(p, '2027-09-04'), awayOn(p, '2027-09-05')]).toEqual([true, false])
    expect(openLeave(p)).toBeUndefined()
    startLeave(p, '2027-11-01')
    expect(p.nghi).toEqual([{ tu: '2027-07-01', den: '2027-09-05' }, { tu: '2027-11-01' }])
  })
})

describe('saves', () => {
  it('Dùng lịch này keeps an old file\'s lists and renumbers a draft list whose id it already uses', () => {
    const { d, t } = draft()
    addPerson(d, t.id, { ten: 'Khách' })
    const old = readSetup({ loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu: '2027-01-01', buoi: [] }], danh_sach: [{ id: 'd1', ten: 'Cũ', nguoi: [{ ten: 'Người cũ' }] }], luat: [], nhap: [] }).setup!
    const p = savePlan(d, old, null, 2027)
    expect(p.setup.danh_sach.map(l => [l.id, l.ten])).toEqual([['d1', 'Cũ'], ['d2', 'Dâng hiến']])
    expect(p.setup.phien[0].buoi[0].tiet_muc[0].danh_sach).toBe('d2')
    expect(readSetup(p.data).problems).toEqual([])
    expect(d.danh_sach[0].id).toBe('d1') // the page's draft is not changed
  })

  it('on a roster already made: lists only touch no year file; a split that takes away a column with names asks', () => {
    const old = readSetup(fakeData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến', so_nguoi: 2 }] }])).setup!
    const cells = { [cellKey('b1', '2027-01-03', 'l1:t2:*')]: [{ text: 'Tên Giả', locked: true }], [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [{ text: 'Người Dẫn', locked: true }] }
    const y = writeYear(null, old, 2027, cells, {})
    const note = { data: y.data, body: y.body, raw: '', eol: '\n' as const }
    const lists = structuredClone(old)
    addPerson(lists, 't2', { ten: 'Khách' })
    const a = listsPlan(old, lists, [{ year: 2027, note }])
    expect(a.files).toEqual([])
    expect(a.text).toBeNull()
    expect(a.setup.danh_sach[0].nguoi).toEqual([{ ten: 'Khách' }])
    const split = structuredClone(old)
    setSplit(split, 't2', 'gender', gender)
    const b = listsPlan(old, split, [{ year: 2027, note }])
    // T-413 (was T-441): the question names the column that loses names and its first day (a split in place reaches every day).
    expect(b.text).toBe('Sẽ mất 1 ô đã có tên (Chúa nhật · Dâng hiến từ 03/01) trong tệp 2027.md. Tiếp tục?')
    expect(b.files.map(f => f.year)).toEqual([2027])
    const after = readYear({ data: b.files[0].y.data, body: b.files[0].y.body }, b.setup, 2027)
    expect(after.cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([{ text: 'Người Dẫn', locked: true }]) // other columns keep their names
    expect(() => listsPlan(old, split, [{ year: 2027, note: { ...note, error: 'yaml' } }])).toThrow('note_has_error')
  })

  // T-452 (T-451 M1): a save that stopped part way leaves a year file in the old shape while the setup is new.
  it('a year file left in an older shape: the next save writes it (asking), the page knows what it cannot show', () => {
    const old = readSetup(fakeData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Organ' }, { ten: 'Hướng dẫn chương trình' }] }])).setup!
    const next = changeFrom(old, '2027-04-01', v => { v.buoi[0].tiet_muc = v.buoi[0].tiet_muc.filter(t => t.ten !== 'Organ') })
    const y = writeYear(null, old, 2028, { [cellKey('b1', '2028-01-02', 'l1:t1:*')]: [{ text: 'Đàn Năm Sau', locked: true }] }, {})
    const stale = { data: y.data, body: y.body, raw: '', eol: '\n' as const }
    expect(hiddenIn(stale, old, 2028)).toBeNull() // in step with the setup it was written for
    expect(hiddenIn(stale, next, 2028)).toBe('1 ô đã có tên')
    const p = listsPlan(next, next, [{ year: 2028, note: stale }]) // the setup is already new: nothing changes in it
    expect(p.files.map(f => f.year)).toEqual([2028])
    expect(p.text).toBe('Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md. Tiếp tục?')
    const done = { data: p.files[0].y.data, body: p.files[0].y.body, raw: '', eol: '\n' as const }
    expect(listsPlan(next, next, [{ year: 2028, note: done }]).files).toEqual([]) // written once, then in step
    expect(hiddenIn(done, next, 2028)).toBeNull()
    // Out of step with no text in the old column: nothing hidden, still written by the next save.
    const empty = writeYear(null, old, 2028, {}, {})
    expect(hiddenIn({ ...empty, raw: '', eol: '\n' }, next, 2028)).toBeNull()
    // A file the app cannot read is left to its own alert, never written and never thrown on by a save that does not touch it.
    expect(listsPlan(next, next, [{ year: 2028, note: { ...stale, error: 'yaml' } }]).files).toEqual([])
    expect(listsPlan(next, next, [{ year: 2028, note: { ...stale, data: { ...stale.data, nam: 2027 } } }]).files).toEqual([])
  })
})
