// One roster year, `Roster/Lịch phục vụ/<năm>.md` (plan 10a, "Files in the vault", "Whose cell is it (the lock)", "Core").
// The body's tables hold the cell text; the frontmatter's `bang` says which column is which. Pure core (CONSTITUTION 11).
import type { Note } from './note'
import { columnsOf, columnTitle, type ColumnKey, type RosterSetup, type Service } from './roster'
import { dayNum, dayText, isDay, itemDays, meetingDays, type Day } from './roster-dates'

export const YEAR_MARKER = 'lich-phuc-vu-nam'

/** One slot of a cell: '' not filled yet, '-' empty on purpose, else text. `locked` = the pastor's (written bold). */
export type Slot = { text: string; locked: boolean }
/** Keyed by `cellKey`: the service id is part of the key, so two services on one day never share a cell. */
export type Cells = Record<string, Slot[]>
/** Keyed by `offKey`; the value is the reason (may be ''). */
export type OffDays = Record<string, string>
/** One entry of `bang`: one table of the body. */
export type Table = { buoi: string; tiet_muc?: string; tu: Day; den: Day; cot: ColumnKey[] }
/** A table as the setup wants it this year: its days, column titles and the heading lines written before it in a new file. */
export type YearTable = Table & { days: Day[]; titles: string[]; head: string[] }
/** `table` is the body table's index for ROSTER_TABLE (that table is read only and kept byte for byte). */
export type YearProblem = { code: 'ROSTER_NOT_OURS' | 'ROSTER_BROKEN' | 'ROSTER_TABLE'; where: string; buoi?: string; table?: number }

export const cellKey = (buoi: string, day: Day, col: ColumnKey): string => `${buoi}|${day}|${col}`
export const offKey = (buoi: string, day: Day): string => `${buoi}|${day}`

// ---- escapes ----

const ESC = /[\\|*_~=[\]`#,]/g

/**
 * A slot's text as markdown, exact round trip with `mdToSlot` for any text without spaces at its ends (callers trim).
 * `-` stays the empty-on-purpose mark and is never bold.
 */
export function slotToMd(text: string, bold = false): string {
  if (text === '' || text === '-') return text
  let md = text.replace(/\r\n?/g, '\n').replace(ESC, c => '\\' + c).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')
  if (/^(?:[-+]|\d+\.)/.test(text)) md = '\\' + md // a list mark at the start
  return bold ? `**${md}**` : md
}

// Characters, with `\x` pairs kept together, so an escaped `|`, `,` or `*` is never taken as a mark.
const tokens = (s: string): string[] => s.match(/\\[\s\S]|[\s\S]/g) ?? []
const splitRaw = (s: string, sep: string): string[] => {
  const out = ['']
  for (const t of tokens(s)) if (t === sep) out.push(''); else out[out.length - 1] += t
  return out
}

/** A cell's slot from markdown: bold when wrapped in `**`; `—` and `–` read as `-`; only the escapes `slotToMd` writes are undone. */
export function mdToSlot(md: string): { text: string; bold: boolean } {
  let s = md.trim(), bold = false
  const t = tokens(s)
  if (t.length > 4 && t[0] === '*' && t[1] === '*' && t[t.length - 2] === '*' && t[t.length - 1] === '*') {
    s = t.slice(2, -2).join('').trim()
    bold = true
  }
  if (s === '-' || s === '—' || s === '–') return { text: '-', bold }
  if (/^\\(?:[-+]|\d+\.)/.test(s)) s = s.slice(1)
  const text = s.replace(/\\([\\|*_~=[\]`#,])|&(lt|amp);|<br\s*\/?>/gi, (_m, esc?: string, ent?: string) =>
    esc ?? (ent ? (ent.toLowerCase() === 'lt' ? '<' : '&') : '\n'))
  return { text, bold }
}

/** The lock rule: a slot is the pastor's when bold, or `-`, or its text differs from what the machine put (or it put nothing). */
export const isLocked = (slot: { text: string; bold: boolean }, recorded: unknown): boolean =>
  slot.text !== '' && (slot.bold || slot.text === '-' || recorded !== slot.text)

// ---- the tables the setup wants ----

const pad = (n: number) => String(n).padStart(2, '0')
const dm = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
const nameOf = (setup: RosterSetup, buoi: string) => {
  for (const v of [...setup.phien].reverse()) { const s = v.buoi.find(x => x.id === buoi); if (s) return s.ten }
  return buoi
}

