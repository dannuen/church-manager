// Person rules: status history, milestones, age and grade, Tin Chúa, file names. Pure core (CONSTITUTION rule 11).
import { parsePartialDate, ageOn, schoolGrade, gradeLabel, type PartialDate, type GradeOverride } from './dates'
import { nfc } from './links'
import { str, arr, linkName, type NoteRec } from './records'
import { groupOf, type StatusGroup, type StatusLists } from './lists'

export type Milestone = { loai: string; ngay?: string; tu?: string; den?: string; noi?: string; boi?: string }

export const MILESTONES = ['Tin Chúa', 'Báp-têm', 'Thành viên chính thức', 'Kết hôn', 'Kỷ luật']

export type Person = {
  rec: NoteRec; name: string; prefix: string; nickname: string; gender: 'nam' | 'nữ' | ''
  birth: PartialDate; status: string | null; statusSince: string; group: StatusGroup | null
  milestones: Milestone[]; carer: string | null; responsible: string | null
}

type Entry = Record<string, unknown>
export const isObj = (v: unknown): v is Entry => typeof v === 'object' && v !== null && !Array.isArray(v)
// YAML reads a bare year (`tu: 2019`) as a number.
export const txt = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const known = (date: string): string => (date === '?' ? '' : date)
const isOpen = (e: Entry): boolean => txt(e.den) === ''

/** The open entry with the latest `tu` (a later entry wins a tie). */
export function openEntry(entries: Entry[]): Entry | null {
  let best: Entry | null = null
  for (const e of entries) if (isOpen(e) && (!best || known(txt(e.tu)) >= known(txt(best.tu)))) best = e
  return best
}

export function parsePerson(rec: NoteRec, lists: StatusLists): Person {
  const d = rec.data
  const statuses = arr<unknown>(d, 'trang_thai').filter(isObj)
  const cur = openEntry(statuses)
  const status = cur && txt(cur.ten) ? nfc(txt(cur.ten)) : null
  const birth = parsePartialDate(str(d, 'ngay_sinh'))
  const g = nfc(str(d, 'gioi_tinh'))
  const milestones = arr<unknown>(d, 'moc').filter(isObj).map(m => {
    const out: Milestone = { loai: nfc(txt(m.loai)) }
    for (const k of ['ngay', 'tu', 'den', 'noi', 'boi'] as const) if (txt(m[k])) out[k] = txt(m[k])
    return out
  })
  return {
    rec,
    name: nfc(str(d, 'ho_ten')) || rec.name,
    prefix: str(d, 'danh_xung'),
    nickname: str(d, 'ten_goi'),
    gender: g === 'nam' || g === 'nữ' ? g : '',
    birth: typeof birth === 'object' && 'error' in birth ? 'unknown' : birth,
    status,
    statusSince: cur ? txt(cur.tu) : '',
    group: status ? groupOf(lists, status) : null,
    milestones,
    carer: linkName(d.nguoi_cham_soc),
    responsible: linkName(d.nguoi_phu_trach)
  }
}

export const isInside = (p: Person): boolean => p.group === 'trong'

/** File keys `lop: { lech | nghi | ghi }` map to core's `{ shift | stopped | text }`. */
function gradeOverride(v: unknown): GradeOverride | undefined {
  if (!isObj(v)) return undefined
  if (typeof v.lech === 'number') return { shift: v.lech }
  if (typeof v.nghi === 'number') return { stopped: v.nghi }
  if (txt(v.ghi)) return { text: txt(v.ghi) }
  return undefined
}

export function ageAndGrade(p: Person, today: Date): { age: number | null; grade: string | null } {
  const age = ageOn(p.birth, today)
  if (age === null || age >= 18 || p.birth === 'unknown') return { age, grade: null }
  const g = schoolGrade(p.birth.y, today, gradeOverride(p.rec.data.lop))
  return { age, grade: g ? gradeLabel(g) : null }
}

