// Quỹ: Quỹ Tự trị (the church's main fund, the monthly year files in money.ts) plus any number of other funds, one file each in
// `Tài chính/Quỹ/<tên>.md`. A fund keeps its own thu/chi lines; Gộp quỹ moves its whole remainder into Quỹ Tự trị or another open
// fund and closes it. The merge is written only in the merged fund's file; the receiver reads it from there.
// Pure core: imports only money.ts. Integers only.
import { readMoney, formatDong, type FundLine } from './money'

type Obj = Record<string, unknown>
type Rec = { rel: string; name: string; data: Obj; body: string; error?: string }

export const MAIN = 'tu-tri'
export const MAIN_NAME = 'Quỹ Tự trị'
export const FUND_DIR = 'Tài chính/Quỹ'

export type Entry = { ngay: string; thu: number | null; chi: number | null; note: string; warn?: string }
export type Fund = { ten: string; rel: string; mo: string; entries: Entry[]; dong: string | null; vao: string | null; note: string; bad: boolean }
export type MergeIn = { from: string; ngay: string; so: number }

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => (v == null ? '' : String(v).trim())
export const DAY = /^\d{4}-\d{2}-\d{2}$/

// A hand-typed `Quỹ Tự trị` (the shown name, case ignored) is the main fund (the pastor's yes of 2026-12-06).
const vaoOf = (v: unknown) => { const t = str(v).normalize('NFC'); return !t ? null : t.toLowerCase() === MAIN_NAME.toLowerCase() ? MAIN : t }

export function parseFund(rec: Rec): Fund {
  const d = rec.data, k = d.khoan
  const bad = !!rec.error || (k != null && !Array.isArray(k))
  const entries: Entry[] = Array.isArray(k) && !bad ? k.map(e => {
    const o = isObj(e) ? e : {}
    const thu = readMoney(o.thu, 'file', 'amount'), chi = readMoney(o.chi, 'file', 'amount')
    const warn = [thu.warn, chi.warn].filter(w => w !== undefined).join(', ')
    return { ngay: str(o.ngay), thu: thu.n, chi: chi.n, note: str(o.ghi_chu), ...(warn || !isObj(e) ? { warn: warn || String(e) } : {}) }
  }) : []
  return { ten: str(d.ten) || rec.name, rel: rec.rel, mo: str(d.mo), entries, dong: str(d.dong) || null, vao: vaoOf(d.chuyen_vao), note: rec.body.trim(), bad }
}

/** Every merge into `target` (MAIN or a fund's ten), oldest first. The amount is the merged fund's remainder when it closed. */
export function mergesInto(target: string, funds: Fund[], seen: Set<string> = new Set()): MergeIn[] {
  return funds.filter(f => f.dong && f.vao === target && !seen.has(f.ten) && !inLoop(f, funds))
    .map(f => ({ from: f.ten, ngay: f.dong!, so: balance(f, funds, new Set([...seen, target])) }))
    .sort((a, b) => a.ngay.localeCompare(b.ngay))
}

/** Thu − chi + everything merged in. `seen` stops a loop a hand edit could make. */
export function balance(f: Fund, funds: Fund[], seen: Set<string> = new Set()): number {
  if (seen.has(f.ten)) return 0
  const own = f.entries.reduce((a, e) => a + (e.thu ?? 0) - (e.chi ?? 0), 0)
  return own + mergesInto(f.ten, funds, new Set([...seen, f.ten])).reduce((a, m) => a + m.so, 0)
}

/** True when the chain of `chuyen_vao` starting at `f` comes back to `f` (a hand edit: A into B into A). Such a merge counts nowhere. */
export function inLoop(f: Fund, funds: Fund[]): boolean {
  const seen = new Set<string>()
  for (let t = f.dong ? f.vao : null; t && !seen.has(t); ) {
    if (t === f.ten) return true
    seen.add(t)
    const g = funds.find(o => o.ten === t)
    t = g?.dong ? g.vao : null
  }
  return false
}

/** `<năm>-<tháng>` of a merge day, or null when a hand-typed day is not YYYY-MM-DD with a month 1 to 12 (T-229). */
const monthKey = (ngay: string) => {
  const y = Number(ngay.slice(0, 4)), mo = Number(ngay.slice(5, 7))
  return DAY.test(ngay) && mo >= 1 && mo <= 12 ? `${y}-${mo}` : null
}

/** Why a merged fund's money counts in no balance (an FUND error code), or null. */
export function fundProblem(f: Fund, funds: Fund[]): 'FUND_LOOP' | 'FUND_LOST' | 'FUND_MERGE_DAY' | null {
  if (!f.dong || !f.vao) return null
  if (inLoop(f, funds)) return 'FUND_LOOP'
  if (f.vao !== MAIN && !funds.some(o => o.ten === f.vao)) return 'FUND_LOST'
  if (f.vao === MAIN && !monthKey(f.dong)) return 'FUND_MERGE_DAY'
  return null
}

