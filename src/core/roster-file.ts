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
export type YearTable = Table & { days: Day[]; titles: string[]; head: string[]; since?: true }
// `since`: the first table of one period when the service has more than one this year (read from the shape, never from a
// heading's words: an item's name is the pastor's text and may start with `từ `, T-412).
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
export function slotToMd(text: string, bold = false, links = true): string {
  if (text === '' || text === '-') return text
  const esc = (s: string) => s.replace(/\r\n?/g, '\n').replace(ESC, c => '\\' + c).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')
  // A [[link]] stays a link (the pastor's decision, GOAL Clarifications 2026-12-19): written as typed, only an alias pipe as
  // `\|`, the way Obsidian reads a link inside a table cell. A link with `\`, a bracket or a line break inside is escaped.
  // `links` false: headings and column titles stay plain text, as before (T-430 finding 5).
  let md = '', at = 0
  for (const m of links ? text.matchAll(/\[\[[^[\]\\\n]*\]\]/g) : []) {
    md += esc(text.slice(at, m.index)) + m[0].replace(/\|/g, '\\|')
    at = m.index + m[0].length
  }
  md += esc(text.slice(at))
  if (/^(?:[-+]|\d+\.)/.test(text)) md = '\\' + md // a list mark at the start
  return bold ? `**${md}**` : md
}

// Characters, with `\x` pairs kept together, so an escaped `|`, `,` or `*` is never taken as a mark.
// A [[link]] as `slotToMd` writes it (alias pipe as `\|`) is one token: its `,` and `\|` are never marks.
const tokens = (s: string): string[] => s.match(/\[\[(?:\\\||[^[\]\\\n|])*\]\]|\\[\s\S]|[\s\S]/g) ?? []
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
  const decode = (x: string) => x.replace(/\\([\\|*_~=[\]`#,])|&(lt|amp);|<br\s*\/?>/gi, (_m, esc?: string, ent?: string) =>
    esc ?? (ent ? (ent.toLowerCase() === 'lt' ? '<' : '&') : '\n'))
  // Link tokens (the only tokens longer than 2) keep their text; only the alias pipe is unescaped.
  let text = '', run = ''
  for (const t of tokens(s)) if (t.length > 2) { text += decode(run) + t.replace(/\\\|/g, '|'); run = '' } else run += t
  return { text: text + decode(run), bold }
}

/** The lock rule: a slot is the pastor's when bold, or `-`, or its text differs from what the machine put (or it put nothing). */
export const isLocked = (slot: { text: string; bold: boolean }, recorded: unknown): boolean =>
  slot.text !== '' && (slot.bold || slot.text === '-' || recorded !== slot.text)

// ---- the tables the setup wants ----

const pad = (n: number) => String(n).padStart(2, '0')
const dm = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
export const nameOf = (setup: RosterSetup, buoi: string) => {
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
      // A rename from a day (US5) starts a new table too, so the days before keep their old column titles (T-413).
      const cols = columnsOf(s)
      const key = JSON.stringify([cols, [...cols.main, ...cols.sparse.flatMap(x => x.cot)].map(c => columnTitle(s, c)), cols.sparse.map(x => s.tiet_muc.find(t => t.id === x.item)?.ten)])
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
          tables.push({ buoi: id, tiet_muc: sp.item, tu, den, cot: sp.cot, days: ds, titles: sp.cot.map(c => columnTitle(last, c)), head: [`### ${slotToMd(item.ten, false, false)}`] })
      }
      return tables
    }).filter(ts => ts.length)
    if (mine.length > 1) for (const ts of mine) { ts[0].head.unshift(`### từ ${dm(ts[0].tu)}`); ts[0].since = true }
    if (mine.length) mine[0][0].head.unshift(`## ${slotToMd(nameOf(setup, id), false, false)}`) // names as plain text, like cells (T-430 finding 5)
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
  // A reason of only `—` or `–` is kept as typed (mdToSlot reads a lone dash as the empty-on-purpose `-`; T-435 finding 6).
  const why = inner?.slice(1).trim()
  return { day, cells, ...(inner !== null ? { off: why === '—' || why === '–' ? why : mdToSlot(inner.slice(1)).text } : {}) }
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
const headMd = (t: YearTable) => line(['Ngày', ...t.titles.map(x => slotToMd(x, false, false))])
const tableLines = (t: YearTable, cells: Cells, off: OffDays) =>
  [headMd(t), line(['---', ...t.cot.map(() => '---')]), ...t.days.map(d => rowMd(t, d, cells, off))]

