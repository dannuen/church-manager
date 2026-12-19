// Import of markdown roster tables (plan 10a "Core", US6, GOAL check 11). The source file is only read, never changed.
// Every place the app does not understand is a problem with what the app will do; nothing is guessed or dropped silently.
// Nothing here knows a particular church: names, columns and headings are the pastor's text. Pure core (CONSTITUTION 11).
// No `.roster` reading (the pastor, 2026-12-18).
import { columnKey, FORMAT, MARKER, versionOn, type Imported, type Item, type Ngay, type RosterSetup, type Service, type Version } from './roster'
import { dayNum, isDay, weekday, type Day } from './roster-dates'
import { cellKey, mdToSlot, offKey, type Cells, type OffDays } from './roster-file'

/** One slot of an imported cell. `instead`: the text when the pastor ticks "leave out" its problem (null = no slot). */
export type ImportCell = { text: string; problem?: number; instead?: string | null }
export type ImportRow = { cells: ImportCell[][]; off?: { reason: string; problem: number } }
/** One table (or one date column of a table, or follow-on tables with the same weekdays) proposed as one service. */
export type ImportTable = {
  name: string
  days: Day[]
  ngay: Ngay
  /** Column titles, first seen first; `rows[day].cells[i]` belongs to `cols[i]`. */
  cols: string[]
  /** Which columns from which day (one entry unless the columns change, like a band calendar per quarter). */
  periods: { tu: Day; cols: number[] }[]
  rows: Record<Day, ImportRow>
  /** An earlier table that has some of the same days: the preview asks where to merge (no guess). */
  overlaps?: number
}
export type ImportProblem = {
  id: number
  kind: 'ROSTER_NO_TABLE' | 'bad_table' | 'no_year' | 'no_date' | 'bad_date' | 'twice' | 'date_text' | 'extra_cell' | 'strike' | 'arrow' | 'highlight' | 'off' | 'event' | 'irregular' | 'separate'
  /** Index in `tables`; -1 for the file or a table left out. */
  table: number
  day?: Day
  col?: string
  /** The source text the problem is about. */
  text: string
  /** keep: kept as text · name_only: the name kept, marks dropped · day_off: made a day off · left_out: not imported ·
   *  ask: the pastor answers first · days_as_is: the service meets exactly on the table's days. */
  does: 'keep' | 'name_only' | 'day_off' | 'left_out' | 'ask' | 'days_as_is'
  /** The pastor may tick "leave it out" (`proposeSetup` answers.leaveOut). */
  canLeaveOut?: true
}

/** 32-bit FNV-1a of the text's UTF-8 bytes, 8 hex: "already imported" (plan 10a `nhap.dau`). */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5
  for (const b of new TextEncoder().encode(text)) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return h.toString(16).padStart(8, '0')
}

const pad = (n: number) => String(n).padStart(2, '0')
const YEAR = /(?<!\d)(19\d\d|20\d\d|2100)(?!\d)/

type Heading = { level: number; text: string }
type Raw = { path: Heading[]; header: string[]; rows: string[][] }

/** A table line's cells: outer pipes off, split at pipes that are not `\|`. */
function cellsOf(line: string): string[] {
  let t = line.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1)
  return t.split(/(?<!\\)\|/).map(c => c.trim())
}
const isSep = (l: string) => l.includes('-') && cellsOf(l).every(c => /^:?-+:?$/.test(c))

function rawTables(text: string): Raw[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  let i = 0
  if (lines[0]?.trim() === '---') { const end = lines.findIndex((l, k) => k > 0 && l.trim() === '---'); if (end > 0) i = end + 1 }
  const out: Raw[] = []
  let path: Heading[] = []
  while (i < lines.length) {
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(lines[i])
    if (h) {
      path = [...path.filter(x => x.level < h[1].length), { level: h[1].length, text: h[2] }]
      i++
    } else if (lines[i].includes('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const header = cellsOf(lines[i]), rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) rows.push(cellsOf(lines[i++]))
      out.push({ path, header, rows })
    } else i++
  }
  return out
}

/** A date cell: `dd/mm` or `dd/mm/yyyy` at the start (bold or highlight around it allowed), and any text after it. */
function readDate(cell: string): { d: number; m: number; y?: number; rest: string } | null {
  const s = mdToSlot(cell).text.replace(/^==|==$/g, '').trim()
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?!\d)/.exec(s)
  return m ? { d: +m[1], m: +m[2], ...(m[3] ? { y: +m[3] } : {}), rest: s.slice(m[0].length).trim() } : null
}

