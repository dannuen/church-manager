// Makes a fake church package for tests and demos. Never point it at real church folders.
import { mkdir, writeFile, readFile, stat, realpath } from 'node:fs/promises'
import { join, resolve, dirname, basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { serializeNote, parseNote } from '../src/core/note'
import { DEFAULT_LAYOUT } from '../src/core/layout'
import { defaultListFiles, readStatusLists, LISTS } from '../src/core/lists'
import { parsePerson, isInside, ageAndGrade } from '../src/core/people'
import { parseFamily } from '../src/core/families'
import { pool } from '../src/core/care'
import { newYear, setMonth } from '../src/core/money'
import { newFund, addEntry, MAIN, FUND_DIR } from '../src/core/funds'
import type { NoteRec } from '../src/core/records'

const FOLDERS = ['Người', 'Gia đình', 'Chi phái', 'Ban ngành', 'Ban Chấp sự', 'Thăm viếng', 'Tài chính', 'Tài liệu/Biên bản', 'Lịch sử', 'Roster', 'Danh sách', '_log', '_app']
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
const LOT = { nam: ['Văn', 'Hữu', 'Đức', 'Minh', 'Quốc'], nữ: ['Thị', 'Ngọc', 'Thanh', 'Kim', 'Mỹ'] }
const TEN = { nam: ['An', 'Bình', 'Cường', 'Dũng', 'Hải', 'Hùng', 'Khoa', 'Long', 'Nam', 'Phúc', 'Quang', 'Sơn', 'Tâm', 'Thắng', 'Vinh'], nữ: ['Anh', 'Bích', 'Chi', 'Dung', 'Hà', 'Hạnh', 'Hương', 'Lan', 'Linh', 'Mai', 'Nga', 'Oanh', 'Phượng', 'Thảo', 'Yến'] }

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const MAX_PEOPLE = 5000

// Plan 5 ministries (docs/plans/plan-5.md decision 20), from their own stream so people, statuses and families stay as before.
const AGE_MINISTRIES: [string, number, number][] = [['Thiếu nhi', 6, 11], ['Thiếu niên', 12, 17], ['Thanh niên', 18, 35], ['Trung niên', 36, 59], ['Cao niên', 60, 120]]
const FUNCTIONAL = ['Ban Âm nhạc', 'Ban Tiếp tân']

async function fakeMinistries(vault: string, files: [string, Record<string, unknown>][], today: Date): Promise<void> {
  for (const [ten, tuoi_tu, tuoi_den] of AGE_MINISTRIES) await writeFile(join(vault, 'Ban ngành', `${ten}.md`), serializeNote(null, { ten, loai: 'tuoi', tuoi_tu, tuoi_den }, ''), 'utf8')
  for (const ten of FUNCTIONAL) await writeFile(join(vault, 'Ban ngành', `${ten}.md`), serializeNote(null, { ten, loai: 'chuc_nang' }, ''), 'utf8')
  const r = mulberry32(20261130)
  const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const lists = readStatusLists(undefined)
  const inside = files.map(([name, data]) => ({ name, data, p: parsePerson({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0 }, lists) })).filter(x => isInside(x.p))
  const known = inside.map(x => ({ ...x, age: ageAndGrade(x.p, today).age })).filter((x): x is typeof x & { age: number } => x.age !== null)
  const fits = (age: number) => AGE_MINISTRIES.findIndex(([, a, b]) => a <= age && age <= b)
  const y = today.getFullYear()
  const chosen = shuffle(known.filter(x => fits(x.age) >= 0)).slice(0, Math.round(0.8 * known.length))
  const ban: Map<Record<string, unknown>, Record<string, unknown>[]> = new Map()
  const add = (data: Record<string, unknown>, e: Record<string, unknown>) => ban.set(data, [...(ban.get(data) ?? []), e])
  let tooOld = 0, closed = 0
  const byMinistry: Record<string, unknown>[][] = AGE_MINISTRIES.map(() => [])
  for (const x of chosen) {
    let k = fits(x.age)
    if (tooOld < 3 && k > 0) { k--; tooOld++ } // in the ministry just below: out of range
    else if (closed < 10 && k > 0) { add(x.data, { ten: `[[${AGE_MINISTRIES[k - 1][0]}]]`, tu: String(y - 8), den: String(y - 4) }); closed++ }
    const e: Record<string, unknown> = { ten: `[[${AGE_MINISTRIES[k][0]}]]`, tu: String(y - 1 - Math.floor(r() * 4)) }
    add(x.data, e)
    byMinistry[k].push(e)
  }
  // One Trưởng ban and a few other roles per age ministry; `vai` goes after `ten` like the app writes it.
  const role = (e: Record<string, unknown>, vai: string) => { const tu = e.tu; delete e.tu; Object.assign(e, { vai, tu }) }
  for (const es of byMinistry) ['Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên'].forEach((vai, i) => { if (es[i * 3]) role(es[i * 3], vai) })
  for (const ten of FUNCTIONAL) {
    const mem = shuffle([...inside]).slice(0, 10 + Math.floor(r() * 11))
    mem.forEach((x, i) => add(x.data, { ten: `[[${ten}]]`, ...(i === 0 ? { vai: 'Trưởng ban' } : {}), tu: String(y - 1 - Math.floor(r() * 4)) }))
  }
  for (const [data, list] of ban) data.ban_nganh = list // the last key (docs/plans/plan-5.md decision 2)
}

// Gender ministries (docs/plans/plan-5.md decision 23), from their own stream, after fakeMinistries: entries are only appended.
async function fakeGenderMinistries(vault: string, files: [string, Record<string, unknown>][], today: Date): Promise<void> {
  const BAN = { nam: 'Ban Nam giới', nữ: 'Ban Phụ nữ' }
  for (const [gioi_tinh, ten] of Object.entries(BAN)) await writeFile(join(vault, 'Ban ngành', `${ten}.md`), serializeNote(null, { ten, loai: 'gioi_tinh', gioi_tinh, tuoi_tu: 18 }, ''), 'utf8')
  const r = mulberry32(20261203)
  const lists = readStatusLists(undefined)
  const pool = files.flatMap(([name, data]) => {
    const p = parsePerson({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0 }, lists)
    return isInside(p) && p.gender && (ageAndGrade(p, today).age ?? 0) >= 18 ? [{ data, gender: p.gender }] : []
  })
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
  const led = new Set<string>()
  pool.slice(0, Math.round(0.4 * pool.length)).forEach(({ data, gender }, i) => {
    const ten = BAN[i === 0 ? (gender === 'nam' ? 'nữ' : 'nam') : gender] // exactly one person in the wrong ministry
    const lead = i > 0 && !led.has(ten)
    if (lead) led.add(ten)
    const e = { ten: `[[${ten}]]`, ...(lead ? { vai: 'Trưởng ban' } : {}), tu: String(today.getFullYear() - 1 - Math.floor(r() * 4)) }
    data.ban_nganh = [...((data.ban_nganh as unknown[]) ?? []), e]
  })
}

// Plan 5 deacon terms (docs/plans/plan-5.md decision 20): 3 terms anchored on today, from their own stream.
async function fakeTerms(vault: string, files: [string, Record<string, unknown>][], today: Date): Promise<void> {
  const r = mulberry32(20261201)
  const lists = readStatusLists(undefined)
  const pool = files.map(([name, data]) => ({ name, p: parsePerson({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0 }, lists) }))
    .filter(x => isInside(x.p) && (ageAndGrade(x.p, today).age ?? 0) >= 25).map(x => x.name)
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
  if (pool.length < 20) return // too few grown-up members for 3 terms (a tiny test church)
  const y0 = today.getFullYear() - ((today.getFullYear() - 2025) % 2 + 2) % 2
  let next = 0, members: string[] = []
  for (const y of [y0 - 4, y0 - 2, y0]) {
    const size = 9 + Math.floor(r() * 3)
    // 2 to 4 people change between terms; the first term starts fresh.
    if (members.length) members = members.slice(2 + Math.floor(r() * 3))
    while (members.length < size) members.push(pool[next++])
    members = members.slice(0, size)
    const phos = Math.floor(r() * 3) // 0-2 optional positions
    const ten = `Nhiệm kỳ ${y}-${y + 2}`
    const thanh_vien = members.map((nguoi, i) => ({ nguoi: `[[${nguoi}]]`, vi_tri: ['Thư ký', 'Thủ quỹ', ...['Phó thư ký', 'Phó thủ quỹ'].slice(0, phos)][i] ?? 'Ủy viên' }))
    await writeFile(join(vault, 'Ban Chấp sự', `${ten}.md`), serializeNote(null, { ten, tu: `${y}-01`, den: `${y + 2}-01`, thanh_vien }, ''), 'utf8')
    members = [...members.slice(1), members[0]] // positions move round a little between terms
  }
}

// Plan 6 visits and Cần thăm flags (docs/plans/plan-6.md decision 13), from their own stream so everything made before stays the same.
// Run before the people and family files are written: the flags go on their data as the last key.
async function fakeCare(vault: string, files: [string, Record<string, unknown>][], fams: [string, Record<string, unknown>][], today: Date): Promise<void> {
  const r = mulberry32(20261205)
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]
  const lists = readStatusLists(undefined)
  const rec = (folder: string) => ([name, data]: [string, Record<string, unknown>]): NoteRec => ({ rel: `${folder}/${name}.md`, name, data, body: '', mtimeMs: 0 })
  const people = files.map(rec('Người')).map(x => parsePerson(x, lists))
  const families = fams.map(rec('Gia đình')).map(parseFamily)
  const persons = pool(people, families, 'nguoi').map(i => i.name)
  const homes = pool(people, families, 'gia_dinh').filter(i => i.kind === 'gia_dinh').map(i => i.name)
  if (!persons.length) return // an empty church: nobody to visit
  const goers = people.filter(p => isInside(p) && (ageAndGrade(p, today).age ?? 0) >= 25).map(p => p.rec.name)
  const kinds = LISTS.loai_tham.defaults
  const NOTES = ['', '', 'Cầu nguyện chung.', 'Hỏi thăm sức khoẻ, gia đình bình an.', 'Đọc Thi thiên 23 và cầu nguyện.', 'Mang quà Giáng Sinh.', 'Hẹn Chúa nhật này đi nhóm.']
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = (back: number) => { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
  const used = new Set<string>()
  for (let i = 0; i < 300; i++) {
    const ngay = day(1 + Math.floor(r() * 730))
    const tham = homes.length && r() < 0.6 ? pick(homes) : pick(persons)
    const nguoi_di = [...new Set(Array.from({ length: Math.floor(r() * 3) }, () => pick(goers)))].filter(n => n && n !== tham).map(n => `[[${n}]]`)
    const base = `${ngay} ${tham}`
    let file = base
    for (let k = 2; used.has(file.toLowerCase()); k++) file = `${base} (${k})` // a second visit the same day (docs/plans/plan-6.md decision 2)
    used.add(file.toLowerCase())
    await writeFile(join(vault, 'Thăm viếng', `${file}.md`), serializeNote(null, { ngay, tham: `[[${tham}]]`, nguoi_di, loai: pick(kinds) }, pick(NOTES)), 'utf8')
  }
  const REASONS = ['Bệnh', 'Mới đến', 'Ngưng nhóm', 'Vừa sinh em bé']
  const flag = (data: Record<string, unknown>, k: number) => { data.can_tham = { ly_do: REASONS[k % 4], tu: day(Math.floor(r() * 60)) } }
  const byName = new Map(files), famByName = new Map(fams)
  const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  shuffle([...persons]).slice(0, 8).forEach((n, k) => flag(byName.get(n)!, k))
  shuffle([...homes]).slice(0, 4).forEach((n, k) => flag(famByName.get(n)!, k))
}

// Plan 7 money years (PLAN plan 7 decision 9), from their own stream so everything made before stays the same.
// Written with newYear and setMonth, so the files look exactly as the app writes them.
async function fakeMoney(vault: string): Promise<void> {
  const r = mulberry32(20261206)
  const thousands = (lo: number, hi: number) => (lo + Math.floor(r() * (hi - lo + 1))) * 1000
  const NOTES: Record<number, string> = {
    2: 'Dâng hiến Tết cao hơn mọi tháng.',
    4: 'Lễ Phục Sinh.\n\n### Chi tiết\n\n- Hoa và trang trí\n- Thù lao [[Ban Âm nhạc]]',
    8: 'Sửa mái nhà thờ.',
    10: 'Trại thanh niên.',
  }
  for (const [year, months] of [[2025, 12], [2026, 11]]) {
    // One save per month, as the pastor would (a JS object puts "10" before "01", so one serialize of all 12 would too).
    let old: ReturnType<typeof parseNote> | null = null, { data, body } = newYear(year), text = ''
    for (let m = 1; m <= months; m++) {
      // The first month on record carries a typed đầu kỳ, as a thủ quỹ starting the book would type it.
      const s = setMonth(data, body, m, thousands(40_000, 70_000), thousands(30_000, 65_000), year === 2026 ? NOTES[m] ?? '' : '',
        year === 2025 && m === 1 ? { dauKy: 120_000_000, cuoiKy: null } : undefined)
      text = serializeNote(old, s.data, s.body)
      old = parseNote(text); data = old.data; body = old.body
    }
    await writeFile(join(vault, 'Tài chính', `${year}.md`), text, 'utf8')
  }
  // Two funds besides Quỹ Tự trị: one merged into it at the end of 2025, one still open.
  await mkdir(join(vault, FUND_DIR), { recursive: true })
  const FUNDS: [string, string, [string, number | null, number | null, string][], string | null][] = [
    ['Giáng Sinh 2025', '2025-11-01', [['2025-11-16', 8_500_000, null, 'Dâng hiến Giáng Sinh'], ['2025-12-20', null, 6_200_000, 'Trang trí và quà']], '2025-12-28'],
    ['Lễ Cảm Tạ 2026', '2026-10-01', [['2026-10-12', 4_000_000, null, 'Dâng hiến'], ['2026-11-02', null, 1_500_000, 'Hoa']], null],
  ]
  for (const [ten, mo, lines, dong] of FUNDS) {
    let { data } = newFund(ten, mo)
    for (const [ngay, thu, chi, note] of lines) data = addEntry(data, { ngay, thu, chi, note })
    if (dong) data = { ...data, dong, chuyen_vao: MAIN }
    await writeFile(join(vault, FUND_DIR, `${ten}.md`), serializeNote(null, data, ''), 'utf8')
  }
}

// Checks the text of the path and the real path of its nearest existing folder, so a junction or link into OneDrive is refused too.
export async function refuseOneDrive(path: string): Promise<void> {
  let p = resolve(path), rest = ''
  for (;;) {
    try { p = join(await realpath(p), rest); break } catch {
      const up = dirname(p)
      if (up === p) break
      rest = join(basename(p), rest); p = up
    }
  }
  if (/onedrive/i.test(resolve(path)) || /onedrive/i.test(p)) throw new Error('onedrive')
}

export async function makeFakeChurch(dir: string, opts: { people?: number; name?: string; today?: Date } = {}): Promise<string> {
  const name = opts.name ?? 'Ân Điển'
  const people = opts.people ?? 1000
  const today = opts.today ?? new Date()
  if (!name || /[\\/:]|\.\./.test(name)) throw new Error('bad_name') // the package must stay directly inside dir
  if (people > MAX_PEOPLE) throw new Error('too_many')
  const pkg = join(resolve(dir), `Hội Thánh ${name}`)
  await refuseOneDrive(pkg)
  if (await stat(pkg).then(() => true, () => false)) throw new Error('exists') // never write over a folder that is already there
  const vault = join(pkg, 'Vault')
  for (const f of FOLDERS) await mkdir(join(vault, f), { recursive: true })
  await mkdir(join(pkg, 'Ảnh & Video'), { recursive: true })
  await writeFile(join(vault, '_app', 'church.json'), JSON.stringify({ id: randomUUID(), name, media: '../Ảnh & Video' }, null, 2) + '\n')
  await writeFile(join(vault, '_app', 'layout.json'), JSON.stringify(DEFAULT_LAYOUT, null, 2) + '\n')
  for (const f of defaultListFiles()) await writeFile(join(vault, f.rel), serializeNote(null, f.data, ''), 'utf8')

  const rnd = mulberry32(20261127)
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const used = new Set<string>()
  const files: [string, Record<string, unknown>][] = []
  while (files.length < people) {
    const gioi_tinh = rnd() < 0.5 ? 'nam' : 'nữ'
    const ho_ten = `${pick(HO)} ${pick(LOT[gioi_tinh])} ${pick(TEN[gioi_tinh])}`
    const y = 1935 + Math.floor(rnd() * 88), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 28)
    const k = rnd()
    const ngay_sinh = k < 0.6 ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : k < 0.85 ? String(y) : '?'
    // A duplicate name gets " (YYYY)"; with no known year (or that taken too), draw another person.
    const file = !used.has(ho_ten) ? ho_ten : ngay_sinh !== '?' && !used.has(`${ho_ten} (${y})`) ? `${ho_ten} (${y})` : null
    if (!file) continue
    used.add(file)
    files.push([file, { ho_ten, gioi_tinh, ngay_sinh }])
  }
  // Statuses come from their own random stream, so the names stay the same as before plan 3.
  const r2 = mulberry32(20261128)
  const year = (from: number, to: number) => String(from + Math.floor(r2() * (to - from + 1)))
  const month = (y: number) => `${y}-${String(1 + Math.floor(r2() * 11)).padStart(2, '0')}`
  const ENDED = ['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa']
  const believers = files.map(f => f[0]).filter((_, i) => i % 2 === 0) // carers for Thân hữu
  for (const [, data] of files) {
    const born = Number(String(data.ngay_sinh).slice(0, 4)) || 1970
    const from = Math.min(2025, Math.max(1960, born + 12))
    const k = r2()
    if (k < 0.7) data.trang_thai = [{ ten: 'Tín hữu', tu: year(from, 2025) }]
    else if (k < 0.78) { const m = month(2025); data.trang_thai = [{ ten: 'Thân hữu', tu: year(from, 2023), den: m }, { ten: 'Tân tín hữu', tu: m }] }
    else if (k < 0.88) { data.trang_thai = [{ ten: 'Thân hữu', tu: year(from, 2026) }]; data.nguoi_phu_trach = `[[${believers[Math.floor(r2() * believers.length)]}]]` }
    else if (k < 0.93) data.trang_thai = [{ ten: 'Khách', tu: month(2026) }]
    else { const end = year(from + 1, 2026); data.trang_thai = [{ ten: 'Tín hữu', tu: year(from, Number(end) - 1), den: end }, { ten: ENDED[Math.floor(r2() * 4)], tu: end }] }
    if (k < 0.78 && r2() < 0.3) data.moc = [{ loai: 'Báp-têm', ngay: (data.trang_thai as { tu: string }[]).at(-1)!.tu.slice(0, 4) }]
  }
  await fakeMinistries(vault, files, today)
  await fakeGenderMinistries(vault, files, today)
  await fakeTerms(vault, files, today)

  // Families and Chi phái (plan 4) from a third stream, so people and statuses stay the same as before.
  // Everyone is in exactly one household of 1-6; some households list a member who left to head another one.
  const r3 = mulberry32(20261129)
  const pick3 = <T>(a: T[]) => a[Math.floor(r3() * a.length)]
  const order = files.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r3() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  const homes: number[][] = []
  for (let i = 0; i < order.length;) { const n = 1 + Math.floor(r3() * 6); homes.push(order.slice(i, i + n)); i += n }
  const CP = Array.from({ length: 8 }, (_, i) => `Chi phái ${i + 1}`)
  const year3 = (from: number, to: number) => String(from + Math.floor(r3() * (to - from + 1)))
  const month3 = (from: number, to: number) => `${year3(from, to)}-${String(1 + Math.floor(r3() * 12)).padStart(2, '0')}`
  const fams: [string, Record<string, unknown>][] = []
  homes.forEach((home, h) => {
    const [head] = home
    const headName = files[head][0]
    const female = files[head][1].gioi_tinh === 'nữ'
    const tu = year3(1990, 2020)
    const thanh_vien: Record<string, unknown>[] = home.map((p, k) => ({
      nguoi: `[[${files[p][0]}]]`,
      vai: k === 0 ? 'Chủ hộ' : k === 1 ? (female ? 'Chồng' : 'Vợ') : r3() < 0.85 ? 'Con' : pick3(['Cha', 'Mẹ', 'Cháu', 'Khác']),
      tu
    }))
    if (homes.length > 1 && r3() < 0.15) { // the head of the next household grew up here and left
      const left = files[homes[(h + 1) % homes.length][0]][0]
      thanh_vien.push({ nguoi: `[[${left}]]`, vai: 'Con', tu, den: month3(Math.max(Number(tu) + 1, 2010), 2025) })
    }
    const now = pick3(CP)
    const chi_phai: Record<string, unknown>[] = r3() < 0.1
      ? (() => { const m = month3(2021, 2025); return [{ ten: `[[${pick3(CP.filter(c => c !== now))}]]`, tu, den: m }, { ten: `[[${now}]]`, tu: m }] })()
      : [{ ten: `[[${now}]]`, tu }]
    const ten = `Gia đình ${headName}`
    const dia_chi = `${1 + Math.floor(r3() * 300)} đường ${pick3(['Lê Lợi', 'Trần Hưng Đạo', 'Nguyễn Huệ', 'Hai Bà Trưng', 'Lý Thường Kiệt', 'Phan Đình Phùng'])}, Phường ${1 + Math.floor(r3() * 15)}`
    fams.push([ten, { ten, dia_chi, chi_phai, thanh_vien }])
  })
  await fakeCare(vault, files, fams, today)
  await fakeMoney(vault)
  for (const [f, data] of files) await writeFile(join(vault, 'Người', `${f}.md`), serializeNote(null, data, ''), 'utf8')
  for (const [f, data] of fams) await writeFile(join(vault, 'Gia đình', `${f}.md`), serializeNote(null, data, ''), 'utf8')
  for (const [k, ten] of CP.entries()) {
    const someone = () => `[[${files[Math.floor(r3() * people)][0]}]]`
    const now = people > 0 ? someone() : ''
    const truong = people === 0 ? []
      : k % 3 === 0 ? [{ nguoi: someone(), tu: '2015', den: '2022' }, { nguoi: now, tu: '2022' }]
      : [{ nguoi: now, tu: year3(2015, 2024) }]
    await writeFile(join(vault, 'Chi phái', `${ten}.md`), serializeNote(null, { ten, truong }, ''), 'utf8')
  }
  return pkg
}