/**
 * The year's tables in body order: per service (in the order services first appear), per run of versions with the same
 * columns, the main table then each sparse item's own table. Only tables with columns and days: no empty table.
 */
export function yearTables(setup: RosterSetup, year: number): YearTable[] {
  const from = `${year}-01-01`, to = `${year}-12-31`
  const periods = setup.phien.map((v, i) => {
    const next = setup.phien[i + 1]?.tu
    const end = next ? dayText(dayNum(next) - 1) : to
    return { v, a: i === 0 || v.tu < from ? from : v.tu, b: end < to ? end : to }
  }).filter(p => p.a <= p.b)
  const ids = [...new Set(periods.flatMap(p => p.v.buoi.map(s => s.id)))]
  const out: YearTable[] = []
  for (const id of ids) {
    type Sub = { s: Service; v: (typeof periods)[number]['v']; a: Day; b: Day }
    const groups: { key: string; subs: Sub[] }[] = []
    let prevIn = false
    for (const p of periods) {
      const s = p.v.buoi.find(x => x.id === id)
      if (!s) { prevIn = false; continue }
      const key = JSON.stringify(columnsOf(s))
      const g = groups[groups.length - 1]
      if (prevIn && g.key === key) g.subs.push({ s, v: p.v, a: p.a, b: p.b })
      else groups.push({ key, subs: [{ s, v: p.v, a: p.a, b: p.b }] })
      prevIn = true
    }
    const days = (f: (x: Sub) => Day[], subs: Sub[]) => [...new Set(subs.flatMap(f))].sort()
    const mine: YearTable[][] = groups.map(g => {
      const last = g.subs[g.subs.length - 1].s, tu = g.subs[0].a, den = g.subs[g.subs.length - 1].b
      const cols = columnsOf(last), tables: YearTable[] = []
      const main = days(x => meetingDays(x.s, x.v, x.a, x.b), g.subs)
      if (cols.main.length && main.length)
        tables.push({ buoi: id, tu, den, cot: cols.main, days: main, titles: cols.main.map(c => columnTitle(last, c)), head: [] })
      for (const sp of cols.sparse) {
        const item = last.tiet_muc.find(t => t.id === sp.item)!
        const ds = days(x => itemDays(x.s.tiet_muc.find(t => t.id === sp.item)!.khi, x.s, x.v, x.a, x.b), g.subs)
        if (sp.cot.length && ds.length)
          tables.push({ buoi: id, tiet_muc: sp.item, tu, den, cot: sp.cot, days: ds, titles: sp.cot.map(c => columnTitle(last, c)), head: [`### ${item.ten}`] })
      }
      return tables
    }).filter(ts => ts.length)
    if (mine.length > 1) for (const ts of mine) ts[0].head.unshift(`### từ ${dm(ts[0].tu)}`)
    if (mine.length) mine[0][0].head.unshift(`## ${nameOf(setup, id)}`)
    out.push(...mine.flat())
  }
  return out
}

// ---- rows ----

const line = (cells: string[]) => '|' + cells.map(c => (c ? ` ${c} ` : ' ')).join('|') + '|'
const strip = (l: string) => l.replace(/\r?\n$/, '')
const ending = (l: string) => /\r?\n$/.exec(l)?.[0] ?? ''

/** The cells of a table line, without the outer pipes. */
function cellsOf(l: string): string[] {
  const t = strip(l).trim()
  const parts = splitRaw(t, '|')
  if (t.startsWith('|')) parts.shift()
  if (parts.length > 1 && parts[parts.length - 1] === '') parts.pop()
  return parts.map(p => p.trim())
}
/** A table's separator line (`| --- | :-: |`), checked cell by cell: no regex that backtracks on a long line. */
const isSep = (l: string) => cellsOf(l).every(c => /^:?-+:?$/.test(c))

type Row = { day: Day | null; off?: string; cells: string[] }
/** A body row: `dd/mm` (bold allowed) and an optional ` (nghỉ: <lý do>)`; a date that is not a real day of `year` gives day null. */
function readRow(l: string, year: number): Row {
  const [date = '', ...cells] = cellsOf(l)
  const t = tokens(date)
  const plain = t.length > 4 && t[0] === '*' && t[1] === '*' && t[t.length - 2] === '*' && t[t.length - 1] === '*' ? t.slice(2, -2).join('').trim() : date
  const m = /^(\d{1,2})\/(\d{1,2})/.exec(plain)
  const day = m ? `${year}-${pad(+m[2])}-${pad(+m[1])}` : ''
  // After the date: nothing, or ` (nghỉ)` / ` (nghỉ: <lý do>)`. Plain string code: a regex here backtracked on long spaces.
  const rest = m ? plain.slice(m[0].length).trimStart() : ''
  const inner = rest.startsWith('(nghỉ') && rest.endsWith(')') ? rest.slice('(nghỉ'.length, -1).trim() : null
  if (!m || !isDay(day) || (rest !== '' && (inner === null || (inner !== '' && !inner.startsWith(':'))))) return { day: null, cells }
  return { day, cells, ...(inner !== null ? { off: mdToSlot(inner.slice(1)).text } : {}) }
}

