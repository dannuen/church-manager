// The setup's draft (plan 10a "Pages, rail and tile", roster-setup page; T-410): what steps 1 and 2 change, in the shape of
// `Cách đặt lịch.md`. Nothing is written until step 7's `Dùng lịch này`. Only the suggestion list knows church words
// (core SUGGESTED_ITEMS); everything else is what the pastor types (plan 10a Global rule 1).
import { emptySetup, readSetup, setupData, SUGGESTED_ITEMS, type Item, type Khi, type RosterSetup, type Service } from '../core/roster'
import { ROSTER_COUNT, ROSTER_NAME, ROSTER_SITTINGS } from '../shared/errors'
import { readYear, writeYear, lostCells, droppedRows } from '../core/roster-file'
import type { Note } from '../core/note'

export const newDraft = (year: number): RosterSetup => emptySetup(`${year}-01-01`)
const services = (d: RosterSetup): Service[] => d.phien[0].buoi

// Ids are `b1`, `l1`, `t1`, `d1` (lists), `p1` (parts)…, one more than the highest ever handed out in this draft, so a
// deleted id never comes back.
const used: WeakMap<RosterSetup, Record<string, number>> = new WeakMap()
const idsOf = (d: RosterSetup) => [...d.danh_sach.map(l => l.id), ...d.phien.flatMap(v => v.buoi.flatMap(s => [s.id, ...s.le.map(l => l.id),
  ...s.tiet_muc.flatMap(t => [t.id, ...(t.phan ?? []).map(x => x.id)])]))]
const topOf = (ids: string[], p: string) => Math.max(0, ...ids.filter(x => x.startsWith(p)).map(x => Number(x.slice(1)) || 0))
export function nextId(d: RosterSetup, p: 'b' | 'l' | 't' | 'd' | 'p'): string {
  const seen = used.get(d) ?? {}
  const top = Math.max(seen[p] ?? 0, topOf(idsOf(d), p))
  used.set(d, { ...seen, [p]: top + 1 })
  return `${p}${top + 1}`
}
/** A working copy holding only part of `from` (its last version, T-413) hands out ids above every id `from` ever used. */
export function seedIds(d: RosterSetup, from: RosterSetup): void {
  const ids = idsOf(from)
  used.set(d, Object.fromEntries(['b', 'l', 't', 'd', 'p'].map(p => [p, Math.max(used.get(d)?.[p] ?? 0, topOf(ids, p))])))
}

export function addService(d: RosterSetup): Service {
  const s: Service = { id: nextId(d, 'b'), ten: '', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ id: nextId(d, 'l'), ten: 'Lễ 1' }], tiet_muc: [] }
  services(d).push(s)
  return services(d)[services(d).length - 1] // the stored one (a $state proxy on the page)
}
export function removeService(d: RosterSetup, s: Service): void {
  const i = services(d).findIndex(x => x.id === s.id)
  if (i >= 0) services(d).splice(i, 1)
}

/** Step 1 "Ngày": a weekday ('0'..'6'), 'daily' or 'date'. */
export const dayChoice = (s: Service): string =>
  s.ngay.kieu === 'hang_ngay' ? 'daily' : s.ngay.kieu === 'rieng' ? 'date' : String(s.ngay.kieu === 'tuan' ? s.ngay.thu[0] : s.ngay.thu)
export function setDay(s: Service, v: string): void {
  if (v === 'daily') s.ngay = { kieu: 'hang_ngay', tru: [] }
  else if (v === 'date') s.ngay = { kieu: 'rieng', ngay: [] }
  else if (s.ngay.kieu === 'thang') s.ngay = { kieu: 'thang', thu: +v, tuan: s.ngay.tuan }
  else s.ngay = { kieu: 'tuan', thu: [+v], cach: s.ngay.kieu === 'tuan' ? s.ngay.cach : 1 }
}
/** Step 1 "Bao lâu một lần" for a weekday: every N weeks ('w1'..'w8') or once a month ('thang', in week 1..5 or 'cuoi'). */
export const freqChoice = (s: Service): string => (s.ngay.kieu === 'thang' ? 'thang' : s.ngay.kieu === 'tuan' ? `w${s.ngay.cach}` : '')
export function setFreq(s: Service, v: string, week: number | 'cuoi' = s.ngay.kieu === 'thang' ? s.ngay.tuan[0] : 1): void {
  const thu = s.ngay.kieu === 'tuan' ? s.ngay.thu[0] : s.ngay.kieu === 'thang' ? s.ngay.thu : 0
  s.ngay = v === 'thang' ? { kieu: 'thang', thu, tuan: [week] } : { kieu: 'tuan', thu: [thu], cach: Number(v.slice(1)) || 1 }
}
/** A single day for a `rieng` service; kept sorted, never twice. */
export function addDay(s: Service, day: string): void {
  if (s.ngay.kieu === 'rieng' && !s.ngay.ngay.includes(day)) s.ngay.ngay = [...s.ngay.ngay, day].sort()
}

