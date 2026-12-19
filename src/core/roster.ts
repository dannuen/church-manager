// The roster setup, `Roster/Lịch phục vụ/Cách đặt lịch.md` (plan 10a, "Files in the vault" and "Core").
// Nothing here knows a particular church: the only church words are SUGGESTED_ITEMS (plan 10a Global rule 1).
// Pure core: imports only core files (CONSTITUTION rule 11).
import { isDay, type Day } from './roster-dates'

export type Ngay =
  | { kieu: 'tuan'; thu: number[]; cach: number; moc?: Day }
  | { kieu: 'thang'; thu: number; tuan: (number | 'cuoi')[] }
  | { kieu: 'hang_ngay'; tru: number[] }
  | { kieu: 'rieng'; ngay: Day[] }
export type Khi =
  | { kieu: 'moi_tuan' | 'dau_thang' | 'cuoi_thang' | 'dau_quy' | 'tru_dau_thang' }
  | { kieu: 'tuan_n'; n: number }
  | { kieu: 'ngay'; ngay: Day[] }

// Keys of later plans (10b to 10d: giua_cac_le, cach_chia, thu_tu, dau_thang_rieng, chi_khi, rule bodies…) are kept unread
// through the index signatures and written back as they came.
type Kept = { [key: string]: unknown }
export type Sitting = Kept & { id: string; ten: string; gio?: string }
export type Part = Kept & { id: string; ten: string; so_nguoi: number; loc?: { gioi_tinh: 'nam' | 'nữ' }; danh_sach?: string; danh_sach_le?: Record<string, string> }
export type Item = Kept & { id: string; ten: string; le?: string[]; so_nguoi: number; khi: Khi; phan?: Part[]; danh_sach?: string }
export type Service = Kept & { id: string; ten: string; ngay: Ngay; le: Sitting[]; tu_nhap_het?: boolean; tiet_muc: Item[] }
export type Version = Kept & { tu: Day; buoi: Service[] }
export type Leave = { tu: Day; den?: Day }
export type ListPerson = Kept & { nguoi?: string; ten: string; nguon?: string; nghi?: Leave[] }
export type List = Kept & { id: string; ten?: string; nguoi: ListPerson[] }
export type Imported = Kept & { tep: string; dau: string; ngay: Day }
export type RosterSetup = Kept & { loai: 'lich-phuc-vu'; phien_ban: number; phien: Version[]; danh_sach: List[]; luat: unknown[]; nhap: Imported[] }

/** Sentences live in docs/plans/error-codes.md; `where` names the place, like `Chúa nhật · Dâng hiến`. */
export type RosterProblem = { code: 'ROSTER_NOT_OURS' | 'ROSTER_BROKEN' | 'ROSTER_NEWER' | 'ROSTER_COUNT' | 'ROSTER_SITTINGS' | 'ROSTER_NAME' | 'ROSTER_DAY'; where: string }

export const MARKER = 'lich-phuc-vu'
export const FORMAT = 1

/** The only church words in code (plan 10a): suggestions with their suggested counts and `khi`; anything can be typed. */
export const SUGGESTED_ITEMS: readonly { ten: string; so_nguoi: number; khi?: Khi }[] = [
  { ten: 'Hướng dẫn chương trình', so_nguoi: 1 },
  { ten: 'Dâng hiến', so_nguoi: 2 },
  { ten: 'Tiệc thánh', so_nguoi: 5, khi: { kieu: 'dau_thang' } },
  { ten: 'Cầu nguyện', so_nguoi: 1 },
  { ten: 'Chia sẻ', so_nguoi: 1 },
  { ten: 'Ban hát', so_nguoi: 1 },
  { ten: 'Hát dẫn', so_nguoi: 1 },
  { ten: 'Đàn', so_nguoi: 1 },
  { ten: 'Chụp hình', so_nguoi: 1 }
]

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isId = (x: unknown): x is string => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)
const isInt = (x: unknown, lo: number, hi: number): x is number => Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi
const textOk = (x: unknown, max: number): x is string => typeof x === 'string' && x.trim() !== '' && [...x].length <= max
const list = (x: unknown): unknown[] | null => (x === undefined || x === null ? [] : Array.isArray(x) ? x : null)
const weekdays = (x: unknown): x is number[] => Array.isArray(x) && x.every(w => isInt(w, 0, 6))

/**
 * Reads the setup's frontmatter. `setup` is null when the file is not the app's or has no readable version.
 * Any problem means the page shows the roster read only and writes nothing to this file.
 */
