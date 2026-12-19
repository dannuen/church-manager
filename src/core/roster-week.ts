// What the `Tuần này` tile shows for a day (plan 10a "Core", GOAL US7, check 15): the services of that day's week, Monday
// to Sunday, by day, with the people in their cells. Pure core: imports only core files (CONSTITUTION rule 11).
import { versionOn, type RosterSetup } from './roster'
import { weekOfDay, type Day } from './roster-dates'
import { yearTables, cellKey, offKey, type Cells, type OffDays } from './roster-file'

export type WeekLine = { title: string; names: string[] }
/** `off`: the day is off for this service (its reason, '' when none given); then `lines` is empty. `gio`: the time of a
 *  service with one sitting. */
export type WeekService = { buoi: string; ten: string; gio?: string; off?: string; lines: WeekLine[] }
export type WeekRoster = { start: Day; end: Day; days: { day: Day; services: WeekService[] }[] }

/**
 * The week of `day`. `years`: the read year files (readYear's cells and off days) by year; a week across New Year reads two.
 * Only what has people: a seat that is empty or `-` is no one, a line without people is left out, a service day without
 * people (and not off) is left out. So `days` is empty for a week with no names: the tile's "chưa có lịch phân công".
 */
export function weekRoster(setup: RosterSetup, years: Record<number, { cells: Cells; offDays: OffDays }>, day: Day): WeekRoster {
  const { start, end } = weekOfDay(day)
  const byKey = new Map<string, { day: Day; service: WeekService }>()
  for (const y of [...new Set([+start.slice(0, 4), +end.slice(0, 4)])]) {
    const file = years[y]
    if (!file) continue
    for (const t of yearTables(setup, y)) for (const d of t.days) {
      if (d < start || d > end) continue
      const k = offKey(t.buoi, d)
      let e = byKey.get(k)
      if (!e) {
        const s = versionOn(setup, d).buoi.find(x => x.id === t.buoi)!
        const service: WeekService = { buoi: s.id, ten: s.ten, lines: [] }
        if (s.le.length === 1 && s.le[0].gio) service.gio = s.le[0].gio
        if (k in file.offDays) service.off = file.offDays[k]
        byKey.set(k, e = { day: d, service })
      }
      if (e.service.off !== undefined) continue
      t.cot.forEach((col, i) => {
        const names = (file.cells[cellKey(t.buoi, d, col)] ?? []).map(s => s.text).filter(x => x !== '' && x !== '-')
        if (names.length) e.service.lines.push({ title: t.titles[i], names })
      })
    }
  }
  const days = new Map<Day, WeekService[]>()
  for (const { day: d, service } of byKey.values()) {
    if (!service.lines.length && service.off === undefined) continue
    days.set(d, [...(days.get(d) ?? []), service])
  }
  return { start, end, days: [...days].sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, services]) => ({ day: d, services })) }
}