/** 1 to 12 sittings, all equal. A removed sitting takes away the items that were only in it. */
export function setSittings(d: RosterSetup, s: Service, n: number): void {
  n = Math.min(12, Math.max(1, Math.round(n) || 1))
  while (s.le.length < n) s.le.push({ id: nextId(d, 'l'), ten: `Lễ ${s.le.length + 1}` })
  if (s.le.length > n) {
    const gone = new Set(s.le.splice(n).map(l => l.id))
    for (const t of s.tiet_muc) if (t.le) t.le = t.le.filter(x => !gone.has(x))
    s.tiet_muc = s.tiet_muc.filter(t => !t.le || t.le.length)
  }
}

/** Step 2: the same items for every sitting (no `le` on any item, "Giống hết"), else each item lists its sittings. */
export const isSame = (s: Service): boolean => s.tiet_muc.every(t => !t.le)
export function setSame(s: Service, same: boolean): void {
  for (const t of s.tiet_muc) { if (same) delete t.le; else t.le = s.le.map(l => l.id) }
}

const find = (s: Service, ten: string) => s.tiet_muc.find(t => t.ten.trim().normalize('NFC') === ten.trim().normalize('NFC'))
/** The item is in the service (in that sitting, when one is named). */
export function hasItem(s: Service, ten: string, sitting?: string): boolean {
  const t = find(s, ten)
  return !!t && (!sitting || !t.le || t.le.includes(sitting))
}
function make(d: RosterSetup, s: Service, ten: string, sitting?: string): Item {
  const sug = SUGGESTED_ITEMS.find(x => x.ten === ten)
  const t: Item = { id: nextId(d, 't'), ten, so_nguoi: s.tu_nhap_het ? 1 : sug?.so_nguoi ?? 1, khi: structuredClone(sug?.khi ?? { kieu: 'moi_tuan' }) }
  if (sitting) t.le = [sitting]
  if (s.tu_nhap_het) t.cach_chia = { kieu: 'tu_nhap' }
  return t
}
/** A chip of step 2: in or out of the service (or of one sitting when items are per sitting). */
export function toggleItem(d: RosterSetup, s: Service, ten: string, sitting?: string): void {
  const t = find(s, ten)
  if (!t) { s.tiet_muc.push(make(d, s, ten, sitting)); return }
  if (sitting && t.le) {
    t.le = t.le.includes(sitting) ? t.le.filter(x => x !== sitting) : s.le.map(l => l.id).filter(x => x === sitting || t.le!.includes(x))
    if (t.le.length) return
  }
  s.tiet_muc = s.tiet_muc.filter(x => x !== t)
}
/** A typed item (`Tự nhập`): added once; typing a name already there adds it to that sitting. */
export function addTyped(d: RosterSetup, s: Service, ten: string, sitting?: string): void {
  const name = ten.trim().normalize('NFC') // a decomposed "Tiệc thánh" is the suggestion's chip, not a second one
  if (!name) return
  if (!find(s, name) || (sitting && !hasItem(s, name, sitting))) toggleItem(d, s, name, sitting)
}

/** "Tự nhập hết": the app draws the table and the dates only; no count, no list (`cach_chia: tu_nhap` on every item). */
export function setManual(s: Service, on: boolean): void {
  if (on) s.tu_nhap_het = true; else delete s.tu_nhap_het
  for (const t of s.tiet_muc) {
    if (on) { t.so_nguoi = 1; t.cach_chia = { kieu: 'tu_nhap' } } else delete t.cach_chia
  }
}

