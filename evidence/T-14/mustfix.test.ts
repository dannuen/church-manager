// T-14 reviewer proof. Each test FAILS on commit 0ec2f24 and should pass after the fix.
// Run: npx vitest run --config evidence/T-14/vitest.config.mjs mustfix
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
