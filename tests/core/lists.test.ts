import { readStatusLists, groupOf } from '../../src/core/lists'
import type { NoteRec } from '../../src/core/records'

const rec = (data: Record<string, unknown>): NoteRec => ({ rel: 'Danh sách/Trạng thái.md', name: 'Trạng thái', data, body: '', mtimeMs: 0 })

test('a missing status file gives the default groups', () => {
  const lists = readStatusLists(undefined)
  expect(lists.groups.trong).toEqual(['Tân tín hữu', 'Tín hữu'])
  expect(lists.groups.ngoai).toEqual(['Liên hệ', 'Thân hữu'])
  expect(lists.groups.dang_den).toEqual(['Khách'])
  expect(lists.groups.ket_thuc).toEqual(['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa'])
  expect(lists.hidden).toEqual([])
})

test('groupOf finds the group of a status, null for an unknown name', () => {
  const lists = readStatusLists(undefined)
  expect(groupOf(lists, 'Khách')).toBe('dang_den')
  expect(groupOf(lists, 'Tín hữu')).toBe('trong')
  expect(groupOf(lists, 'Tín hữu')).toBe('trong') // NFD name still matches
  expect(groupOf(lists, 'Không có')).toBeNull()
})

test('the file wins over the defaults; a missing group keeps its defaults, a single name is a one-item group (T-77)', () => {
  const lists = readStatusLists(rec({ nhom: { trong: ['Tân tín hữu', 'Tín hữu chính thức'], ngoai: 'x', ket_thuc: null }, an: ['Liên hệ'] }))
  expect(lists.groups.trong).toEqual(['Tân tín hữu', 'Tín hữu chính thức'])
  expect(lists.groups.ngoai).toEqual(['x'])
  expect(lists.groups.ket_thuc).toEqual(['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa'])
  expect(lists.groups.dang_den).toEqual(['Khách'])
  expect(lists.hidden).toEqual(['Liên hệ'])
  expect(groupOf(lists, 'Tín hữu chính thức')).toBe('trong')
  expect(groupOf(lists, 'Tín hữu')).toBeNull()
})

import { GROUP_LABEL, readList, LISTS, defaultListFiles, renameItem, statusData, listData } from '../../src/core/lists'

const person = (name: string, data: Record<string, unknown>, error?: string): NoteRec =>
  ({ rel: `Người/${name}.md`, name, data, body: 'Ghi chú.', mtimeMs: 0, ...(error ? { error } : {}) })

test('group labels', () => {
  expect(GROUP_LABEL).toEqual({ ngoai: 'Ngoài', dang_den: 'Đang đến', trong: 'Trong', ket_thuc: 'Đã kết thúc' })
})

test('readList: a missing file gives the defaults, the file wins otherwise', () => {
  expect(readList(undefined, LISTS.chuc_vu.defaults)).toEqual({ items: ['Mục sư', 'Truyền đạo', 'Trưởng lão'], hidden: [] })
  expect(readList(undefined, LISTS.vai_tro.defaults).items).toEqual(['Chủ hộ', 'Vợ', 'Chồng', 'Con', 'Cha', 'Mẹ', 'Ông', 'Bà', 'Cháu', 'Khác'])
  expect(readList(undefined, LISTS.loai_tham.defaults).items).toEqual(['Tại nhà', 'Bệnh viện', 'Điện thoại', 'Tin nhắn', 'Khác'])
  const r = { rel: 'Danh sách/Chức vụ.md', name: 'Chức vụ', data: { muc: ['Mục sư', 'Chấp sự'], an: ['Mục sư'] }, body: '', mtimeMs: 0 }
  expect(readList(r, LISTS.chuc_vu.defaults)).toEqual({ items: ['Mục sư', 'Chấp sự'], hidden: ['Mục sư'] })
})

test('defaultListFiles: the 4 list files a new church starts with', () => {
  const files = defaultListFiles()
  expect(files.map(f => f.rel)).toEqual(['Danh sách/Trạng thái.md', 'Danh sách/Chức vụ.md', 'Danh sách/Vai trò gia đình.md', 'Danh sách/Loại thăm.md'])
  expect(files[0].data).toEqual({ nhom: { ngoai: ['Liên hệ', 'Thân hữu'], dang_den: ['Khách'], trong: ['Tân tín hữu', 'Tín hữu'], ket_thuc: ['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa'] }, an: [] })
  expect(files[1].data).toEqual({ muc: ['Mục sư', 'Truyền đạo', 'Trưởng lão'], an: [] })
})

