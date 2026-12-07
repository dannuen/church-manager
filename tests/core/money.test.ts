// T-204: money rules (plan 7 Task 1, docs/plans/plan-7.md decision 2). Fake data only.
import { readMoney, formatDong, parseYear, averages, totals, setMonth, newYear, reportMarkdown, moneyShow, ledger, yearEnds, chainYears, type MonthRow } from '../../src/core/money'
import type { NoteRec } from '../../src/core/records'

const rec = (data: Record<string, unknown>, body = '', name = '2026'): NoteRec => ({ rel: `Tài chính/${name}.md`, name, data, body, mtimeMs: 0 })
const rows = (vals: Record<number, [number | null, number | null, string?]>): MonthRow[] =>
  Array.from({ length: 12 }, (_, i) => ({ month: i + 1, thu: vals[i + 1]?.[0] ?? null, chi: vals[i + 1]?.[1] ?? null, note: vals[i + 1]?.[2] ?? '' }))

const parseDong = (s: string) => readMoney(s, 'box', 'amount').n
const parseSigned = (s: string) => readMoney(s, 'box', 'balance').n

test('readMoney box amount: whole dong with dots, spaces or no-break spaces; everything else is null', () => {
  expect(parseDong('52400000')).toBe(52400000)
  expect(parseDong('52.400.000')).toBe(52400000)
  expect(parseDong(' 52 400 000 ')).toBe(52400000)
  expect(parseDong('52 400 000')).toBe(52400000)
  expect(parseDong('0')).toBe(0)
  expect(parseDong('999.999.999.999')).toBe(999999999999)
  for (const bad of ['52,4tr', '-5', '+5', '1.5', '52.4', '52.4000.000', '52,400,000', '52.400.000 đ', '', '  ', 'abc', '1234567890123', '1.000.000.000.000', '52.400 000'])
    expect(parseDong(bad), bad).toBeNull()
})

test('formatDong: dots every 3 digits and đ; a negative balance keeps its sign', () => {
  expect(formatDong(52400000)).toBe('52.400.000 đ')
  expect(formatDong(0)).toBe('0 đ')
  expect(formatDong(999)).toBe('999 đ')
  expect(formatDong(-1200000)).toBe('-1.200.000 đ')
})

test('parseYear: numbers, dotted text, floats warned and not counted; 12 rows', () => {
  const y = parseYear(rec({ nam: 2026, thang: { '01': { thu: 52400000, chi: 41200000 }, '02': { thu: '52.400.000' }, '03': { thu: 52400000.5, chi: -5 } } }))
  expect(y.year).toBe(2026)
  expect(y.bad).toBe(false)
  expect(y.rows).toHaveLength(12)
  expect(y.rows[0]).toEqual({ month: 1, thu: 52400000, chi: 41200000, note: '' })
  expect(y.rows[1]).toEqual({ month: 2, thu: 52400000, chi: null, note: '' })
  expect(y.rows[2].thu).toBeNull()
  expect(y.rows[2].chi).toBeNull()
  expect(y.rows[2].warn).toBe('52400000.5, -5')
  expect(y.rows[3]).toEqual({ month: 4, thu: null, chi: null, note: '' })
  expect(totals(y.rows)).toEqual({ thu: 104800000, chi: 41200000, balance: 63600000 })
})

test('parseYear: keys 1 and "01" are both month 1; a bad thang or a broken file is bad', () => {
  expect(parseYear(rec({ thang: { 1: { thu: 5 } } })).rows[0].thu).toBe(5)
  expect(parseYear(rec({ thang: { '1': { thu: 5 } } })).rows[0].thu).toBe(5)
  expect(parseYear(rec({ thang: { '01': { thu: 5 }, '13': { thu: 9 } } })).rows.map(r => r.thu).filter(v => v !== null)).toEqual([5])
  expect(parseYear(rec({ thang: [1, 2] })).bad).toBe(true)
  expect(parseYear({ ...rec({}), error: 'broken' }).bad).toBe(true)
  expect(parseYear(rec({})).bad).toBe(false)
})

