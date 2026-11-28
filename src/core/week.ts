// Week maths (Monday–Sunday, local dates). Pure core (CONSTITUTION rule 11). Plan 6 reuses it.

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayAt = (d: Date, i: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + i)

/** The 7 ISO dates (Monday first) of the week `d` is in. */
export const weekDays = (d: Date): string[] => [0, 1, 2, 3, 4, 5, 6].map(i => iso(dayAt(d, i)))

/** The `MM-DD` birthdays that fall in the week of `d`. In a year without 29 February, `02-29` counts on 28 February (GOAL.md Assumptions). */
export function birthdayDays(d: Date): Set<string> {
  const days = new Set(weekDays(d).map(x => x.slice(5)))
  const feb28 = weekDays(d).find(x => x.endsWith('-02-28'))
  if (feb28 && new Date(Number(feb28.slice(0, 4)), 1, 29).getMonth() !== 1) days.add('02-29')
  return days
}

/** `{ start, end }` as ISO dates and `key` like `2026-W48` (ISO week: the year of its Thursday). */
export function weekOf(d: Date): { start: string; end: string; key: string } {
  const thu = dayAt(d, 3)
  // round: a daylight-saving day is not 24 h
  const n = Math.floor(Math.round((thu.getTime() - new Date(thu.getFullYear(), 0, 1).getTime()) / 86400000) / 7) + 1
  return { start: iso(dayAt(d, 0)), end: iso(dayAt(d, 6)), key: `${thu.getFullYear()}-W${pad(n)}` }
}
