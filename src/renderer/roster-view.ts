// What the roster page and the setup's preview draw (plan 10a "Pages, rail and tile"; T-409): the services of a span of days,
// each as a sheet with its tables, column heads, rows and the names of sparse items on their days, and the same days as week
// cards. Only what the church made: no column, sitting word or table that has nothing in it (plan 10a Global rule 2).
import { columnTitle, versionOn, type ColumnKey, type RosterSetup, type Service } from '../core/roster'
import { itemDays, weekOfDay, type Day } from '../core/roster-dates'
import { yearTables, cellKey, type Cells, type Slot } from '../core/roster-file'

export const DAYS = ['Chúa nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
export const dm = (d: Day): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`

/** `on`: only for an item that skips some rows of the main table (`trừ đầu tháng`); absent = every row. */
export type Col = { key: ColumnKey; title: string; full: string; n: number; on?: (d: Day) => boolean }
export type Group = { label: string; span: number }
export type Row = { day: Day; notes: string[] }
/** `item`: a sparse item's own list. `since`: the table starts mid-year (a change from a day). `groups`: sittings, two or more only. */
export type SheetTable = { item?: string; since?: string; groups: Group[] | null; cols: Col[]; rows: Row[] }
export type Sheet = { id: string; ten: string; sub: string; daily: boolean; weekdays: number[]; tables: SheetTable[] }

const sittingLabel = (l: { ten: string; gio?: string }) => (l.gio ? `${l.ten} · ${l.gio}` : l.ten)

/** When a service meets, in plain words, with the time of a single sitting. */
export function ngayText(s: Service): string {
  const w = s.ngay
  const when = w.kieu === 'tuan'
    ? (w.cach > 1 ? `${w.thu.map(d => DAYS[d]).join(', ')}, ${w.cach} tuần một lần` : `Mỗi ${w.thu.map(d => DAYS[d]).join(', ')}`)
    : w.kieu === 'thang' ? `${DAYS[w.thu]} ${w.tuan.map(t => (t === 'cuoi' ? 'tuần cuối' : `tuần thứ ${t}`)).join(' và ')} mỗi tháng`
    : w.kieu === 'hang_ngay' ? (w.tru.length ? `Hàng ngày, trừ ${w.tru.map(d => DAYS[d]).join(', ')}` : 'Hàng ngày')
    : `Ngày ${[...w.ngay].sort().map(dm).join(', ')}`
  return s.le.length === 1 && s.le[0].gio ? `${when} · ${s.le[0].gio}` : when
}

/** A cell's slots, padded with empty ones to the column's count of people (a file with more keeps them all). A cell that is
 *  only `-` (`Để trống` on the whole cell, T-411) is one `–`, not padded. */
export function slotsFor(cells: Cells, buoi: string, day: Day, key: ColumnKey, n: number): Slot[] {
  const have = cells[cellKey(buoi, day, key)] ?? []
  if (have.length === 1 && have[0].text === '-') return have
  return have.length >= n ? have : [...have, ...Array.from({ length: n - have.length }, () => ({ text: '', locked: false }))]
}

/** One cell the page can edit: its service (id, name), day, column key, column title and count of people. */
export type CellRef = { buoi: string; ten: string; day: Day; key: ColumnKey; title: string; n: number }
/** The roster page's editing (T-411): open a cell's box (`typed` = the letter that opened it) or a date's box. */
export type RosterEdit = {
  cell: (ref: CellRef, typed: string, from: HTMLElement) => void
  day: (buoi: string, ten: string, day: Day, from: HTMLElement) => void
  readOnly: Set<string>
}

/** The sheets of every service with days between `from` and `to` (both in `year`), in the setup's order. */
export function rosterSheets(setup: RosterSetup, year: number, from: Day, to: Day): Sheet[] {
  const all = yearTables(setup, year)
  const sheets = new Map<string, Sheet>()
  const serviceOn = (id: string, d: Day) => versionOn(setup, d).buoi.find(s => s.id === id)
  for (const t of all) {
    const s = serviceOn(t.buoi, t.den)!
    const rows = t.days.filter(d => d >= from && d <= to)
    if (!rows.length) continue
    const sheet = sheets.get(t.buoi) ?? { id: s.id, ten: s.ten, sub: ngayText(s), daily: s.ngay.kieu === 'hang_ngay',
      weekdays: s.ngay.kieu === 'hang_ngay' ? [1, 2, 3, 4, 5, 6, 0].filter(d => !(s.ngay as { tru: number[] }).tru.includes(d)) : [], tables: [] }
    sheets.set(t.buoi, sheet)
    // The sparse lists of this period name their item in the main table's row of that day.
    const sparse = t.tiet_muc ? [] : all.filter(x => x.buoi === t.buoi && x.tiet_muc && x.tu === t.tu)
      .map(x => ({ ten: s.tiet_muc.find(i => i.id === x.tiet_muc)?.ten ?? '', days: new Set(x.days) }))
    const cols: Col[] = t.cot.map(key => {
      const [, i, p] = key.split(':')
      const item = s.tiet_muc.find(x => x.id === i)
      const part = p === '*' ? undefined : item?.phan?.find(x => x.id === p)
      const full = columnTitle(s, key)
      const col: Col = { key, full, title: s.le.length >= 2 ? [item?.ten ?? i, part?.ten].filter(Boolean).join(' · ') : full, n: part?.so_nguoi ?? item?.so_nguoi ?? 1 }
      if (item && !t.tiet_muc && item.khi.kieu === 'tru_dau_thang') {
        const on = new Set(itemDays(item.khi, s, versionOn(setup, t.den), t.tu, t.den))
        col.on = d => on.has(d)
      }
      return col
    })
    let groups: Group[] | null = null
    if (s.le.length >= 2) {
      groups = []
      for (const c of t.cot) {
        const l = s.le.find(x => x.id === c.split(':')[0])
        const label = l ? sittingLabel(l) : ''
        const g = groups[groups.length - 1]
        if (g && g.label === label) g.span++; else groups.push({ label, span: 1 })
      }
    }
    sheet.tables.push({
      ...(t.tiet_muc ? { item: s.tiet_muc.find(i => i.id === t.tiet_muc)?.ten ?? t.tiet_muc } : {}),
      ...(t.head.some(h => h.startsWith('### từ')) ? { since: dm(t.tu) } : {}),
      groups, cols, rows: rows.map(day => ({ day, notes: sparse.filter(x => x.days.has(day)).map(x => x.ten) })),
    })
  }
  // A service with no item yet: its sheet says so (GOAL edge case), with no empty table.
  const out: Sheet[] = []
  const seen = new Set<string>()
  for (const v of setup.phien) for (const s of v.buoi) {
    if (seen.has(s.id)) continue
    seen.add(s.id)
    const sh = sheets.get(s.id)
    if (sh) out.push(sh)
    else if (!s.tiet_muc.length && versionOn(setup, to).buoi.some(x => x.id === s.id && !x.tiet_muc.length))
      out.push({ id: s.id, ten: s.ten, sub: ngayText(s), daily: s.ngay.kieu === 'hang_ngay', weekdays: [], tables: [] })
  }
  return out
}

export type Line = { title: string; key: ColumnKey; n: number }
export type WeekDay = { day: Day; sheet: Sheet; lines: Line[] }
export type Week = { start: Day; end: Day; days: WeekDay[]; daily: { sheet: Sheet; days: { day: Day; lines: Line[] }[] }[] }

/** The same days as week cards, Monday to Sunday: the services by day, a daily service as one block per week, last. */
export function weekCards(sheets: Sheet[]): Week[] {
  const weeks = new Map<Day, Week>()
  const entry = new Map<string, { day: Day; sheet: Sheet; lines: Line[] }>()
  for (const sheet of sheets) for (const t of sheet.tables) for (const r of t.rows) {
    const k = `${sheet.id}|${r.day}`
    let e = entry.get(k)
    if (!e) {
      e = { day: r.day, sheet, lines: [] }
      entry.set(k, e)
      const wk = weekOfDay(r.day)
      const w = weeks.get(wk.start) ?? { start: wk.start, end: wk.end, days: [], daily: [] }
      weeks.set(wk.start, w)
      if (sheet.daily) {
        let d = w.daily.find(x => x.sheet === sheet)
        if (!d) w.daily.push(d = { sheet, days: [] })
        d.days.push(e)
      } else w.days.push(e)
    }
    for (const c of t.cols) if (!c.on || c.on(r.day)) e.lines.push({ title: c.full, key: c.key, n: c.n })
  }
  const list = [...weeks.values()].sort((a, b) => (a.start < b.start ? -1 : 1))
  for (const w of list) {
    w.days.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
    for (const d of w.daily) d.days.sort((a, b) => (a.day < b.day ? -1 : 1))
  }
  return list
}