test('parseYear: notes are the text under each ## Tháng N heading, ### stays inside', () => {
  const body = 'Mở đầu\n\n## Tháng 1\nĐầu năm.\n\n##  Tháng 02 \n\n### Chi tiết\n- [[Ban Âm nhạc]]\n\n## Tháng 3\n\n# Khác\nngoài\n'
  const y = parseYear(rec({ thang: {} }, body))
  expect(y.rows[0].note).toBe('Đầu năm.')
  expect(y.rows[1].note).toBe('### Chi tiết\n- [[Ban Âm nhạc]]')
  expect(y.rows[2].note).toBe('')
})

test('averages: over months with a value only; 0 counts; null when none', () => {
  expect(averages(rows({ 1: [50000000, null], 2: [60000000, null] }))).toEqual({ thu: 55000000, chi: null })
  expect(averages(rows({ 1: [0, 3], 2: [5, 4] }))).toEqual({ thu: 3, chi: 4 }) // 2.5 rounds to 3, 3.5 to 4
})

test('newYear: nam, empty thang, 12 empty headings', () => {
  const y = newYear(2027)
  expect(y.data).toEqual({ nam: 2027, thang: {} })
  expect(y.body).toBe(Array.from({ length: 12 }, (_, i) => `## Tháng ${i + 1}\n`).join('\n'))
  expect(parseYear(rec(y.data, y.body, '2027')).rows.every(r => r.thu === null && r.note === '')).toBe(true)
})

const BODY = '## Tháng 1\nMột.\n\n## Tháng 2\n### Chi tiết\n- [[Ban Âm nhạc]]\n\n## Tháng 3\ncũ\n\n## Tháng 4\n'

test('setMonth: only month 3 changes; every byte outside its section stays', () => {
  const data = { nam: 2026, thang: { '02': { thu: 1, ghi: 'x' }, '03': { thu: 5, chi: 6 } } }
  const out = setMonth(data, BODY, 3, 7, null, 'mới\n- dòng 2')
  expect(out.data).toEqual({ nam: 2026, thang: { '02': { thu: 1, ghi: 'x' }, '03': { thu: 7 } } })
  expect(data.thang['03']).toEqual({ thu: 5, chi: 6 }) // input not changed
  expect(out.body).toBe('## Tháng 1\nMột.\n\n## Tháng 2\n### Chi tiết\n- [[Ban Âm nhạc]]\n\n## Tháng 3\nmới\n- dòng 2\n\n## Tháng 4\n')
})

test('setMonth: a new month is added as "MM" at the end; both empty removes the entry; the existing key spelling stays', () => {
  const a = setMonth({ thang: { '01': { thu: 1 } } }, BODY, 5, 10, 20, '')
  expect(Object.keys(a.data.thang as object)).toEqual(['01', '05'])
  expect((a.data.thang as any)['05']).toEqual({ thu: 10, chi: 20 })
  const b = setMonth({ thang: { '05': { thu: 1 } } }, BODY, 5, null, null, '')
  expect(b.data).toEqual({ thang: {} })
  const c = setMonth({ thang: { '1': { thu: 1 } } }, BODY, 1, 2, null, 'Một.')
  expect(c.data).toEqual({ thang: { '1': { thu: 2 } } })
  const d = setMonth({ nam: 2026 }, BODY, 1, 2, null, 'Một.')
  expect(d.data).toEqual({ nam: 2026, thang: { '01': { thu: 2 } } })
})

test('setMonth: an unchanged note leaves the body untouched (also with CRLF and extra spaces in the heading)', () => {
  const body = '##  Tháng 02 \r\n\r\nghi\r\n\r\n\r\n## Tháng 3\r\n'
  expect(setMonth({}, body, 2, 1, null, 'ghi').body).toBe(body)
  expect(setMonth({}, body, 2, 1, null, 'ghi\n').body).toBe(body)
})

