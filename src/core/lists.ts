// Status groups and the status list in `Danh sách/Trạng thái.md`. Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { arr, entries, type NoteRec } from './records'

export type StatusGroup = 'ngoai' | 'dang_den' | 'trong' | 'ket_thuc'

export type StatusLists = { groups: Record<StatusGroup, string[]>; hidden: string[] }

const DEFAULT_GROUPS: Record<StatusGroup, string[]> = {
  ngoai: ['Liên hệ', 'Thân hữu'],
  dang_den: ['Khách'],
  trong: ['Tân tín hữu', 'Tín hữu'],
  ket_thuc: ['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa']
}

// YAML reads `- 2020` as a number and `- yes` as true: keep them as text, or the next save drops them (T-75 finding 2).
// A single name (`trong: Tín hữu`) is a one-item list; only a missing (null) value gives the defaults.
const texts = (v: unknown): string[] | null => {
  const one = (x: unknown) => (['string', 'number', 'boolean'].includes(typeof x) ? [nfc(String(x).trim())] : [])
  return Array.isArray(v) ? v.flatMap(one) : v == null || typeof v === 'object' ? null : one(v)
}

/** The status lists from the file; a missing file, or a missing or broken group, keeps the defaults. */
export function readStatusLists(rec: NoteRec | undefined): StatusLists {
  const nhom = (rec?.data.nhom ?? {}) as Record<string, unknown>
  const groups = {} as Record<StatusGroup, string[]>
  for (const g of Object.keys(DEFAULT_GROUPS) as StatusGroup[]) groups[g] = texts(nhom?.[g]) ?? [...DEFAULT_GROUPS[g]]
  return { groups, hidden: rec ? texts(arr(rec.data, 'an')) ?? [] : [] }
}

export function groupOf(lists: StatusLists, name: string): StatusGroup | null {
  const n = nfc(name.trim())
  return (Object.keys(lists.groups) as StatusGroup[]).find(g => lists.groups[g].includes(n)) ?? null
}

export const GROUPS = Object.keys(DEFAULT_GROUPS) as StatusGroup[]

export const GROUP_LABEL: Record<StatusGroup, string> = { ngoai: 'Ngoài', dang_den: 'Đang đến', trong: 'Trong', ket_thuc: 'Đã kết thúc' }

/** The Tin Chúa button and the care list go by these two names, so the Lists page does not rename them. */
export const FIXED_STATUS = ['Thân hữu', 'Tân tín hữu']

export type ListKind = 'trang_thai' | 'chuc_vu' | 'vai_tro' | 'loai_tham'

/** The 4 list files in `Danh sách/`; `label` is the word in the log line and on the page. */
export const LISTS: Record<ListKind, { rel: string; title: string; label: string; defaults: string[] }> = {
  trang_thai: { rel: 'Danh sách/Trạng thái.md', title: 'Trạng thái', label: 'trạng thái', defaults: GROUPS.flatMap(g => DEFAULT_GROUPS[g]) },
  chuc_vu: { rel: 'Danh sách/Chức vụ.md', title: 'Chức vụ', label: 'chức vụ', defaults: ['Mục sư', 'Truyền đạo', 'Trưởng lão'] },
  vai_tro: { rel: 'Danh sách/Vai trò gia đình.md', title: 'Vai trò gia đình', label: 'vai trò gia đình', defaults: ['Chủ hộ', 'Vợ', 'Chồng', 'Con', 'Cha', 'Mẹ', 'Ông', 'Bà', 'Cháu', 'Khác'] },
  loai_tham: { rel: 'Danh sách/Loại thăm.md', title: 'Loại thăm', label: 'loại thăm', defaults: ['Tại nhà', 'Bệnh viện', 'Điện thoại', 'Tin nhắn', 'Khác'] }
}

export type List = { items: string[]; hidden: string[] }

/** A plain list file (`muc`, `an`); a missing file or a broken `muc` gives the defaults. */
export function readList(rec: NoteRec | undefined, defaults: string[]): List {
  return { items: texts(rec?.data.muc) ?? [...defaults], hidden: rec ? texts(rec.data.an) ?? [] : [] }
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})

