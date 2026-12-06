// Quỹ (plan: tiền đầu kỳ + quỹ). Fake data only.
import { parseFund, balance, mergesInto, mainMerges, addEntry, removeEntry, mergeFund, newFund, fundLines, fundProblem, MAIN, type Fund } from '../../src/core/funds'

const fund = (ten: string, data: Record<string, unknown>): Fund => parseFund({ rel: `Tài chính/Quỹ/${ten}.md`, name: ten, data: { ten, ...data }, body: '' })

test('parseFund and balance: own lines; a bad value is warned and not counted', () => {
  const f = fund('GS', { khoan: [{ ngay: '2026-11-10', thu: 2000, ghi_chu: 'Dâng' }, { ngay: '2026-12-01', chi: 500 }, { ngay: '2026-12-02', thu: 1.5 }] })
  expect(f.entries[0]).toEqual({ ngay: '2026-11-10', thu: 2000, chi: null, note: 'Dâng' })
  expect(f.entries[2].warn).toBe('1.5')
  expect(balance(f, [f])).toBe(1500)
  expect(parseFund({ rel: 'x', name: 'x', data: { khoan: 'no' }, body: '' }).bad).toBe(true)
})

test('merges: into Quỹ Tự trị by month, into another fund, a negative remainder subtracts, a hand-made loop stops', () => {
  const a = fund('A', { khoan: [{ ngay: '2026-01-01', thu: 300 }], dong: '2026-12-20', chuyen_vao: 'B' })
  const b = fund('B', { khoan: [{ ngay: '2026-01-01', thu: 100 }], dong: '2026-12-31', chuyen_vao: MAIN })
  const c = fund('C', { khoan: [{ ngay: '2026-03-01', chi: 50 }], dong: '2026-03-05', chuyen_vao: MAIN })
  const all = [a, b, c]
  expect(balance(b, all)).toBe(400)
  expect(mergesInto(MAIN, all).map(m => [m.from, m.so])).toEqual([['C', -50], ['B', 400]])
  expect(mainMerges(all)).toEqual(new Map([['2026-3', -50], ['2026-12', 400]]))
  // T-234: a hand-typed merge day the app cannot read stays out of every balance.
  // T-229 (T-235 optional 1): any day not written YYYY-MM-DD is unreadable, e.g. 01.02.2027 (was year 1) and 0x1F-02-01 (was year 31).
  const bad = ['01-02-2027', '1/2/2027', 'sớm', '2027-13-01', '01.02.2027', '0x1F-02-01', '2027/02/01', ' 2027-02-01x'].map((dong, i) => fund(`B${i}`, { mo: '2026-01-01', khoan: [{ ngay: '2026-01-02', thu: 7 }], dong, chuyen_vao: 'tu-tri' }))
  expect(mainMerges(bad)).toEqual(new Map())
  expect(bad.map(f => fundProblem(f, bad))).toEqual(bad.map(() => 'FUND_MERGE_DAY'))
  const x = fund('X', { dong: '2026-01-01', chuyen_vao: 'Y' }), y = fund('Y', { khoan: [{ ngay: '2026-01-01', thu: 1 }], dong: '2026-01-01', chuyen_vao: 'X' })
  expect(() => balance(x, [x, y])).not.toThrow()
})

test('addEntry / removeEntry / mergeFund: writes and refusals', () => {
  let d = newFund('GS', '2026-11-01').data
  d = addEntry(d, { ngay: '2026-11-02', thu: 100, chi: null, note: ' Dâng ' })
  expect(d.khoan).toEqual([{ ngay: '2026-11-02', thu: 100, ghi_chu: 'Dâng' }])
  expect(removeEntry(d, 0).khoan).toEqual([])
  const f = parseFund({ rel: 'r', name: 'GS', data: d, body: '' }), other = fund('LCT', {})
  expect(() => mergeFund(d, f, [f, other], '2026-12-31', null)).toThrow('FUND_LEFT')
  expect(() => mergeFund(d, f, [f, other], '2026-12-31', 'GS')).toThrow('FUND_TARGET')
  expect(() => mergeFund(d, f, [f, other], '2026-12-31', 'Nope')).toThrow('FUND_TARGET')
  const m = mergeFund(d, f, [f, other], '2026-12-31', 'LCT')
  expect(m).toMatchObject({ dong: '2026-12-31', chuyen_vao: 'LCT' })
  expect(() => addEntry(m, { ngay: '2026-12-31', thu: 1, chi: null, note: '' })).toThrow('FUND_CLOSED')
})

