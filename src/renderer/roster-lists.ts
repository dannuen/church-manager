// Step 4 `Danh sách` of the setup (plan 10a "`Cách đặt lịch.md`", lists and parts; GOAL US4; T-412): who serves in each
// item, the split `Nam và nữ` (by the gender field of the person note, never guessed from a name) or `Nhóm tự đặt` (any
// names, any number), and `Nghỉ` from a day with `Cho phục vụ lại` (dated entries, never deleted). Lists live outside the
// versions; an item's split is the same in every version that has the item (ids keep their meaning). Only the keys the plan
// names: `danh_sach`, `phan`, `loc`, `nguoi`, `ten`, `nguon`, `nghi`. No church word here: `Nam`, `Nữ` and `Nhóm <n>` are
// only the first names of parts, and the pastor can change a group's name.
import { readSetup, setupData, versionOn, columnsOf, columnTitle, type Item, type List, type ListPerson, type Part, type RosterSetup } from '../core/roster'
import { yearTables, nameOf, readYear, type Table } from '../core/roster-file'
import type { Day } from '../core/roster-dates'
import type { Note } from '../core/note'
import { linkName, linkTo, str, type NoteRec } from '../core/records'
import { nfc } from '../core/links'
import { nextId, yearLoss, lossText } from './roster-setup'

export type Split = 'one' | 'gender' | 'groups'
export type Gender = 'nam' | 'nữ'

/** Every copy of the item (one per version that has it). */
export const copiesOf = (d: RosterSetup, id: string): Item[] => d.phien.flatMap(v => v.buoi.flatMap(s => s.tiet_muc.filter(t => t.id === id)))
const each = (d: RosterSetup, id: string, f: (t: Item) => void) => { for (const t of copiesOf(d, id)) f(t) }

export const splitOf = (t: Item): Split => (!t.phan?.length ? 'one' : t.phan.every(p => p.loc) ? 'gender' : 'groups')
export const listOf = (d: RosterSetup, id: string | undefined): List | undefined => (id ? d.danh_sach.find(l => l.id === id) : undefined)
/** The lists the item shows, in column order: one per part, or its own (`part` undefined). */
export const listsOfItem = (d: RosterSetup, t: Item): { part?: Part; list?: List }[] =>
  t.phan?.length ? t.phan.map(p => ({ part: p, list: listOf(d, p.danh_sach) })) : [{ list: listOf(d, t.danh_sach) }]

const key = (p: ListPerson) => (p.nguoi ? `@${nfc(linkName(p.nguoi) ?? '')}` : `=${nfc(p.ten).toLowerCase()}`)
/** The person is already in one of the item's lists (by linked note, else by the free name). */
export const inItem = (d: RosterSetup, t: Item, p: ListPerson): boolean =>
  listsOfItem(d, t).some(x => x.list?.nguoi.some(q => key(q) === key(p)))

/** A list for the item (or one of its parts), made on the first person so no empty list is written. */
function listFor(d: RosterSetup, id: string, part?: string): List {
  const t = copiesOf(d, id)[0]
  const p = part ? t.phan?.find(x => x.id === part) : undefined
  const have = listOf(d, p ? p.danh_sach : t.danh_sach)
  if (have) return have
  const l: List = { id: nextId(d, 'd'), ten: p ? `${t.ten} · ${p.ten}` : t.ten, nguoi: [] }
  d.danh_sach.push(l)
  each(d, id, x => { if (part) { const q = x.phan?.find(y => y.id === part); if (q) q.danh_sach = l.id } else x.danh_sach = l.id })
  return d.danh_sach[d.danh_sach.length - 1] // the stored one (a $state proxy on the page)
}

/** Adds a person to the item (to `part` when split). False when the person is already in the item. */
export function addPerson(d: RosterSetup, id: string, p: ListPerson, part?: string): boolean {
  const t = copiesOf(d, id)[0]
  if (!t || inItem(d, t, p)) return false
  listFor(d, id, part).nguoi.push(JSON.parse(JSON.stringify(p)) as ListPerson) // p may be a $state proxy, which structuredClone refuses
  return true
}

