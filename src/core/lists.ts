// Status groups and the status list in `Danh sách/Trạng thái.md`. Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { arr, type NoteRec } from './records'

export type StatusGroup = 'ngoai' | 'dang_den' | 'trong' | 'ket_thuc'

export type StatusLists = { groups: Record<StatusGroup, string[]>; hidden: string[] }

const DEFAULT_GROUPS: Record<StatusGroup, string[]> = {
  ngoai: ['Liên hệ', 'Thân hữu'],
  dang_den: ['Khách'],
  trong: ['Tân tín hữu', 'Tín hữu'],
  ket_thuc: ['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa']
}

const texts = (v: unknown): string[] | null =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map(x => nfc(x.trim())) : null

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