test('setMonth: a CRLF body stays CRLF and other sections keep every byte', () => {
  const body = BODY.replace(/\n/g, '\r\n')
  const out = setMonth({}, body, 1, null, null, 'a\nb')
  expect(out.body).toBe('## Tháng 1\r\na\r\nb\r\n\r\n## Tháng 2\r\n### Chi tiết\r\n- [[Ban Âm nhạc]]\r\n\r\n## Tháng 3\r\ncũ\r\n\r\n## Tháng 4\r\n')
})

test('setMonth: the last section and a heading with no line ending', () => {
  expect(setMonth({}, '## Tháng 12', 12, null, null, 'cuối').body).toBe('## Tháng 12\ncuối\n')
  expect(setMonth({}, BODY, 4, null, null, 'bốn').body).toBe(BODY + 'bốn\n')
})

test('setMonth: a missing heading goes in month order, else at the end', () => {
  const body = 'Đầu\n\n## Tháng 1\n\n## Tháng 4\n'
  expect(setMonth({}, body, 2, null, null, 'hai').body).toBe('Đầu\n\n## Tháng 1\n\n## Tháng 2\nhai\n\n## Tháng 4\n')
  expect(setMonth({}, body, 6, null, null, 'sáu').body).toBe('Đầu\n\n## Tháng 1\n\n## Tháng 4\n\n## Tháng 6\nsáu\n')
  expect(setMonth({}, '', 6, null, null, 'sáu').body).toBe('## Tháng 6\nsáu\n')
  expect(setMonth({}, 'x', 6, null, null, 'sáu').body).toBe('x\n\n## Tháng 6\nsáu\n')
})

test('setMonth: a note line starting # or ## is refused (MONEY_NOTE); ### is fine; a bad thang is refused (MONEY_SHAPE)', () => {
  expect(() => setMonth({}, BODY, 1, null, null, 'a\n## b')).toThrow('MONEY_NOTE')
  expect(() => setMonth({}, BODY, 1, null, null, '# b')).toThrow('MONEY_NOTE')
  expect(setMonth({}, BODY, 1, null, null, '### b').body).toContain('## Tháng 1\n### b\n\n## Tháng 2')
  expect(() => setMonth({ thang: [1] }, BODY, 1, 1, null, '')).toThrow('MONEY_SHAPE')
})

test('setMonth then parseYear reads back what was typed', () => {
  const y = newYear(2026)
  const out = setMonth(y.data, y.body, 7, 52400000, 41200000, '### Chi tiết\n- [[Ban Âm nhạc]]')
  const r = parseYear(rec(out.data, out.body)).rows[6]
  expect(r).toEqual({ month: 7, thu: 52400000, chi: 41200000, note: '### Chi tiết\n- [[Ban Âm nhạc]]' })
})

test('reportMarkdown: headings, table, notes; no comparison without last year', () => {
  const r = rows({ 1: [50000000, 40000000, 'Đầu năm.'], 2: [60000000, 65000000], 3: [null, 1000000, '### Chi tiết\n- [[Ban Âm nhạc]]'] })
  const text = reportMarkdown(2026, r, null)
  expect(text).toBe(reportMarkdown(2026, r, null))
  expect(text).toContain('# Báo cáo tài chính 2026\n')
  expect(text).toContain('## Tổng kết\n\n- Tổng thu: 110.000.000 đ\n- Tổng chi: 106.000.000 đ\n- Còn lại: 4.000.000 đ\n')
  expect(text).toContain('| Tháng | Thu | Chi | Còn lại |')
  expect(text).toContain('| Tháng 2 | 60.000.000 đ | 65.000.000 đ | -5.000.000 đ |')
  expect(text).toContain('| Tháng 3 |  | 1.000.000 đ | -1.000.000 đ |')
  expect(text).toContain('| Tháng 4 |  |  |  |')
  expect(text).toContain('## Ghi chú các tháng\n\n### Tháng 1\n\nĐầu năm.\n\n### Tháng 3\n\n### Chi tiết\n- [[Ban Âm nhạc]]\n')
  expect(text).not.toContain('So với năm')
  expect(reportMarkdown(2026, r, rows({}))).not.toContain('So với năm') // last year with no value
  expect(text.trimEnd().endsWith('Xem biểu đồ trong ứng dụng Church Manager.')).toBe(true)
})