// ---- the body as text and tables ----

type TableChunk = { k: number; lines: string[]; next: string[] }
type Chunk = { text: string } | TableChunk
const blank = (l: string) => strip(l).trim() === ''
/**
 * The body split into the pastor's text and the app's tables (a table whose first header cell is `Ngày`), lines with endings.
 * `next`: when the table ends at blank lines, the `|` lines right after them (`readYear` checks for a blank line typed inside the table).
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
      const next: string[] = []
      if (n > j) for (let q = n; q < lines.length && !blank(lines[q]) && lines[q].includes('|'); q++) next.push(lines[q])
      out.push({ text }, { k: k++, lines: lines.slice(i, j), next })
      text = ''
      i = j
    } else text += lines[i++]
  }
  out.push({ text })
  return out
}
const tablesOf = (body: string) => chunksOf(body).filter((c): c is TableChunk => 'k' in c)

/**
 * A blank line typed inside table `t`: after the blank lines, the first dated row (undated rows before it are skipped, a
 * separator line ends the look) has no more cells than the table and its day is inside the table's own tu..den.
 */
function gapIn(next: string[], t: Table, year: number): boolean {
  for (const l of next) {
    if (isSep(l)) return false
    const r = readRow(l, year)
    if (r.day) return cellsOf(l).length <= t.cot.length + 1 && r.day >= t.tu && r.day <= t.den
  }
  return false
}

/** Per body row of a table: was it read into cells by `readYear`? Only the first row of a day inside the table's own range is. */
function readFlags(rows: string[], was: Table, year: number): boolean[] {
  const seen = new Set<Day>()
  return rows.map(l => {
    const d = readRow(l, year).day
    if (!d || d < was.tu || d > was.den || seen.has(d)) return false
    seen.add(d)
    return true
  })
}

/** Does a table of the year file hold a row with text that `readYear` did not read (no date, a day outside the table's
 *  range, a day twice)? Such rows are not counted in its cells, so `Xoá lịch năm` must not say the year has no names (T-448). */
