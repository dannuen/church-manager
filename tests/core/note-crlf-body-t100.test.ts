// T-100 (T-99 finding 2, CONSTITUTION 12): a body typed into a CRLF note keeps the file's line endings.
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, body: string) => { const n = parseNote(raw); return serializeNote(n, n.data, body) }

test('CRLF note: typed body lines (bare \n from the screen) are written with CRLF', () => {
  const raw = '---\r\nho_ten: Ba\r\n---\r\nDòng một\r\n'
  expect(save(raw, 'Dòng một\nDòng hai\nDòng ba\n')).toBe('---\r\nho_ten: Ba\r\n---\r\nDòng một\r\nDòng hai\r\nDòng ba\r\n')
})

test('CRLF note with an empty body: the typed body gets CRLF; the last line without an ending stays without one', () => {
  expect(save('---\r\nho_ten: Ba\r\n---\r\n', 'a\nb')).toBe('---\r\nho_ten: Ba\r\n---\r\na\r\nb')
})

test('CRLF note: a changed line takes CRLF, and the top part is byte for byte the old one', () => {
  const raw = '---\r\nho_ten: Ba # chú thích\r\n---\r\nmột\r\nhai\r\nba\r\n'
  expect(save(raw, 'một\nHAI\nba\n')).toBe('---\r\nho_ten: Ba # chú thích\r\n---\r\nmột\r\nHAI\r\nba\r\n')
})

test('mixed endings: untouched lines keep their own ending, a changed line keeps the ending of the line it replaces', () => {
  const raw = '---\r\nho_ten: Ba\r\n---\r\nmột\nhai\r\nba\n'
  expect(save(raw, 'một\nHAI\nba\n')).toBe('---\r\nho_ten: Ba\r\n---\r\nmột\nHAI\r\nba\n')
})

test('mixed endings: an added line takes the ending of the line before it, the others keep theirs', () => {
  expect(save('---\r\nho_ten: Ba\r\n---\r\nmột\nhai\r\n', 'một\nmới\nhai\n')).toBe('---\r\nho_ten: Ba\r\n---\r\nmột\nmới\nhai\r\n')
  expect(save('---\nho_ten: Ba\n---\nmột\r\nhai\n', 'một\nmới\nhai\n')).toBe('---\nho_ten: Ba\n---\nmột\r\nmới\r\nhai\n')
  expect(save('---\r\nho_ten: Ba\r\n---\r\nmột\n', 'một\nmới\n')).toBe('---\r\nho_ten: Ba\r\n---\r\nmột\nmới\n') // as T-98: an LF body under a CRLF top part
})

test('a data change and a typed body in one save on a CRLF note: CRLF everywhere', () => {
  const n = parseNote('---\r\nho_ten: Ba\r\n---\r\nx\r\n')
  expect(serializeNote(n, { ...n.data, zalo: '0912' }, 'x\ny\n')).toBe('---\r\nho_ten: Ba\r\nzalo: "0912"\r\n---\r\nx\r\ny\r\n')
})

test('LF notes, notes with no top part, and a body sent unchanged are as before', () => {
  expect(save('---\nho_ten: Ba\n---\nx\n', 'x\ny\n')).toBe('---\nho_ten: Ba\n---\nx\ny\n')
  expect(save('x\r\n', 'x\ny\n')).toBe('x\r\ny\r\n')
  const raw = '---\r\nho_ten: Ba\r\n---\r\nx\r\n'
  expect(save(raw, 'x\r\n')).toBe(raw)
  expect(save(raw, 'x\n')).toBe(raw) // the same text with the screen's \n: nothing to write
})