test('reportMarkdown: comparison with last year, signed difference and %; — when last year is 0', () => {
  const now = rows({ 1: [60000000, 30000000], 2: [60000000, 30000000] })
  const last = rows({ 1: [100000000, null] })
  const text = reportMarkdown(2026, now, last)
  expect(text).toContain('## So với năm 2025\n')
  expect(text).toContain('| | 2025 | 2026 | Chênh lệch | % |')
  expect(text).toContain('| Tổng thu | 100.000.000 đ | 120.000.000 đ | +20.000.000 đ | +20% |')
  expect(text).toContain('| Tổng chi | 0 đ | 60.000.000 đ | +60.000.000 đ | — |')
  expect(text).toContain('| Còn lại | 100.000.000 đ | 60.000.000 đ | -40.000.000 đ | -40% |')
  expect(text).toContain('Năm 2026 có số liệu 2 tháng, năm 2025 có 1 tháng.')
})

test('moneyShow: anything but false is on', () => {
  expect(moneyShow(undefined)).toEqual({ thu: true, chi: true, avgThu: true, avgChi: true })
  expect(moneyShow({ show: { thu: false, chi: 'x', avgChi: false } })).toEqual({ thu: false, chi: true, avgThu: true, avgChi: false })
  expect(moneyShow({ show: 5 })).toEqual({ thu: true, chi: true, avgThu: true, avgChi: true })
})

// T-210 (T-209 finding 1): a year file read from its YAML text. A plain `500.000` must not count as 500.
import { parseNote, serializeNote } from '../../src/core/note'
const yearFile = (thu: string) => `---\nnam: 2026\nthang:\n  '01':\n    thu: ${thu}\n  '02':\n    thu: 5\n---\n## Tháng 1\n`
const readText = (raw: string) => { const n = parseNote(raw); return parseYear({ name: '2026', data: n.data, body: n.body, error: n.error }).rows[0] }

test('a hand-typed number in the file is read by its written text, never as another amount', () => {
  // The written text read like a typed box (readMoney): dots are thousands.
  for (const [thu, n] of [['500.000', 500000], ['52.000', 52000], ['1.000', 1000], ['52400000', 52400000], ['052400000', 52400000], ['52.400.000', 52400000]] as const)
    { const r = readText(yearFile(thu)); expect(r.thu, thu).toBe(n); expect(r.warn, thu).toBeUndefined() }
  // Anything readMoney refuses is warned as written and not counted.
  for (const thu of ['52400000.0', '52400000.00', '52400000.0000000001', '52400000.5', '1.5', '52.4', '0.0', '-0', '5.24e7', '1e3', '0x10', '+5', '.5'])
    expect(readText(yearFile(thu)), thu).toMatchObject({ thu: null, warn: thu })
  // Flow style too.
  const flow = readText(`---\nthang:\n  '01': {thu: 52400000.0, chi: 52.000}\n---\n`)
  expect(flow).toMatchObject({ thu: null, chi: 52000, warn: '52400000.0' })
})

test('saving another month leaves the written decimals byte for byte (LF and CRLF)', () => {
  for (const eol of ['\n', '\r\n']) {
    const raw = `---\nnam: 2026\nthang:\n  '01': {thu: 52400000.0, chi: 52.000}\n  '02':\n    thu: 500.000\n    chi: 1.50\n  '03':\n    thu: 5\n---\n## Tháng 3\ncũ\n`.replace(/\n/g, eol)
    const n = parseNote(raw)
    const s = setMonth(n.data, n.body, 3, 7, null, 'mới')
    expect(serializeNote(n, s.data, s.body)).toBe(raw.replace(`thu: 5${eol}`, `thu: 7${eol}`).replace(`cũ${eol}`, `mới${eol}`))
  }
})