export function unreadText(note: Pick<Note, 'data' | 'body'>, year: number): boolean {
  const bang = readBang(note.data.bang), tables = tablesOf(note.body)
  if (!bang || tables.length !== bang.length) return false
  return tables.some(({ lines }, k) => {
    const rows = lines.slice(2), read = readFlags(rows, bang[k], year)
    return rows.some((l, i) => !read[i] && cellsOf(l).some(c => c !== ''))
  })
}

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
export function readYear(note: Pick<Note, 'data' | 'body' | 'error'>, setup: RosterSetup, year: number): { cells: Cells; offDays: OffDays; problems: YearProblem[] } {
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
  tables.forEach(({ lines, next }, k) => {
    const t = bang[k], width = t.cot.length + 1
    if (gapIn(next, t, year) || cellsOf(lines[0]).length !== width || lines.slice(2).some(l => cellsOf(l).length > width))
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
 * the line's own ending. A table whose columns changed is rewritten row by row too (header and separator new). A table the
 * setup no longer has goes (its cells too: ask first with `lostCells`); a new one goes after the table before it. A
 * ROSTER_TABLE table is kept as it is. The pastor's rows `readYear` did not read stay as text when they fit the table's
 * header; the ones that go are what `droppedRows` reports (ask first). Throws on a file `readYear` refuses.
 */
export function writeYear(old: Note | null, setup: RosterSetup, year: number, cells: Cells, offDays: OffDays): { data: Record<string, unknown>; body: string } {
  const { data, body } = build(old, setup, year, cells, offDays)
  return { data, body }
}

/** One row of the pastor's that `readYear` did not read and a `writeYear` with this setup would drop: ask before saving. */
export type DroppedRow = { where: string; buoi: string; row: string }

/**
 * The pastor's rows (text in them, not read into cells: no date, a date outside the table's range, a day twice) that saving
 * `old` with `setup` would drop: in a table the setup no longer has, or wider than a table's new header. `[]` when `old` is
 * null or `readYear` refuses it (nothing is written then). Names in rows that were read are `lostCells`' job.
 */
export function droppedRows(old: Note | null, setup: RosterSetup, year: number): DroppedRow[] {
  if (!old || readYear(old, setup, year).problems.some(p => p.code !== 'ROSTER_TABLE')) return []
  return build(old, setup, year, {}, {}).dropped
}

function build(old: Note | null, setup: RosterSetup, year: number, cells: Cells, offDays: OffDays): { data: Record<string, unknown>; body: string; dropped: DroppedRow[] } {
  const want = yearTables(setup, year)
  const eol = old?.eol ?? '\n'
  const unit = (t: YearTable, head = t.head) => [...head.flatMap(h => [h, '']), ...tableLines(t, cells, offDays)].map(l => l + eol).join('')
  if (!old) return {
    data: { loai: YEAR_MARKER, nam: year, bang: want.map(bangOf), may_xep: {}, khong_xep: [] },
    body: want.map(t => unit(t)).join(eol),
    dropped: []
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
  const bang: Table[] = [], dropped: DroppedRow[] = []
  const drop = (t: Table) => (l: string) => {
    if (cellsOf(l).some(c => c !== '')) dropped.push({ where: nameOf(setup, t.buoi), buoi: t.buoi, row: strip(l) })
  }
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
    } else if (!m) {
      // The table goes: its read rows' names are lostCells' job, the rows it did not read are reported here.
      const rows = ch.lines.slice(2), read = readFlags(rows, oldBang[ch.k], year)
      rows.forEach((l, i) => { if (!read[i]) drop(oldBang[ch.k])(l) })
      continue
    } else {
      const t = want[m.j]
      out += mergeRows(ch.lines, t, oldBang[ch.k], year, cells, offDays, may, eol, !m.exact, drop(oldBang[ch.k]))
      bang.push(bangOf(t))
    }
    if (m) for (const c of after.get(m.j) ?? []) insert(c, false)
  }
  return { data: { ...old.data, bang }, body: out, dropped }
}

/**
 * One table rewritten row by row: an unchanged row keeps its bytes; the pastor's rows the setup does not know are kept.
 * Only the first row of a day inside the old table's own range was read into cells. A read row goes when it is outside the
 * new range, or when the columns changed (`whole`) and its day is not wanted (its names: ask first with `lostCells`). A row
 * that was not read is the pastor's text: kept when it has no more cells than the new header and its cells sit under the
 * same columns as before, else `drop` (ask first).
 */
function mergeRows(lines: string[], t: YearTable, was: Table, year: number, cells: Cells, off: OffDays, may: Record<string, unknown>, eol: string,
  whole: boolean, drop: (l: string) => void): string {
  const head = !whole && cellsOf(lines[0]).map(c => mdToSlot(c).text).join('|') === ['Ngày', ...t.titles].join('|') ? lines[0] : headMd(t) + (ending(lines[0]) || eol)
  const sep = whole ? line(['---', ...t.cot.map(() => '---')]) + (ending(lines[1]) || eol) : lines[1]
  const want = new Map(t.days.map(d => [d, rowMd(t, d, cells, off)]))
  const used = new Set<Day>()
  const rows: { day: Day; text: string; end: string }[] = []
  const body = lines.slice(2), read = readFlags(body, was, year)
  // An unread row stays only when its cells still sit under the same columns (a column added in front would move them).
  const fits = (l: string) => {
    const n = cellsOf(l).length - 1
    return n <= t.cot.length && (!whole || t.cot.slice(0, n).join('|') === was.cot.slice(0, n).join('|'))
  }
  // A changed row: only its changed cells are written; the others keep their bytes (links, italics, tags, spacing; T-435
  // finding 7). Equal cellMd means equal slots and locks, so the lock rule reads the kept cell the same. A row whose pipes
  // are not the usual `| a | b |` shape is written whole.
  const keepCells = (l: string, d: Day, r: Row): string => {
    const fresh = [dateMd(d, off[offKey(t.buoi, d)]), ...t.cot.map(c => cellMd(cells[cellKey(t.buoi, d, c)]))]
    const old = [dateMd(d, r.off), ...t.cot.map((c, i) => cellMd(slotsOf(r.cells[i] ?? '', d, c, may)))]
    if (old.every((x, i) => x === fresh[i])) return strip(l)
    const parts = splitRaw(strip(l), '|')
    if (parts.length !== fresh.length + 2 || parts[0].trim() || parts[parts.length - 1].trim()) return line(fresh)
    return parts.map((p, i) => (i === 0 || i === parts.length - 1 || old[i - 1] === fresh[i - 1] ? p : fresh[i - 1] ? ` ${fresh[i - 1]} ` : ' ')).join('|')
  }
  body.forEach((l, i) => {
    const r = readRow(l, year), end = ending(l) || eol
    const day = r.day ?? rows[rows.length - 1]?.day ?? ''
    const d = read[i] ? r.day! : null
    if (d && want.has(d)) {
      used.add(d)
      rows.push({ day, text: whole ? want.get(d)! : keepCells(l, d, r), end })
    } else if (d) { if (!whole && d >= t.tu && d <= t.den) rows.push({ day, text: strip(l), end }) }
    else if (fits(l)) rows.push({ day, text: strip(l), end })
    else drop(l)
  })
  for (const d of t.days) if (!used.has(d)) rows.push({ day: d, text: want.get(d)!, end: eol })
  rows.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  // The table's last line keeps the old last line's ending (none at the very end of a body); every other line has one.
  const out = [strip(head), strip(sep), ...rows.map(r => r.text)]
  const ends = [ending(head) || eol, ending(sep) || eol, ...rows.map(r => r.end)]
  ends[out.length - 1] = ending(lines[lines.length - 1])
  return out.map((l, i) => l + ends[i]).join('')
}

/** The keys of cells with a name in `before` that `after` no longer has (US5: "Sẽ mất <n> ô đã có tên"). */
export function lostCells(before: Cells, after: Cells): string[] {
  const named = (s: Slot[] = []) => s.map(x => x.text).filter(x => x !== '' && x !== '-')
  return Object.keys(before).filter(k => named(before[k]).some(x => !named(after[k]).includes(x)))
}

// ---- a person's new name (T-462) ----

/** A name the roster files cannot hold: over 120 letters (the setup file would be refused) or only a dash (an empty place). */
export const badRosterName = (name: string): boolean => [...name].length > 120 || /^[-—–]$/.test(name)

/** `plain` false: two people share the old name, so a slot that is only that text is left (and counted in `kept`).
 *  `link`: new shown words in a link to this person. `follows`: a link the file rename itself will change (counted only). */
export type NameChange = { from: string; to: string; plain: boolean; link: (md: string) => string; follows: (md: string) => boolean }

/**
 * The year file after a person got a new name: in the rows `readYear` reads, every slot whose whole text is the old name, and
 * the shown words of links to the person. Edited in place, so every other byte stays (unlike `writeYear`, which builds whole
 * cells and follows the setup's tables). `may_xep` and `khong_xep` follow, so no slot's lock changes. `cells`: cells that get the new name;
 * `kept`: cells left because the name is shared; `unread`: the old name is in a place the app does not read (a broken file or
 * table, a row without its own day). `data` and `body` are null when nothing changes.
 * An old name no cell can hold (`badRosterName`, so also the empty mark `-`) matches no slot: only links follow (T-465).
 */
export function renameInYear(note: Pick<Note, 'data' | 'body' | 'error'>, setup: RosterSetup, year: number, c: NameChange):
  { data: Record<string, unknown> | null; body: string | null; cells: number; kept: number; unread: boolean } {
  const none = { data: null, body: null, cells: 0, kept: 0, unread: false }
  const { problems } = readYear(note, setup, year), held = !badRosterName(c.from)
  if (problems.some(p => p.code === 'ROSTER_NOT_OURS')) return none
  if (problems.some(p => p.code === 'ROSTER_BROKEN')) return { ...none, unread: held && note.body.normalize('NFC').includes(c.from) }
  const broken = new Set(problems.map(p => p.table)), bang = readBang(note.data.bang)!
  const may = { ...(note.data.may_xep as Record<string, unknown> | undefined) }
  let cells = 0, kept = 0, unread = false
  const is = (text: unknown) => held && typeof text === 'string' && text.normalize('NFC') === c.from
  const inRow = (l: string) => cellsOf(l).flatMap(x => splitRaw(x, ',')).some(x => is(mdToSlot(x).text))

  const cell = (md: string, at: string): string => {
    const mid = md.trim(), t = tokens(mid)
    const whole = t.length > 4 && t[0] === '*' && t[1] === '*' && t[t.length - 2] === '*' && t[t.length - 1] === '*' && !t.slice(2, -2).includes('*')
    const i0 = md.length - md.trimStart().length + (whole ? 2 : 0), i1 = i0 + mid.length - (whole ? 4 : 0)
    let left = false, follows = false
    const slots = splitRaw(md.slice(i0, i1), ',').map((raw, i) => {
      const s = mdToSlot(raw), key = `${at}|${i}`
      const put = (x: string) => raw.slice(0, raw.length - raw.trimStart().length) + x + raw.slice(raw.trimEnd().length)
      let next = raw
      if (!is(s.text)) next = tokens(raw).map(x => (x.length > 2 ? c.link(x) : x)).join('')
      else if (c.plain) next = put(slotToMd(c.to, s.bold))
      else left = true
      follows ||= tokens(raw).some(x => x.length > 2 && c.follows(x))
      if (next === raw) return raw
      const n = mdToSlot(next), was = isLocked({ ...s, bold: s.bold || whole }, may[key])
      if (may[key] === s.text) may[key] = n.text
      // The machine had put the new name here and the pastor wrote the old one over it: bold now says it is still the pastor's.
      return was && !isLocked({ ...n, bold: n.bold || whole }, may[key]) ? put(`**${next.trim()}**`) : next
    }).join(',')
    if (left) kept++
    const out = md.slice(0, i0) + slots + md.slice(i1)
    if (out !== md || follows) cells++
    return out
  }

  const body = chunksOf(note.body).map(ch => {
    if ('text' in ch) return ch.text
    if (broken.has(ch.k)) { unread ||= ch.lines.some(inRow); return ch.lines.join('') }
    const t = bang[ch.k], rows = ch.lines.slice(2), read = readFlags(rows, t, year)
    return ch.lines.slice(0, 2).join('') + rows.map((l, r) => {
      if (!read[r]) { unread ||= inRow(l); return l }
      const day = readRow(l, year).day!, parts = splitRaw(strip(l), '|')
      const first = strip(l).trimStart().startsWith('|') ? 2 : 1 // the part of the first column after the date
      t.cot.forEach((col, i) => { if (parts[first + i] !== undefined) parts[first + i] = cell(parts[first + i], `${day}|${col}`) })
      return parts.join('|') + ending(l)
    }).join('')
  }).join('')

  const off = note.data.khong_xep
  const khong = Array.isArray(off) ? off.map(x => {
    const n: unknown = x && typeof x === 'object' ? x.nguoi : null
    if (typeof n !== 'string') return x
    const to = is(n) ? (c.plain ? c.to : n) : c.link(n)
    return to === n ? x : { ...x, nguoi: to }
  }) : null
  const moved = !!khong && khong.some((x, i) => x !== (off as unknown[])[i])
  if (body === note.body && !moved) return { ...none, cells, kept, unread }
  return { data: { ...note.data, ...(note.data.may_xep ? { may_xep: may } : {}), ...(moved ? { khong_xep: khong } : {}) }, body, cells, kept, unread }
}
