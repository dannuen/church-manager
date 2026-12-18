import { meetingDays, itemDays, isSparse, weekOfDay, isDay, weekday, quarterOf, quarterRange } from '../../src/core/roster-dates'
import type { Service, Version, Ngay, Khi } from '../../src/core/roster'

const version = (tu = '2026-01-01'): Version => ({ tu, buoi: [] })
const service = (ngay: Ngay, ten = 'Buổi thử'): Service => ({ id: 'b1', ten, ngay, le: [{ id: 'l1', ten: 'Lễ 1' }], tiet_muc: [] })
const sunday = service({ kieu: 'tuan', thu: [0], cach: 1 })
const year = (y: number) => [`${y}-01-01`, `${y}-12-31`] as const

test('weekday and real days', () => {
  expect(weekday('2026-01-01')).toBe(4) // a Thursday
  expect(weekday('2023-01-01')).toBe(0)
  expect(isDay('2028-02-29')).toBe(true)
  expect(isDay('2027-02-29')).toBe(false)
  expect(isDay('2026-13-01')).toBe(false)
  expect(isDay('26-01-01')).toBe(false)
})

test('a year with 53 Sundays', () => {
  const days = meetingDays(sunday, version('2023-01-01'), ...year(2023))
  expect(days).toHaveLength(53)
  expect(days[0]).toBe('2023-01-01')
  expect(days[52]).toBe('2023-12-31')
  expect(meetingDays(sunday, version(), ...year(2026))).toHaveLength(52)
})

test('29 February: a daily service has 29 days in February of a leap year', () => {
  const daily = service({ kieu: 'hang_ngay', tru: [] })
  expect(meetingDays(daily, version(), '2028-02-01', '2028-02-29')).toHaveLength(29)
  expect(meetingDays(daily, version(), '2027-02-01', '2027-03-01')).toEqual(expect.not.arrayContaining(['2027-02-29']))
  expect(meetingDays(daily, version(), '2027-02-01', '2027-02-28')).toHaveLength(28)
})

test('daily except Sunday', () => {
  const days = meetingDays(service({ kieu: 'hang_ngay', tru: [0] }), version(), ...year(2026))
  expect(days).toHaveLength(365 - 52)
  expect(days).not.toContain('2026-01-04')
})

test('a service every 2 weeks counts from its start day', () => {
  const s = service({ kieu: 'tuan', thu: [0], cach: 2, moc: '2026-01-04' })
  const days = meetingDays(s, version(), ...year(2026))
  expect(days.slice(0, 3)).toEqual(['2026-01-04', '2026-01-18', '2026-02-01'])
  expect(days).toHaveLength(26)
  // without moc: from the version's start day
  expect(meetingDays(service({ kieu: 'tuan', thu: [0], cach: 2 }), version('2026-01-11'), '2026-01-01', '2026-01-31')).toEqual(['2026-01-11', '2026-01-25'])
})

test('weekly on several weekdays (Thursday and Sunday)', () => {
  const s = service({ kieu: 'tuan', thu: [0, 4], cach: 1 })
  expect(meetingDays(s, version(), '2026-01-01', '2026-01-11')).toEqual(['2026-01-01', '2026-01-04', '2026-01-08', '2026-01-11'])
})

test('nth weekday of the month: Wednesday of week 2, and last vs 4th in a five-Sunday month', () => {
  const wed2 = meetingDays(service({ kieu: 'thang', thu: 3, tuan: [2] }), version(), ...year(2026))
  expect(wed2).toHaveLength(12)
  expect(wed2[0]).toBe('2026-01-14')
  // March 2026 has five Sundays: 1, 8, 15, 22, 29
  const march = (tuan: (number | 'cuoi')[]) => meetingDays(service({ kieu: 'thang', thu: 0, tuan }), version(), '2026-03-01', '2026-03-31')
  expect(march([4])).toEqual(['2026-03-22'])
  expect(march(['cuoi'])).toEqual(['2026-03-29'])
  expect(march([5])).toEqual(['2026-03-29'])
  // the last Tuesday of March 2026 is the month's last day (31), not the 24th
  expect(meetingDays(service({ kieu: 'thang', thu: 2, tuan: ['cuoi'] }), version(), '2026-03-01', '2026-03-31')).toEqual(['2026-03-31'])
  // February 2026 has four: the 4th is the last, and there is no 5th
  const feb = (tuan: (number | 'cuoi')[]) => meetingDays(service({ kieu: 'thang', thu: 0, tuan }), version(), '2026-02-01', '2026-02-28')
  expect(feb([4])).toEqual(feb(['cuoi']))
  expect(feb([5])).toEqual([])
})