test('other notes still read numbers as YAML does (only thang thu/chi keep their text)', () => {
  expect(parseNote('---\ntuoi_tu: 12.0\nnam: 1.000\nthang: 3\n---\n').data).toEqual({ tuoi_tu: 12, nam: 1, thang: 3 })
  expect(parseNote('---\nx:\n  thang:\n    \'01\': {thu: 1.000}\n---\n').data).toEqual({ x: { thang: { '01': { thu: 1 } } } })
})

// T-205 (T-211 finding 3): saving a month whose number did not change keeps its line, comment and spelling byte for byte.
test('saving only the note keeps an unchanged number line as written, with its comment', () => {
  for (const v of ['500.000', '5', '"500.000"', '52 400 000']) {
    const raw = `---\nthang:\n  '02':\n    thu: ${v}   # c\n    chi: 7 # d\n---\n## Tháng 2\ncũ\n`
    const n = parseNote(raw)
    const r = parseYear({ name: '2026', data: n.data, body: n.body }).rows[1]
    const s = setMonth(n.data, n.body, 2, r.thu, r.chi, 'mới')
    expect(serializeNote(n, s.data, s.body), v).toBe(raw.replace('cũ\n', 'mới\n'))
  }
})

// T-214 (T-212 finding 2): a month written by hand as a bare value shows empty boxes with a warning; a note-only Lưu
// calls setMonth(…, null, null, note). It must refuse, not delete the number.
test('setMonth refuses (MONEY_SHAPE) a month written as a bare value instead of deleting it', () => {
  const raw = "---\nnam: 2026\nthang:\n  '01': 500000\n---\n## Tháng 1\n"
  const n = parseNote(raw)
  const row = parseYear({ name: '2026', data: n.data, body: n.body }).rows[0]
  expect(row).toMatchObject({ thu: null, chi: null, warn: '500000' })
  expect(() => setMonth(n.data, n.body, 1, row.thu, row.chi, 'Chỉ sửa ghi chú')).toThrow('MONEY_SHAPE')
  expect(() => setMonth(n.data, n.body, 1, 1000, null, '')).toThrow('MONEY_SHAPE')
  // An empty month key (`'02':` with nothing) is no value and still saves.
  const m = parseNote("---\nnam: 2026\nthang:\n  '02':\n---\n## Tháng 2\n")
  expect(setMonth(m.data, m.body, 2, 1000, null, '').data.thang).toEqual({ '02': { thu: 1000 } })
})

// Đầu kỳ / cuối kỳ (plan: tiền đầu kỳ + quỹ). Fake data only.
const typed = (r: MonthRow[], m: number, dauKy?: number, cuoiKy?: number) => { if (dauKy !== undefined) r[m - 1].dauKy = dauKy; if (cuoiKy !== undefined) r[m - 1].cuoiKy = cuoiKy; return r }

test('ledger: carries month to month and tháng 12 to tháng 1 of the next year', () => {
  const y25 = typed(rows({ 12: [1000, 400] }), 1, 5000)
  const y26 = rows({ 1: [2000, 500], 2: [0, 300] })
  const l = ledger(new Map([[2025, y25], [2026, y26]]))
  expect(l.get(2025)![0].dauKy).toBe(5000)
  expect(l.get(2025)![11].cuoiKy).toBe(5600)
  expect(l.get(2026)![0]).toMatchObject({ dauKy: 5600, calcDauKy: 5600, cuoiKy: 7100, issues: [] })
  expect(l.get(2026)![1].cuoiKy).toBe(6800)
  expect(yearEnds(y26, l.get(2026))).toEqual({ dauKy: 5600, cuoiKy: 6800 })
})

test('ledger: no year before starts at 0 with a notice; a typed đầu kỳ clears it; a gap breaks the chain', () => {
  const l = ledger(new Map([[2026, rows({ 1: [100, 0] })]]))
  expect(l.get(2026)![0].dauKy).toBe(0)
  expect(l.get(2026)![0].issues[0]).toContain('Chưa có tiền đầu kỳ tháng 1/2026')
  expect(ledger(new Map([[2026, typed(rows({}), 1, 900)]])).get(2026)![0].issues).toEqual([])
  const gap = ledger(new Map([[2024, rows({ 1: [100, 0] })], [2026, rows({})]]))
  expect(gap.get(2026)![0].calcDauKy).toBeNull()
})