test('statusData and listData keep the other keys of the file', () => {
  const r = rec({ ghi: 'x', nhom: { trong: ['Tín hữu'], khac: [1] }, an: [] })
  const lists = readStatusLists(r)
  const d = statusData(r, { ...lists, hidden: ['Khách'] })
  expect(Object.keys(d)).toEqual(['ghi', 'nhom', 'an'])
  expect((d.nhom as any).khac).toEqual([1])
  expect(d.an).toEqual(['Khách'])
  expect(listData(undefined, { items: ['A'], hidden: [] })).toEqual({ muc: ['A'], an: [] })
})

test('renameItem (status): the list file and only the people who use the name, list file last', () => {
  const people = [
    person('An', { ho_ten: 'An', trang_thai: [{ ten: 'Thân hữu', tu: '2019', den: '2021' }, { ten: 'Tín hữu', tu: '2021' }] }),
    person('Bình', { ho_ten: 'Bình', trang_thai: [{ ten: 'Khách', tu: '2026-11' }] }),
    person('Chi', { ho_ten: 'Chi', trang_thai: [{ ten: 'Tín hữu'.normalize('NFD'), tu: '2001' }] }),
    person('Hỏng', {}, 'bad_yaml')
  ]
  const listRec = rec({ nhom: { trong: ['Tân tín hữu', 'Tín hữu'] }, an: ['Tín hữu'] })
  const before = JSON.stringify(people)
  const r = renameItem('trang_thai', listRec, people, 'Tín hữu', 'Tín hữu chính thức')
  expect(r.logText).toBe('Đổi tên trạng thái Tín hữu → Tín hữu chính thức')
  expect(r.items.map(i => i.rel)).toEqual(['Người/An.md', 'Người/Chi.md', 'Danh sách/Trạng thái.md'])
  expect(r.items[0].data.trang_thai).toEqual([{ ten: 'Thân hữu', tu: '2019', den: '2021' }, { ten: 'Tín hữu chính thức', tu: '2021' }])
  expect(r.items[0].body).toBe('Ghi chú.')
  const nhom = r.items[2].data.nhom as Record<string, string[]>
  expect(nhom.trong).toEqual(['Tân tín hữu', 'Tín hữu chính thức'])
  expect(nhom.ngoai).toEqual(['Liên hệ', 'Thân hữu'])
  expect(r.items[2].data.an).toEqual(['Tín hữu chính thức'])
  expect(JSON.stringify(people)).toBe(before) // inputs are not changed
})

test('renameItem (chức vụ) changes chuc_vu; a missing list file is written with the defaults renamed', () => {
  const people = [person('An', { ho_ten: 'An', chuc_vu: 'Trưởng lão' }), person('Bình', { ho_ten: 'Bình', chuc_vu: 'Mục sư' })]
  const r = renameItem('chuc_vu', undefined, people, 'Trưởng lão', 'Trưởng lão hội')
  expect(r.logText).toBe('Đổi tên chức vụ Trưởng lão → Trưởng lão hội')
  expect(r.items.map(i => i.rel)).toEqual(['Người/An.md', 'Danh sách/Chức vụ.md'])
  expect(r.items[0].data).toEqual({ ho_ten: 'An', chuc_vu: 'Trưởng lão hội' })
  expect(r.items[1]).toEqual({ rel: 'Danh sách/Chức vụ.md', data: { muc: ['Mục sư', 'Truyền đạo', 'Trưởng lão hội'], an: [] }, body: '', mtimeMs: null })
})

test('renameItem (loại thăm) touches only the list file for now', () => {
  const people = [person('An', { ho_ten: 'An', chuc_vu: 'Khác' })]
  const r = renameItem('loai_tham', undefined, people, 'Khác', 'Khác nữa')
  expect(r.logText).toBe('Đổi tên loại thăm Khác → Khác nữa')
  expect(r.items.map(i => i.rel)).toEqual(['Danh sách/Loại thăm.md'])
})

