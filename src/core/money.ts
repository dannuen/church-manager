// Money rules: monthly Thu/Chi in whole đồng, one year file, notes per month, the year report (spec §6.8, plan 7 decision 2).
// Pure core (CONSTITUTION rule 11); imports nothing. Integers only: no parseFloat, never a float.

// dauKy/cuoiKy: a balance typed by hand in the file (`dau_ky`, `cuoi_ky`); null = the app computes it (see `ledger`).
export type MonthRow = { month: number; thu: number | null; chi: number | null; dauKy?: number | null; cuoiKy?: number | null; note: string; warn?: string }
export type MoneyShow = { thu: boolean; chi: boolean; avgThu: boolean; avgChi: boolean }
// A NoteRec fits this shape; kept local so money.ts imports nothing.
type YearRec = { name: string; data: Record<string, unknown>; body: string; error?: string }
type Obj = Record<string, unknown>

const MAX = 999_999_999_999 // 12 digits, so 12 months add up exactly
// Only digits, or 1 to 3 digits then groups of 3 split by one kind of separator: `.`, a space or a no-break space.
const DONG = /^(?:\d+|\d{1,3}([.  ])\d{3}(?:\1\d{3})*)$/
const HEAD = /^\s*##\s+Tháng\s+(\d{1,2})\s*$/ // `## Tháng 3`, `## Tháng 03`
const BOUNDARY = /^\s*#{1,2}(?:\s|$)/ // a `# ` or `## ` line ends a month's section; `###` stays inside

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

/** The money keys of a year file month (`thu`, `chi`, `dau_ky`, `cuoi_ky`) and of a fund line (`thu`, `chi`); note.ts keeps their YAML text. */
export const MONEY_KEYS = new Set(['thu', 'chi', 'dau_ky', 'cuoi_ky'])
export type MoneyFrom = 'file' | 'box' // written in a file (YAML value) | typed in a box (text)
export type MoneyKind = 'amount' | 'balance' // thu, chi, fund line thu/chi: 0..MAX | dau_ky, cuoi_ky: -MAX..MAX

/** The text rule, the same for a file and a box: trim; a balance may lead with `-` (`-0` is 0); then DONG, at most MAX. */
function readText(input: string, kind: MoneyKind): number | null {
  let s = input.trim()
  const neg = kind === 'balance' && s.startsWith('-')
  if (neg) s = s.slice(1)
  if (!DONG.test(s)) return null
  const n = Number(s.replace(/\D/g, ''))
  return n > MAX ? null : neg && n ? -n : n
}

/**
 * The one money-reading rule (PLAN "Money reading rule"). `n` = whole đồng or null; `warn` defined = refused, the value as
 * written (MONEY_FILE on a file screen, MONEY_AMOUNT for a box). No `warn` and `n: null` = no value (missing, null, blank box).
 */
export function readMoney(v: unknown, from: MoneyFrom, kind: MoneyKind): { n: number | null; warn?: string } {
  if (from === 'box') {
    const s = String(v ?? '')
    if (!s.trim()) return { n: null }
    const n = readText(s, kind)
    return n === null ? { n: null, warn: s } : { n }
  }
  if (v === undefined || v === null) return { n: null }
  if (typeof v === 'number' && Number.isInteger(v) && v <= MAX && v >= (kind === 'balance' ? -MAX : 0)) return { n: v }
  if (typeof v === 'string') { const n = readText(v, kind); if (n !== null) return { n } }
  return { n: null, warn: typeof v === 'object' ? JSON.stringify(v) : String(v) }
}