const slotsOf = (md: string, day: Day, col: ColumnKey, may: Record<string, unknown>): Slot[] => {
  // A whole cell made bold by hand (Ctrl+B on `A, B`): unwrap it first, every slot in it is the pastor's.
  const t = tokens(md.trim())
  const whole = t.length > 4 && t[0] === '*' && t[1] === '*' && t[t.length - 2] === '*' && t[t.length - 1] === '*' && !t.slice(2, -2).includes('*')
  const slots = splitRaw(whole ? t.slice(2, -2).join('') : md, ',').map((x, i) => {
    const s = mdToSlot(x)
    return { text: s.text, locked: isLocked({ ...s, bold: s.bold || whole }, may[`${day}|${col}|${i}`]) }
  })
  while (slots.length && slots[slots.length - 1].text === '') slots.pop()
  return slots
}
const cellMd = (slots: Slot[] = []) => {
  const s = [...slots]
  while (s.length && s[s.length - 1].text === '') s.pop()
  return s.map(x => slotToMd(x.text, x.locked)).join(', ')
}
const dateMd = (d: Day, off: string | undefined) => (off === undefined ? dm(d) : `${dm(d)} (nghỉ: ${slotToMd(off)})`)
const rowMd = (t: Table, d: Day, cells: Cells, off: OffDays) =>
  line([dateMd(d, off[offKey(t.buoi, d)]), ...t.cot.map(c => cellMd(cells[cellKey(t.buoi, d, c)]))])
const headMd = (t: YearTable) => line(['Ngày', ...t.titles.map(x => slotToMd(x))])
const tableLines = (t: YearTable, cells: Cells, off: OffDays) =>
  [headMd(t), line(['---', ...t.cot.map(() => '---')]), ...t.days.map(d => rowMd(t, d, cells, off))]

// ---- the body as text and tables ----

type Chunk = { text: string } | { k: number; lines: string[]; gap?: true }
const blank = (l: string) => strip(l).trim() === ''
/**
 * The body split into the pastor's text and the app's tables (a table whose first header cell is `Ngày`), lines with endings.
 * `gap`: the table ends at a blank line and a dated row comes after it (a blank line typed inside the table).
 */
function chunksOf(body: string): Chunk[] {
  const lines = body.match(/[^\n]*\n|[^\n]+$/g) ?? []
  const out: Chunk[] = []
  let text = '', k = 0
  for (let i = 0; i < lines.length;) {
    if (lines[i].includes('|') && i + 1 < lines.length && isSep(lines[i + 1]) && mdToSlot(cellsOf(lines[i])[0] ?? '').text === 'Ngày') {
      let j = i + 2
      while (j < lines.length && !blank(lines[j]) && lines[j].includes('|')) j++
      let n = j
      while (n < lines.length && blank(lines[n])) n++
      const gap = n > j && n < lines.length && lines[n].includes('|') && /^\d{1,2}\/\d{1,2}/.test(mdToSlot(cellsOf(lines[n])[0] ?? '').text)
      out.push({ text }, { k: k++, lines: lines.slice(i, j), ...(gap ? { gap: true as const } : {}) })
      text = ''
      i = j
    } else text += lines[i++]
  }
  out.push({ text })
  return out
}
const tablesOf = (body: string) => chunksOf(body).filter((c): c is { k: number; lines: string[]; gap?: true } => 'k' in c)

const readBang = (x: unknown): Table[] | null =>
  Array.isArray(x) && x.every(t => typeof t === 'object' && t !== null && typeof t.buoi === 'string' && isDay(t.tu) && isDay(t.den) &&
    (t.tiet_muc === undefined || typeof t.tiet_muc === 'string') && Array.isArray(t.cot) && t.cot.every((c: unknown) => typeof c === 'string'))
    ? (x as Table[]) : null

// ---- read ----