/** The part of a `Nam và nữ` item for that gender. */
export const partFor = (t: Item, g: Gender): string | undefined => t.phan?.find(p => p.loc?.gioi_tinh === g)?.id

/** Takes the person out of the list. */
export function removePerson(d: RosterSetup, listId: string, i: number): void {
  const l = listOf(d, listId)
  if (l) l.nguoi.splice(i, 1)
}

/** Lists no item of any version points at and with nobody in them: left behind by a split change, never written. */
function prune(d: RosterSetup): void {
  const used = new Set(d.phien.flatMap(v => v.buoi.flatMap(s => s.tiet_muc.flatMap(t =>
    [t.danh_sach, ...(t.phan ?? []).flatMap(p => [p.danh_sach, ...Object.values(p.danh_sach_le ?? {})])]))))
  d.danh_sach = d.danh_sach.filter(l => used.has(l.id) || l.nguoi.length)
}

/**
 * Changes how the item's people are split. The people move (never copied, never dropped): into the one list, into the
 * first group, or to the side of their gender. Returns the people whose gender is not known (`genderOf` gives ''): they
 * are out of every list until the pastor answers (GOAL US4: ask, never guess).
 */
export function setSplit(d: RosterSetup, id: string, kind: Split, genderOf: (p: ListPerson) => Gender | ''): ListPerson[] {
  const t = copiesOf(d, id)[0]
  if (!t || splitOf(t) === kind) return []
  const people = listsOfItem(d, t).flatMap(x => (x.list ? x.list.nguoi.splice(0) : []))
  const n = t.so_nguoi
  if (kind === 'one') each(d, id, x => { delete x.phan; delete x.danh_sach })
  else {
    const phan: Part[] = kind === 'gender'
      ? [{ id: nextId(d, 'p'), ten: 'Nam', so_nguoi: n, loc: { gioi_tinh: 'nam' } }, { id: nextId(d, 'p'), ten: 'Nữ', so_nguoi: n, loc: { gioi_tinh: 'nữ' } }]
      : [{ id: nextId(d, 'p'), ten: 'Nhóm 1', so_nguoi: n }, { id: nextId(d, 'p'), ten: 'Nhóm 2', so_nguoi: n }]
    each(d, id, x => { delete x.danh_sach; x.phan = structuredClone(phan) })
  }
  prune(d)
  const wait: ListPerson[] = []
  const u = copiesOf(d, id)[0]
  for (const p of people) {
    if (kind === 'one') addPerson(d, id, p)
    else if (kind === 'groups') addPerson(d, id, p, u.phan![0].id)
    else { const g = genderOf(p); if (g) addPerson(d, id, p, partFor(u, g)); else wait.push(p) }
  }
  return wait
}

/** A part's name or count, in every copy of the item. */
export function setPart(d: RosterSetup, id: string, part: string, v: { ten?: string; so_nguoi?: number }): void {
  each(d, id, x => { const p = x.phan?.find(y => y.id === part); if (p) Object.assign(p, v) })
  const p = copiesOf(d, id)[0]?.phan?.find(y => y.id === part)
  const l = listOf(d, p?.danh_sach)
  if (p && l && v.ten !== undefined) l.ten = `${copiesOf(d, id)[0].ten} · ${p.ten}`
}

/** One more group, `Nhóm <n>`, with the item's count. */
export function addGroup(d: RosterSetup, id: string): void {
  const t = copiesOf(d, id)[0]
  if (!t?.phan) return
  const p: Part = { id: nextId(d, 'p'), ten: `Nhóm ${t.phan.length + 1}`, so_nguoi: t.so_nguoi }
  each(d, id, x => x.phan?.push(structuredClone(p)))
}
/** Removes a group; its people go to the first other group (nothing typed is dropped). The last group stays. */
export function removeGroup(d: RosterSetup, id: string, part: string): void {
  const t = copiesOf(d, id)[0]
  if (!t?.phan || t.phan.length < 2) return
  const gone = t.phan.find(p => p.id === part)
  const to = t.phan.find(p => p.id !== part)!
  const people = listOf(d, gone?.danh_sach)?.nguoi.splice(0) ?? []
  each(d, id, x => { x.phan = x.phan?.filter(p => p.id !== part) })
  prune(d)
  for (const p of people) addPerson(d, id, p, to.id)
}

