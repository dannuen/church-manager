// Ban Chấp sự rules: terms (nhiệm kỳ), the current term, the reminder, positions and history (spec §6.6, plan 5 Task 3,
// docs/plans/plan-5.md decisions 12 and 15). Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { entries, linkTo, type NoteRec } from './records'
import { isObj, txt } from './people'
import { personOf } from './families'

export const POSITIONS_REQUIRED = ['Thư ký', 'Thủ quỹ']
export const POSITIONS_OPTIONAL = ['Phó thư ký', 'Phó thủ quỹ', 'Phó thư ký 2', 'Phó thủ quỹ 2']
export const DEFAULT_POSITION = 'Ủy viên'
// The page shows members in this order, then Ủy viên (and any hand-written position) by name.
const ORDER = ['Thư ký', 'Phó thư ký', 'Phó thư ký 2', 'Thủ quỹ', 'Phó thủ quỹ', 'Phó thủ quỹ 2']

export type TermMember = { person: string; position: string }
/** `readable`: `tu` and `den` are both `YYYY-MM` (decision 12); an unreadable term is never current and makes nobody a deacon. */
export type Term = { rec: NoteRec; name: string; from: string; to: string; readable: boolean; members: TermMember[] }

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const pad = (n: number) => String(n).padStart(2, '0')
export const monthOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const prevMonth = (m: string) => { const y = Number(m.slice(0, 4)), mo = Number(m.slice(5)); return mo === 1 ? `${y - 1}-12` : `${y}-${pad(mo - 1)}` }

export function parseTerm(rec: NoteRec): Term {
  const from = txt(rec.data.tu), to = txt(rec.data.den)
  const members = entries(rec.data, 'thanh_vien', 'nguoi').filter(isObj)
    .map(e => ({ person: personOf(e.nguoi), position: nfc(txt(e.vi_tri)) || DEFAULT_POSITION }))
    .filter(m => m.person)
  return { rec, name: nfc(rec.name), from, to, readable: !rec.error && MONTH.test(from) && MONTH.test(to), members }
}

const holdsMonth = (t: Term, m: string) => t.readable && t.from <= m && m < t.to
const newestFirst = (a: Term, b: Term) => (a.from < b.from ? 1 : a.from > b.from ? -1 : b.name.localeCompare(a.name, 'vi'))

/** Among the terms that contain today, the latest `tu` (a tie: the later name); overlap when two or more contain today. */
export function currentTerm(terms: Term[], today: Date): { term: Term | null; overlap: boolean } {
  const m = monthOf(today)
  const now = terms.filter(t => holdsMonth(t, m)).sort(newestFirst)
  return { term: now[0] ?? null, overlap: now.length > 1 }
}

/** The readable terms, newest `tu` first. */
export const readableTerms = (terms: Term[]): Term[] => terms.filter(t => t.readable).sort(newestFirst)

/** From the month before `den` until `den` (decision 12). */
export function endingSoon(term: Term, today: Date): boolean {
  const m = monthOf(today)
  return term.readable && m >= prevMonth(term.to) && m < term.to
}

export const missingPositions = (term: Term): string[] => POSITIONS_REQUIRED.filter(p => !term.members.some(x => x.position === p))

export const byPosition = (members: TermMember[]): TermMember[] => {
  const rank = (p: string) => { const i = ORDER.indexOf(p); return i < 0 ? ORDER.length : i }
  return [...members].sort((a, b) => rank(a.position) - rank(b.position) || a.person.localeCompare(b.person, 'vi'))
}

export const termName = (from: string, to: string): string => `Nhiệm kỳ ${from.slice(0, 4)}-${to.slice(0, 4)}`
export const addYears = (month: string, n: number): string => `${Number(month.slice(0, 4)) + n}${month.slice(4)}`

/** Keys in this order: ten, tu, den, thanh_vien (the app always writes vi_tri). */
export const termData = (from: string, to: string, members: TermMember[]): Record<string, unknown> =>
  ({ ten: termName(from, to), tu: from, den: to, thanh_vien: members.map(m => ({ nguoi: linkTo(m.person), vi_tri: m.position })) })

/** Typed months: 'month' (not YYYY-MM), 'order' (den not after tu), or null. */
export function termDatesError(from: string, to: string): 'month' | 'order' | null {
  if (!MONTH.test(from) || !MONTH.test(to)) return 'month'
  return to <= from ? 'order' : null
}

