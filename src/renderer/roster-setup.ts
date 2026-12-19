// The setup's draft (plan 10a "Pages, rail and tile", roster-setup page; T-410): what steps 1 and 2 change, in the shape of
// `Cách đặt lịch.md`. Nothing is written until step 7's `Dùng lịch này`. Only the suggestion list knows church words
// (core SUGGESTED_ITEMS); everything else is what the pastor types (plan 10a Global rule 1).
import { emptySetup, readSetup, setupData, SUGGESTED_ITEMS, type Item, type Khi, type RosterSetup, type Service } from '../core/roster'
import { ROSTER_COUNT, ROSTER_NAME, ROSTER_SITTINGS } from '../shared/errors'

export const newDraft = (year: number): RosterSetup => emptySetup(`${year}-01-01`)
const services = (d: RosterSetup): Service[] => d.phien[0].buoi

// Ids are `b1`, `l1`, `t1`…, one more than the highest ever handed out in this draft, so a deleted id never comes back.
const used: WeakMap<RosterSetup, Record<string, number>> = new WeakMap()
function nextId(d: RosterSetup, p: 'b' | 'l' | 't'): string {
  const seen = used.get(d) ?? {}
  const ids = d.phien.flatMap(v => v.buoi.flatMap(s => [s.id, ...s.le.map(l => l.id), ...s.tiet_muc.map(t => t.id)]))
  const top = Math.max(seen[p] ?? 0, ...ids.filter(x => x.startsWith(p)).map(x => Number(x.slice(1)) || 0))
  used.set(d, { ...seen, [p]: top + 1 })
  return `${p}${top + 1}`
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
  const name = ten.trim()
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
      if (!Number.isInteger(t.so_nguoi) || t.so_nguoi < 1 || t.so_nguoi > 50) out.push(`${where} · ${t.ten}: ${ROSTER_COUNT.text}`)
      if (t.khi.kieu === 'ngay' && !t.khi.ngay.length) out.push(`${where} · ${t.ten}: Hãy chọn ít nhất một ngày.`)
    }
  })
  // Anything else the file reader would refuse (it should never happen: the steps only make the plan's shapes).
  if (!out.length && readSetup(setupData(d)).problems.length) out.push('Cách đặt lịch chưa đọc lại được. Hãy kiểm tra từng bước.')
  return out
}
