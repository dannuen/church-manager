// Days of a roster service and of its items (plan 10a, "Core"). Date-only `YYYY-MM-DD` text, UTC arithmetic,
// weeks Monday to Sunday like week.ts. Pure core: imports only core files (CONSTITUTION rule 11).
import type { Khi, Service, Version } from './roster'

export type Day = string

const DAY = 86400000
const pad = (n: number) => String(n).padStart(2, '0')

/** Days since 1970-01-01 for a `YYYY-MM-DD` text. */
export const dayNum = (d: Day): number => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY
export const dayText = (n: number): Day => {
  const t = new Date(n * DAY)
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}
/** 0 = Chủ nhật … 6 = Thứ Bảy. */
export const weekday = (d: Day): number => (dayNum(d) + 4) % 7 // 1970-01-01 was a Thursday
const daysInMonth = (d: Day): number => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate()

/** A real `YYYY-MM-DD` day (no 30/02, no 29/02 outside a leap year). */
export const isDay = (d: unknown): d is Day => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dayText(dayNum(d)) === d

/** Monday to Sunday of the week `d` is in. */
export function weekOfDay(d: Day): { start: Day; end: Day; days: Day[] } {
  const mon = dayNum(d) - ((weekday(d) + 6) % 7)
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => dayText(mon + i))
  return { start: days[0], end: days[6], days }
}

/** 1 to 4. */
export const quarterOf = (d: Day): number => Math.floor((+d.slice(5, 7) - 1) / 3) + 1
export const quarterRange = (year: number, q: number): { from: Day; to: Day } => {
  const from = `${year}-${pad(q * 3 - 2)}-01`
  return { from, to: `${year}-${pad(q * 3)}-${pad(daysInMonth(`${year}-${pad(q * 3)}-01`))}` }
}

const meets = (service: Service, version: Version, d: Day): boolean => {
  const w = service.ngay
  switch (w.kieu) {
    case 'tuan': {
      if (!w.thu.includes(weekday(d))) return false
      const c = Math.max(1, w.cach)
      // Weeks counted in 7-day steps since moc: the first meeting on or after moc is in step 0.
      const step = Math.floor((dayNum(d) - dayNum(w.moc ?? version.tu)) / 7)
      return ((step % c) + c) % c === 0
    }
    case 'thang': {
      if (weekday(d) !== w.thu) return false
      const dom = +d.slice(8, 10)
      return w.tuan.some(t => (t === 'cuoi' ? dom + 7 > daysInMonth(d) : Math.ceil(dom / 7) === t))
    }
    case 'hang_ngay': return !w.tru.includes(weekday(d))
    case 'rieng': return w.ngay.includes(d)
  }
}

/** The days between from and to (both included) the service meets, sorted. */
export function meetingDays(service: Service, version: Version, from: Day, to: Day): Day[] {
  const out: Day[] = []
  for (let n = dayNum(from), end = dayNum(to); n <= end; n++) if (meets(service, version, dayText(n))) out.push(dayText(n))
  return out
}

/** An item with its own short list under the service (not a column of the main table). */
export const isSparse = (khi: Khi): boolean => khi.kieu !== 'moi_tuan' && khi.kieu !== 'tru_dau_thang'

/** The days between from and to an item with `khi` happens, counted among the service's own meeting days of each month. */
export function itemDays(khi: Khi, service: Service, version: Version, from: Day, to: Day): Day[] {
  // Whole months, so "đầu tháng" and "cuối tháng" see every meeting day of the month.
  const all = meetingDays(service, version, from.slice(0, 8) + '01', to.slice(0, 8) + pad(daysInMonth(to)))
  const months = new Map<string, Day[]>()
  for (const d of all) months.set(d.slice(0, 7), [...(months.get(d.slice(0, 7)) ?? []), d])
  const picked: Day[] = []
  for (const [m, ds] of months) {
    switch (khi.kieu) {
      case 'moi_tuan': picked.push(...ds); break
      case 'tru_dau_thang': picked.push(...ds.slice(1)); break
      case 'dau_thang': picked.push(ds[0]); break
      case 'tuan_n': if (ds[khi.n - 1]) picked.push(ds[khi.n - 1]); break
      case 'cuoi_thang': picked.push(ds[ds.length - 1]); break
      case 'dau_quy': if ([1, 4, 7, 10].includes(+m.slice(5))) picked.push(ds[0]); break
      case 'ngay': picked.push(...ds.filter(d => khi.ngay.includes(d))); break
    }
  }
  return picked.filter(d => d >= from && d <= to)
}