// CLI: npx tsx scripts/fake-church.ts <folder> [--people N]
// <folder> also becomes a Hub: the church is listed in <folder>/_app/churches.json and <folder>/private/ is made.
if (/fake-church\.ts$/.test(process.argv[1] ?? '')) void (async () => {
  const args = process.argv.slice(2)
  const i = args.indexOf('--people')
  const people = i >= 0 ? Number(args[i + 1]) : undefined
  const folder = args.find((a, j) => !a.startsWith('--') && (i < 0 || j !== i + 1))
  try {
    if (!folder || (people !== undefined && !(Number.isInteger(people) && people >= 0))) throw new Error('usage')
    const pkg = await makeFakeChurch(folder, { people })
    const church = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8'))
    const list = join(resolve(folder), '_app', 'churches.json')
    await mkdir(join(resolve(folder), '_app'), { recursive: true })
    await mkdir(join(resolve(folder), 'private'), { recursive: true })
    const old = JSON.parse(await readFile(list, 'utf8').catch(() => '[]'))
    await writeFile(list, JSON.stringify([...old, { id: church.id, name: church.name, dir: pkg, archived: false }], null, 2) + '\n')
    console.log(`Đã tạo Hội Thánh giả: ${pkg}`)
  } catch (e: any) {
    const msg: Record<string, string> = {
      usage: 'Cách dùng: npx tsx scripts/fake-church.ts <thư mục> [--people N]',
      onedrive: 'Không tạo trong thư mục OneDrive. Hãy chọn một thư mục tạm khác, ví dụ "$env:TEMP\\cm-fake".',
      too_many: `Số người tối đa là ${MAX_PEOPLE}. Hãy chọn một số nhỏ hơn.`,
      exists: 'Thư mục Hội Thánh này đã có rồi. Hãy chọn một thư mục khác hoặc xoá thư mục cũ trước.'
    }
    console.error(msg[e.message] ?? `Không tạo được: ${e.message}`)
    process.exitCode = 1
  }
})()
