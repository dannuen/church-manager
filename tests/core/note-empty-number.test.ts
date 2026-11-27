// T-21: the T-19 reviewer's proof tests (evidence/T-19/mustfix.test.ts), moved here without the control test.
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, patch: Record<string, unknown>) => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, ...patch }, n.body)
}

test('G1 an empty key set to 0 is saved as 0', () => {
  const out = save('---\nso_con:\nz: 1\n---\n', { so_con: 0 })
  expect(parseNote(out).data.so_con).toBe(0)
})
test('G1 an empty text "" set to 0 is saved as 0', () => {
  expect(parseNote(save('---\nso_con: ""\n---\n', { so_con: 0 })).data.so_con).toBe(0)
})
test('G1 a blank text " " set to 0 is saved as 0', () => {
  expect(parseNote(save('---\nso_con: " "\n---\n', { so_con: 0 })).data.so_con).toBe(0)
})
test('G1 a text that only looks like a number to JavaScript, set to that number, reads back as the number', () => {
  expect(parseNote(save('---\na: 0b11\n---\n', { a: 3 })).data.a).toBe(3)
  expect(parseNote(save('---\na: 0X1F\n---\n', { a: 31 })).data.a).toBe(31)
})
