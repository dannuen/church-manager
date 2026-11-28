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