/** Status entries and milestones, newest first; unknown dates last. On the same date a milestone comes first. */
export function timeline(p: Person): { date: string; text: string }[] {
  const items = [
    ...p.milestones.map(m => ({ date: known(m.ngay ?? m.tu ?? ''), text: m.loai })),
    ...arr<unknown>(p.rec.data, 'trang_thai').filter(isObj).map(e => {
      const tu = txt(e.tu), den = txt(e.den)
      return { date: known(tu), text: `${nfc(txt(e.ten))} từ ${tu || '?'}${den ? ` đến ${den}` : ''}` }
    })
  ]
  // Partial dates sort as text ('2010' < '2010-06'); the stable sort keeps milestones first on a tie.
  return items.sort((a, b) => (a.date === b.date ? 0 : !a.date ? 1 : !b.date ? -1 : a.date < b.date ? 1 : -1))
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Closes the open entry with `den = since` and appends the new status. Never deletes history; `since` '' means this month. */
export function setStatus(data: Record<string, unknown>, name: string, since: string, today: Date): Record<string, unknown> {
  const tu = since.trim() || `${today.getFullYear()}-${pad(today.getMonth() + 1)}`
  const entries = arr<unknown>(data, 'trang_thai')
  const open = openEntry(entries.filter(isObj))
  const next = entries.map(e => (e === open ? { ...open, den: tu } : e))
  return { ...data, trang_thai: [...next, { ten: nfc(name.trim()), tu }] }
}

/**
 * Tin Chúa: the milestone, status Tân tín hữu since that date, and the responsible person becomes the carer.
 * Only for a current Thân hữu without a Tin Chúa milestone; anyone else gets `data` back unchanged. A blank date is today.
 */
export function believe(data: Record<string, unknown>, date: string, today = new Date()): Record<string, unknown> {
  const open = openEntry(arr<unknown>(data, 'trang_thai').filter(isObj))
  if (!open || nfc(txt(open.ten)) !== 'Thân hữu') return data
  if (arr<unknown>(data, 'moc').some(m => isObj(m) && nfc(txt(m.loai)) === 'Tin Chúa')) return data
  const day = date.trim() || `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  const next = setStatus({ ...data, moc: [...arr(data, 'moc'), { loai: 'Tin Chúa', ngay: day }] }, 'Tân tín hữu', day, today)
  if (linkName(data.nguoi_phu_trach)) next.nguoi_cham_soc = data.nguoi_phu_trach
  return next
}

export const NAME_MAX = 120

/**
 * Why a person's file name (name, or `name (tag)`) cannot be used, or null. A name is a file name, never a path (T-80 finding 2);
 * Windows refuses `: * ? " < > |`, a name ending in `.` or a space, and device names like CON (T-81 findings 1-3).
 */
export function personNameError(name: string): 'bad_name' | 'too_long' | null {
  name = nfc(name)
  if (/[/\\:*?"<>|\[\]#^\x00-\x1f\x7f]/.test(name) || /[. ]$/.test(name)) return 'bad_name'
  if (/^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(name.split('.')[0].trim())) return 'bad_name'
  return [...name].length > NAME_MAX ? 'too_long' : null
}

/** The page check for a new name: some name in `names` is the same, letter case and Unicode form ignored (main checks it too). */
export const nameTaken = (name: string, names: string[]) => names.some(n => nfc(n).toLowerCase() === nfc(name).toLowerCase())

/** `Họ tên`, else `Họ tên (YYYY)`, else null (the caller asks for a short tag). Never a taken name (NFC, any letter case). */
export function personFileName(fullName: string, birth: PartialDate, taken: Set<string>): string | null {
  const used = new Set([...taken].map(t => nfc(t).toLowerCase()))
  const name = nfc(fullName.trim())
  const bad = personNameError(name)
  if (bad) throw new Error(bad)
  if (!used.has(name.toLowerCase())) return name
  if (birth === 'unknown') return null
  const withYear = `${name} (${birth.y})`
  return used.has(withYear.toLowerCase()) ? null : withYear
}

// The phone, email and custom-date boxes of the person form: one line per item (T-83 finding 4, T-86 findings 1, 2, 5).
// An item the box can show as one line is "known"; anything else (a plain-text phone, a value on two lines, a nested
// value, an email that is a number) is "other": shown as text under the box and written back as it was, in its place.
export type BoxKind = 'phones' | 'emails' | 'dates'
const PAIR: Record<BoxKind, [a: string, b: string] | null> = { phones: ['nhan', 'so'], emails: null, dates: ['ten', 'ngay'] }
const one = (x: unknown) => x == null || typeof x === 'string' || typeof x === 'number'
const cell = (x: unknown) => (x == null || typeof x === 'object' ? '' : String(x).trim())
const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
const allOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v])

function lineOf(x: unknown, kind: BoxKind): string | null {
  const ab = PAIR[kind]
  const s = !ab ? (typeof x === 'string' ? x.trim() : '')
    : isObj(x) && one(x[ab[0]]) && one(x[ab[1]]) ? (cell(x[ab[0]]) ? `${cell(x[ab[0]])}: ${cell(x[ab[1]])}` : cell(x[ab[1]])) : ''
  return s && !s.includes('\n') ? s : null
}

/** The box text: one line per known item, in the file's order. */
export const boxText = (v: unknown, kind: BoxKind): string =>
  (Array.isArray(v) ? v : []).map(x => lineOf(x, kind)).filter(x => x !== null).join('\n')

/** The items the box cannot show (a value that is not a list is one of them). */
export const boxOthers = (v: unknown, kind: BoxKind): unknown[] =>
  Array.isArray(v) ? v.filter(x => x != null && lineOf(x, kind) === null) : v == null ? [] : [v]

/**
 * The new value from the box text, diffed per item: a line that reads as an old item is that item, exactly; a line that
 * keeps an old item's number (or date) or its label changes only the other key, so the item keeps its number's type and
 * text and its other keys; any other line is a new item. Items the box cannot show stay in their place.
 * One value that is not a list stays as it is unless a line is added.
 */
export function boxValue(v: unknown, kind: BoxKind, text: string): unknown {
  const all = allOf(v)
  const known = !Array.isArray(v) ? [] : all.flatMap((x, i) => (lineOf(x, kind) === null ? [] : [i]))
  const ls = text.split('\n').map(l => clean(l)).filter(Boolean)
  const out: unknown[] = ls.map(() => undefined)
  const used = new Set<number>()
  const take = (match: (x: unknown) => boolean) => { const i = known.find(i => !used.has(i) && match(all[i])); if (i !== undefined) used.add(i); return i }
  ls.forEach((l, n) => { const i = take(x => clean(lineOf(x, kind)!) === l); if (i !== undefined) out[n] = all[i] })
  const ab = PAIR[kind]
  // Phones split at the first colon, dates at the last (a date's name may hold one).
  const cut = (l: string): [string, string] => {
    const m = (kind === 'dates' ? /^(.*):\s*(.+)$/ : /^(.*?):\s*(.+)$/).exec(l)
    // A date line with no colon is a date when it reads as one (`2010-05-21`), else a name (T-91 finding 5).
    if (m) return [m[1].trim(), m[2].trim()]
    if (kind !== 'dates') return ['', l]
    const d = parsePartialDate(l)
    return typeof d === 'object' && 'error' in d ? [l, ''] : ['', l]
  }
  // Every way a line splits at a colon, the usual cut first: an old label or name may hold a colon (`Nhà: cũ: 0902`).
  const cuts = (l: string): [string, string][] => [cut(l), ...[...l.matchAll(/:/g)].map(m => [l.slice(0, m.index).trim(), l.slice(m.index! + 1).trim()] as [string, string])]
  // Change only the keys of the pair that differ, so the item keeps the type and text of the other one and its other keys.
  const change = (i: number, parts: [string, string]) => {
    const e: Entry = { ...(all[i] as Entry) }
    for (const s of [0, 1]) if (clean(cell(e[ab![s]])) !== parts[s]) { if (parts[s]) e[ab![s]] = parts[s]; else delete e[ab![s]] }
    return e
  }
  for (const side of ab ? [1, 0] : []) {
    ls.forEach((l, n) => {
      if (out[n] !== undefined) return
      for (const parts of cuts(l)) {
        if (!parts[side]) continue
        const i = take(x => isObj(x) && clean(cell(x[ab![side]])) === parts[side])
        if (i !== undefined) { out[n] = change(i, parts); return }
      }
    })
  }
  // An old item that matched no line is paired with a line that matched nothing, whether or not lines were added or
  // deleted in the same save, so it keeps its other keys (T-89 finding 2, T-91 must-fix 3: a phone with no label whose
  // number changed, a date with no name whose date changed). Only an old item with no label pairs, with a line with no
  // label, nearest place first; any other line left is a new item with no hidden keys (T-94).
  // A line with no colon on an old date with no name is its date.
  const bare = (i: number) => !cell((all[i] as Entry)[ab![0]])
  const score = (at: number, n: number) => (bare(known[at]) === !cut(ls[n])[0] ? 2 : 0) + (n === at ? 1 : 0)
  while (ab) {
    let best: [number, number] | null = null
    known.forEach((i, at) => {
      // Only the same shape with no label (an old bare number or date, a bare line) pairs: a line that shares nothing
      // else with an old item is a new one, so it never takes that item's hidden keys to another number (T-94).
      if (!used.has(i) && bare(i)) ls.forEach((_, n) => { if (out[n] === undefined && !cut(ls[n])[0] && (!best || score(at, n) > score(...best))) best = [at, n] })
    })
    if (!best) break
    const [at, n] = best as [number, number], i = known[at]
    used.add(i)
    out[n] = change(i, bare(i) && !ls[n].includes(':') ? ['', ls[n]] : cut(ls[n]))
  }
  const box: unknown[] = out.map((x, n) => {
    if (x !== undefined || !ab) return x ?? ls[n]
    const [a, b] = cut(ls[n]), e: Entry = {}
    if (a) e[ab[0]] = a
    if (b) e[ab[1]] = b
    return e
  })
  // Items the box does not show go back where they were (T-86 finding 5).
  all.forEach((x, i) => { if (!known.includes(i)) box.splice(Math.min(i, box.length), 0, x) })
  return !Array.isArray(v) && box.length === all.length && box.every((x, i) => x === all[i]) ? v : box
}