export function readSetup(data: unknown): { setup: RosterSetup | null; problems: RosterProblem[] } {
  const problems: RosterProblem[] = []
  const bad = (code: RosterProblem['code'], where: string) => problems.push({ code, where })
  if (!isObj(data) || data.loai !== MARKER) return { setup: null, problems: [{ code: 'ROSTER_NOT_OURS', where: '' }] }
  const phien_ban = data.phien_ban === undefined ? FORMAT : data.phien_ban
  if (!isInt(phien_ban, 1, 1e6)) bad('ROSTER_BROKEN', 'phien_ban')
  else if (phien_ban > FORMAT) bad('ROSTER_NEWER', '')

  const ids = (xs: { id: string }[], where: string) => {
    const seen = new Set<string>()
    for (const x of xs) {
      if (!isId(x.id) || seen.has(x.id)) bad('ROSTER_BROKEN', `${where} · id ${String(x.id)}`)
      seen.add(x.id)
    }
  }

  const lists = (list(data.danh_sach) ?? (bad('ROSTER_BROKEN', 'danh_sach'), [])).filter(isObj).map(l => {
    const people = (list(l.nguoi) ?? (bad('ROSTER_BROKEN', `danh_sach ${String(l.id)}`), [])).filter(isObj).map(p => {
      if (!textOk(p.ten, 120)) bad('ROSTER_NAME', `danh_sach ${String(l.id)}`)
      const nghi = list(p.nghi) ?? (bad('ROSTER_BROKEN', `danh_sach ${String(l.id)} · ${String(p.ten)}`), [])
      for (const n of nghi) if (!isObj(n) || !isDay(n.tu) || (n.den !== undefined && !isDay(n.den))) bad('ROSTER_DAY', `danh_sach ${String(l.id)} · ${String(p.ten)}`)
      return p as ListPerson
    })
    return { ...l, nguoi: people } as List
  })
  ids(lists, 'danh_sach')
  const listIds = new Set(lists.map(l => l.id))
  const listRef = (x: unknown, where: string) => { if (x !== undefined && !listIds.has(x as string)) bad('ROSTER_BROKEN', where) }

  const readNgay = (n: unknown, where: string): Ngay | null => {
    if (!isObj(n)) return null
    if (n.kieu === 'tuan' && weekdays(n.thu) && n.thu.length > 0) {
      const cach = n.cach === undefined ? 1 : n.cach
      if (!isInt(cach, 1, 8)) return null
      if (n.moc !== undefined && !isDay(n.moc)) { bad('ROSTER_DAY', where); return null }
      return { ...n, kieu: 'tuan', thu: n.thu, cach }
    }
    if (n.kieu === 'thang' && isInt(n.thu, 0, 6) && Array.isArray(n.tuan) && n.tuan.length > 0 && n.tuan.every(t => t === 'cuoi' || isInt(t, 1, 5)))
      return { ...n, kieu: 'thang', thu: n.thu, tuan: n.tuan }
    if (n.kieu === 'hang_ngay') { const tru = n.tru ?? []; return weekdays(tru) ? { ...n, kieu: 'hang_ngay', tru } : null }
    if (n.kieu === 'rieng' && Array.isArray(n.ngay)) {
      if (!n.ngay.every(isDay)) { bad('ROSTER_DAY', where); return null }
      return { ...n, kieu: 'rieng', ngay: [...n.ngay].sort() }
    }
    return null
  }
  const readKhi = (k: unknown, where: string): Khi | null => {
    if (k === undefined) return { kieu: 'moi_tuan' }
    if (!isObj(k)) return null
    if (['moi_tuan', 'dau_thang', 'cuoi_thang', 'dau_quy', 'tru_dau_thang'].includes(k.kieu as string)) return k as Khi
    if (k.kieu === 'tuan_n') return isInt(k.n, 1, 5) ? (k as Khi) : null
    if (k.kieu === 'ngay' && Array.isArray(k.ngay)) {
      if (!k.ngay.every(isDay)) { bad('ROSTER_DAY', where); return null }
      return { ...k, kieu: 'ngay', ngay: [...k.ngay].sort() }
    }
    return null
  }
  const count = (x: unknown, where: string): number => {
    if (x === undefined) return 1
    if (!isInt(x, 1, 50)) { bad('ROSTER_COUNT', where); return 1 } // a safe count: slotsFor pads a cell to it (T-428)
    return x
  }

  const readService = (s: Record<string, unknown>): Service | null => {
    const where = typeof s.ten === 'string' ? s.ten : String(s.id)
    if (!textOk(s.ten, 120)) bad('ROSTER_NAME', where)
    const ngay = readNgay(s.ngay, where)
    if (!ngay) { if (!problems.some(p => p.where === where && p.code === 'ROSTER_DAY')) bad('ROSTER_BROKEN', `${where} · ngay`); return null }
    const le = (list(s.le) ?? []).filter(isObj) as Sitting[]
    if (le.length < 1 || le.length > 12) bad('ROSTER_SITTINGS', where)
    for (const l of le) {
      if (!textOk(l.ten, 60)) bad('ROSTER_NAME', `${where} · ${String(l.id)}`)
      if (l.gio !== undefined && !(typeof l.gio === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(l.gio))) bad('ROSTER_BROKEN', `${where} · ${String(l.ten)} · gio`)
    }
    ids(le, where)
    const sittingIds = new Set(le.map(l => l.id))
    const items: Item[] = []
    for (const t of (list(s.tiet_muc) ?? (bad('ROSTER_BROKEN', `${where} · tiet_muc`), [])).filter(isObj)) {
      const iw = `${where} · ${typeof t.ten === 'string' ? t.ten : String(t.id)}`
      if (!textOk(t.ten, 120)) bad('ROSTER_NAME', iw)
      if (t.le !== undefined && !(Array.isArray(t.le) && t.le.every(x => sittingIds.has(x)))) bad('ROSTER_BROKEN', `${iw} · le`)
      const khi = readKhi(t.khi, iw)
      if (!khi) { bad('ROSTER_BROKEN', `${iw} · khi`); continue }
      const phan = t.phan === undefined ? undefined : (list(t.phan) ?? (bad('ROSTER_BROKEN', `${iw} · phan`), [])).filter(isObj).map(p => {
        const pw = `${iw} · ${String(p.ten)}`
        if (!textOk(p.ten, 60)) bad('ROSTER_NAME', pw)
        if (p.loc !== undefined && !(isObj(p.loc) && (p.loc.gioi_tinh === 'nam' || p.loc.gioi_tinh === 'nữ'))) bad('ROSTER_BROKEN', `${pw} · loc`)
        listRef(p.danh_sach, `${pw} · danh_sach`)
        if (p.danh_sach_le !== undefined) {
          if (!isObj(p.danh_sach_le)) bad('ROSTER_BROKEN', `${pw} · danh_sach_le`)
          else for (const [k, v] of Object.entries(p.danh_sach_le)) { if (!sittingIds.has(k)) bad('ROSTER_BROKEN', `${pw} · danh_sach_le`); listRef(v, `${pw} · danh_sach_le`) }
        }
        return { ...p, so_nguoi: count(p.so_nguoi, pw) } as Part
      })
      if (phan) ids(phan, iw)
      listRef(t.danh_sach, `${iw} · danh_sach`)
      items.push({ ...t, so_nguoi: count(t.so_nguoi, iw), khi, ...(phan ? { phan } : {}) } as Item)
    }
    ids(items, where)
    if (s.tu_nhap_het !== undefined && typeof s.tu_nhap_het !== 'boolean') bad('ROSTER_BROKEN', `${where} · tu_nhap_het`)
    return { ...s, ngay, le, tiet_muc: items } as Service
  }

  const raw = list(data.phien)
  const versions: Version[] = []
  for (const v of (raw ?? []).filter(isObj)) {
    if (!isDay(v.tu)) { bad('ROSTER_DAY', 'phien'); continue }
    const buoi = list(v.buoi)
    if (!buoi) { bad('ROSTER_BROKEN', `phien ${v.tu}`); continue }
    const services = buoi.filter(isObj).map(readService).filter((s): s is Service => s !== null)
    ids(services, `phien ${v.tu}`)
    // Sittings, items and parts: each id unique in its kind across the whole version (plan 10a, Ids), so a cell or
    // `may_xep` key built from them never points at two services.
    for (const xs of [services.flatMap(s => s.le), services.flatMap(s => s.tiet_muc), services.flatMap(s => s.tiet_muc.flatMap(t => t.phan ?? []))]) {
      const seen = new Set<string>(), twice = new Set<string>()
      for (const x of xs) (seen.has(x.id) ? twice : seen).add(x.id)
      for (const id of twice) bad('ROSTER_BROKEN', `phien ${v.tu} · id ${id}`)
    }
    versions.push({ ...v, tu: v.tu, buoi: services })
  }
  versions.sort((a, b) => (a.tu < b.tu ? -1 : a.tu > b.tu ? 1 : 0))
  for (let i = 1; i < versions.length; i++) if (versions[i].tu === versions[i - 1].tu) bad('ROSTER_BROKEN', `phien ${versions[i].tu}`)
  if (versions.length === 0) { bad('ROSTER_BROKEN', 'phien'); return { setup: null, problems } }

  const luat = list(data.luat) ?? (bad('ROSTER_BROKEN', 'luat'), [])
  const nhap = (list(data.nhap) ?? (bad('ROSTER_BROKEN', 'nhap'), [])).filter(isObj) as Imported[]
  const setup = { ...data, loai: MARKER, phien_ban: phien_ban as number, phien: versions, danh_sach: lists, luat, nhap } as RosterSetup
  return { setup, problems }
}

