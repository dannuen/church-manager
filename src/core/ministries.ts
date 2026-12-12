// Ministry rules: kind, age range and gender, dated membership on the person (`ban_nganh`), suggestion and age alert (spec §6.5, plan 5).
// Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { entries, linkTo, type NoteRec } from './records'
import { isObj, txt, openEntry, ageAndGrade, type Person } from './people'
import { personOf, endsBefore } from './families'

export const ROLES_AGE = ['Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên']
export const ROLES_FUNCTIONAL = ['Trưởng ban']
export const DEFAULT_ROLE = 'Ban viên'

/** The youngest age a gender ministry is suggested to when its note gives none (decision 23). */
export const DEFAULT_MIN_AGE = 18

/** An age ministry has both ages of its range. A gender ministry has its youngest age only, and `gender` (left out when unreadable). */
export type Ministry = { rec: NoteRec; name: string; kind: 'tuoi' | 'gioi_tinh' | 'chuc_nang'; from?: number; to?: number; gender?: 'nam' | 'nữ' }
export type MinistryMember = { person: Person; role: string; since?: string }

type Data = Record<string, unknown>
type Entry = Record<string, unknown>

const whole = (v: unknown): number | null => (/^\d+$/.test(txt(v)) ? Number(txt(v)) : null)

/** `loai: tuoi` is an age ministry, `gioi_tinh` a gender ministry (decision 23), anything else functional. A missing or bad range (decision 3) leaves the range out. */
export function parseMinistry(rec: NoteRec): Ministry {
  const loai = txt(rec.data.loai)
  const m: Ministry = { rec, name: nfc(rec.name), kind: loai === 'tuoi' || loai === 'gioi_tinh' ? loai : 'chuc_nang' }
  const from = whole(rec.data.tuoi_tu), to = whole(rec.data.tuoi_den)
  if (m.kind === 'tuoi' && from !== null && to !== null && to <= 150 && from <= to) Object.assign(m, { from, to })
  if (m.kind === 'gioi_tinh') {
    m.from = from !== null && from <= 150 ? from : DEFAULT_MIN_AGE
    const g = nfc(txt(rec.data.gioi_tinh))
    if (g === 'nam' || g === 'nữ') m.gender = g
  }
  return m
}

const hasRange = (m: Ministry): m is Ministry & { from: number; to: number } => m.kind === 'tuoi' && m.from !== undefined && !m.rec.error
const holds = (m: Ministry, age: number) => hasRange(m) && m.from <= age && age <= m.to

const list = (data: Data): unknown[] => entries(data, 'ban_nganh', 'ten')
const inMinistry = (name: string) => (e: unknown): e is Entry => isObj(e) && personOf(e.ten) === nfc(name)
const open = (data: Data, name: string): Entry | null => openEntry(list(data).filter(inMinistry(name)))

/** Current members (decision 1): the person's open entry with the latest `tu` for this ministry. Broken person notes are in none. */
export function membersOf(m: Ministry, people: Person[]): MinistryMember[] {
  const out: MinistryMember[] = []
  for (const person of people) {
    if (person.rec.error) continue
    const e = open(person.rec.data, m.name)
    if (!e) continue
    const mm: MinistryMember = { person, role: nfc(txt(e.vai)) || DEFAULT_ROLE }
    if (txt(e.tu)) mm.since = txt(e.tu)
    out.push(mm)
  }
  return out
}

/** Age ministries whose range holds `age` (both ends included); [] for an unknown age (decision 10). */
export const suggest = (age: number | null, ministries: Ministry[]): Ministry[] =>
  age === null ? [] : ministries.filter(m => holds(m, age))

/** Gender ministries for this gender whose youngest age is reached (decision 23); [] for an unknown gender or age. */
export const suggestGender = (gender: Person['gender'], age: number | null, ministries: Ministry[]): Ministry[] =>
  !gender || age === null ? [] : ministries.filter(m => m.kind === 'gioi_tinh' && !m.rec.error && m.gender === gender && m.from! <= age)

/** In a ministry of this kind now, or in a broken ministry note (its kind cannot be read; T-150 F2). */
function inKind(data: Data, kind: Ministry['kind'], ministries: Ministry[]): boolean {
  const byName = new Map(ministries.map(m => [m.name, m]))
  return currentMinistries(data).some(c => { const m = byName.get(c.ministry); return !!m && (m.kind === kind || !!m.rec.error) })
}

/** Decision 8: no suggestion while the person has a current entry in an age ministry (readable range or not) or in a
 *  broken ministry note (its kind cannot be read, so it may be an age ministry; T-150 F2). */
export const ageSuggestion = (data: Data, age: number | null, ministries: Ministry[]): Ministry[] =>
  inKind(data, 'tuoi', ministries) ? [] : suggest(age, ministries)

/** The same rule for gender ministries (decision 23). */
export const genderSuggestion = (data: Data, gender: Person['gender'], age: number | null, ministries: Ministry[]): Ministry[] =>
  inKind(data, 'gioi_tinh', ministries) ? [] : suggestGender(gender, age, ministries)

