// T-250 (GOAL checks 1 to 3, PLAN "Money reading rule"): the standing test of the one money-reading rule, readMoney.
// Started from the Reviewer's probe evidence/T-248/class-probe.test.ts (T-248). Every money field (year file thu, chi,
// dau_ky, cuoi_ky; fund line thu, chi) is read from a file (text through parseNote, so keepMoneyText is in the loop) and
// from a box (readMoney(text, 'box', kind), as MoneyPage and MoneyFundView call it). A written value reads as the number
// it says, or is refused with a notice; never another number, never dropped by a save. Fake numbers only, no vault.
import { test, expect } from 'vitest'
import { parseNote, serializeNote } from '../../src/core/note'
import { parseYear, setMonth, ledger, readMoney, type MoneyKind } from '../../src/core/money'
import { parseFund, balance, addEntry, removeEntry, mainMerges } from '../../src/core/funds'

// written text -> the only number it may count as when read from a file (null: it must be refused with a notice)
const CASES: [string, number | null][] = [
  ['120.000', 120_000], ['1.200.000', 1_200_000], ['120000', 120_000], ['"120.000"', 120_000], ['0120000', 120_000],
  ['812.347', null], ['812.340', 812_340], ['120.5', null], ['500.0', null], ['52400000.0', null], ['1e3', null], ['0x10', null],
  ['+500', null], ['.5', null], ['120,000', null], ['1_000', null], ['1000000000000', null], ['.inf', null], ['true', null],
  ['12 000', 12_000], ['120.000 # tiền dâng', 120_000], ['[1, 2]', null], ['{a: 1}', null],
]
const BAL: [string, number | null][] = [['-120.000', -120_000], ['-600', -600], ['-812.347', null], ['-1e3', null], ['-0', 0]]

type Field = { where: 'year' | 'fund'; key: 'thu' | 'chi' | 'dau_ky' | 'cuoi_ky'; kind: MoneyKind }
const FIELDS: Field[] = [
  { where: 'year', key: 'thu', kind: 'amount' }, { where: 'year', key: 'chi', kind: 'amount' },
  { where: 'year', key: 'dau_ky', kind: 'balance' }, { where: 'year', key: 'cuoi_ky', kind: 'balance' },
  { where: 'fund', key: 'thu', kind: 'amount' }, { where: 'fund', key: 'chi', kind: 'amount' },
]
const ROW = { thu: 'thu', chi: 'chi', dau_ky: 'dauKy', cuoi_ky: 'cuoiKy' } as const

// `pre`: YAML lines put before the money (an anchor for the alias case).
const yearOf = (k: string, v: string, eol = '\n', pre = '') => parseNote(`---${eol}${pre}` + ['nam: 2026', 'thang:', '  "03":', `    ${k}: ${v}`, '---', ''].join(eol))
const rowOf = (k: string, v: string, pre = '') => parseYear({ name: '2026', data: yearOf(k, v, '\n', pre).data, body: '' }).rows[2]
const fundOf = (k: string, v: string, pre = '') => parseFund({ rel: 'Tài chính/Quỹ/A.md', name: 'A', body: '',
  data: parseNote(`---\n${pre}ten: A\nmo: "2026-01-01"\nkhoan:\n  - ngay: "2026-02-01"\n    ${k}: ${v}\n---\n`).data })
/** One field read from a file: the number it counts as and the notice text (undefined = no notice). */
function fromFile(f: Field, v: string, pre = ''): { n: number | null; warn?: string } {
  if (f.where === 'fund') { const e = fundOf(f.key, v, pre).entries[0]; return { n: e[f.key as 'thu' | 'chi'], warn: e.warn } }
  const r = rowOf(f.key, v, pre)
  return { n: r[ROW[f.key]] ?? null, warn: r.warn }
}
const name = (f: Field) => `${f.where === 'year' ? 'year file' : 'fund line'} ${f.key}`

// The probe's table, every field, from a file.
for (const f of FIELDS)
  for (const [v, want] of [...CASES, ...(f.kind === 'balance' ? BAL : [['-500', null] as [string, null]])])
    test(`${name(f)}: ${v} -> ${want === null ? 'refused with notice' : want}`, () => {
      const r = fromFile(f, v)
      if (want === null) { expect(r.n).toBe(null); expect(r.warn).toBeTruthy() }
      else { expect(r.n).toBe(want); expect(r.warn).toBeUndefined() }
    })