test('single days (24/12)', () => {
  const s = service({ kieu: 'rieng', ngay: ['2026-12-24', '2027-01-01'] })
  expect(meetingDays(s, version(), ...year(2026))).toEqual(['2026-12-24'])
})

test('two services on one day keep their own days', () => {
  const extra = service({ kieu: 'rieng', ngay: ['2026-12-27'] }, 'Buổi thêm')
  expect(meetingDays(sunday, version(), '2026-12-27', '2026-12-27')).toEqual(['2026-12-27'])
  expect(meetingDays(extra, version(), '2026-12-20', '2026-12-31')).toEqual(['2026-12-27'])
})

test('December to January: days and the week cross the year', () => {
  expect(meetingDays(sunday, version(), '2026-12-20', '2027-01-10')).toEqual(['2026-12-20', '2026-12-27', '2027-01-03', '2027-01-10'])
  expect(weekOfDay('2027-01-03')).toMatchObject({ start: '2026-12-28', end: '2027-01-03' })
  expect(weekOfDay('2027-01-05').days).toEqual(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'])
  // đầu tháng still counted on the whole month: Dec's first Sunday (06/12) is before `from`, Jan's is 03/01
  expect(itemDays({ kieu: 'dau_thang' }, sunday, version(), '2026-12-10', '2027-01-31')).toEqual(['2027-01-03'])
})

describe('khi: when an item happens, among the service own meeting days', () => {
  const days = (khi: Khi, s = sunday) => itemDays(khi, s, version(), ...year(2026))
  test('mỗi tuần: every meeting day', () => expect(days({ kieu: 'moi_tuan' })).toHaveLength(52))
  test('đầu tháng: 12 days, the first Sunday of each month', () => {
    const d = days({ kieu: 'dau_thang' })
    expect(d).toHaveLength(12)
    expect(d.slice(0, 3)).toEqual(['2026-01-04', '2026-02-01', '2026-03-01'])
  })
  test('trừ đầu tháng: every Sunday but those', () => expect(days({ kieu: 'tru_dau_thang' })).toHaveLength(40))
  test('tuần 4 and cuối tháng differ in a five-Sunday month', () => {
    expect(days({ kieu: 'tuan_n', n: 4 })).toContain('2026-03-22')
    expect(days({ kieu: 'cuoi_thang' })).toContain('2026-03-29')
    expect(days({ kieu: 'cuoi_thang' })).toContain('2026-02-22')
    expect(days({ kieu: 'tuan_n', n: 5 })).toEqual(['2026-03-29', '2026-05-31', '2026-08-30', '2026-11-29'])
  })
  test('tuần 4 counts from the first meeting day even when `from` is mid-month', () =>
    expect(itemDays({ kieu: 'tuan_n', n: 4 }, sunday, version(), '2026-03-20', '2026-03-31')).toEqual(['2026-03-22']))
  test('đầu quý: first Sunday of January, April, July, October', () =>
    expect(days({ kieu: 'dau_quy' })).toEqual(['2026-01-04', '2026-04-05', '2026-07-05', '2026-10-04']))
  test('ngày: chosen days that are meeting days', () =>
    expect(days({ kieu: 'ngay', ngay: ['2026-06-07', '2026-06-08'] })).toEqual(['2026-06-07']))
  test('đầu tháng of a Thursday-and-Sunday service is its first meeting day, whichever weekday', () =>
    expect(days({ kieu: 'dau_thang' }, service({ kieu: 'tuan', thu: [0, 4], cach: 1 }))[0]).toBe('2026-01-01'))
})

test('isSparse: only items not on (almost) every meeting day', () => {
  expect(isSparse({ kieu: 'moi_tuan' })).toBe(false)
  expect(isSparse({ kieu: 'tru_dau_thang' })).toBe(false)
  for (const k of [{ kieu: 'dau_thang' }, { kieu: 'tuan_n', n: 2 }, { kieu: 'cuoi_thang' }, { kieu: 'dau_quy' }, { kieu: 'ngay', ngay: [] }] as Khi[])
    expect(isSparse(k)).toBe(true)
})

test('quarters', () => {
  expect(quarterOf('2026-03-31')).toBe(1)
  expect(quarterOf('2026-04-01')).toBe(2)
  expect(quarterRange(2028, 1)).toEqual({ from: '2028-01-01', to: '2028-03-31' })
  expect(quarterRange(2026, 4)).toEqual({ from: '2026-10-01', to: '2026-12-31' })
})
