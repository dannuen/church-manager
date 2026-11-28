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

test('the file wins over the defaults; a missing or broken group keeps its defaults', () => {
  const lists = readStatusLists(rec({ nhom: { trong: ['Tân tín hữu', 'Tín hữu chính thức'], ngoai: 'x' }, an: ['Liên hệ'] }))
  expect(lists.groups.trong).toEqual(['Tân tín hữu', 'Tín hữu chính thức'])
  expect(lists.groups.ngoai).toEqual(['Liên hệ', 'Thân hữu'])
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
  expect(r.items[1]).toEqual({ rel: 'Danh sách/Chức vụ.md', data: { muc: ['Mục sư', 'Truyền đạo', 'Trưởng lão hội'], an: [] }, body: '' })
})

test('renameItem (vai trò gia đình, loại thăm) touches only the list file for now', () => {
  const people = [person('An', { ho_ten: 'An', chuc_vu: 'Con' })]
  expect(renameItem('vai_tro', undefined, people, 'Con', 'Con cái').items.map(i => i.rel)).toEqual(['Danh sách/Vai trò gia đình.md'])
  expect(renameItem('loai_tham', undefined, people, 'Khác', 'Khác nữa').logText).toBe('Đổi tên loại thăm Khác → Khác nữa')
})
