// Care rules: the visit pool, the order, the week plan and what a logged visit writes (plan 6 Task 1, docs/plans/plan-6.md decision 1).
// Pure core (CONSTITUTION rule 11): today is passed in.
import { nfc } from './links'
import { linkName, linkTo, type NoteRec } from './records'
import { isObj, txt, isInside, type Person } from './people'
import { familiesOf, type Family } from './families'
import { weekOf } from './week'

export type CareMode = 'nguoi' | 'gia_dinh'
export type CareSettings = { perWeek: number; mode: CareMode; skipped: Record<string, string> /* name → week key */ }
export const DEFAULT_CARE: CareSettings = { perWeek: 2, mode: 'nguoi', skipped: {} }

/** The `care` value of the church's Hub settings; a value out of range or of the wrong type reads as its default (PLAN Data section). */
export function careSettings(v: unknown): CareSettings {
  const o = isObj(v) ? v : {}
  const n = o.perWeek
  return {
    perWeek: typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 20 ? n : DEFAULT_CARE.perWeek,
    mode: o.mode === 'gia_dinh' || o.mode === 'nguoi' ? o.mode : DEFAULT_CARE.mode,
    skipped: isObj(o.skipped) ? Object.fromEntries(Object.entries(o.skipped).filter((e): e is [string, string] => typeof e[1] === 'string')) : {}
  }
}

/** The field from: the note the flag is borrowed from (a family in person mode, a member in family mode); absent for the item's own flag. */
export type CareFlag = { reason: string; since: string; from?: string }
export type CareItem = { name: string; kind: CareMode; flag?: CareFlag; lastVisit: string | null }

/** The `can_tham` flag of a note's data, or null when it is not flagged. */
export function flagOf(data: Record<string, unknown>): CareFlag | null {
  const v = data.can_tham
  if (isObj(v)) return txt(v.ly_do) ? { reason: txt(v.ly_do), since: txt(v.tu) } : null
  if (typeof v === 'string') return v.trim() ? { reason: v.trim(), since: '' } : null
  return v === true ? { reason: 'Cần thăm', since: '' } : null
}

// An empty `since` sorts after every date.
const sinceKey = (f: CareFlag) => f.since || '￿'

/** The flag with the oldest `since` (the first one wins a tie), or undefined. */
function oldest(flags: (CareFlag | null)[]): CareFlag | undefined {
  let best: CareFlag | undefined
  for (const f of flags) if (f && (!best || sinceKey(f) < sinceKey(best))) best = f
  return best
}

const borrowed = (rec: NoteRec, from: string): CareFlag | null => { const f = flagOf(rec.data); return f && { ...f, from } }
const readable = (families: Family[]) => families.filter(f => !f.rec.error)
const inPool = (p: Person) => !p.rec.error && (isInside(p) || p.status === 'Thân hữu')

/**
 * The people (person mode) or families (family mode) to visit. Pool = readable people in the Inside group or with the status
 * `Thân hữu` (a renamed Thân hữu is not matched, known limit). Family mode: one item per not-ended family with a current pool
 * member, plus one person item per pool person in no current family. `last` (the map lastVisits gives) fills `lastVisit`.
 */
export function pool(people: Person[], families: Family[], mode: CareMode, last: Map<string, string> = new Map()): CareItem[] {
  const fams = readable(families)
  const members = new Map(people.filter(inPool).map(p => [nfc(p.rec.name), p]))
  const make = (name: string, kind: CareMode, flag: CareFlag | undefined): CareItem =>
    ({ name, kind, ...(flag ? { flag } : {}), lastVisit: last.get(name) ?? null })
  const personItem = (p: Person, name: string) =>
    make(name, 'nguoi', oldest([flagOf(p.rec.data), ...familiesOf(name, fams).current.map(f => borrowed(f.rec, f.name))]))
  if (mode === 'nguoi') return [...members].map(([name, p]) => personItem(p, name))
  const out: CareItem[] = []
  const housed = new Set<string>()
  for (const f of fams) {
    const ours = f.members.map(m => m.person).filter(n => members.has(n))
    if (!ours.length) continue
    ours.forEach(n => housed.add(n))
    out.push(make(f.name, 'gia_dinh', oldest([flagOf(f.rec.data), ...ours.map(n => borrowed(members.get(n)!.rec, n))])))
  }
  for (const [name, p] of members) if (!housed.has(name)) out.push(make(name, 'nguoi', flagOf(p.rec.data) ?? undefined))
  return out
}

const pad = (n: number) => String(n).padStart(2, '0')
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** A real calendar day written `YYYY-MM-DD`. */
function realDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const t = new Date(y, m - 1, d)
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d
}

/**
 * The last visit day per note name, and `bad` (the `rel` of visits never counted: `ngay` not a real `YYYY-MM-DD` day or after
 * today, or `tham` not a link to a person or family note). Person mode: a family visit counts for each current member;
 * family mode: a person visit counts for each of their current families. The visited note itself always counts; `nguoi_di` never.
 */