/** One cell's slots: a whole-cell bold unwrapped, split at commas that are not `\,`; `-` and `—` read as the empty mark. */
function slotsOf(raw: string): string[] {
  let s = raw.trim()
  if (/^\*\*[\s\S]+\*\*$/.test(s) && !s.slice(2, -2).includes('**')) s = s.slice(2, -2)
  return s === '' ? [] : s.split(/(?<!\\),/).map(p => mdToSlot(p).text.trim()).filter(t => t !== '')
}

/** Text that does not look like a name: a word starting with a small letter, a digit, a colon, or five words or more.
 *  Only decides what is listed; the text is kept either way. */
const eventLike = (t: string) => /(^|\s)\p{Ll}/u.test(t) || /[\d:]/.test(t) || t.split(/\s+/).length >= 5

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/**
 * The meeting days for a list of days: one weekday at a steady step of 1 to 8 weeks is weekly (every N weeks from the first
 * day); anything else is the table's own days (`irregular`), so no imported row falls outside the service's days.
 * shortcut: a monthly pattern (first Sunday only) reads as weekly with empty rows between; add `thang` if the pastor asks.
 */
export function ngayOf(days: Day[]): { ngay: Ngay; irregular: boolean } {
  const ws = [...new Set(days.map(weekday))]
  if (ws.length === 1) {
    let step = 0
    for (let i = 1; i < days.length; i++) step = gcd(step, (dayNum(days[i]) - dayNum(days[i - 1])) / 7)
    const cach = step || 1
    if (cach <= 8) return { ngay: { kieu: 'tuan', thu: ws, cach, ...(cach > 1 ? { moc: days[0] } : {}) }, irregular: false }
  }
  return { ngay: { kieu: 'rieng', ngay: [...days] }, irregular: days.length > 0 }
}

type Unit = { raw: number; units: number; path: Heading[]; dateTitle: string; titles: string[]; colOf: number[]; dateCol: number; year: number | null; days: Day[] }

/**
 * Reads the markdown tables of `text`. A table needs a date column (most of its filled cells start with `dd/mm`); each date
 * column with the columns after it is one service (two days in one row become two services). The year comes from the nearest
 * heading with a year, else the file name, else `year`; without one the table asks (`no_year`) and gets no days. December to
 * January raises the year. Tables right after each other with the same weekdays, later days and a column in common are one
 * service whose columns change from the later table's first day.
 */