// The same rule from a box: what the pastor types. Blank is no value; a refusal names the text.
const BOX: [string, MoneyKind, number | null][] = [
  ['120.000', 'amount', 120_000], ['812.347', 'amount', 812_347], ['812.340', 'amount', 812_340], ['1.200.000', 'amount', 1_200_000],
  ['0120000', 'amount', 120_000], ['12 000', 'amount', 12_000], ['12 000', 'amount', 12_000], [' 52.400.000 ', 'amount', 52_400_000],
  ['999.999.999.999', 'amount', 999_999_999_999], ['0', 'amount', 0],
  ['120,000', 'amount', null], ['1_000', 'amount', null], ['1e3', 'amount', null], ['0x10', 'amount', null], ['+500', 'amount', null],
  ['.5', 'amount', null], ['120.5', 'amount', null], ['500.0', 'amount', null], ['1000000000000', 'amount', null], ['abc', 'amount', null],
  ['52.4000.000', 'amount', null], ['52.400 000', 'amount', null], ['120.000 đ', 'amount', null], ['-500', 'amount', null], ['*x', 'amount', null],
  ['-120.000', 'balance', -120_000], ['-600', 'balance', -600], ['-0', 'balance', 0], ['-1.200', 'balance', -1_200], ['500', 'balance', 500],
  ['-812.347', 'balance', -812_347], ['--5', 'balance', null], ['-1e3', 'balance', null], ['- 5', 'balance', null],
]
for (const [s, kind, want] of BOX)
  test(`box ${kind}: "${s}" -> ${want === null ? 'refused' : want}`, () => {
    const r = readMoney(s, 'box', kind)
    if (want === null) expect(r).toEqual({ n: null, warn: s })
    else expect(r).toEqual({ n: want })
  })
test('box: blank is no value, not a refusal', () => {
  for (const kind of ['amount', 'balance'] as const) for (const s of ['', '  ']) expect(readMoney(s, 'box', kind)).toEqual({ n: null })
})