export function lastVisits(visits: NoteRec[], people: Person[], families: Family[], mode: CareMode, today: Date): { map: Map<string, string>; bad: string[] } {
  const now = isoDay(today)
  const fams = readable(families)
  const notes = new Set([...people.map(p => nfc(p.rec.name)), ...families.map(f => nfc(f.rec.name))])
  const map = new Map<string, string>()
  const bad: string[] = []
  const mark = (name: string, day: string) => { if ((map.get(name) ?? '') < day) map.set(name, day) }
  for (const v of visits) {
    const day = txt(v.data.ngay)
    const who = linkName(v.data.tham)
    if (!realDay(day) || day > now || !who || !notes.has(who)) { bad.push(v.rel); continue }
    mark(who, day)
    const fam = fams.find(f => f.name === who)
    if (mode === 'nguoi' && fam) fam.members.forEach(m => mark(m.person, day))
    if (mode === 'gia_dinh') familiesOf(who, fams).current.forEach(f => mark(f.name, day))
  }
  return { map, bad }
}

/** Flagged first (oldest `since` first, an empty one after the dated), then never visited, then the oldest visit first; ties by name. */
export function order(items: CareItem[]): CareItem[] {
  const rank = (i: CareItem) => (i.flag ? `0${sinceKey(i.flag)}` : i.lastVisit === null ? '1' : `2${i.lastVisit}`)
  return [...items].sort((a, b) => { const ra = rank(a), rb = rank(b); return ra < rb ? -1 : ra > rb ? 1 : a.name.localeCompare(b.name, 'vi') })
}

/**
 * This week's plan: `done` = items visited between Monday and Sunday of today's week; `suggestions` = the first
 * `target − done` of the ordered rest, leaving out names skipped for this week (they are not brought back).
 */
export function weekPlan(items: CareItem[], settings: CareSettings, today: Date): { suggestions: CareItem[]; done: string[]; target: number } {
  const { start, end, key } = weekOf(today)
  const target = settings.perWeek
  const isDone = (i: CareItem) => i.lastVisit !== null && i.lastVisit >= start && i.lastVisit <= end
  const done = items.filter(isDone).map(i => i.name)
  const rest = order(items.filter(i => !isDone(i) && settings.skipped[i.name] !== key))
  return { suggestions: rest.slice(0, Math.max(0, target - done.length)), done, target }
}

type Write = { rel: string; data: Record<string, unknown>; body: string }
export type MarkOff = { rec: NoteRec; flag: CareFlag }

/**
 * The marks a visit to `target` takes off (GOAL check 4, PLAN plan 6 decision 18): the target's own; a visited person's
 * current families' (either mode); a visited family's current members' (family mode only). Only a `can_tham` that reads as a
 * flag (`flagOf`); broken notes, past members and families the person has left are not touched. Target first, no repeats.
 */
export function marksOff(target: NoteRec, people: NoteRec[], families: Family[], mode: CareMode): MarkOff[] {
  const fams = readable(families)
  const fam = fams.find(f => f.rec.rel === target.rel)
  const related = fam
    ? (mode === 'gia_dinh' ? fam.members.map(m => people.find(r => !r.error && nfc(r.name) === m.person)).filter((r): r is NoteRec => !!r) : [])
    : familiesOf(nfc(target.name), fams).current.map(f => f.rec)
  const out: MarkOff[] = []
  for (const rec of [target, ...related]) {
    const flag = rec.error ? null : flagOf(rec.data)
    if (flag && !out.some(o => o.rec.rel === rec.rel)) out.push({ rec, flag })
  }
  return out
}

/**
 * What `Ghi lần thăm` writes: the new visit (keys in the Data-section order; the page picks a free file name, docs/plans/plan-6.md decision 2),
 * each note in `off` with `can_tham` removed unless `keepFlag`, and the log line, which names every mark taken off.
 */
export function logVisitChanges(
  input: { date: string; target: string; with: string[]; kind: string; note: string; keepFlag: boolean },
  off: MarkOff[]
): { visit: Write; cleared: Write[]; log: string } {
  const visit: Write = {
    rel: `Thăm viếng/${input.date} ${nfc(input.target)}.md`,
    data: { ngay: input.date, tham: linkTo(input.target), nguoi_di: input.with.map(linkTo), loai: input.kind },
    body: input.note
  }
  const gone = input.keepFlag ? [] : off
  const cleared = gone.map(({ rec }) => { const { can_tham: _, ...data } = rec.data; return { rel: rec.rel, data, body: rec.body } })
  const log = `Ghi lần thăm ${linkTo(input.target)}` +
    (gone.length ? `; bỏ đánh dấu cần thăm ${gone.map(o => `${linkTo(o.rec.name)} (${o.flag.reason})`).join(', ')}` : '')
  return { visit, cleared, log }
}