export function readImport(text: string, fileName: string, year?: number): { tables: ImportTable[]; problems: ImportProblem[] } {
  const problems: ImportProblem[] = []
  const add = (p: Omit<ImportProblem, 'id'>) => { const id = problems.length; problems.push({ id, ...p }); return id }
  const base = fileName.replace(/^.*[\\/]/, '').replace(/\.md$/i, '')
  const fileYear = YEAR.exec(base) ? +YEAR.exec(base)![1] : year ?? null
  const raws = rawTables(text)

  // Units: one per date column.
  const units: (Unit & { rows: { date: ReturnType<typeof readDate>; dateRaw: string; cells: string[]; extra: string[]; all: string[] }[] })[] = []
  raws.forEach((r, k) => {
    const dateCols = r.header.map((_, c) => c).filter(c => {
      const filled = r.rows.map(row => row[c] ?? '').filter(x => x !== '')
      const hits = filled.filter(x => readDate(x)).length
      return hits > 0 && hits * 2 >= filled.length
    })
    if (!dateCols.length) {
      if (r.rows.some(row => row.some(c => c !== '')))
        add({ kind: 'bad_table', table: -1, text: [r.path.at(-1)?.text, r.header.join(' | ')].filter(Boolean).join(': '), does: 'left_out' })
      return
    }
    const y = [...r.path].reverse().map(h => YEAR.exec(h.text)).find(Boolean)
    dateCols.forEach((dc, j) => {
      const end = dateCols[j + 1] ?? r.header.length
      const colOf = [...(j === 0 ? r.header.map((_, c) => c).filter(c => c < dc) : []), ...r.header.map((_, c) => c).filter(c => c > dc && c < end)]
      const seen = new Map<string, number>()
      const titles = colOf.map(c => {
        const t = mdToSlot(r.header[c]).text.trim() || `Cột ${c + 1}`
        const n = (seen.get(t) ?? 0) + 1
        seen.set(t, n)
        return n > 1 ? `${t} ${n}` : t
      })
      units.push({
        raw: k, units: dateCols.length, path: r.path, dateTitle: mdToSlot(r.header[dc]).text.trim(), titles, colOf, dateCol: dc,
        year: y ? +y[1] : fileYear, days: [],
        rows: r.rows.map(row => {
          // Cells past the header's last column belong to the last date column's unit: listed, never dropped silently.
          const extra = j === dateCols.length - 1 ? row.slice(r.header.length).filter(c => c !== '') : []
          return { date: readDate(row[dc] ?? ''), dateRaw: row[dc] ?? '', cells: colOf.map(c => row[c] ?? ''), extra, all: [row[dc] ?? '', ...colOf.map(c => row[c] ?? ''), ...extra] }
        })
      })
    })
  })
  if (!units.length) { problems.length = 0; add({ kind: 'ROSTER_NO_TABLE', table: -1, text: base, does: 'left_out' }); return { tables: [], problems } }

  // Days of each row (null: no date or not a real day).
  const rowDays = units.map(u => {
    let y = u.year, prev = 0
    return u.rows.map(r => {
      if (!r.date || y === null && !r.date.y) return null
      if (r.date.y) y = r.date.y
      else if (prev - r.date.m >= 6) y = y! + 1
      prev = r.date.m
      return `${y}-${pad(r.date.m)}-${pad(r.date.d)}`
    })
  })
  units.forEach((u, i) => { u.days = [...new Set(rowDays[i].filter((d): d is Day => d !== null && isDay(d)))].sort() })

  // Follow-on tables become one service.
  const groups: number[][] = []
  units.forEach((u, i) => {
    const g = groups.at(-1), p = g && units[g[g.length - 1]]
    const sameDays = (a: Unit, b: Unit) => [...new Set(a.days.map(weekday))].sort().join() === [...new Set(b.days.map(weekday))].sort().join()
    if (p && g[g.length - 1] === i - 1 && p.raw !== u.raw && p.days.length && u.days.length && sameDays(p, u) &&
      u.days[0] > g.map(k => units[k].days.at(-1)!).sort().at(-1)! && u.titles.some(t => p.titles.includes(t))) g.push(i)
    else groups.push([i])
  })

  const noYear = (s: string) => s.replace(new RegExp(YEAR.source, 'g'), '').replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:·,]+|[\s\-–—:·,]+$/g, '').trim()
  const tables: ImportTable[] = groups.map((g, ti) => {
    const us = g.map(k => units[k])
    let name: string
    if (us.length > 1) {
      let common = us[0].path
      for (const u of us) common = common.filter((h, i) => u.path[i] === h)
      name = common.at(-1)?.text ?? base
    } else name = (us[0].units > 1 && us[0].dateTitle) || us[0].path.at(-1)?.text || base
    name = noYear(name) || noYear(base) || base

    const cols: string[] = []
    for (const u of us) for (const t of u.titles) if (!cols.includes(t)) cols.push(t)
    const rows: Record<Day, ImportRow> = {}
    const periods: ImportTable['periods'] = []
    for (const k of g) {
      const u = units[k]
      const at = u.titles.map(t => cols.indexOf(t))
      if (u.days.length) periods.push({ tu: u.days[0], cols: at })
      if (u.year === null && !u.rows.some(r => r.date?.y)) { add({ kind: 'no_year', table: ti, text: name, does: 'ask' }); continue }
      u.rows.forEach((r, ri) => {
        const day = rowDays[k][ri]
        if (!r.date || !day) {
          if (r.all.some(c => c !== '')) add({ kind: 'no_date', table: ti, text: r.all.join(' | '), does: 'left_out' })
          return
        }
        if (!isDay(day)) return void add({ kind: 'bad_date', table: ti, text: r.dateRaw, does: 'left_out' })
        if (rows[day]) return void add({ kind: 'twice', table: ti, day, text: r.all.join(' | '), does: 'left_out' })
        if (r.date.rest) add({ kind: 'date_text', table: ti, day, text: r.date.rest, does: 'left_out' })
        for (const x of r.extra) add({ kind: 'extra_cell', table: ti, day, text: x, does: 'left_out' })
        const row: ImportRow = { cells: cols.map(() => []) }
        rows[day] = row
        const slots = r.cells.map(slotsOf), filled = slots.filter(s => s.length)
        if (filled.length && filled.every(s => s.length === 1 && /^off$/i.test(s[0]))) {
          row.off = { reason: filled[0][0], problem: add({ kind: 'off', table: ti, day, text: filled[0][0], does: 'day_off', canLeaveOut: true }) }
          return
        }
        // The same text in every cell of the row (two or more): one event, kept in each cell.
        const event = filled.length >= 2 && r.cells.every(c => c === r.cells[0]) && slots[0].length === 1
          ? add({ kind: 'event', table: ti, day, text: slots[0][0], does: 'keep', canLeaveOut: true }) : null
        slots.forEach((ss, i) => {
          const col = u.titles[i]
          row.cells[at[i]] = ss.map((t): ImportCell => {
            if (event !== null) return { text: t, problem: event, instead: null }
            const one = (kind: ImportProblem['kind'], does: ImportProblem['does'], cell: Omit<ImportCell, 'problem'>, leave = true): ImportCell =>
              ({ ...cell, problem: add({ kind, table: ti, day, col, text: t, does, ...(leave ? { canLeaveOut: true as const } : {}) }) })
            let m: RegExpExecArray | null
            if ((m = /^~~(.+?)~~\s*(?:→|->)\s*(.+)$/.exec(t))) return one('arrow', 'keep', { text: t, instead: m[2].trim() })
            if (/^~~.+~~$/.test(t)) return one('strike', 'keep', { text: t, instead: null })
            if ((m = /^==(.+)==$/.exec(t))) return one('highlight', 'name_only', { text: m[1].trim() }, false)
            if (/^off$/i.test(t)) return one('off', 'keep', { text: t, instead: null })
            if (t !== '-' && eventLike(t)) return one('event', 'keep', { text: t, instead: null })
            return { text: t }
          })
        })
      })
    }
    const days = Object.keys(rows).sort()
    const { ngay, irregular } = ngayOf(days)
    if (irregular) add({ kind: 'irregular', table: ti, text: name, does: 'days_as_is' })
    return { name, days, ngay, cols, periods, rows }
  })
  tables.forEach((t, i) => {
    const j = tables.findIndex((o, k) => k < i && o.days.some(d => t.rows[d]))
    if (j >= 0) { t.overlaps = j; add({ kind: 'separate', table: i, text: t.name, does: 'ask' }) }
  })
  return { tables, problems }
}