// T-229: PLAN Open questions 4, 8, 11 and the T-234 risk (the pastor's yes of 2026-12-06).
test('a hand-made loop (A into B into A) counts no money twice; each fund keeps only its own money and says why', () => {
  const a = fund('A', { khoan: [{ ngay: '2026-01-01', thu: 100 }], dong: '2026-02-01', chuyen_vao: 'B' })
  const b = fund('B', { khoan: [{ ngay: '2026-01-01', thu: 10 }], dong: '2026-02-02', chuyen_vao: 'A' })
  const c = fund('C', { khoan: [{ ngay: '2026-01-01', thu: 5 }], dong: '2026-02-03', chuyen_vao: 'A' }) // into the loop: counts in A
  const self = fund('S', { khoan: [{ ngay: '2026-01-01', thu: 1 }], dong: '2026-02-01', chuyen_vao: 'S' })
  const all = [a, b, c, self]
  expect([balance(a, all), balance(b, all), balance(self, all)]).toEqual([105, 10, 1])
  expect(fundLines(2026, all).map(l => [l.ten, l.left])).toEqual([['A', 105], ['B', 10], ['C', 5], ['S', 1]])
  expect([a, b, c, self].map(f => fundProblem(f, all))).toEqual(['FUND_LOOP', 'FUND_LOOP', null, 'FUND_LOOP'])
})

test('chuyen_vao typed as "Quỹ Tự trị" is the main fund; an unknown name and an unreadable merge day are warned', () => {
  const q = fund('Q', { khoan: [{ ngay: '2026-03-01', thu: 7 }], dong: '2026-03-05', chuyen_vao: 'quỹ tự trị' })
  const u = fund('U', { khoan: [{ ngay: '2026-03-01', thu: 9 }], dong: '2026-03-05', chuyen_vao: 'Không Có Quỹ Này' })
  const d = fund('D', { khoan: [{ ngay: '2026-03-01', thu: 3 }], dong: '05-03-2026', chuyen_vao: 'tu-tri' })
  const all = [q, u, d]
  expect(q.vao).toBe(MAIN)
  expect(mainMerges(all)).toEqual(new Map([['2026-3', 7]]))
  expect(all.map(f => fundProblem(f, all))).toEqual([null, 'FUND_LOST', 'FUND_MERGE_DAY'])
  expect(fundProblem(fund('O', { khoan: [] }), all)).toBeNull() // open fund
})

test('Gộp quỹ refuses a day before the fund\'s last line or before mo; nothing is changed', () => {
  const d = { ten: 'GS', mo: '2026-11-01', khoan: [{ ngay: '2026-12-10', thu: 1 }, { ngay: '2026-11-20', thu: 1 }] }
  const f = parseFund({ rel: 'r', name: 'GS', data: d, body: '' })
  expect(() => mergeFund(d, f, [f], '2026-12-09', MAIN)).toThrow('FUND_EARLY')
  expect(() => mergeFund({ ...d, khoan: [] }, { ...f, entries: [] }, [f], '2026-10-31', MAIN)).toThrow('FUND_EARLY')
  expect(mergeFund(d, f, [f], '2026-12-10', MAIN)).toMatchObject({ dong: '2026-12-10', chuyen_vao: MAIN })
  expect(d).not.toHaveProperty('dong')
  // T-226 optional 6: a line the app cannot read would be left out of the merged amount, so Gộp quỹ waits until it is fixed.
  const w = { ...d, khoan: [{ ngay: '2026-11-02', thu: 1.5 }] }
  expect(() => mergeFund(w, parseFund({ rel: 'r', name: 'GS', data: w, body: '' }), [f], '2026-12-31', MAIN)).toThrow('FUND_WARN')
})

// T-246 (T-245 finding 1): a fund line typed by hand in Obsidian with thousands dots reads by its written text, like a month's thu.
import { parseNote } from '../../src/core/note'
test('a hand-typed fund line thu: 500.000 reads as 500.000 đ; a decimal is warned', () => {
  const n = parseNote('---\nten: GS\nkhoan:\n  - ngay: "2026-11-02"\n    thu: 500.000\n  - {ngay: "2026-11-03", chi: 1.000}\n  - ngay: "2026-11-04"\n    thu: 812.347\n---\n')
  const f = parseFund({ rel: 'Tài chính/Quỹ/GS.md', name: 'GS', data: n.data, body: n.body })
  expect(f.entries.map(e => [e.thu, e.chi, e.warn])).toEqual([[500000, null, undefined], [null, 1000, undefined], [null, null, '812.347']])
  expect(balance(f, [f])).toBe(499000)
})

test('adding a fund line keeps a hand-typed thu: 500.000 line byte for byte', async () => {
  const { serializeNote } = await import('../../src/core/note')
  const raw = '---\nten: GS\nkhoan:\n  - ngay: "2026-11-02"\n    thu: 500.000\n---\n'
  const n = parseNote(raw)
  const out = serializeNote(n, addEntry(n.data, { ngay: '2026-11-05', thu: 7, chi: null, note: '' }), n.body)
  expect(out.startsWith('---\nten: GS\nkhoan:\n  - ngay: "2026-11-02"\n    thu: 500.000\n  - ')).toBe(true)
})
