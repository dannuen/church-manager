// Family rules: members and Chi phái with dated history (spec §6.3, plan 4). Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { str, entries, linkName, linkTo, type NoteRec } from './records'
import { isObj, txt, openEntry, isInside, type Person } from './people'

export type Member = { person: string; role: string; since?: string; until?: string }
export type Family = { rec: NoteRec; name: string; address: string; chiPhai: string | null; members: Member[]; past: Member[]; ended: boolean }

type Entry = Record<string, unknown>
type Data = Record<string, unknown>

// The field that holds the text of a hand-written one-link entry (records.ts `entries`).
const FIELD: Record<string, string> = { chi_phai: 'ten', truong: 'nguoi', thanh_vien: 'nguoi' }
/** The entries at `key`, a hand-written single link or map read as one entry. */
export const entriesOf = (data: Data, key: string): unknown[] => entries(data, key, FIELD[key] ?? 'ten')

/** The note name in a link value (`"[[A]]"`), else the plain text; NFC. */
export const personOf = (v: unknown): string => linkName(v) ?? nfc(txt(v))

function member(e: Entry): Member {
  const m: Member = { person: personOf(e.nguoi), role: nfc(txt(e.vai)) }
  if (txt(e.tu)) m.since = txt(e.tu)
  if (txt(e.den)) m.until = txt(e.den)
  return m
}

export function parseFamily(rec: NoteRec): Family {
  const all = entriesOf(rec.data, 'thanh_vien').filter(isObj).map(member)
  const members = all.filter(m => !m.until)
  const cp = openEntry(entriesOf(rec.data, 'chi_phai').filter(isObj))
  return {
    rec,
    name: rec.name,
    address: str(rec.data, 'dia_chi'),
    chiPhai: cp ? linkName(cp.ten) ?? (nfc(txt(cp.ten)) || null) : null,
    members,
    past: all.filter(m => m.until),
    ended: members.length === 0
  }
}

/** Current: the person is a current member. Past: the person has entries there, all with `den`. */
export function familiesOf(person: string, families: Family[]): { current: Family[]; past: Family[] } {
  const p = nfc(person)
  const current = families.filter(f => f.members.some(m => m.person === p))
  const past = families.filter(f => !current.includes(f) && f.past.some(m => m.person === p))
  return { current, past }
}

/** Current members whose status group is `ngoai` or `dang_den` (`people` keyed by note name). */
export const notYetBelievers = (f: Family, people: Map<string, Person>): string[] =>
  f.members.map(m => m.person).filter(n => { const g = people.get(n)?.group; return g === 'ngoai' || g === 'dang_den' })

export function withoutFamily(people: Person[], families: Family[]): Person[] {
  const inFamily = new Set(families.flatMap(f => f.members.map(m => m.person)))
  return people.filter(p => isInside(p) && !inFamily.has(nfc(p.rec.name)))
}

/**
 * The Families page lists (T-119). A note with `error` (broken YAML, not UTF-8, unreadable) is only in `broken`:
 * its members cannot be read, so while one is broken nobody is offered as having no family (it could make a second family).
 */
export function familyGroups(recs: NoteRec[], people: Person[]) {
  const broken = recs.filter(r => r.error)
  const all = recs.filter(r => !r.error).map(parseFamily)
  return { current: all.filter(f => !f.ended), old: all.filter(f => f.ended), broken, alone: broken.length ? [] : withoutFamily(people, all) }
}

const entryWith =(since: string) => (since.trim() ? { tu: since.trim() } : {})

/** Appends `{ nguoi, vai, tu }`; every old entry stays as it is. */
export const addMember = (data: Data, person: string, role: string, since: string): Data =>
  ({ ...data, thanh_vien: [...entriesOf(data, 'thanh_vien'), { nguoi: linkTo(person), vai: nfc(role.trim()), ...entryWith(since) }] })

/** Sets `den` on the person's open entries only; closed entries and other keys stay where they are. */
export function endMember(data: Data, person: string, until: string): Data {
  const p = nfc(person)
  const list = entriesOf(data, 'thanh_vien')
  const hit = (e: unknown) => isObj(e) && txt(e.den) === '' && personOf(e.nguoi) === p
  if (!list.some(hit)) return data
  return { ...data, thanh_vien: list.map(e => (hit(e) ? { ...(e as Entry), den: until.trim() } : e)) }
}

/** Closes the open entry with the latest `tu` (`den = since`) and appends the new one. Shared by `chi_phai` and `truong`. */
export function moveEntry(data: Data, key: string, add: Entry, since: string): Data {
  const list = entriesOf(data, key)
  const open = openEntry(list.filter(isObj))
  return { ...data, [key]: [...list.map(e => (e === open ? { ...open, den: since.trim() } : e)), { ...add, ...entryWith(since) }] }
}

export const moveChiPhai = (data: Data, chiPhai: string, since: string): Data => moveEntry(data, 'chi_phai', { ten: linkTo(chiPhai) }, since)

/** `tu` of the open entry `moveEntry` would close; '' when there is none. */
export const openSince = (data: Data, key: string): string => txt(openEntry(entriesOf(data, key).filter(isObj))?.tu)

const DAY = /^\d{4}(-\d{2}(-\d{2})?)?$/
/** True when `until` is before `since` at the precision both have (2020 does not end 2020-05 early). Other text is not compared (T-121 finding 3). */
export function endsBefore(until: string, since: string): boolean {
  if (!DAY.test(until) || !DAY.test(since)) return false
  const n = Math.min(until.length, since.length)
  return until.slice(0, n) < since.slice(0, n)
}

/** The family's current Chi phái (the `parseFamily` rule), NFC; null when none. */
const currentChiPhai = (data: Data): string | null => parseFamily({ rel: '', name: '', data, body: '', mtimeMs: 0 }).chiPhai

/** Thêm gia đình (docs/plans/gop-y-1.md decision 4): `data` itself when already in `chiPhai`, so a batch sent again writes nothing twice. */
export const joinChiPhai = (data: Data, chiPhai: string, since: string): Data =>
  currentChiPhai(data) === nfc(chiPhai) ? data : moveChiPhai(data, chiPhai, since)

/**
 * Bỏ khỏi Chi phái (decision 4): sets `den` on every open `chi_phai` entry, so no hand-made second open entry becomes current;
 * closed entries and other keys stay. `data` itself when the family is not in `chiPhai` now. Throws `cm:early_end` before the open `tu`.
 */
export function leaveChiPhai(data: Data, chiPhai: string, until: string): Data {
  if (currentChiPhai(data) !== nfc(chiPhai)) return data
  const d = until.trim()
  if (endsBefore(d, openSince(data, 'chi_phai'))) throw new Error('cm:early_end')
  return { ...data, chi_phai: entriesOf(data, 'chi_phai').map(e => (isObj(e) && txt(e.den) === '' ? { ...e, den: d } : e)) }
}

/** The latest `tu` or `den` in `chi_phai` that is a date (at equal shared precision the more precise one wins); '' when none. */
export function lastChiPhaiDate(data: Data): string {
  let best = ''
  for (const e of entriesOf(data, 'chi_phai').filter(isObj)) for (const d of [txt(e.tu), txt(e.den)]) {
    if (!DAY.test(d)) continue
    if (!best || endsBefore(best, d) || (!endsBefore(d, best) && d.length > best.length)) best = d
  }
  return best
}