/** The pastor's answers in the preview. */
export type ImportAnswers = {
  /** Problem ids ticked "leave it out". */
  leaveOut?: number[]
  /** A table merged into another table's service, into one of its sittings (index) or a new sitting (asked, never guessed). */
  merge?: Record<number, { into: number; sitting: number | 'new' }>
  /** A service name the pastor typed for a table. */
  names?: Record<number, string>
  /** The `nhap` entry for this file. */
  source?: Imported
}

/** The `nhap` entry when this file (same path, same text hash) was imported before: the page asks (ROSTER_IMPORTED). */
export const importedBefore = (setup: RosterSetup | null, tep: string, dau: string): Imported | undefined =>
  setup?.nhap.find(n => n.tep === tep && n.dau === dau)

/**
 * The tables as a setup (added to `base` when the church has a roster) and each year's cells and off days, ready for
 * `writeYear`. Every imported name is the pastor's (locked); imported columns are items with `cach_chia: { kieu: tu_nhap }`,
 * one person per name the fullest cell had. A table whose columns change gets a version from that day, so the days before
 * keep their columns. A table with no days (no year) is left out. `base` is not changed.
 */
export function proposeSetup(tables: ImportTable[], answers: ImportAnswers, base: RosterSetup | null = null): { setup: RosterSetup; years: Record<number, { cells: Cells; offDays: OffDays }> } {
  const leave = new Set(answers.leaveOut ?? [])
  const used = (tables.map((t, i) => (t.days.length ? i : -1))).filter(i => i >= 0)
  const nextId = ids(base)
  // Each table's root: itself, or the table it is merged into (a chain followed; a loop or a bad target: its own service).
  const root = (i: number): number => {
    const seen = new Set<number>()
    let k = i
    while (answers.merge?.[k] && used.includes(answers.merge[k].into) && !seen.has(k)) { seen.add(k); k = answers.merge[k].into }
    return seen.has(k) ? i : k
  }
  const slots = (c: ImportCell[]) => c.map(x => (x.problem !== undefined && leave.has(x.problem) ? x.instead ?? null : x.text)).filter((x): x is string => x !== null && x !== '')

  type Col = { item: Item; sitting: string }
  const services: { s: Service; members: number[] }[] = []
  const colsOf = new Map<number, Col[]>() // per table: its columns' items
  for (const i of used.filter(i => root(i) === i)) {
    const t = tables[i]
    const s: Service = { id: nextId('b'), ten: (answers.names?.[i]?.trim() || t.name).slice(0, 120), ngay: t.ngay, le: [{ id: nextId('l'), ten: 'Lễ 1' }], tiet_muc: [] }
    services.push({ s, members: [i] })
  }
  for (const i of used) {
    const svc = services.find(x => x.members[0] === root(i))!
    if (i !== root(i)) svc.members.push(i)
    const want = answers.merge?.[i]?.sitting
    const sitting = i === root(i) ? svc.s.le[0].id
      : want === 'new' ? (svc.s.le.push({ id: nextId('l'), ten: `Lễ ${svc.s.le.length + 1}` }), svc.s.le.at(-1)!.id)
        : (svc.s.le[typeof want === 'number' ? want : 0] ?? svc.s.le[0]).id
    const t = tables[i]
    colsOf.set(i, t.cols.map((ten, c) => {
      let name = ten, n = 1
      while (svc.s.tiet_muc.some(x => x.ten === name)) name = `${ten} ${++n}`
      const fullest = Math.max(1, ...Object.values(t.rows).map(r => slots(r.cells[c] ?? []).length))
      const item: Item = { id: nextId('t'), ten: name, so_nguoi: Math.min(50, fullest), khi: { kieu: 'moi_tuan' }, cach_chia: { kieu: 'tu_nhap' }, le: [sitting] }
      svc.s.tiet_muc.push(item)
      return { item, sitting }
    }))
  }
  for (const { s, members } of services) {
    if (members.length > 1) s.ngay = ngayOf([...new Set(members.flatMap(m => tables[m].days))].sort()).ngay
    if (s.le.length === 1) for (const t of s.tiet_muc) delete t.le
  }

  // Versions: the base's days (or the first imported day) and every day a table's columns change.
  const period = (t: ImportTable, d: Day) => [...t.periods].reverse().find(p => p.tu <= d) ?? t.periods[0]
  const first = used.flatMap(i => tables[i].days).sort()[0]
  const tus = [...new Set([...(base ? base.phien.map(v => v.tu) : first ? [first] : []), ...used.flatMap(i => tables[i].periods.slice(1).map(p => p.tu))])].sort()
  if (!tus.length) tus.push(base?.phien[0].tu ?? '1970-01-01')
  const phien: Version[] = tus.map(tu => {
    const from = base ? versionOn(base, tu) : null
    const buoi = [...(from ? structuredClone(from.buoi) : []), ...services.map(({ s, members }) => ({
      ...structuredClone(s),
      tiet_muc: members.flatMap(m => period(tables[m], tu).cols.map(c => structuredClone(colsOf.get(m)![c].item)))
    }))]
    return { ...(from ? structuredClone(from) : {}), tu, buoi }
  })
  const setup: RosterSetup = base
    ? { ...structuredClone(base), phien, nhap: [...structuredClone(base.nhap), ...(answers.source ? [answers.source] : [])] }
    : { loai: MARKER, phien_ban: FORMAT, phien, danh_sach: [], luat: [], nhap: answers.source ? [answers.source] : [] }

  const years: Record<number, { cells: Cells; offDays: OffDays }> = {}
  for (const { s, members } of services) for (const m of members) for (const [day, row] of Object.entries(tables[m].rows)) {
    const y = (years[+day.slice(0, 4)] ??= { cells: {}, offDays: {} })
    if (row.off && !leave.has(row.off.problem)) y.offDays[offKey(s.id, day)] = row.off.reason
    row.cells.forEach((c, i) => {
      const names = slots(c)
      const col = colsOf.get(m)![i]
      if (names.length) y.cells[cellKey(s.id, day, columnKey(col.sitting, col.item.id))] = names.map(text => ({ text, locked: true }))
    })
  }
  return { setup, years }
}

/** New ids above every id the base uses (`b`, `l`, `t`…), so an id never points at two things. */
function ids(base: RosterSetup | null): (p: string) => string {
  const top: Record<string, number> = {}
  const all = base ? [...base.danh_sach.map(l => l.id), ...base.phien.flatMap(v => v.buoi.flatMap(s =>
    [s.id, ...s.le.map(l => l.id), ...s.tiet_muc.flatMap(t => [t.id, ...(t.phan ?? []).map(p => p.id)])]))] : []
  for (const id of all) { const m = /^([a-z])(\d+)$/.exec(id); if (m) top[m[1]] = Math.max(top[m[1]] ?? 0, +m[2]) }
  return p => `${p}${(top[p] = (top[p] ?? 0) + 1)}`
}