/** "Có vào khi nào?" as one select value: a `khi` kind, or `tuan_<n>`. */
export const khiChoice = (t: Item): string => (t.khi.kieu === 'tuan_n' ? `tuan_${t.khi.n}` : t.khi.kieu)
export function setKhi(t: Item, v: string): void {
  t.khi = (v.startsWith('tuan_') ? { kieu: 'tuan_n', n: Number(v.slice(5)) } : v === 'ngay' ? { kieu: 'ngay', ngay: [] } : { kieu: v }) as Khi
}

const nameKey = (t: { ten: string }) => t.ten.trim().normalize('NFC').toLocaleLowerCase('vi')
/** An item named like an earlier item of its service (case, spaces and accents' encoding aside): the field shows it (T-448). */
export const sameName = (s: Service, t: Item) => {
  const k = nameKey(t)
  return !!k && s.tiet_muc.slice(0, s.tiet_muc.indexOf(t)).some(o => nameKey(o) === k)
}

/** What stops `Dùng lịch này`, in plain words, each led by the place. */
export function draftProblems(d: RosterSetup): string[] {
  const out: string[] = []
  services(d).forEach((s, i) => {
    const where = s.ten.trim() || `Buổi nhóm ${i + 1}`
    if (!s.ten.trim() || [...s.ten].length > 120) out.push(`${where}: ${ROSTER_NAME.text}`)
    if (s.le.length < 1 || s.le.length > 12) out.push(`${where}: ${ROSTER_SITTINGS.text}`)
    if (s.le.some(l => !l.ten.trim() || [...l.ten].length > 60)) out.push(`${where}: Tên lễ phải có từ 1 đến 60 chữ.`)
    if (s.ngay.kieu === 'rieng' && !s.ngay.ngay.length) out.push(`${where}: Hãy thêm ít nhất một ngày.`)
    if (s.ngay.kieu === 'hang_ngay' && s.ngay.tru.length >= 7) out.push(`${where}: Hãy chọn ít nhất một ngày trong tuần.`)
    for (const t of s.tiet_muc) {
      if (!t.ten.trim() || [...t.ten].length > 120) out.push(`${where} · ${t.ten.trim() || 'Tiết mục chưa có tên'}: ${ROSTER_NAME.text}`)
      if (!Number.isInteger(t.so_nguoi) || t.so_nguoi < 1 || t.so_nguoi > 50) out.push(`${where} · ${t.ten}: ${ROSTER_COUNT.text}`)
      if (t.khi.kieu === 'ngay' && !t.khi.ngay.length) out.push(`${where} · ${t.ten}: Hãy chọn ít nhất một ngày.`)
    }
    // Each item is a column of the year table: two with one name would give two columns one title (T-446).
    for (const t of s.tiet_muc) if (sameName(s, t)) out.push(`${where}: Hai tiết mục cùng tên "${t.ten.trim()}". Hãy đổi tên một tiết mục.`)
  })
  // Anything else the file reader would refuse (it should never happen: the steps only make the plan's shapes).
  if (!out.length && readSetup(setupData(d)).problems.length) out.push('Cách đặt lịch chưa đọc lại được. Hãy kiểm tra từng bước.')
  return out
}

/**
 * What `Dùng lịch này` writes, built from what is on disk (T-431). A setup file with no service keeps everything it holds
 * (lists, rules, imports, the pastor's own keys, older versions, and own keys of the version on the draft's start); later
 * versions are replaced, and one holding anything but an empty `buoi` is counted (`later`, T-433). The year file keeps every
 * cell and day off whose table stays; what still goes is counted: names (`lost`), '-' marks (`marks`), days off (`offs`)
 * and the pastor's own rows (`rows`).
 */