test('ledger: a typed number wins, carries on, and a mismatch names the spot and the gap', () => {
  const r = typed(typed(rows({ 1: [1000, 0], 2: [1200000, 300000], 3: [10, 0] }), 1, 4800000), 2, 5000000, 6000000)
  const l = ledger(new Map([[2026, r]])).get(2026)!
  // month 1 cuối kỳ = 4.801.000
  expect(l[1].issues[0]).toBe('Đầu kỳ tháng 2 là 5.000.000 đ nhưng cuối kỳ tháng 1 là 4.801.000 đ, lệch +199.000 đ.')
  expect(l[1].issues[1]).toBe('Cuối kỳ tháng 2 gõ 6.000.000 đ, tính ra 5.900.000 đ (5.000.000 đ + 1.200.000 đ − 300.000 đ), lệch +100.000 đ.')
  expect(l[2].dauKy).toBe(6000000) // the typed cuối kỳ carries
  const jan = ledger(new Map([[2025, typed(rows({}), 1, 10)], [2026, typed(rows({}), 1, 7)]])).get(2026)!
  expect(jan[0].issues[0]).toBe('Đầu kỳ tháng 1 là 7 đ nhưng cuối kỳ tháng 12/2025 là 10 đ, lệch -3 đ.')
})

test('ledger: funds merged in count in cuối kỳ and show in the sum', () => {
  const r = typed(rows({ 3: [100, 0] }), 1, 0)
  r[2].cuoiKy = 0
  const l = ledger(new Map([[2026, r]]), new Map([['2026-3', -40]])).get(2026)!
  expect(l[2]).toMatchObject({ gop: -40, calcCuoiKy: 60 })
  expect(l[2].issues[0]).toContain('(0 đ + 100 đ − 0 đ − gộp quỹ 40 đ)')
})

test('parseYear and setMonth: dau_ky / cuoi_ky read (negative allowed) and written; no bal leaves them', () => {
  const y = parseYear(rec({ thang: { '01': { dau_ky: -1200, cuoi_ky: '5.000' } } }))
  expect(y.rows[0]).toMatchObject({ dauKy: -1200, cuoiKy: 5000 })
  expect(parseSigned('-1.200')).toBe(-1200)
  const s = setMonth({ thang: { '01': { thu: 1, dau_ky: 5 } } }, '## Tháng 1\n', 1, 1, null, '')
  expect((s.data.thang as Record<string, unknown>)['01']).toEqual({ thu: 1, dau_ky: 5 })
  const t = setMonth(s.data, s.body, 1, 1, null, '', { dauKy: null, cuoiKy: -7 })
  expect((t.data.thang as Record<string, unknown>)['01']).toEqual({ thu: 1, cuoi_ky: -7 })
})

// T-228: one rule for which years the chain walks, on the page, the report and the tile (PLAN Open questions 7 and 9).
const yr = (name: string, data: Record<string, unknown>, error?: string) => ({ name, data, body: '', error })

test('chainYears: a merge dated in a year with no file counts as 12 empty months, so the chain runs through it', () => {
  const files = new Map([[2026, yr('2026', { thang: { '12': { thu: 1000 } } })], [2028, yr('2028', { thang: { '01': { thu: 5 } } })]])
  const gop = new Map([['2027-2', 900]])
  const years = chainYears(files, gop)
  expect([...years.keys()].sort()).toEqual([2026, 2027, 2028])
  expect(years.get(2027)!.every(r => r.thu === null && r.chi === null)).toBe(true)
  const l = ledger(years, gop)
  expect(l.get(2027)![1].cuoiKy).toBe(1900)
  expect(l.get(2028)![0]).toMatchObject({ dauKy: 1900, calcDauKy: 1900, issues: [] })
  // A merge dated before the first year file is no longer lost either.
  const early = ledger(chainYears(new Map([[2026, yr('2026', {})]]), new Map([['2025-6', 300]])), new Map([['2025-6', 300]]))
  expect(early.get(2026)![0].dauKy).toBe(300)
})