// A file reading is the box reading of the same text, or refused with a notice; never a third number. The only allowed
// difference: a decimal YAML reads (`812.347`) is refused in a file and is 812347 typed in a box (GOAL check 3).
for (const f of FIELDS)
  test(`${name(f)}: every table case reads in the file as in a box, or is refused`, () => {
    for (const [v] of [...CASES, ...BAL]) {
      const file = fromFile(f, v), box = readMoney(v.replace(/^"(.*)"$/, '$1').replace(/ #.*$/, ''), 'box', f.kind)
      if (file.n === null) expect(file.warn, v).toBeTruthy()
      else expect(file.n, v).toBe(box.n)
    }
  })

// Property part, no package: a seeded generator (mulberry32) over every digit length, every field, four written forms.
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const group = (n: number, sep: string) => (n < 0 ? '-' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)
function numbers(seed: number, kind: MoneyKind, count = 500): number[] {
  const r = mulberry32(seed), out: number[] = []
  for (let i = 0; i < count; i++) {
    const len = (i % 12) + 1 // every digit length 1 to 12
    let n = len === 1 ? Math.floor(r() * 10) : Math.floor(10 ** (len - 1) + r() * 9 * 10 ** (len - 1))
    if (kind === 'balance' && n && r() < 0.5) n = -n
    out.push(n)
  }
  return out
}
// Each written form is its own test over the same 500 seeded numbers (T-261): one test with all four forms parsed 2,000
// files, about 130 ms alone but over 5 s when the full suite starved its worker of CPU (evidence/T-261).
const FORMS: [string, (n: number) => [written: string, typed: string]][] = [
  ['plain', n => [String(n), String(n)]], ['dotted', n => [group(n, '.'), group(n, '.')]],
  ['spaced', n => [group(n, ' '), group(n, ' ')]], ['quoted-dotted', n => [`"${group(n, '.')}"`, group(n, '.')]],
]
FIELDS.forEach((f, i) => {
  const seeded = numbers(250 + i, f.kind)
  for (const [form, write] of FORMS)
    test(`${name(f)}: 500 seeded numbers, written ${form}, read the same from a file and a box`, () => {
      for (const n of seeded) {
        const [written, typed] = write(n)
        expect(readMoney(typed, 'box', f.kind), typed).toEqual({ n })
        const file = fromFile(f, written)
        // `1.234` is a decimal number to YAML (it prints back as written), so the file refuses it (GOAL check 3).
        if (/^-?\d+\.\d+$/.test(written) && String(Number(written)) === written) { expect(file.n, written).toBe(null); expect(file.warn, written).toBe(written) }
        else { expect(file.n, written).toBe(n === 0 ? 0 : n); expect(file.warn, written).toBeUndefined() }
      }
    })
})

test('CRLF file: dau_ky: 120.000 reads 120000', () => {
  expect(parseYear({ name: '2026', data: yearOf('dau_ky', '120.000', '\r\n').data, body: '' }).rows[2].dauKy).toBe(120_000)
})

test('flow map month and flow fund line read the same way', () => {
  const y = parseNote('---\nthang: {"03": {thu: 120.000, dau_ky: -5.000}}\n---\n')
  const r = parseYear({ name: '2026', data: y.data, body: '' }).rows[2]
  expect([r.thu, r.dauKy]).toEqual([120_000, -5_000])
  const f = parseFund({ rel: 'x', name: 'A', body: '', data: parseNote('---\nkhoan: [{ngay: "2026-01-01", chi: 5.000}]\n---\n').data })
  expect(f.entries[0].chi).toBe(5_000)
})

// Saves: a value the save did not change keeps its line byte for byte; a refused value in another month is never touched.
const RAW = ['---', 'nam: 2026', 'thang:', '  "02":', '    thu: 812.347', '    dau_ky: 1e3 # gõ tay', '  "03":', '    thu: 120.000 # dâng',
  '    chi: 5.000', '    dau_ky: -120.000', '    cuoi_ky: 600.000', '---', '## Tháng 3', 'cũ', ''].join('\n')

test('saving tháng 3 (new chi and note) keeps every other money line byte for byte', () => {
  const old = parseNote(RAW)
  const r = parseYear({ name: '2026', data: old.data, body: old.body }).rows[2]
  expect([r.thu, r.chi, r.dauKy, r.cuoiKy]).toEqual([120_000, 5_000, -120_000, 600_000])
  const next = setMonth(old.data, old.body, 3, 120_000, 7_000, 'mới', { dauKy: -120_000, cuoiKy: 600_000 })
  const text = serializeNote(old, next.data, next.body)
  for (const l of ['    thu: 812.347', '    dau_ky: 1e3 # gõ tay', '    thu: 120.000 # dâng', '    dau_ky: -120.000', '    cuoi_ky: 600.000', '    chi: 7000'])
    expect(text.split('\n')).toContain(l)
  expect(text).not.toContain('chi: 5.000')
})

test('saving tháng 3 with the same numbers and note writes the same bytes', () => {
  const old = parseNote(RAW)
  const next = setMonth(old.data, old.body, 3, 120_000, 5_000, 'cũ', { dauKy: -120_000, cuoiKy: 600_000 })
  expect(serializeNote(old, next.data, next.body)).toBe(RAW)
})

test('saving tháng 4 leaves the refused tháng 2 values and the dotted tháng 3 values as typed', () => {
  const old = parseNote(RAW)
  const next = setMonth(old.data, old.body, 4, 1_000, null, '', { dauKy: null, cuoiKy: null })
  const text = serializeNote(old, next.data, next.body)
  expect(text.startsWith(RAW.slice(0, RAW.indexOf('---\n## Tháng 3')))).toBe(true)
})

const FUND = ['---', 'ten: A', 'mo: "2026-01-01"', 'khoan:', '  - ngay: "2026-02-01"', '    thu: 500.000 # dâng', '  - ngay: "2026-02-02"', '    chi: 812.347',
  '  - ngay: "2026-02-03"', '    chi: 20.000', '---', ''].join('\n')

test('fund: add a line, remove a line; untouched lines (dotted and refused) keep their bytes; the balance uses 500.000 and 20.000', () => {
  const old = parseNote(FUND)
  const f = parseFund({ rel: 'x', name: 'A', data: old.data, body: old.body })
  expect(balance(f, [f])).toBe(480_000)
  expect(f.entries[1].warn).toBe('812.347')
  const added = serializeNote(old, addEntry(old.data, { ngay: '2026-03-01', thu: 1_000, chi: null, note: '' }), old.body)
  for (const l of ['    thu: 500.000 # dâng', '    chi: 812.347', '    chi: 20.000', '    thu: 1000']) expect(added.split('\n')).toContain(l)
  const removed = serializeNote(old, removeEntry(old.data, 2), old.body)
  expect(removed.split('\n')).toContain('    thu: 500.000 # dâng')
  expect(removed.split('\n')).toContain('    chi: 812.347')
  expect(removed).not.toContain('20.000')
})

test('Gộp quỹ remainder with dotted lines lands in the ledger as the same number', () => {
  const d = parseNote(FUND.replace('    chi: 812.347', '    chi: 1.000').replace('khoan:', 'dong: "2026-04-10"\nchuyen_vao: Quỹ Tự trị\nkhoan:')).data
  const f = parseFund({ rel: 'x', name: 'A', data: d, body: '' })
  const gop = mainMerges([f])
  expect(gop.get('2026-4')).toBe(479_000)
  const rows = parseYear({ name: '2026', data: yearOf('dau_ky', '120.000').data, body: '' }).rows
  expect(ledger(new Map([[2026, rows]]), gop).get(2026)![3].cuoiKy).toBe(120_000 + 479_000)
})

// PLAN Open question 13, the pastor's answer A (GOAL Clarifications 2026-12-06): a money value written as a YAML alias is
// refused like any unreadable number: notice, counts nowhere, the file keeps its text.
const ALIAS = ['---', 'x: &x 120.000', 'nam: 2026', 'thang:', '  "03":', '    thu: *x', '    chi: 5.000', '---', '## Tháng 3', ''].join('\n')
test('a money value written as an alias (thu: *x) is refused with a notice in a year file and a fund line', () => {
  const y = parseNote(ALIAS)
  expect(y.error).toBeUndefined()
  expect(parseYear({ name: '2026', data: y.data, body: '' }).rows[2]).toMatchObject({ thu: null, chi: 5_000, warn: '*x' })
  for (const f of FIELDS) expect(fromFile(f, '*x', 'x: &x 120.000\n'), name(f)).toEqual({ n: null, warn: '*x' })
  expect(readMoney('*x', 'box', 'amount')).toEqual({ n: null, warn: '*x' })
})
test('an alias in a money key: a save of another month keeps the alias and its anchor byte for byte', () => {
  const old = parseNote(ALIAS)
  const next = setMonth(old.data, old.body, 4, 1_000, null, '', { dauKy: null, cuoiKy: null })
  const text = serializeNote(old, next.data, next.body)
  for (const l of ['x: &x 120.000', '    thu: *x', '    chi: 5.000']) expect(text.split('\n')).toContain(l)
  expect(text.startsWith(ALIAS.slice(0, ALIAS.indexOf('---\n## Tháng 3')))).toBe(true)
})
test('an alias that points nowhere keeps the file broken', () => {
  expect(parseNote('---\nthang:\n  "03":\n    thu: *nowhere\n---\n').error).toBeTruthy()
})

// T-253 (answer A, every way an alias reaches a money value): a whole month, a fund line, a merge key (`<<: *a`, which this
// YAML reads as a plain key, so its money was dropped with no notice), a whole `thang` or `khoan`. Each is refused: notice
// (the alias as written), counts nowhere; money written in the file itself still counts; saves keep the bytes.
const YEARS: [string, string, { m: number; thu: number | null; chi: number | null; warn: string }][] = [
  ['month alias, anchor outside thang', 'a: &a {thu: 5.000}\nthang:\n  "02": *a\n', { m: 2, thu: null, chi: null, warn: '*a' }],
  ['month alias, anchor a number', 'a: &a {thu: 5000}\nthang:\n  "02": *a\n', { m: 2, thu: null, chi: null, warn: '*a' }],
  ['month alias, anchor another month', 'thang:\n  "01": &a {thu: 5.000}\n  "02": *a\n', { m: 2, thu: null, chi: null, warn: '*a' }],
  ['merge key', 'a: &a {thu: 5.000}\nthang:\n  "02":\n    <<: *a\n    chi: 1.000\n', { m: 2, thu: null, chi: 1_000, warn: '*a' }],
  ['merge key list', 'a: &a {thu: 5.000}\nb: &b {chi: 7.000}\nthang:\n  "02":\n    <<: [*a, *b]\n', { m: 2, thu: null, chi: null, warn: '*a, *b' }],
  // T-256 (T-255 Reviewer finding 2): a merge key in two steps, and a merge key to a list of maps.
  ['merge key in two steps', 'a: &a {thu: 5.000}\nb: &b {<<: *a}\nthang:\n  "02":\n    <<: *b\n', { m: 2, thu: null, chi: null, warn: '*b' }],
  ['merge key to a list of maps', 'l: &l [{thu: 5.000}, {chi: 7.000}]\nthang:\n  "02":\n    <<: *l\n', { m: 2, thu: null, chi: null, warn: '*l, *l' }],
  ['merge key, money also written', 'a: &a {thu: 5.000}\nthang:\n  "02":\n    <<: *a\n    thu: 2.000\n', { m: 2, thu: 2_000, chi: null, warn: '' }],
]
for (const [what, yaml, want] of YEARS) {
  const raw = `---\nnam: 2026\n${yaml}---\n## Tháng 2\n`
  test(`year file, ${what}: refused with a notice, counts nowhere; a save of another month keeps the bytes`, () => {
    const n = parseNote(raw)
    expect(n.error).toBeUndefined()
    const row = parseYear({ name: '2026', data: n.data, body: '' }).rows[want.m - 1]
    expect(row).toMatchObject({ thu: want.thu, chi: want.chi })
    expect(row.warn ?? '').toBe(want.warn)
    if (yaml.includes('"01": &a')) expect(parseYear({ name: '2026', data: n.data, body: '' }).rows[0].thu).toBe(5_000)
    const next = setMonth(n.data, n.body, 4, 1_000, null, '', { dauKy: null, cuoiKy: null })
    const text = serializeNote(n, next.data, next.body)
    expect(text.startsWith(raw.slice(0, raw.indexOf('---\n## ')))).toBe(true)
    expect(text).not.toMatch(/\*[abl]["']/) // the alias text read for the notice is never written back
  })
}
const FUNDS: [string, string, { thu: number | null; chi: number | null; warn: string }][] = [
  ['line alias', 'l: &l {thu: 5.000}\nkhoan:\n  - *l\n', { thu: null, chi: null, warn: '*l' }],
  ['merge key', 'l: &l {thu: 5.000}\nkhoan:\n  - <<: *l\n    chi: 1.000\n', { thu: null, chi: 1_000, warn: '*l' }],
  // T-256 (T-255 Reviewer finding 2): the same two ways in a fund line.
  ['merge key in two steps', 'a: &a {thu: 5.000}\nl: &l {<<: *a}\nkhoan:\n  - <<: *l\n    chi: 1.000\n', { thu: null, chi: 1_000, warn: '*l' }],
  ['merge key to a list of maps', 'm: &l [{thu: 5.000}]\nkhoan:\n  - <<: *l\n    chi: 1.000\n', { thu: null, chi: 1_000, warn: '*l' }],
]
for (const [what, yaml, want] of FUNDS) {
  const raw = `---\nten: A\nmo: "2026-01-01"\n${yaml}---\n`
  test(`fund line, ${what}: refused with a notice, counts nowhere; adding a line keeps the bytes`, () => {
    const n = parseNote(raw)
    expect(n.error).toBeUndefined()
    const f = parseFund({ rel: 'Tài chính/Quỹ/A.md', name: 'A', body: '', data: n.data })
    expect(f.entries[0]).toMatchObject({ thu: want.thu, chi: want.chi, warn: want.warn })
    expect(balance(f, [f])).toBe(0 - (want.chi ?? 0))
    const text = serializeNote(n, addEntry(n.data, { ngay: '2026-03-01', thu: 9_000, chi: null, note: '' }), n.body)
    expect(text.startsWith(raw.slice(0, raw.indexOf('---\n', 4)))).toBe(true)
    expect(text).not.toMatch(/\*l["']/)
  })
}
test('a whole thang or khoan written as an alias is refused: the file shows its notice and counts nowhere', () => {
  const y = parseNote('---\nt: &t {"02": {thu: 5.000}}\nnam: 2026\nthang: *t\n---\n')
  const yr = parseYear({ name: '2026', data: y.data, body: '' })
  expect(yr.bad).toBe(true)
  expect(yr.rows.every(r => r.thu === null)).toBe(true)
  const f = parseNote('---\nk: &k [{thu: 5.000}]\nten: A\nkhoan: *k\n---\n')
  const fund = parseFund({ rel: 'Tài chính/Quỹ/A.md', name: 'A', body: '', data: f.data })
  expect(fund.bad).toBe(true)
  expect(balance(fund, [fund])).toBe(0)
})

test('another note kind with a top-level khoan list: a save of another key keeps the khoan lines byte for byte', () => {
  const raw = '---\nten: Người A\nkhoan:\n  - thu: 1.50\n    chi: 007\nghi: a\n---\nthân\n'
  const old = parseNote(raw)
  const text = serializeNote(old, { ...old.data, ghi: 'b' }, old.body)
  expect(text).toBe(raw.replace('ghi: a', 'ghi: b'))
})