export function formatDong(n: number): string {
  return (n < 0 ? '-' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'
}

/** A `thang` key as a month 1 to 12 (`1`, `"1"`, `"01"`), else null. */
function monthOf(key: string): number | null {
  const n = /^\d+$/.test(key) ? Number(key) : 0
  return n >= 1 && n <= 12 ? n : null
}

const lineSplit = (body: string): string[] => body.match(/[^\n]*\n|[^\n]+$/g) ?? []
const text = (l: string) => l.replace(/\r?\n$/, '')
const blank = (l: string) => !text(l).trim()

/** Each month's section: heading line index and the index of the line that ends it. The first heading of a month counts. */
function sections(lines: string[]): Map<number, { h: number; end: number }> {
  const out = new Map<number, { h: number; end: number }>()
  lines.forEach((l, h) => {
    const m = HEAD.exec(text(l).normalize('NFC'))
    const month = m ? Number(m[1]) : 0
    if (month < 1 || month > 12 || out.has(month)) return
    let end = h + 1
    while (end < lines.length && !BOUNDARY.test(text(lines[end]))) end++
    out.set(month, { h, end })
  })
  return out
}

/** Lines without the blank lines at the start and end, joined with `\n`. */
function trimmed(lines: string[]): string {
  let a = 0, b = lines.length
  while (a < b && blank(lines[a])) a++
  while (b > a && blank(lines[b - 1])) b--
  return lines.slice(a, b).map(text).join('\n')
}

export function parseYear(rec: YearRec): { year: number; rows: MonthRow[]; bad: boolean } {
  const thang = rec.data.thang
  const bad = !!rec.error || (thang != null && !isObj(thang))
  const lines = lineSplit(rec.body)
  const secs = sections(lines)
  const rows: MonthRow[] = Array.from({ length: 12 }, (_, i) => {
    const s = secs.get(i + 1)
    return { month: i + 1, thu: null, chi: null, note: s ? trimmed(lines.slice(s.h + 1, s.end)) : '' }
  })
  const seen = new Set<number>()
  // shortcut: JS puts integer-like keys (`1`) before `"01"`, so with both spellings in one file the first in the file may not win; rare hand edit.
  if (isObj(thang) && !bad) for (const [k, e] of Object.entries(thang)) {
    const m = monthOf(k)
    if (!m || seen.has(m)) continue
    seen.add(m)
    const row = rows[m - 1]
    const warns: string[] = []
    if (isObj(e)) {
      const thu = readMoney(e.thu, 'file', 'amount'), chi = readMoney(e.chi, 'file', 'amount')
      const dau = readMoney(e.dau_ky, 'file', 'balance'), cuoi = readMoney(e.cuoi_ky, 'file', 'balance')
      row.thu = thu.n
      row.chi = chi.n
      if (dau.n !== null) row.dauKy = dau.n
      if (cuoi.n !== null) row.cuoiKy = cuoi.n
      for (const w of [thu.warn, chi.warn, dau.warn, cuoi.warn]) if (w !== undefined) warns.push(w)
    } else if (e != null) warns.push(readMoney(e, 'file', 'amount').warn ?? String(e))
    if (warns.length) row.warn = warns.join(', ')
  }
  return { year: Number(rec.name), rows, bad }
}

export function averages(rows: MonthRow[]): { thu: number | null; chi: number | null } {
  const avg = (vals: (number | null)[]) => {
    const v = vals.filter((x): x is number => x !== null)
    return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null
  }
  return { thu: avg(rows.map(r => r.thu)), chi: avg(rows.map(r => r.chi)) }
}

export function totals(rows: MonthRow[]): { thu: number; chi: number; balance: number } {
  const thu = rows.reduce((a, r) => a + (r.thu ?? 0), 0), chi = rows.reduce((a, r) => a + (r.chi ?? 0), 0)
  return { thu, chi, balance: thu - chi }
}

/** One month's carried balance. `calc*` is what the math gives; `dauKy`/`cuoiKy` are typed ?? calc. `gop` = funds merged in. */
export type MonthBal = { dauKy: number; cuoiKy: number; calcDauKy: number | null; calcCuoiKy: number; gop: number; issues: string[] }

const monthName = (y: number, m: number, withYear: boolean) => `tháng ${m}${withYear ? `/${y}` : ''}`

/**
 * Đầu kỳ/cuối kỳ for every month of every year file, walked oldest first. Đầu kỳ = the month before's cuối kỳ (tháng 1 = tháng 12
 * of last year); cuối kỳ = đầu kỳ + thu − chi + gộp. A number typed in the file wins and is what carries on; when it differs
 * from the math the month gets an issue that names the spot. With no year before (or a gap), tháng 1 starts at 0 unless typed.
 * `gop` keys are `<năm>-<tháng>`.
 */
export function ledger(years: Map<number, MonthRow[]>, gop: Map<string, number> = new Map()): Map<number, MonthBal[]> {
  const out = new Map<number, MonthBal[]>()
  let prev: number | null = null
  let prevYear: number | null = null
  for (const y of [...years.keys()].sort((a, b) => a - b)) {
    if (prevYear !== y - 1) prev = null // a missing year breaks the chain
    prevYear = y
    out.set(y, years.get(y)!.map(r => {
      const m = r.month, issues: string[] = []
      const calcDauKy = prev
      const dauKy = r.dauKy ?? calcDauKy ?? 0
      if (calcDauKy === null && r.dauKy == null && m === 1)
        issues.push(`Chưa có tiền đầu kỳ tháng 1/${y} (không có số liệu năm ${y - 1}) nên đang tính từ 0 đ. Hãy gõ số đầu kỳ.`)
      if (r.dauKy != null && calcDauKy !== null && r.dauKy !== calcDauKy)
        issues.push(`Đầu kỳ tháng ${m} là ${formatDong(r.dauKy)} nhưng cuối kỳ ${m === 1 ? monthName(y - 1, 12, true) : monthName(y, m - 1, false)} là ${formatDong(calcDauKy)}, lệch ${signed(r.dauKy - calcDauKy)}.`)
      const g = gop.get(`${y}-${m}`) ?? 0
      const calcCuoiKy = dauKy + (r.thu ?? 0) - (r.chi ?? 0) + g
      const cuoiKy = r.cuoiKy ?? calcCuoiKy
      if (r.cuoiKy != null && r.cuoiKy !== calcCuoiKy) {
        const sum = `${formatDong(dauKy)} + ${formatDong(r.thu ?? 0)} − ${formatDong(r.chi ?? 0)}${g ? ` ${g < 0 ? '−' : '+'} gộp quỹ ${formatDong(Math.abs(g))}` : ''}`
        issues.push(`Cuối kỳ tháng ${m} gõ ${formatDong(r.cuoiKy)}, tính ra ${formatDong(calcCuoiKy)} (${sum}), lệch ${signed(r.cuoiKy - calcCuoiKy)}.`)
      }
      prev = cuoiKy
      return { dauKy, cuoiKy, calcDauKy, calcCuoiKy, gop: g, issues }
    }))
  }
  return out
}

/**
 * The years `ledger` walks; one rule for the money page, the report and the tile (PLAN Open questions 7 and 9). Every year file
 * that reads; a broken one is left out (its numbers cannot be trusted), so the next tháng 1 shows the "Chưa có tiền đầu kỳ"
 * sentence. A year with no file that a merge into Quỹ Tự trị is dated in counts as 12 empty months (no file is made).
 * `shown` (the year on screen) is always in, with the numbers its file gives (none when broken or missing).
 */
export function chainYears(files: Map<number, YearRec>, gop: Map<string, number>, shown?: number): Map<number, MonthRow[]> {
  const out = new Map<number, MonthRow[]>()
  const rowsOf = (y: number) => parseYear(files.get(y) ?? { name: String(y), data: {}, body: '' })
  for (const y of files.keys()) { const p = rowsOf(y); if (!p.bad) out.set(y, p.rows) }
  for (const k of gop.keys()) { const y = Number(k.split('-')[0]); if (Number.isInteger(y) && !files.has(y)) out.set(y, rowsOf(y).rows) }
  if (shown !== undefined && !out.has(shown)) out.set(shown, rowsOf(shown).rows)
  return out
}

/** The month counts as filled:a thu/chi, a typed balance or a merge in. */
export const filled = (r: MonthRow, b?: MonthBal) => r.thu !== null || r.chi !== null || r.dauKy != null || r.cuoiKy != null || !!b?.gop

/** The year's đầu kỳ (tháng 1) and cuối kỳ (the last filled month; tháng 1's đầu kỳ when none is filled). */
export function yearEnds(rows: MonthRow[], bal: MonthBal[] | undefined): { dauKy: number; cuoiKy: number } {
  if (!bal?.length) return { dauKy: 0, cuoiKy: 0 }
  const last = rows.map((r, i) => (filled(r, bal[i]) ? i : -1)).reduce((a, b) => Math.max(a, b), -1)
  return { dauKy: bal[0].dauKy, cuoiKy: last < 0 ? bal[0].dauKy : bal[last].cuoiKy }
}

export function newYear(year: number): { data: Obj; body: string } {
  return { data: { nam: year, thang: {} }, body: Array.from({ length: 12 }, (_, i) => `## Tháng ${i + 1}\n`).join('\n') }
}

/**
 * One month's numbers and note. Only that month's `thang` entry and the lines of its section change; everything else keeps
 * its bytes. Throws `MONEY_NOTE` for a note line starting `# ` or `## `, `MONEY_SHAPE` when `thang` or that month's entry is not a map.
 */
export function setMonth(data: Obj, body: string, month: number, thu: number | null, chi: number | null, note: string,
  bal?: { dauKy: number | null; cuoiKy: number | null }): { data: Obj; body: string } {
  if (data.thang != null && !isObj(data.thang)) throw new Error('MONEY_SHAPE')
  const typedLines = note.replace(/\r\n?/g, '\n').split('\n')
  if (typedLines.some(l => BOUNDARY.test(l))) throw new Error('MONEY_NOTE')

  const t: Obj = { ...((data.thang as Obj | undefined) ?? {}) }
  const key = Object.keys(t).find(k => monthOf(k) === month) ?? String(month).padStart(2, '0')
  // A month written by hand as a bare value (`'01': 500000`) is not a thu/chi map; refuse rather than delete it (T-212 finding 2).
  if (t[key] != null && !isObj(t[key])) throw new Error('MONEY_SHAPE')
  const entry: Obj = isObj(t[key]) ? { ...(t[key] as Obj) } : {}
  // A value that already reads as the same number keeps its written form, so its line (and any comment on it) stays (T-211 finding 3).
  if (thu === null) delete entry.thu; else if (readMoney(entry.thu, 'file', 'amount').n !== thu) entry.thu = thu
  if (chi === null) delete entry.chi; else if (readMoney(entry.chi, 'file', 'amount').n !== chi) entry.chi = chi
  // No `bal` = the typed balances are left as they are.
  if (bal) for (const [k, v] of [['dau_ky', bal.dauKy], ['cuoi_ky', bal.cuoiKy]] as const) {
    if (v === null) delete entry[k]; else if (readMoney(entry[k], 'file', 'balance').n !== v) entry[k] = v
  }
  if (Object.keys(entry).length) t[key] = entry; else delete t[key]
  const newData = { ...data, thang: t }

  const lines = lineSplit(body)
  const secs = sections(lines)
  const sec = secs.get(month)
  const typed = trimmed(typedLines)
  if (typed === (sec ? trimmed(lines.slice(sec.h + 1, sec.end)) : '')) return { data: newData, body }

  const eol = /\r?\n/.exec(body)?.[0] ?? '\n'
  const noteText = typed ? typed.split('\n').map(l => l + eol).join('') : ''
  const join = (a: string[]) => a.join('')
  if (sec) {
    const head = lines[sec.h].endsWith('\n') ? lines[sec.h] : lines[sec.h] + eol
    const tail = lines.slice(sec.end)
    return { data: newData, body: join(lines.slice(0, sec.h)) + head + noteText + (tail.length ? eol : '') + join(tail) }
  }
  const heading = `## Tháng ${month}${eol}${noteText}`
  const next = [...secs].filter(([m]) => m > month).sort((a, b) => a[1].h - b[1].h)[0]
  if (next) return { data: newData, body: join(lines.slice(0, next[1].h)) + heading + eol + join(lines.slice(next[1].h)) }
  let pre = body
  if (pre && !pre.endsWith('\n')) pre += eol
  if (lines.length && !blank(lines[lines.length - 1])) pre += eol
  return { data: newData, body: pre + heading }
}

/** The four graph switches from the per-church setting `money` (`{ show }`); anything but `false` is on. */
export function moneyShow(v: unknown): MoneyShow {
  const s = isObj(v) && isObj(v.show) ? v.show : {}
  return { thu: s.thu !== false, chi: s.chi !== false, avgThu: s.avgThu !== false, avgChi: s.avgChi !== false }
}

const balanceOf = (r: MonthRow) => (r.thu === null && r.chi === null ? null : (r.thu ?? 0) - (r.chi ?? 0))
const hasValue = (r: MonthRow) => r.thu !== null || r.chi !== null
const cell = (v: number | null) => (v === null ? '' : formatDong(v))
/** A difference with its sign: `+1.200.000 đ`, `-5.000 đ`, `0 đ`. */
export const signed = (d: number) => (d > 0 ? '+' : '') + formatDong(d)
/** The difference as a whole, signed percent of last year's number; `—` when that number is 0. */
export const percent = (d: number, last: number) => {
  if (last === 0) return '—'
  const p = Math.round((d / Math.abs(last)) * 100)
  return `${p > 0 ? '+' : ''}${p}%`
}

/** A fund's line in the year report. */
export type FundLine = { ten: string; thu: number; chi: number; left: number; state: string; unread?: string[] }

/** Where the report leaves out a hand-written amount the app cannot read: this year's months, last year's, then the funds. */
export function unreadLines(year: number, rows: MonthRow[], lastYear: MonthRow[] | null, funds: FundLine[] = []): string[] {
  const months = (rs: MonthRow[], y: number) => rs.flatMap(r => (r.warn === undefined ? [] : [`Tháng ${r.month}/${y}: ${r.warn}`]))
  return [...months(rows, year), ...months(lastYear ?? [], year - 1), ...funds.flatMap(f => (f.unread ?? []).map(u => `Quỹ ${f.ten}, ${u}`))]
    .map(s => s.replace(/\s+/g, ' '))
}

/**
 * The year report as markdown; the same input always gives the same text (no date in it). With `extra` (the year's `ledger`
 * months and its funds) it adds Đầu kỳ / Cuối kỳ, the Gộp quỹ column and the other funds.
 */
export function reportMarkdown(year: number, rows: MonthRow[], lastYear: MonthRow[] | null, extra?: { bal: MonthBal[]; funds: FundLine[] }): string {
  const unread = unreadLines(year, rows, lastYear, extra?.funds)
  const t = totals(rows), bal = extra?.bal, e = bal ? yearEnds(rows, bal) : null
  const monthTable = bal
    ? '## Từng tháng\n\n| Tháng | Đầu kỳ | Thu | Chi | Gộp quỹ | Cuối kỳ |\n| --- | ---: | ---: | ---: | ---: | ---: |\n' +
      rows.map((r, i) => {
        const b = bal[i], on = filled(r, b)
        return `| Tháng ${r.month} | ${on ? formatDong(b.dauKy) : ''} | ${cell(r.thu)} | ${cell(r.chi)} | ${b.gop ? formatDong(b.gop) : ''} | ${on ? formatDong(b.cuoiKy) : ''} |\n`
      }).join('')
    : '## Từng tháng\n\n| Tháng | Thu | Chi | Còn lại |\n| --- | ---: | ---: | ---: |\n' +
      rows.map(r => `| Tháng ${r.month} | ${cell(r.thu)} | ${cell(r.chi)} | ${cell(balanceOf(r))} |\n`).join('')
  const parts = [
    `# Báo cáo tài chính ${year}\n`,
    `## Tổng kết\n\n${e ? `- Đầu kỳ: ${formatDong(e.dauKy)}\n` : ''}- Tổng thu: ${formatDong(t.thu)}\n- Tổng chi: ${formatDong(t.chi)}\n- Còn lại: ${formatDong(t.balance)}\n${e ? `- Cuối kỳ: ${formatDong(e.cuoiKy)}\n` : ''}`,
    ...(unread.length ? [`## Số chưa được tính\n\nCác số này trong tệp không phải số đồng nguyên, nên báo cáo chưa tính:\n\n${unread.map(u => `- ${u}\n`).join('')}`] : []),
    monthTable,
    '## Ghi chú các tháng\n\n' +
      (rows.filter(r => r.note).map(r => `### Tháng ${r.month}\n\n${r.note}\n`).join('\n') || 'Không có ghi chú.\n'),
  ]
  if (extra?.funds.length) parts.push('## Các quỹ khác\n\n| Quỹ | Thu | Chi | Còn lại | Tình trạng |\n| --- | ---: | ---: | ---: | --- |\n' +
    extra.funds.map(f => `| ${f.ten.replace(/\|/g, '\\|')} | ${formatDong(f.thu)} | ${formatDong(f.chi)} | ${formatDong(f.left)} | ${f.state} |\n`).join(''))
  if (lastYear?.some(hasValue)) {
    const l = totals(lastYear)
    const line = (name: string, a: number, b: number) => `| ${name} | ${formatDong(a)} | ${formatDong(b)} | ${signed(b - a)} | ${percent(b - a, a)} |\n`
    parts.push(
      `## So với năm ${year - 1}\n\n| | ${year - 1} | ${year} | Chênh lệch | % |\n| --- | ---: | ---: | ---: | ---: |\n` +
        line('Tổng thu', l.thu, t.thu) + line('Tổng chi', l.chi, t.chi) + line('Còn lại', l.balance, t.balance) +
        `\nNăm ${year} có số liệu ${rows.filter(hasValue).length} tháng, năm ${year - 1} có ${lastYear.filter(hasValue).length} tháng.\n`,
    )
  }
  parts.push('Xem biểu đồ trong ứng dụng Church Manager.\n')
  return parts.join('\n')
}