test('chainYears: only whole-number years join the chain (T-234), so a key with an unreadable year cannot break a new year', () => {
  const files = new Map([[2026, yr('2026', { thang: { '12': { thu: 1000 } } })]])
  const gop = new Map([['NaN-NaN', 900], ['2026-12', 0]])
  const years = chainYears(files, gop, 2027)
  expect([...years.keys()].sort()).toEqual([2026, 2027])
  expect(ledger(years, gop).get(2027)![0]).toMatchObject({ dauKy: 1000, issues: [] })
})

test('chainYears: a broken year file is left out, so the next tháng 1 shows the "Chưa có tiền đầu kỳ" sentence; the shown year is always in', () => {
  const files = new Map([
    [2025, yr('2025', { thang: { '01': { dau_ky: 100 } } })],
    [2026, yr('2026', {}, 'broken')],
    [2027, yr('2027', { thang: 'hỏng' })],
    [2028, yr('2028', { thang: { '01': { thu: 1 } } })],
  ])
  const years = chainYears(files, new Map())
  expect([...years.keys()].sort()).toEqual([2025, 2028])
  expect(ledger(years).get(2028)![0].issues[0]).toContain('Chưa có tiền đầu kỳ tháng 1/2028')
  // A merge in a broken year does not bring the broken year back.
  expect([...chainYears(files, new Map([['2026-3', 50]])).keys()]).toEqual([2025, 2028])
  // The year on screen is in even with no file (or a broken one), as 12 rows with no numbers.
  expect([...chainYears(files, new Map(), 2030).keys()].sort()).toEqual([2025, 2028, 2030])
  expect(chainYears(files, new Map(), 2026).get(2026)!.every(r => r.thu === null)).toBe(true)
})

// T-246 (T-245 finding 1): one rule for every hand-typed money value in a file. `dau_ky`/`cuoi_ky` typed with thousands dots
// read by their written text like thu/chi, never as YAML's 120.
test('a hand-typed dau_ky or cuoi_ky with thousands dots reads as typed, never 1000 times smaller', () => {
  const n = parseNote(`---\nthang:\n  '01':\n    dau_ky: 120.000\n    cuoi_ky: -600.000\n  '02':\n    cuoi_ky: 1.500\n  '03':\n    dau_ky: 812.347\n---\n`)
  const rows = parseYear({ name: '2026', data: n.data, body: n.body }).rows
  expect(rows[0]).toMatchObject({ dauKy: 120000, cuoiKy: -600000 })
  expect(rows[0].warn).toBeUndefined()
  expect(rows[1].cuoiKy).toBe(1500)
  expect(rows[2].dauKy).toBeUndefined(); expect(rows[2].warn).toBe('812.347') // a decimal stays refused with the notice
})

test('reportMarkdown names every amount it left out; a clean year has no such part', () => {
  const r = rows({ 1: [100, 50] }); r[2] = { ...r[2], warn: '812.347' }
  const last = rows({ 1: [100, 50] }); last[4] = { ...last[4], warn: 'abc\nd' }
  const fund = { ten: 'Xây dựng', thu: 0, chi: 0, left: 0, state: 'Đang mở', unread: ['ngày 2026-02-01: 5,5'] }
  const text = reportMarkdown(2026, r, last, { bal: ledger(new Map([[2026, r]])).get(2026)!, funds: [fund] })
  expect(text).toContain('## Số chưa được tính\n')
  expect(text).toContain('\n- Tháng 3/2026: 812.347\n- Tháng 5/2025: abc d\n- Quỹ Xây dựng, ngày 2026-02-01: 5,5\n')
  expect(reportMarkdown(2026, rows({ 1: [100, 50] }), null)).not.toContain('Số chưa được tính')
})
