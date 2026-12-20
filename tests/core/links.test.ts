import { nfc, noteName, extractLinks, renameLinks, renameShown, linksTo } from '../../src/core/links'

const nfd = 'Nguyễn Văn An'.normalize('NFD')

test('nfc normalizes NFD text', () => {
  expect(nfc(nfd)).toBe('Nguyễn Văn An')
  expect(nfc(nfd)).not.toBe(nfd)
})

test('noteName drops folders and .md, in NFC', () => {
  expect(noteName(`Người/${nfd}.md`)).toBe('Nguyễn Văn An')
  expect(noteName('Gia đình\\Nhà An.md')).toBe('Nhà An')
  expect(noteName('Nhà An.md')).toBe('Nhà An')
})

test('extractLinks gives the name part of every link form', () => {
  expect(extractLinks(`cha: "[[${nfd}]]" và [[Lê Thị B|chị B]] [[Gia đình/Nhà An#Ghi chú]]`))
    .toEqual(['Nguyễn Văn An', 'Lê Thị B', 'Nhà An'])
  expect(extractLinks('no links here')).toEqual([])
})

test('renameLinks replaces the target and keeps aliases, headings and folders', () => {
  expect(renameLinks('[[Lê Thị B|chị B]] [[Lê Thị B]]', 'Lê Thị B', 'Lê Thị Bình'))
    .toBe('[[Lê Thị Bình|chị B]] [[Lê Thị Bình]]')
  expect(renameLinks('[[Người/Lê Thị B#Ghi chú|chị B]]', 'Lê Thị B', 'Lê Thị Bình'))
    .toBe('[[Người/Lê Thị Bình#Ghi chú|chị B]]')
})

test('renameLinks matches in NFC and leaves other links alone', () => {
  expect(renameLinks(`[[${nfd}]] [[Lê Thị B]] [[Nguyễn Văn Anh]]`, 'Nguyễn Văn An', 'Nguyễn Văn Ân'))
    .toBe('[[Nguyễn Văn Ân]] [[Lê Thị B]] [[Nguyễn Văn Anh]]')
})

test('renameLinks with paths changes only path links to that exact note', () => {
  expect(renameLinks('[[Người/Lê Thị B]] [[Gia đình/Lê Thị B]] [[Lê Thị B#x]]', 'Lê Thị B', 'Lê Thị Bình', { from: 'Người/Lê Thị B', to: 'Người/Lê Thị Bình' }))
    .toBe('[[Người/Lê Thị Bình]] [[Gia đình/Lê Thị B]] [[Lê Thị Bình#x]]')
})

test('renameLinks keeps NFD text outside the link, and returns the same text when no link changes (T-31)', () => {
  const t = `${'Nguyễn Hòa'.normalize('NFD')} [[Lê Thị B]] [[Gia đình/Lê Thị B]]`
  const paths = { from: 'Người/Lê Thị B', to: 'Người/Lê Thị Bình' }
  expect(renameLinks(t, 'Lê Thị B', 'Lê Thị Bình', paths)).toBe(t.replace('[[Lê Thị B]]', '[[Lê Thị Bình]]'))
  expect(renameLinks(t, 'Ai Khác', 'Mới', paths)).toBe(t)
})

test('a link inside a table cell (`\\|` before the shown words) is found and renamed (T-462)', () => {
  expect(extractLinks('| [[Lê Thị B\\|chị B]] |')).toEqual(['Lê Thị B'])
  expect(renameLinks('| [[Lê Thị B\\|chị B]] | [[Người/Lê Thị B#x\\|b]] |', 'Lê Thị B', 'Lê Thị Bình', { from: 'Người/Lê Thị B', to: 'Người/Lê Thị Bình' }))
    .toBe('| [[Lê Thị Bình\\|chị B]] | [[Người/Lê Thị Bình#x\\|b]] |')
})

test('renameShown changes only whole shown words of links to that note; linksTo tells them apart (T-462)', () => {
  const p = 'Người/Lê Thị B'
  expect(renameShown('[[Lê Thị B|chị B]] [[Lê Thị B\\|chị B]] [[Lê Thị B|chị B nhỏ]] [[Ai Khác|chị B]] [[Gia đình/Lê Thị B|chị B]] chị B', p, 'chị B', 'chị Bình'))
    .toBe('[[Lê Thị B|chị Bình]] [[Lê Thị B\\|chị Bình]] [[Lê Thị B|chị B nhỏ]] [[Ai Khác|chị B]] [[Gia đình/Lê Thị B|chị B]] chị B')
  expect(renameShown('[[Lê Thị B|chị B]]', p, 'chị B', 'a|b')).toBe('[[Lê Thị B|chị B]]')
  expect([linksTo('[[Lê Thị B]]', p), linksTo('[[Gia đình/Lê Thị B]]', p), linksTo('[[Lê Thị B|x]]', p), linksTo('[[Lê Thị B|x]]', p, true)]).toEqual([true, false, true, false])
})