// ---- leave (Nghỉ) ----

/** On leave that day: inside an entry from `tu` until the day before `den` (`den` is the first day back). */
export const awayOn = (p: ListPerson, day: Day): boolean => (p.nghi ?? []).some(l => l.tu <= day && (!l.den || day < l.den))
export const openLeave = (p: ListPerson) => (p.nghi ?? []).find(l => !l.den)
/** `Nghỉ` from `tu`: a new entry, appended (entries are never deleted). Nothing when a leave is already open. */
export function startLeave(p: ListPerson, tu: Day): void {
  if (!openLeave(p)) p.nghi = [...(p.nghi ?? []), { tu }]
}
/** `Cho phục vụ lại` from `den`: closes the open entry. Returns the sentence when the day is not after the leave's start. */
export function endLeave(p: ListPerson, den: Day): string | null {
  const l = openLeave(p)
  if (!l) return null
  if (den <= l.tu) return 'Ngày phục vụ lại phải sau ngày bắt đầu nghỉ.'
  l.den = den
  return null
}

// ---- people ----

/** The words the roster uses for a person: the nickname, else the full name, else the note's name. */
export const rosterName = (rec: Pick<NoteRec, 'data' | 'name'>): string => nfc(str(rec.data, 'ten_goi')) || nfc(str(rec.data, 'ho_ten')) || nfc(rec.name)
/** A list entry for a person note: the link and the words for a cell. */
export function personEntry(rec: NoteRec, nguon?: string): ListPerson {
  return { nguoi: linkTo(rec.name), ten: rosterName(rec), ...(nguon ? { nguon: linkTo(nguon) } : {}) }
}
/** The people a typed text means: every person whose note name, nickname or full name it is (two or more: the page asks
 *  who, never picks, GOAL edge case "two people with one name"; none: a free name). */
export function matchPeople(text: string, people: NoteRec[]): NoteRec[] {
  const t = nfc(text.trim()).toLowerCase()
  if (!t) return []
  return people.filter(r => !r.error && [r.name, str(r.data, 'ten_goi'), str(r.data, 'ho_ten')].some(x => x && nfc(x).toLowerCase() === t))
}
/** The gender in the person's note ('nam' or 'nữ'), '' when not written or for a free name. */
export function genderIn(p: ListPerson, people: NoteRec[]): Gender | '' {
  const name = p.nguoi ? linkName(p.nguoi) : null
  const rec = name ? people.find(r => nfc(r.name) === nfc(name)) : undefined
  const g = rec ? nfc(str(rec.data, 'gioi_tinh')).trim().toLowerCase() : ''
  return g === 'nam' || g === 'nữ' ? g : ''
}

// ---- save on a roster already made ----

const shapeOf = (ts: Table[]) => JSON.stringify(ts.map(t => JSON.stringify([t.buoi, t.tiet_muc, t.tu, t.den, t.cot])).sort())
const shape = (s: RosterSetup, year: number) => shapeOf(yearTables(s, year))
/** The year file's own tables, or null when `readYear` finds any problem in it (its alert speaks; a save never judges it). */
function fileShape(note: Note, setup: RosterSetup, year: number): string | null {
  if (note.error || readYear(note, setup, year).problems.length) return null
  return shapeOf(note.data.bang as Table[])
}
/** Not the tables `setup` gives the year: a save stopped part way and left the file in an older shape (T-452). */
export const outOfStep = (note: Note, setup: RosterSetup, year: number): boolean => {
  const f = fileShape(note, setup, year)
  return f !== null && f !== shape(setup, year)
}
/** What of a year file out of step the roster page cannot show (names in a column the setup no longer has, days off, the
 *  pastor's rows), in words ("1 ô đã có tên"); null when the file is in step or nothing would be hidden (T-452). */
