// T-18: the T-14 reviewer's proof tests (evidence/T-14/mustfix.test.ts), moved here as they are.
import { parseNote, serializeNote } from '../../src/core/note'

// Finding 1: a typo-level YAML mistake makes parseNote throw instead of returning `error`.
test('F1 parseNote never throws: markdown bold as a value', () => {
  const n = parseNote('---\nghi_chu: *quan trọng*\n---\nx\n')
  expect(n.error).toBeTruthy()
  expect(n.data).toEqual({})
  expect(n.body).toBe('x\n')
})
test('F1 parseNote never throws: too many aliases', () => {
  const y = 'a: &a [x,x,x,x,x,x,x,x,x]\n' + 'bcdefghij'.split('').map((k, i) => `${k}: &${k} [${Array(9).fill('*' + 'abcdefghi'[i]).join(',')}]`).join('\n')
  expect(parseNote(`---\n${y}\n---\n`).error).toBeTruthy()
})

// Finding 2: editing one key (or only the body) changes the value of keys nobody touched.
test('F2 phone number keeps its leading zero when another key changes', () => {
  const n = parseNote('---\nsdt: 0912345678\nb: 1\n---\nx\n')
  expect(serializeNote(n, { ...n.data, b: 2 }, n.body)).toBe('---\nsdt: 0912345678\nb: 2\n---\nx\n')
})
test('F2 phone number keeps its leading zero when only the body changes', () => {
  const n = parseNote('---\nsdt: 0912345678\n---\nx\n')
  expect(serializeNote(n, n.data, 'y\n')).toBe('---\nsdt: 0912345678\n---\ny\n')
})
test('F2 a long number is not rounded', () => {
  const n = parseNote('---\nid: 12345678901234567890\nb: 1\n---\nx\n')
  expect(serializeNote(n, { ...n.data, b: 2 }, n.body)).toContain('id: 12345678901234567890\n')
})

// Finding 3: frontmatter the app does not recognise gets a second block stacked on top when saved.
test('F3 file with a BOM: frontmatter is read, or the write is refused', () => {
  const n = parseNote('\uFEFF---\nho_ten: Lê Văn An\n---\nx\n')
  if (n.error) return expect(() => serializeNote(n, { b: 2 }, n.body)).toThrow()
  expect(n.data).toEqual({ ho_ten: 'Lê Văn An' })
})
test('F3 closing --- with a trailing space: frontmatter is read, or the write is refused', () => {
  const n = parseNote('---\nho_ten: Lê Văn An\n--- \nx\n')
  if (n.error) return expect(() => serializeNote(n, { b: 2 }, n.body)).toThrow()
  expect(n.data).toEqual({ ho_ten: 'Lê Văn An' })
})
test('F3 frontmatter that never closes is a broken file: write refused', () => {
  const n = parseNote('---\nho_ten: Lê Văn An\nx\n')
  expect(n.error).toBeTruthy()
  expect(() => serializeNote(n, { b: 2 }, n.body)).toThrow()
})

// T-18 extra checks.
test('flow lists and wikilinks are not re-spaced when another key changes', () => {
  const n = parseNote('---\ntags: [a, b]\nvo: [[Lê Thị B]]\nb: 1\n---\nx\n')
  expect(serializeNote(n, { ...n.data, b: 2 }, n.body)).toBe('---\ntags: [a, b]\nvo: [[Lê Thị B]]\nb: 2\n---\nx\n')
})
test('a number the user changes is written with its new value', () => {
  const n = parseNote('---\nsdt: 0912345678\n---\nx\n')
  expect(serializeNote(n, { sdt: 5 }, n.body)).toBe('---\nsdt: 5\n---\nx\n')
})
test('BOM is kept when a note with a BOM is saved', () => {
  const n = parseNote('﻿---\nho_ten: Lê Văn An\n--- \nx\n')
  expect(n.body).toBe('x\n')
  expect(serializeNote(n, { ho_ten: 'Lê Văn Bình' }, n.body)).toBe('﻿---\nho_ten: Lê Văn Bình\n--- \nx\n') // T-96: the closing line keeps its own space
})
test('text that starts with a --- line and has no closing line is broken and read-only', () => {
  const n = parseNote('---\nChỉ là một đường kẻ.\n')
  expect(n.error).toBeTruthy()
  expect(() => serializeNote(n, {}, 'y\n')).toThrow()
})