/** Current members of an age ministry whose age is known and outside its range. */
export function outOfRange(m: Ministry, people: Person[], today: Date): Person[] {
  if (!hasRange(m)) return []
  return membersOf(m, people).map(x => x.person).filter(p => {
    const age = ageAndGrade(p, today).age
    return age !== null && !holds(m, age)
  })
}

/** Current members of a gender ministry whose gender is known and is not the ministry's (decision 23). */
export const wrongGender = (m: Ministry, people: Person[]): Person[] =>
  m.kind !== 'gioi_tinh' || !m.gender || m.rec.error ? [] : membersOf(m, people).map(x => x.person).filter(p => p.gender && p.gender !== m.gender)

const entry = (ministry: string, role: string, since: string): Entry => {
  const vai = nfc(role.trim())
  return { ten: linkTo(ministry), ...(vai && vai !== DEFAULT_ROLE ? { vai } : {}), ...(since.trim() ? { tu: since.trim() } : {}) }
}

/** The open entry's `tu` when `until` is before it (an end before the start, T-150 F1), else null. */
export function earlyEnd(data: Data, ministry: string, until: string): string | null {
  const e = open(data, ministry)
  return e && endsBefore(until.trim(), txt(e.tu)) ? txt(e.tu) : null
}

/** Sets `den` on every open entry of this ministry (so the person really leaves); other entries stay the same objects. */
function close(data: Data, ministry: string, until: string): Data {
  const all = list(data)
  const hit = (e: unknown) => inMinistry(ministry)(e) && txt(e.den) === ''
  if (!all.some(hit)) return data
  if (earlyEnd(data, ministry, until)) throw new Error('cm:early_end') // the pages check first and show EARLY_END
  return { ...data, ban_nganh: all.map(e => (hit(e) ? { ...(e as Entry), den: until.trim() } : e)) }
}

// `{ ...data, ban_nganh }` keeps the key where it is, or adds it last (decision 2).
const append = (data: Data, e: Entry): Data => ({ ...data, ban_nganh: [...list(data), e] })

/** Appends `{ ten, vai?, tu? }`; no `vai` for Ban viên. The page refuses a person already in the ministry (decision 6). */
export const joinMinistry = (data: Data, ministry: string, role: string, since: string): Data => append(data, entry(ministry, role, since))

export const leaveMinistry = (data: Data, ministry: string, until: string): Data => close(data, ministry, until)

/** Closes the old ministry and opens the new one on `date`, role back to Ban viên (decision 7).
 *  Already in `to` (T-148 finding 3): only the old one closes; the open `to` entry and its role stay. */
export const moveMinistry = (data: Data, from: string, to: string, date: string): Data =>
  open(data, to) ? close(data, from, date) : append(close(data, from, date), entry(to, '', date))

/** The person's current memberships (docs/plans/plan-5.md decision 8): one per ministry with an open entry (latest `tu`), in file order. */
export function currentMinistries(data: Data): { ministry: string; role: string; since?: string }[] {
  const names = [...new Set(list(data).filter(isObj).map(e => personOf(e.ten)).filter(Boolean))]
  return names.flatMap(ministry => {
    const e = open(data, ministry)
    if (!e) return []
    return [{ ministry, role: nfc(txt(e.vai)) || DEFAULT_ROLE, ...(txt(e.tu) ? { since: txt(e.tu) } : {}) }]
  })
}

/** Closes the open entry (`den = since`) and appends the new role (decision 6). */
export const setRole = (data: Data, ministry: string, role: string, since: string): Data => append(close(data, ministry, since), entry(ministry, role, since))

/** The ministries suggested to one person (gop-y-1 decision 10): the age part, then the gender part. None for a broken
 *  note or the "Đã kết thúc" group. The person page and the ministry page both read this, so they cannot disagree. */
export function personSuggestions(p: Person, ministries: Ministry[], today: Date): Ministry[] {
  if (p.rec.error || p.group === 'ket_thuc') return []
  const age = ageAndGrade(p, today).age
  return [...ageSuggestion(p.rec.data, age, ministries), ...genderSuggestion(p.rec.data, p.gender, age, ministries)]
}

/** The people `personSuggestions` suggests `m` to, sorted by note name (decision 10). None for a broken ministry note. */
export const suggestedFor = (m: Ministry, people: Person[], ministries: Ministry[], today: Date): Person[] =>
  m.rec.error ? [] : people.filter(p => personSuggestions(p, ministries, today).some(x => x.name === m.name))
    .sort((a, b) => a.rec.name.localeCompare(b.rec.name, 'vi'))

/** `joinMinistry`, or `data` itself when the person already has an open entry there (decision 13: a resent batch writes nothing twice). */
export const joinOnce = (data: Data, ministry: string, role: string, since: string): Data =>
  open(data, ministry) ? data : joinMinistry(data, ministry, role, since)