/** Merges into Quỹ Tự trị as `<năm>-<tháng>` → amount, for money.ts `ledger`. */
export function mainMerges(funds: Fund[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const m of mergesInto(MAIN, funds)) {
    const k = monthKey(m.ngay)
    if (!k) continue // a hand-typed day the app cannot read counts nowhere
    out.set(k, (out.get(k) ?? 0) + m.so)
  }
  return out
}

export function newFund(ten: string, mo: string): { data: Obj; body: string } {
  return { data: { ten, mo, khoan: [] }, body: '' }
}

/** One more thu or chi line. Throws FUND_CLOSED on a merged fund, FUND_SHAPE when `khoan` is not a list. */
export function addEntry(data: Obj, e: { ngay: string; thu: number | null; chi: number | null; note: string }): Obj {
  if (str(data.dong)) throw new Error('FUND_CLOSED')
  if (data.khoan != null && !Array.isArray(data.khoan)) throw new Error('FUND_SHAPE')
  const line: Obj = { ngay: e.ngay }
  if (e.thu !== null) line.thu = e.thu
  if (e.chi !== null) line.chi = e.chi
  if (e.note.trim()) line.ghi_chu = e.note.trim()
  return { ...data, khoan: [...((data.khoan as unknown[] | undefined) ?? []), line] }
}

/** Drops line `i`. Same refusals as addEntry. */
export function removeEntry(data: Obj, i: number): Obj {
  if (str(data.dong)) throw new Error('FUND_CLOSED')
  if (!Array.isArray(data.khoan)) throw new Error('FUND_SHAPE')
  return { ...data, khoan: data.khoan.filter((_, j) => j !== i) }
}

/**
 * Gộp quỹ: closes `f` on `ngay` and sends its remainder to `target` (MAIN or an open fund other than itself), or to nobody
 * (`null`) only when nothing is left. Throws FUND_CLOSED, FUND_EARLY (a day before `mo` or the fund's latest line), FUND_WARN
 * (a line it cannot read, or a broken file), FUND_TARGET or FUND_LEFT.
 */
export function mergeFund(data: Obj, f: Fund, funds: Fund[], ngay: string, target: string | null): Obj {
  if (f.dong) throw new Error('FUND_CLOSED')
  if ([f.mo, ...f.entries.map(e => e.ngay)].some(d => DAY.test(d) && d > ngay)) throw new Error('FUND_EARLY')
  if (f.bad || f.entries.some(e => e.warn)) throw new Error('FUND_WARN')
  if (target === null) { if (balance(f, funds) !== 0) throw new Error('FUND_LEFT') }
  else if (target !== MAIN && !funds.some(o => o.ten === target && !o.dong && o.ten !== f.ten)) throw new Error('FUND_TARGET')
  const out: Obj = { ...data, dong: ngay }
  if (target === null) delete out.chuyen_vao; else out.chuyen_vao = target
  return out
}

export const fundName = (t: string) => (t === MAIN ? MAIN_NAME : t)
/** The line a receiver shows: `Gộp từ quỹ Giáng Sinh: +1.200.000 đ`. */
export const mergeLine = (m: MergeIn) => `Gộp từ quỹ ${m.from}: ${m.so > 0 ? '+' : ''}${formatDong(m.so)}`

/** The funds with a line, an opening or a merge in `year`, for the year report. Thu/chi count that year's lines only. */
export function fundLines(year: number, funds: Fund[]): FundLine[] {
  const y = String(year), inYear = (f: Fund) => f.entries.filter(e => e.ngay.startsWith(y))
  return funds.filter(f => f.mo.startsWith(y) || f.dong?.startsWith(y) || inYear(f).length)
    .map(f => ({
      ten: f.ten,
      thu: inYear(f).reduce((a, e) => a + (e.thu ?? 0), 0),
      chi: inYear(f).reduce((a, e) => a + (e.chi ?? 0), 0),
      left: balance(f, funds),
      state: f.dong ? (f.vao ? `Đã gộp vào ${fundName(f.vao)} ngày ${f.dong}` : `Đã đóng ngày ${f.dong}`) : 'Đang mở',
      // Còn lại is the fund's whole money, so a line of any year that was left out is named.
      ...(f.entries.some(e => e.warn) && { unread: f.entries.flatMap(e => (e.warn ? [`ngày ${e.ngay || '?'}: ${e.warn}`] : [])) }),
    }))
    .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'))
}