/** The status file's frontmatter after a change; other keys (also inside `nhom`) keep their place. */
export const statusData = (rec: NoteRec | undefined, lists: StatusLists): Record<string, unknown> =>
  ({ ...rec?.data, nhom: { ...obj(rec?.data.nhom), ...lists.groups }, an: lists.hidden })

export const listData = (rec: NoteRec | undefined, list: List): Record<string, unknown> => ({ ...rec?.data, muc: list.items, an: list.hidden })

/** The 4 list files a new church starts with. */
export function defaultListFiles(): { rel: string; data: Record<string, unknown> }[] {
  return (Object.keys(LISTS) as ListKind[]).map(k => ({
    rel: LISTS[k].rel,
    data: k === 'trang_thai' ? statusData(undefined, readStatusLists(undefined)) : listData(undefined, readList(undefined, LISTS[k].defaults))
  }))
}

type Item = { rel: string; data: Record<string, unknown>; body: string; mtimeMs: number | null }
const same = (v: unknown, name: string) => typeof v === 'string' && nfc(v.trim()) === name
const swap = (a: string[], from: string, to: string) => a.map(x => (x === from ? to : x))

/** A person's (or family's) frontmatter with the old name replaced, or null when it does not use it. Visits (plan 6) add their files here. */
function renamedPerson(kind: ListKind, data: Record<string, unknown>, from: string, to: string): Record<string, unknown> | null {
  if (kind === 'trang_thai') {
    const tt = data.trang_thai
    if (!Array.isArray(tt) || !tt.some(e => same(obj(e).ten, from))) return null
    return { ...data, trang_thai: tt.map(e => (same(obj(e).ten, from) ? { ...e, ten: to } : e)) }
  }
  if (kind === 'chuc_vu' && same(data.chuc_vu, from)) return { ...data, chuc_vu: to }
  // A family file (docs/plans/plan-4.md decision 6): every thanh_vien entry with the old role, past ones too.
  const tv = entries(data, 'thanh_vien', 'nguoi') // a hand-written single map too (T-130)
  if (kind === 'vai_tro' && tv.some(e => same(obj(e).vai, from)))
    return { ...data, thanh_vien: tv.map(e => (same(obj(e).vai, from) ? { ...obj(e), vai: to } : e)) }
  return null
}

/**
 * Renaming a list item: every person file that uses the old name, then the list file LAST, for one saveMany.
 * The list file goes last so running the same rename again after a part-way failure still finds the old name.
 */
export function renameItem(kind: ListKind, listRec: NoteRec | undefined, people: NoteRec[], from: string, to: string): { items: Item[]; logText: string } {
  from = nfc(from.trim()); to = nfc(to.trim())
  if (!to || (kind === 'trang_thai' && to !== from && FIXED_STATUS.includes(from))) throw new Error('bad_name')
  const names = kind === 'trang_thai' ? GROUPS.flatMap(g => readStatusLists(listRec).groups[g]) : readList(listRec, LISTS[kind].defaults).items
  if (to !== from && names.includes(to)) throw new Error('exists')
  const items: Item[] = []
  for (const p of people) {
    const data = p.error ? null : renamedPerson(kind, p.data, from, to)
    if (data) items.push({ rel: p.rel, data, body: p.body, mtimeMs: p.mtimeMs })
  }
  let data: Record<string, unknown>
  if (kind === 'trang_thai') {
    const l = readStatusLists(listRec)
    const groups = {} as Record<StatusGroup, string[]>
    for (const g of GROUPS) groups[g] = swap(l.groups[g], from, to)
    data = statusData(listRec, { groups, hidden: swap(l.hidden, from, to) })
  } else {
    const l = readList(listRec, LISTS[kind].defaults)
    data = listData(listRec, { items: swap(l.items, from, to), hidden: swap(l.hidden, from, to) })
  }
  items.push({ rel: listRec?.rel ?? LISTS[kind].rel, data, body: listRec?.body ?? '', mtimeMs: listRec?.mtimeMs ?? null })
  return { items, logText: `Đổi tên ${LISTS[kind].label} ${from} → ${to}` }
}