/** The term after this one: starts at its end, `years` long, same members and positions. */
export function nextTerm(term: Term, years = 2): { name: string; data: Record<string, unknown> } {
  const to = addYears(term.to, years)
  return { name: termName(term.to, to), data: termData(term.to, to, term.members) }
}

// Editing a term (decision 14). Built on the raw `thanh_vien` entries, not on `Term.members` (which skips a plain
// link inside a list, T-154 optional 1): every entry not touched stays the same value in the same place.
const rawMembers = (data: Record<string, unknown>) => entries(data, 'thanh_vien', 'nguoi')
const whoOf = (x: unknown) => (isObj(x) ? personOf(x.nguoi) : personOf(x))
const holds = (x: unknown, position: string) => isObj(x) && nfc(txt(x.vi_tri)) === position
type Edit = { data: Record<string, unknown>; displaced: string | null }

/** Anyone written in the term, a plain link inside the list included. */
export const inTerm = (data: Record<string, unknown>, person: string): boolean => rawMembers(data).some(x => whoOf(x) === nfc(person))

// A position other than Ủy viên has one holder: the others holding it become Ủy viên (named for the log line).
function place(list: unknown[], person: string, position: string): Edit['displaced'] {
  if (position === DEFAULT_POSITION) return null
  const out: string[] = []
  list.forEach((x, i) => {
    if (isObj(x) && whoOf(x) !== person && holds(x, position)) { list[i] = { ...x, vi_tri: DEFAULT_POSITION }; out.push(whoOf(x)) }
  })
  return out.length ? [...new Set(out)].join(', ') : null
}

export function addDeacon(data: Record<string, unknown>, person: string, position: string): Edit {
  const list = [...rawMembers(data)], p = nfc(person)
  const displaced = place(list, p, position)
  list.push({ nguoi: linkTo(p), vi_tri: position })
  return { data: { ...data, thanh_vien: list }, displaced }
}

/** Sets `vi_tri` on that person's entries (a plain link becomes `{ nguoi: <the same text>, vi_tri }`). */
export function setPosition(data: Record<string, unknown>, person: string, position: string): Edit {
  const p = nfc(person)
  if (!inTerm(data, p)) return { data, displaced: null } // gone since the form opened (T-158 finding 1): touch nobody
  const list = rawMembers(data).map(x => (whoOf(x) !== p ? x : isObj(x) ? { ...x, vi_tri: position } : { nguoi: x, vi_tri: position }))
  const displaced = place(list, p, position)
  return { data: { ...data, thanh_vien: list }, displaced }
}

/** Drops that person's entries (after the page's question). */
export const removeDeacon = (data: Record<string, unknown>, person: string): Record<string, unknown> =>
  ({ ...data, thanh_vien: rawMembers(data).filter(x => whoOf(x) !== nfc(person)) })

/** Sửa ngày (decision 13, plan 6 decision 16c): the name for the new months when the term is app-named, else null.
 *  App-named = the file name OR its `ten` is the old months' name (a stuck rename leaves the new `ten` on the old file). */
export function renamedTerm(name: string, ten: string, oldFrom: string, oldTo: string, from: string, to: string): string | null {
  const old = termName(oldFrom, oldTo)
  return nfc(name) === old || nfc(ten) === old ? termName(from, to) : null
}

/** current = members of the current term; former = members of any readable term that has ended, minus current. */
export function deaconSets(terms: Term[], today: Date): { current: Set<string>; former: Set<string> } {
  const m = monthOf(today)
  const current = new Set(currentTerm(terms, today).term?.members.map(x => x.person) ?? [])
  const former = new Set(terms.filter(t => t.readable && t.to <= m).flatMap(t => t.members.map(x => x.person)).filter(p => !current.has(p)))
  return { current, former }
}

/** Các đời Chấp sự: every person once with their readable terms (newest first); people by their newest term, then name. */
export function deaconHistory(terms: Term[]): { person: string; terms: string[] }[] {
  const by = new Map<string, Term[]>()
  for (const t of readableTerms(terms)) for (const x of t.members) {
    const ts = by.get(x.person) ?? []
    if (!ts.includes(t)) by.set(x.person, [...ts, t])
  }
  return [...by].sort(([pa, a], [pb, b]) => newestFirst(a[0], b[0]) || pa.localeCompare(pb, 'vi'))
    .map(([person, ts]) => ({ person, terms: ts.map(t => t.name) }))
}
