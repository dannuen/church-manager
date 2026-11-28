import { describe, it, expect } from 'vitest'
import { weekOf, weekDays } from '../../src/core/week'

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
