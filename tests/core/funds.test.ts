// Quỹ (plan: tiền đầu kỳ + quỹ). Fake data only.
import { parseFund, balance, mergesInto, mainMerges, addEntry, removeEntry, mergeFund, newFund, MAIN, type Fund } from '../../src/core/funds'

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
  const bad = ['01-02-2027', '1/2/2027', 'sớm', '2027-13-01'].map((dong, i) => fund(`B${i}`, { mo: '2026-01-01', khoan: [{ ngay: '2026-01-02', thu: 7 }], dong, chuyen_vao: 'tu-tri' }))
  expect(mainMerges(bad)).toEqual(new Map())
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