// T-107 (docs/plans/plan-4.md decision 6): every family file whose thanh_vien uses the old role, past entries too; the list file last.
test('renameItem (vai trò gia đình) rewrites every family entry with the old role, not people or other roles', () => {
  const fam = (name: string, data: Record<string, unknown>, error?: string): NoteRec =>
    ({ rel: `Gia đình/${name}.md`, name, data, body: 'Chung.', mtimeMs: 5, ...(error ? { error } : {}) })
  const notes = [
    person('An', { ho_ten: 'An', chuc_vu: 'Con' }),
    fam('Gia đình A', { ten: 'Gia đình A', thanh_vien: [{ nguoi: '[[An]]', vai: 'Chủ hộ', tu: '2010' }, { nguoi: '[[Bé]]', vai: 'Con'.normalize('NFD'), tu: '2012', den: '2020' }, { nguoi: '[[Cu]]', vai: 'Con', tu: '2015' }] }),
    fam('Gia đình B', { ten: 'Gia đình B', thanh_vien: [{ nguoi: '[[Dì]]', vai: 'Vợ' }] }),
    fam('Gia đình Hỏng', {}, 'bad_yaml')
  ]
  const r = renameItem('vai_tro', undefined, notes, 'Con', 'Con cái')
  expect(r.logText).toBe('Đổi tên vai trò gia đình Con → Con cái')
  expect(r.items.map(i => i.rel)).toEqual(['Gia đình/Gia đình A.md', 'Danh sách/Vai trò gia đình.md'])
  expect(r.items[0]).toEqual({ rel: 'Gia đình/Gia đình A.md', body: 'Chung.', mtimeMs: 5, data: { ten: 'Gia đình A', thanh_vien: [
    { nguoi: '[[An]]', vai: 'Chủ hộ', tu: '2010' }, { nguoi: '[[Bé]]', vai: 'Con cái', tu: '2012', den: '2020' }, { nguoi: '[[Cu]]', vai: 'Con cái', tu: '2015' }] } })
})

// T-77 (T-75 findings 1, 2, 4).
test('renameItem sends the mtimeMs of each copy it was built from', () => {
  const people = [{ ...person('An', { ho_ten: 'An', chuc_vu: 'Trưởng lão' }), mtimeMs: 111 }]
  const r = renameItem('chuc_vu', { ...rec({ muc: ['Trưởng lão'] }), rel: LISTS.chuc_vu.rel, mtimeMs: 222 }, people, 'Trưởng lão', 'Trưởng lão hội')
  expect(r.items.map(i => i.mtimeMs)).toEqual([111, 222])
})

test('list items that YAML reads as numbers or true/false stay, as text; a single name is a one-item list', () => {
  expect(readList(rec({ muc: ['Mục sư', 2020, true, null, 'Trưởng lão'], an: [2021] }), []).items).toEqual(['Mục sư', '2020', 'true', 'Trưởng lão'])
  expect(readList(rec({ muc: ['A'], an: [2021] }), []).hidden).toEqual(['2021'])
  expect(readList(rec({ muc: 'Mục sư' }), LISTS.chuc_vu.defaults).items).toEqual(['Mục sư'])
  const r = renameItem('chuc_vu', rec({ muc: ['Mục sư', 2020, 'Trưởng lão'], an: [] }), [], 'Trưởng lão', 'Trưởng lão hội')
  expect(r.items[0].data.muc).toEqual(['Mục sư', '2020', 'Trưởng lão hội'])
  const s = renameItem('trang_thai', rec({ nhom: { trong: 'Tín hữu' } }), [], 'Khách', 'Khách mới')
  expect((s.items[0].data.nhom as any).trong).toEqual(['Tín hữu'])
})

test('renameItem refuses an empty or a taken new name by itself', () => {
  expect(() => renameItem('trang_thai', undefined, [], 'Tín hữu', '  ')).toThrow('bad_name')
  expect(() => renameItem('trang_thai', undefined, [], 'Tín hữu', 'Khách')).toThrow('exists')
  expect(() => renameItem('chuc_vu', undefined, [], 'Mục sư', 'Trưởng lão')).toThrow('exists')
})

test('renameItem refuses the two status names the Tin Chúa button and the care list use', () => {
  for (const n of ['Thân hữu', 'Tân tín hữu']) expect(() => renameItem('trang_thai', undefined, [], n, 'Tên khác')).toThrow('bad_name')
})
