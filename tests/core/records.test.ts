import { str, arr, linkName, linkTo } from '../../src/core/records'

test('str trims text and gives empty text for anything missing or not text', () => {
  expect(str({ a: '  An ' }, 'a')).toBe('An')
  expect(str({}, 'a')).toBe('')
  expect(str({ a: null }, 'a')).toBe('')
  expect(str({ a: 1985 }, 'a')).toBe('1985') // YAML reads a bare year as a number
})

test('arr gives the list, or an empty list for anything else', () => {
  expect(arr<string>({ a: ['x', 'y'] }, 'a')).toEqual(['x', 'y'])
  expect(arr({ a: 'x' }, 'a')).toEqual([])
  expect(arr({}, 'a')).toEqual([])
})

test('linkName reads the note name from a link string', () => {
  expect(linkName('[[Trần Văn Hùng]]')).toBe('Trần Văn Hùng')
  expect(linkName('[[Trần Văn Hùng|anh Hùng]]')).toBe('Trần Văn Hùng')
  expect(linkName('[[Người/Trần Văn Hùng#Ghi chú]]')).toBe('Trần Văn Hùng')
  expect(linkName('[[Nguyễn Văn An]]')).toBe('Nguyễn Văn An') // NFD in, NFC out
  expect(linkName('Trần Văn Hùng')).toBeNull()
  expect(linkName(null)).toBeNull()
  expect(linkName(['[[A]]'])).toBeNull()
})

test('linkTo makes a link string Obsidian reads', () => {
  expect(linkTo('Trần Văn Hùng')).toBe('[[Trần Văn Hùng]]')
  expect(linkName(linkTo('Lê Thị Mai'))).toBe('Lê Thị Mai')
})
