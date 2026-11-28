// T-19 reviewer proof. Red on commit 2422849. Each test should pass after the fix.
// Run: npx vitest run --config evidence/T-19/vitest.config.mjs mustfix
import { parseNote, serializeNote } from '../../src/core/note'
import * as before from './note-before-T18' // note.ts as it was at 0ec2f24, to show this is new in T-18

const save = (m: typeof before, raw: string, patch: Record<string, unknown>) => {
  const n = m.parseNote(raw)
  return m.serializeNote(n, { ...n.data, ...patch }, n.body)
}
const now = { parseNote, serializeNote } as typeof before

test('G1 an empty key set to 0 is saved as 0', () => {
  const out = save(now, '---\nso_con:\nz: 1\n---\n', { so_con: 0 })
  expect(parseNote(out).data.so_con).toBe(0)
})
test('G1 an empty text "" set to 0 is saved as 0', () => {
  expect(parseNote(save(now, '---\nso_con: ""\n---\n', { so_con: 0 })).data.so_con).toBe(0)
})
test('G1 a blank text " " set to 0 is saved as 0', () => {
  expect(parseNote(save(now, '---\nso_con: " "\n---\n', { so_con: 0 })).data.so_con).toBe(0)
})
test('G1 a text that only looks like a number to JavaScript, set to that number, reads back as the number', () => {
  expect(parseNote(save(now, '---\na: 0b11\n---\n', { a: 3 })).data.a).toBe(3)
  expect(parseNote(save(now, '---\na: 0X1F\n---\n', { a: 31 })).data.a).toBe(31)
})
test('control: the same saves were right before T-18', () => {
  expect(before.parseNote(save(before, '---\nso_con:\nz: 1\n---\n', { so_con: 0 })).data.so_con).toBe(0)
  expect(before.parseNote(save(before, '---\nso_con: ""\n---\n', { so_con: 0 })).data.so_con).toBe(0)
  expect(before.parseNote(save(before, '---\na: 0b11\n---\n', { a: 3 })).data.a).toBe(3)
})