/** The frontmatter to save: keys in the plan's order for a new file, other keys after (the writer keeps an old file's order). */
export function setupData(setup: RosterSetup): Record<string, unknown> {
  const { loai, phien_ban, phien, danh_sach, luat, nhap, ...rest } = structuredClone(setup)
  return { loai, phien_ban, phien, danh_sach, luat, nhap, ...rest }
}

/** A new, empty setup starting `tu` (the blank page: no service, no list). */
export const emptySetup = (tu: Day): RosterSetup =>
  ({ loai: MARKER, phien_ban: FORMAT, phien: [{ tu, buoi: [] }], danh_sach: [], luat: [], nhap: [] })

/** The version that applies on `day`: the latest `tu` on or before it; a day before the first `tu` uses the first. */
export function versionOn(setup: RosterSetup, day: Day): Version {
  let v = setup.phien[0]
  for (const x of setup.phien) if (x.tu <= day) v = x
  return v
}

/**
 * A change "from day D" (US5). The version that applies on D is copied to a new version starting D (or changed in place when
 * it already starts D, or D is on or before the first version), and `edit` is applied to it and to every later version, so
 * the change holds from D on. Days before D keep their version. Returns a new setup; `setup` is not changed.
 */
export function changeFrom(setup: RosterSetup, day: Day, edit: (v: Version) => void): RosterSetup {
  const next = structuredClone(setup)
  const first = next.phien[0].tu
  if (day > first) {
    const at = versionOn(next, day)
    if (at.tu !== day) {
      const copy = { ...structuredClone(at), tu: day }
      // "every N weeks" counts from moc, else from the version's tu: pin it to the old count so no meeting day moves.
      // A service that meets every week has no count to keep: no moc, so a later "every 2 weeks from D" starts on D.
      for (const s of copy.buoi) if (s.ngay.kieu === 'tuan' && s.ngay.cach > 1 && !s.ngay.moc) s.ngay.moc = at.tu
      next.phien.push(copy)
    }
    next.phien.sort((a, b) => (a.tu < b.tu ? -1 : 1))
  }
  for (const v of next.phien) if (v.tu >= (day > first ? day : first)) edit(v)
  return next
}