export function hiddenIn(note: Note, setup: RosterSetup, year: number): string | null {
  if (!outOfStep(note, setup, year)) return null
  const r = yearLoss(note, setup, year)
  const xs = [r.lost && `${r.lost} ô đã có tên`, r.offs && `${r.offs} ngày nghỉ đã ghi`, r.rows && `${r.rows} dòng tự gõ`].filter((x): x is string => !!x)
  return xs.length ? (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}` : xs[0]) : null
}

/**
 * What `Lưu` writes when the roster already exists: the setup `next` (a change from a day is already in it, T-413), and each
 * year file whose tables change, built like `Dùng lịch này` (yearLoss keeps every cell whose column stays). `text`: the
 * question when names, '-' marks, days off or the pastor's own rows would go, naming the columns that lose names and from
 * which day; null when nothing goes. A year file not touched is not in `files` (never rewritten).
 */
export function listsPlan(old: RosterSetup, next: RosterSetup, years: { year: number; note: Note }[]) {
  const data = setupData(next)
  const setup = readSetup(data).setup!
  const files: { year: number; y: ReturnType<typeof yearLoss>['y'] }[] = []
  const texts: string[] = []
  for (const { year, note } of years) {
    // In step: the file's own tables are the new setup's (a file a stopped save left behind is out of step, T-452); a file
    // `readYear` finds problems in is judged by the setups alone, as before.
    const f = fileShape(note, setup, year)
    if (f === null ? shape(old, year) === shape(setup, year) : f === shape(setup, year)) continue
    if (note.error) throw new Error('note_has_error')
    const r = yearLoss(note, setup, year)
    files.push({ year, y: r.y })
    const t = lossText(year, { ...r, later: 0, what: lostWhat(old, r.lostKeys) })
    if (t) texts.push(t)
  }
  return { data, setup, files, text: texts.length ? texts.join(' ') : null }
}

/** "<service> · <column> từ <dd/mm>" for each column that loses names (cell keys `buoi|day|col`), by its first day. */
export function lostWhat(old: RosterSetup, keys: string[]): string[] {
  const first = new Map<string, { day: Day; at: number; text: string }>()
  for (const k of keys) {
    const [buoi, day, col] = k.split('|')
    const cols = (x: RosterSetup['phien'][number]) => {
      const s = x.buoi.find(y => y.id === buoi), c = s && columnsOf(s)
      return s && c ? { s, order: [...c.main, ...c.sparse.flatMap(y => y.cot)] } : null
    }
    // A file a stopped save left in an older shape (T-452): its column is named by the latest version that still has it.
    const on = cols(versionOn(old, day)), hit = on?.order.includes(col) ? on : [...old.phien].reverse().map(cols).find(x => x?.order.includes(col)) ?? on
    if (!hit) continue
    const { s, order } = hit
    const id = `${buoi}|${col}`, had = first.get(id)
    if (!had || day < had.day) first.set(id, { day, at: order.indexOf(col), text: `${nameOf(old, buoi)} · ${columnTitle(s, col)}` })
  }
  return [...first.values()].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.at - b.at))
    .map(x => `${x.text} từ ${x.day.slice(8, 10)}/${x.day.slice(5, 7)}`)
}

/** What stops a save, in plain words: a group without a name. */
const groupKey = (p: Part) => p.ten.trim().normalize('NFC').toLocaleLowerCase('vi')
/** A group named like an earlier group of its item: two columns would carry one head (T-417, T-440 finding 2). */
export const sameGroup = (t: Item, p: Part) => {
  const k = groupKey(p), all = t.phan ?? []
  return !!k && all.slice(0, all.indexOf(p)).some(o => groupKey(o) === k)
}

export function listProblems(d: RosterSetup): string[] {
  const out: string[] = []
  for (const s of d.phien[d.phien.length - 1].buoi) for (const t of s.tiet_muc) {
    for (const p of t.phan ?? []) if (!p.ten.trim() || [...p.ten].length > 60) out.push(`${s.ten} · ${t.ten}: Tên nhóm phải có từ 1 đến 60 chữ.`)
    const twin = (t.phan ?? []).find(p => sameGroup(t, p))
    if (twin) out.push(`${s.ten} · ${t.ten}: Hai nhóm cùng tên "${twin.ten.trim()}". Hãy đổi tên một nhóm.`)
  }
  return out
}
