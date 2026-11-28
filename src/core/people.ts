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
const isObj = (v: unknown): v is Entry => typeof v === 'object' && v !== null && !Array.isArray(v)
// YAML reads a bare year (`tu: 2019`) as a number.
const txt = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const known = (date: string): string => (date === '?' ? '' : date)
const isOpen = (e: Entry): boolean => txt(e.den) === ''

/** The open entry with the latest `tu` (a later entry wins a tie). */
function openEntry(entries: Entry[]): Entry | null {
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
