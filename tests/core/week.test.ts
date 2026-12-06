import { describe, it, expect } from 'vitest'
import { weekOf, weekDays, birthdayDays } from '../../src/core/week'

describe('weekOf', () => {
  it('Monday to Sunday, ISO dates, ISO week key', () => {
    expect(weekOf(new Date('2026-11-28'))).toEqual({ start: '2026-11-23', end: '2026-11-29', key: '2026-W48' })
  })
  it('a Monday and a Sunday stay in their own week', () => {
    expect(weekOf(new Date(2026, 10, 23)).start).toBe('2026-11-23')
    expect(weekOf(new Date(2026, 10, 29)).end).toBe('2026-11-29')
    expect(weekOf(new Date(2026, 10, 30)).key).toBe('2026-W49')
  })
  it('a week across the new year belongs to the year of its Thursday', () => {
    expect(weekOf(new Date(2025, 11, 31))).toEqual({ start: '2025-12-29', end: '2026-01-04', key: '2026-W01' })
    expect(weekOf(new Date(2027, 0, 1)).key).toBe('2026-W53')
  })
  it('weekDays gives the 7 dates', () => {
    expect(weekDays(new Date(2025, 11, 31))).toEqual(['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'])
  })
})

describe('birthdayDays', () => {
  it('the MM-DD of the 7 days', () => {
    expect([...birthdayDays(new Date(2026, 10, 25))]).toEqual(['11-23', '11-24', '11-25', '11-26', '11-27', '11-28', '11-29'])
  })
  // GOAL.md Assumptions: in a year without 29 February, that birthday counts on 28 February.
  it('29 February counts on 28 February in a year without one, and only in that week', () => {
    expect(birthdayDays(new Date(2027, 1, 24)).has('02-29')).toBe(true) // week 2027-02-22 .. 02-28
    expect(birthdayDays(new Date(2027, 2, 3)).has('02-29')).toBe(false) // week 2027-03-01 .. 03-07
    expect(birthdayDays(new Date(2028, 1, 24)).has('02-29')).toBe(false) // 2028 has 29 February, in the next week
    expect(birthdayDays(new Date(2028, 2, 1)).has('02-29')).toBe(true) // week 2028-02-28 .. 03-05
    expect(birthdayDays(new Date(2028, 2, 1)).has('02-28')).toBe(true)
  })
  // T-262: the full check failed on Sunday 2026-12-06 at 22:08; today's birthday is in this week on every weekday, Sunday late evening too.
  it("today's birthday is in this week on each day Monday 2026-11-30 to Sunday 2026-12-06, early and late", () => {
    for (let day = 30; day <= 36; day++) for (const [h, m] of [[0, 0], [22, 8], [23, 59]]) {
      const d = new Date(2026, 10, day, h, m)
      expect(birthdayDays(d), d.toString()).toEqual(new Set(['11-30', '12-01', '12-02', '12-03', '12-04', '12-05', '12-06']))
    }
  })
})