/** A column key: `<sitting id or *>:<item id>:<part id or *>`. */
export type ColumnKey = string
export const columnKey = (sitting: string, item: string, part = '*'): ColumnKey => `${sitting}:${item}:${part}`

/** One sitting's columns for an item, in part order (one column `*` when the item is not split). */
const itemColumns = (sitting: string, item: Item): ColumnKey[] =>
  item.phan?.length ? item.phan.map(p => columnKey(sitting, item.id, p.id)) : [columnKey(sitting, item.id)]

/**
 * The columns of a service: `main` for its main table (items every meeting day or all but the first of the month), sitting
 * by sitting then item by item; `sparse` for each sparse item's own table. Only what the church made: no column without an item.
 * shortcut: one column per sitting; 10b's `giua_cac_le` (`*` sitting, one column for every sitting) is not read yet.
 */
export function columnsOf(service: Service): { main: ColumnKey[]; sparse: { item: string; cot: ColumnKey[] }[] } {
  const has = (item: Item, sitting: string) => !item.le || item.le.includes(sitting)
  const regular = service.tiet_muc.filter(t => t.khi.kieu === 'moi_tuan' || t.khi.kieu === 'tru_dau_thang')
  const main = service.le.flatMap(l => regular.filter(t => has(t, l.id)).flatMap(t => itemColumns(l.id, t)))
  const sparse = service.tiet_muc.filter(t => !regular.includes(t)).map(t => ({ item: t.id, cot: service.le.filter(l => has(t, l.id)).flatMap(l => itemColumns(l.id, t)) }))
  return { main, sparse }
}

/** A column's header: `<item>` or `<item> · <part>`, with `<sitting> · ` in front only when the service has two or more sittings. */
export function columnTitle(service: Service, key: ColumnKey): string {
  const [s, i, p] = key.split(':')
  const item = service.tiet_muc.find(t => t.id === i)
  const part = p === '*' ? undefined : item?.phan?.find(x => x.id === p)
  const sitting = s === '*' ? undefined : service.le.find(l => l.id === s)
  return [service.le.length >= 2 ? sitting?.ten : undefined, item?.ten ?? i, part?.ten].filter(Boolean).join(' · ')
}