export function savePlan(draft: RosterSetup, old: RosterSetup | null, oldYear: Note | null, year: number) {
  const tu = draft.phien[0].tu
  const same = old?.phien.find(v => v.tu === tu) // keys the pastor typed in it stay (T-433)
  const mine = (v: { tu: string; buoi: unknown[] }) => v.buoi.length > 0 || Object.keys(v).some(k => k !== 'tu' && k !== 'buoi')
  const later = old ? old.phien.filter(v => v.tu > tu && mine(v)).length : 0 // a later version with something in it is asked about
  const lists = old ? joinLists(old.danh_sach, draft) : draft
  const data = old ? { ...setupData(old), phien_ban: draft.phien_ban, danh_sach: lists.danh_sach, phien: [...structuredClone(old.phien).filter(v => v.tu < tu),
    { ...structuredClone(same ?? {}), ...structuredClone(lists.phien[0]) }, ...structuredClone(lists.phien.slice(1))] } : setupData(draft)
  const setup = readSetup(data).setup!
  return { data, setup, ...yearLoss(oldYear, setup, year), later }
}

/** The draft's lists after the old file's (T-412): a draft list id the old file already uses is renumbered, with its refs. */
function joinLists(oldLists: RosterSetup['danh_sach'], draft: RosterSetup): RosterSetup {
  const d = structuredClone(draft)
  const taken = new Set(oldLists.map(l => l.id))
  let top = Math.max(0, ...[...taken, ...d.danh_sach.map(l => l.id)].map(x => (/^d\d+$/.test(x) ? Number(x.slice(1)) : 0)))
  const map: Record<string, string> = {}
  for (const l of d.danh_sach) if (taken.has(l.id)) { map[l.id] = `d${++top}`; l.id = map[l.id] }
  const re = (x?: string) => (x && map[x]) || x
  for (const s of d.phien.flatMap(v => v.buoi)) for (const t of s.tiet_muc) {
    if (t.danh_sach) t.danh_sach = re(t.danh_sach)
    for (const p of t.phan ?? []) {
      if (p.danh_sach) p.danh_sach = re(p.danh_sach)
      if (p.danh_sach_le) for (const k of Object.keys(p.danh_sach_le)) p.danh_sach_le[k] = re(p.danh_sach_le[k])!
    }
  }
  d.danh_sach = [...structuredClone(oldLists), ...d.danh_sach]
  return d
}

/** One year file written for `setup`, keeping every cell and day off whose table stays, and what still goes (T-431, T-433). */
export function yearLoss(oldYear: Note | null, setup: RosterSetup, year: number) {
  const before = oldYear ? readYear(oldYear, setup, year) : null
  if (before?.problems.some(p => p.code !== 'ROSTER_TABLE')) throw new Error('note_has_error')
  const y = writeYear(oldYear, setup, year, before?.cells ?? {}, before?.offDays ?? {})
  const after = before ? readYear({ data: y.data, body: y.body }, setup, year) : null
  const lostKeys = before ? lostCells(before.cells, after!.cells) : []
  const lost = lostKeys.length
  const offs = before ? Object.keys(before.offDays).filter(k => !(k in after!.offDays)).length : 0
  const rows = oldYear ? droppedRows(oldYear, setup, year).length : 0
  const dash = (s: { text: string }[] = []) => s.some(x => x.text === '-')
  const marks = before ? Object.keys(before.cells).filter(k => dash(before.cells[k]) && !dash(after!.cells[k])).length : 0 // '-' = empty on purpose
  return { y, lost, lostKeys, offs, rows, marks }
}

/** The question's sentence, or null when nothing goes ("Sẽ mất 2 ô đã có tên và 1 ngày nghỉ đã ghi trong tệp 2027.md").
 *  `what`: which columns lose names, from which day ("Chúa nhật · Đàn từ 04/04", T-413). */
export function lossText(year: number, p: { lost: number; offs: number; rows: number; marks: number; later: number; what?: string[] }): string | null {
  const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}` : xs[0])
  const parts = [p.lost && `${p.lost} ô đã có tên${p.what?.length ? ` (${p.what.join(', ')})` : ''}`, p.marks && `${p.marks} ô để trống có chủ ý`, p.offs && `${p.offs} ngày nghỉ đã ghi`, p.rows && `${p.rows} dòng tự gõ`].filter((x): x is string => !!x)
  const files = [parts.length && `${and(parts)} trong tệp ${year}.md`, p.later && `${p.later} lần đổi lịch về sau trong tệp Cách đặt lịch.md`].filter((x): x is string => !!x)
  return files.length ? `Sẽ mất ${files.join(' và ')}. Tiếp tục?` : null
}