/**
 * Reads a year file into its cells and off days. Any ROSTER_NOT_OURS or ROSTER_BROKEN: nothing is read and the file is
 * read only. ROSTER_TABLE: that table's header has another number of cells than its `cot` (or a row has more), so that
 * table is skipped, read only, and `writeYear` keeps it byte for byte.
 */
export function readYear(note: Note, setup: RosterSetup, year: number): { cells: Cells; offDays: OffDays; problems: YearProblem[] } {
  const cells: Cells = {}, offDays: OffDays = {}, problems: YearProblem[] = []
  const done = (code: YearProblem['code'], where = '') => ({ cells, offDays, problems: [{ code, where }] })
  if (note.error) return done('ROSTER_BROKEN')
  const d = note.data
  if (d.loai !== YEAR_MARKER) return done('ROSTER_NOT_OURS')
  const bang = readBang(d.bang), may = d.may_xep ?? {}
  if (!bang) return done('ROSTER_BROKEN', 'bang')
  // A copied year file (2027.md saved as 2028.md) keeps its old nam: dating its rows with either year would wipe names.
  if (d.nam !== year || !Number.isInteger(d.nam) || year < 1900 || year > 2100) return done('ROSTER_BROKEN', 'nam')
  if (typeof may !== 'object' || Array.isArray(may)) return done('ROSTER_BROKEN', 'may_xep')
  const tables = tablesOf(note.body)
  if (tables.length !== bang.length) return done('ROSTER_BROKEN', 'bang')
  tables.forEach(({ lines, gap }, k) => {
    const t = bang[k], width = t.cot.length + 1
    if (gap || cellsOf(lines[0]).length !== width || lines.slice(2).some(l => cellsOf(l).length > width))
      return void problems.push({ code: 'ROSTER_TABLE', where: nameOf(setup, t.buoi), buoi: t.buoi, table: k })
    for (const l of lines.slice(2)) {
      const r = readRow(l, year)
      if (!r.day || r.day < t.tu || r.day > t.den) continue // a day outside this table's own range is the pastor's text
      if (r.off !== undefined) offDays[offKey(t.buoi, r.day)] ??= r.off
      t.cot.forEach((c, i) => {
        const slots = slotsOf(r.cells[i] ?? '', r.day!, c, may as Record<string, unknown>)
        if (slots.length) cells[cellKey(t.buoi, r.day!, c)] ??= slots
      })
    }
  })
  return { cells, offDays, problems }
}

// ---- write ----

const bangOf = (t: Table): Table => ({ buoi: t.buoi, ...(t.tiet_muc ? { tiet_muc: t.tiet_muc } : {}), tu: t.tu, den: t.den, cot: [...t.cot] })
const ident = (t: Table, loose: boolean) => [t.buoi, t.tiet_muc ?? '', t.tu, loose ? '' : t.cot.join(',')].join('|')

/**
 * The year file to save, as `{ data, body }` for `serializeNote(old, data, body)`. A new file is built from the setup. An
 * old file keeps every line it can: the pastor's text between tables byte for byte, a table's header and separator, and
 * every row whose day, off reason and slots (with their locks) are unchanged; only changed rows are written again, with
 * the line's own ending. A table the setup no longer has goes (its cells too: ask first with `lostCells`); a new one goes
 * after the table before it. A ROSTER_TABLE table is kept as it is. Throws on a file `readYear` refuses.
 */
