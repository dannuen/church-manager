import { parsePartialDate, formatPartialDate, ageOn, schoolGrade, gradeLabel } from '../../src/core/dates'

const today = new Date(2026, 10, 27)

test('parsePartialDate accepts partial, slash and unknown dates', () => {
  expect(parsePartialDate('1985')).toEqual({ y: 1985 })
  expect(parsePartialDate('1985-05')).toEqual({ y: 1985, m: 5 })
  expect(parsePartialDate('1985-05-12')).toEqual({ y: 1985, m: 5, d: 12 })
  expect(parsePartialDate('12/05/1985')).toEqual({ y: 1985, m: 5, d: 12 })
  expect(parsePartialDate('05/1985')).toEqual({ y: 1985, m: 5 })
  expect(parsePartialDate('?')).toBe('unknown')
  expect(parsePartialDate('')).toBe('unknown')
  expect(parsePartialDate(null)).toBe('unknown')
  expect(parsePartialDate(undefined)).toBe('unknown')
})

test('parsePartialDate rejects impossible or garbled dates', () => {
  expect(parsePartialDate('2026-02-31')).toHaveProperty('error')
  expect(parsePartialDate('1985-13')).toHaveProperty('error')
  expect(parsePartialDate('abc')).toHaveProperty('error')
})

test('formatPartialDate', () => {
  expect(formatPartialDate({ y: 1985 })).toBe('1985')
  expect(formatPartialDate({ y: 1985, m: 5 })).toBe('1985-05')
  expect(formatPartialDate({ y: 1985, m: 5, d: 12 })).toBe('1985-05-12')
  expect(formatPartialDate('unknown')).toBe('?')
})

test('ageOn', () => {
  expect(ageOn({ y: 1985, m: 12, d: 1 }, today)).toBe(40)
  expect(ageOn({ y: 1985, m: 11, d: 27 }, today)).toBe(41)
  expect(ageOn({ y: 1985, m: 12 }, today)).toBe(40)
  expect(ageOn({ y: 1985 }, today)).toBe(41)
  expect(ageOn('unknown', today)).toBeNull()
})

test('schoolGrade and gradeLabel', () => {
  expect(gradeLabel(schoolGrade(2020, today)!)).toBe('Lớp 1')
  expect(gradeLabel(schoolGrade(2014, today)!)).toBe('Lớp 7')
  expect(gradeLabel(schoolGrade(2014, new Date(2026, 7, 31))!)).toBe('Lớp 6') // before September
  expect(gradeLabel(schoolGrade(2022, today)!)).toBe('Mầm non')
  // Build plan's test expected 'Đã xong lớp 12' here, but its own formula gives n = 2026 − 2009 − 5 = 12.
  expect(gradeLabel(schoolGrade(2009, today)!)).toBe('Lớp 12')
  expect(gradeLabel(schoolGrade(2009, today, { shift: 1 })!)).toBe('Đã xong lớp 12')
  expect(gradeLabel(schoolGrade(2014, today, { shift: -1 })!)).toBe('Lớp 6')
  expect(gradeLabel(schoolGrade(2014, today, { stopped: 7 })!)).toBe('Nghỉ học (lớp 7)')
  expect(gradeLabel(schoolGrade(2014, today, { text: 'Học trường chuyên' })!)).toBe('Học trường chuyên')
  expect(schoolGrade(2000, today)).toBeNull()
})
