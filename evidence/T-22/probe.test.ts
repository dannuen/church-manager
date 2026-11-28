// T-22 reviewer probe of the number-keeping path after T-21 (commit 2c4edc0).
// Run: npx vitest run --config evidence/T-22/vitest.config.mjs --disable-console-intercept
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, patch: Record<string, unknown>) => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, ...patch }, n.body)
}
const show = (label: string, raw: string, patch: Record<string, unknown>) => {
  const out = save(raw, patch)
  console.log(label.padEnd(34), JSON.stringify(raw), '+', JSON.stringify(patch), '=>', JSON.stringify(out), '| reads', JSON.stringify(parseNote(out).data))
  return out
}
const fm = (s: string) => `---\n${s}\n---\n`

test('the five inputs from the brief: untouched number text survives a save of another key', () => {
  for (const v of ['2.0', '1.50', '-0', '1_000']) {
    expect(show(`untouched ${v}`, fm(`a: ${v}\nz: 1`), { z: 2 })).toBe(fm(`a: ${v}\nz: 2`))
    expect(show(`untouched ${v} CRLF`, `---\r\na: ${v}\r\nz: 1\r\n---\r\n`, { z: 2 })).toBe(`---\r\na: ${v}\r\nz: 2\r\n---\r\n`)
    expect(show(`untouched ${v} nested`, fm(`m:\n  a: ${v}\n  l: [${v}, x]\nz: 1`), { z: 2 })).toBe(fm(`m:\n  a: ${v}\n  l: [${v}, x]\nz: 2`))
  }
})
test('blank to 0, in every blank shape', () => {
  for (const blank of ['', ' ', ' ""', " ''", ' " "', ' ~', ' null', '  # ghi chú'])
    expect(parseNote(show(`blank(${blank}) -> 0`, fm(`a:${blank}\nz: 1`), { a: 0 })).data).toEqual({ a: 0, z: 1 })
  expect(show('blank -> 0 CRLF', '---\r\na:\r\n---\r\n', { a: 0 })).toBe('---\r\na: 0\r\n---\r\n')
})
test('a changed number is written with its new value, not its old text', () => {
  const cases: [string, unknown][] = [['2.0', 3], ['2.0', 2.5], ['1.50', 1.5], ['1.50', 2], ['-0', 1], ['0912345678', 912345679], ['0x1F', 32], ['1e3', 1001]]
  for (const [old, v] of cases) expect(parseNote(show(`${old} -> ${v}`, fm(`a: ${old}`), { a: v })).data.a).toBe(v)
})
test('text that YAML reads as text, set to a number, reads back as that number', () => {
  const cases: [string, number][] = [['1_000', 1000], ['"007"', 7], ['"5"', 5], ["'2.0'", 2], ['" 5"', 5], ['"0x1F"', 31], ['0b11', 3], ['0X1F', 31], ['1,5', 1.5], ['"1e3"', 1000], ['Infinity', Infinity]]
  for (const [old, v] of cases) expect(parseNote(show(`text ${old} -> ${v}`, fm(`a: ${old}`), { a: v })).data.a).toBe(v)
})
test('a number set to the same-looking text is written as text', () => {
  for (const [old, v] of [['2.0', '2.0'], ['1.50', '1.50'], ['0912345678', '0912345678'], ['5', '5']] as const)
    expect(parseNote(show(`number ${old} -> text`, fm(`a: ${old}`), { a: v })).data.a).toBe(v)
})
test('a save twice in a row gives the same text', () => {
  const once = save(fm('a: 2.0\nb: 1.50\nc: -0\nd: 1_000\ne:\nz: 1'), { e: 0 })
  expect(save(once, { z: 2 })).toBe(once.replace('z: 1', 'z: 2'))
  console.log('twice'.padEnd(34), JSON.stringify(once))
})
test('note only: the text "-0" set to 0 is written as -0 (same number, minus sign kept)', () => {
  const v = parseNote(show('text "-0" -> 0', fm('a: "-0"'), { a: 0 })).data.a
  expect(v === 0).toBe(true) // 0 and -0 are equal; only the sign text differs
})