export function writeYear(old: Note | null, setup: RosterSetup, year: number, cells: Cells, offDays: OffDays): { data: Record<string, unknown>; body: string } {
  const want = yearTables(setup, year)
  const eol = old?.eol ?? '\n'
  const unit = (t: YearTable, head = t.head) => [...head.flatMap(h => [h, '']), ...tableLines(t, cells, offDays)].map(l => l + eol).join('')
  if (!old) return {
    data: { loai: YEAR_MARKER, nam: year, bang: want.map(bangOf), may_xep: {}, khong_xep: [] },
    body: want.map(t => unit(t)).join(eol)
  }
  const { problems } = readYear(old, setup, year)
  const fatal = problems.find(p => p.code !== 'ROSTER_TABLE')
  if (fatal) throw new Error(fatal.code)
  const oldBang = readBang(old.data.bang)!, may = (old.data.may_xep ?? {}) as Record<string, unknown>
  const broken = new Set(problems.map(p => p.table))

  // Match each wanted table to an old one: the same table (same columns), else the same place with other columns (rewritten whole).
  const match = new Map<number, { j: number; exact: boolean }>(), taken = new Set<number>()
  for (const exact of [true, false]) want.forEach((t, j) => {
    if (taken.has(j)) return
    const k = oldBang.findIndex((o, k) => !match.has(k) && ident(o, !exact) === ident(t, !exact))
    if (k >= 0) { match.set(k, { j, exact }); taken.add(j) }
  })
  // A new table goes after the one before it in the wanted order (-1: at the start of the body).
  const after = new Map<number, number[]>()
  want.forEach((_, j) => { if (!taken.has(j)) after.set(j - 1, [...(after.get(j - 1) ?? []), j]) })
  const seen = new Set([...match.values()].map(m => want[m.j].buoi))

  let out = ''
  const bang: Table[] = []
  const insert = (j: number, lead: boolean) => {
    const t = want[j]
    const text = unit(t, t.head.filter(h => !(h.startsWith('## ') && seen.has(t.buoi))))
    seen.add(t.buoi)
    if (lead) out += text
    else { if (out && !out.endsWith('\n')) out += eol; out += eol + text }
    bang.push(bangOf(t))
    for (const c of after.get(j) ?? []) insert(c, false)
    if (lead) out += eol
  }
  for (const c of after.get(-1) ?? []) insert(c, true)
  for (const ch of chunksOf(old.body)) {
    if ('text' in ch) { out += ch.text; continue }
    const m = match.get(ch.k)
    if (broken.has(ch.k)) {
      out += ch.lines.join('')
      bang.push(oldBang[ch.k])
    } else if (!m) continue
    else {
      const t = want[m.j]
      out += m.exact ? mergeRows(ch.lines, t, oldBang[ch.k], year, cells, offDays, may, eol) : tableLines(t, cells, offDays).map(l => l + eol).join('')
      bang.push(bangOf(t))
    }
    if (m) for (const c of after.get(m.j) ?? []) insert(c, false)
  }
  return { data: { ...old.data, bang }, body: out }
}

/**
 * One table rewritten row by row: an unchanged row keeps its bytes; the pastor's rows the setup does not know are kept.
 * Only rows inside the old table's own range were read into cells; a row outside it is the pastor's text and is kept. A row
 * goes only when it was inside the old range and is outside the new one (its names: ask first with `lostCells`).
 */
function mergeRows(lines: string[], t: YearTable, was: Table, year: number, cells: Cells, off: OffDays, may: Record<string, unknown>, eol: string): string {
  const head = cellsOf(lines[0]).map(c => mdToSlot(c).text).join('|') === ['Ngày', ...t.titles].join('|') ? lines[0] : headMd(t) + (ending(lines[0]) || eol)
  const want = new Map(t.days.map(d => [d, rowMd(t, d, cells, off)]))
  const used = new Set<Day>()
  const rows: { day: Day; text: string; end: string }[] = []
  for (const l of lines.slice(2)) {
    const r = readRow(l, year), end = ending(l) || eol
    const day = r.day ?? rows[rows.length - 1]?.day ?? ''
    const d = r.day !== null && r.day >= was.tu && r.day <= was.den ? r.day : null // set only when the row was read
    if (d && want.has(d) && !used.has(d)) {
      used.add(d)
      const now = line([dateMd(d, r.off), ...t.cot.map((c, i) => cellMd(slotsOf(r.cells[i] ?? '', d, c, may)))])
      rows.push({ day, text: now === want.get(d) ? strip(l) : want.get(d)!, end })
    } else if (!d || (d >= t.tu && d <= t.den)) rows.push({ day, text: strip(l), end })
  }
  for (const d of t.days) if (!used.has(d)) rows.push({ day: d, text: want.get(d)!, end: eol })
  rows.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  // The table's last line keeps the old last line's ending (none at the very end of a body); every other line has one.
  const out = [strip(head), strip(lines[1]), ...rows.map(r => r.text)]
  const ends = [ending(head) || eol, ending(lines[1]) || eol, ...rows.map(r => r.end)]
  ends[out.length - 1] = ending(lines[lines.length - 1])
  return out.map((l, i) => l + ends[i]).join('')
}

/** The keys of cells with a name in `before` that `after` no longer has (US5: "Sẽ mất <n> ô đã có tên"). */
export function lostCells(before: Cells, after: Cells): string[] {
  const named = (s: Slot[] = []) => s.map(x => x.text).filter(x => x !== '' && x !== '-')
  return Object.keys(before).filter(k => named(before[k]).some(x => !named(after[k]).includes(x)))
}
