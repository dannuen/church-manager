// Makes a fake church package for tests and demos. Never point it at real church folders.
import { mkdir, writeFile, readFile, stat, realpath, utimes, copyFile } from 'node:fs/promises'
import { deflateSync, crc32 } from 'node:zlib'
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
import { BB_DIR, bbBase, newBBNote, setBBSection } from '../src/core/bienban'
import { HIST_DIR, histRel } from '../src/core/history'
import { withDateTaken } from '../tests/e2e/exif'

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

// Plan 8 Tài liệu (docs/plans/plan-8.md decision 17), from its own stream so everything made before stays the same:
// 25 files in three groups and 2 directly in Tài liệu/: one-page PDFs, small PNG pictures and one .docx (no preview).
const DOCS: Record<string, string[]> = {
  'Thư gửi': ['Thư mời họp Ban Chấp sự', 'Thư cảm ơn ân nhân', 'Thư gửi Tổng hội', 'Thư chúc mừng Giáng Sinh', 'Thư thăm hỏi gia đình', 'Thư giới thiệu tín hữu', 'Thư mời dự lễ Cảm Tạ', 'Thư báo tin Báp-têm'],
  'Giấy tờ': ['Giấy phép sinh hoạt tôn giáo', 'Biên nhận dâng hiến', 'Hợp đồng thuê âm thanh', 'Giấy chứng nhận Báp-têm mẫu', 'Danh sách Ban Chấp sự 2026', 'Sơ đồ nhà thờ', 'Ảnh mặt tiền nhà thờ', 'Quy chế Hội Thánh', 'Lịch thăm viếng quý 4'],
  'Mẫu đơn': ['Đơn xin Báp-têm', 'Đơn xin chuyển sinh hoạt', 'Đơn đăng ký trại thanh niên', 'Mẫu thư xin nghỉ', 'Phiếu đăng ký lớp Kinh Thánh', 'Mẫu báo cáo ban ngành', 'Phiếu góp ý', 'Đơn xin dâng con'],
}
const ROOT_DOCS = ['Lịch sinh hoạt năm 2026.pdf', 'Hình nhà thờ.png']

// Helvetica has no Vietnamese letters: the PDF title keeps the case but drops the marks.
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7e]|[()\\]/g, '')

// A real one-page A4 PDF (so Windows can draw its first page): a title and a few grey lines. Offsets are worked out here.
function fakePdf(title: string, lines: number): Buffer {
  const rows = Array.from({ length: lines }, (_, i) => `0.75 0.73 0.7 rg 72 ${660 - i * 26} ${300 + ((i * 97) % 151)} 8 re f\n`).join('')
  const text = `0.71 0.33 0.2 rg 72 712 451 3 re f\nBT /F1 24 Tf 0.09 0.17 0.23 rg 72 730 Td (${plain(title)}) Tj ET\n${rows}`
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${text.length} >>\nstream\n${text}endstream`]
  let out = '%PDF-1.4\n'
  const at: number[] = []
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

// A small PNG picture (sky, sun, hill) in the given colours, made with zlib.
function fakePng(sky: [number, number, number], hill: [number, number, number]): Buffer {
  const w = 160, h = 120, raw = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ground = y > 80 + 14 * Math.sin(x / 25), sun = (x - 118) ** 2 + (y - 34) ** 2 < 180
    const c = ground ? hill : sun ? [245, 214, 150] : sky.map(v => Math.min(255, v + y))
    c.forEach((v, k) => { raw[y * (w * 3 + 1) + 1 + x * 3 + k] = v })
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])))
    return Buffer.concat([len, Buffer.from(type), data, crc])
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

async function fakeDocuments(vault: string): Promise<void> {
  const r = mulberry32(20261212)
  const SKIES: [number, number, number][] = [[110, 150, 190], [190, 140, 110], [90, 120, 150], [170, 160, 140]]
  const HILLS: [number, number, number][] = [[60, 90, 70], [120, 80, 60], [42, 66, 86]]
  const make = (name: string) => name.endsWith('.png') ? fakePng(SKIES[Math.floor(r() * 4)]!, HILLS[Math.floor(r() * 3)]!)
    : name.endsWith('.docx') ? Buffer.from('PK fake docx: not a real Word file, so it has no preview') : fakePdf(basename(name, '.pdf'), 4 + Math.floor(r() * 18))
  const files: string[] = ROOT_DOCS.map(n => `Tài liệu/${n}`)
  for (const [group, names] of Object.entries(DOCS)) for (const n of names) {
    const ext = n === 'Đơn xin Báp-têm' ? 'docx' : n.startsWith('Ảnh') || n.startsWith('Sơ đồ') || r() < 0.2 ? 'png' : 'pdf'
    files.push(`Tài liệu/${group}/${n}.${ext}`)
  }
  for (const rel of files) {
    const abs = join(vault, rel)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, make(rel))
    const t = new Date(2024, Math.floor(r() * 35), 1 + Math.floor(r() * 28), 8 + Math.floor(r() * 10)) // a spread of dates changed
    await utimes(abs, t, t)
  }
}

// Plan 8 biên bản (docs/plans/plan-8.md decision 17), its own stream: 2024-01 to 2026-11 without 2024-08 and 2025-02
// (33 months); 2025-06 only the PDF and 2025-09 only the note (GOAL check 10); each note a summary, 1 to 3 decisions, 1 to 3 todos.
const BB_SUMMARY = ['Họp thường kỳ, có mặt đủ Ban Chấp sự.', 'Họp thường kỳ, vắng một người có phép.', 'Họp bàn chương trình tháng tới.', 'Họp sau Lễ Tiệc Thánh, cầu nguyện cho các gia đình.']
const BB_DECISIONS = ['Sửa mái tôn nhà thờ trước mùa mưa', 'Mua thêm 50 ghế nhựa', 'Tổ chức trại thiếu nhi vào tháng 7', 'Lập quỹ giúp đỡ tín hữu khó khăn', 'Mời Mục sư Quản nhiệm giảng Lễ Giáng Sinh', 'Thay hệ thống âm thanh', 'Dâng hiến cho công tác truyền giáo vùng cao', 'Mở lớp Kinh Thánh buổi tối thứ Tư']
const BB_TODOS = ['Gọi thợ xem mái nhà', 'Báo cáo tài chính quý', 'Gửi thư mời các Hội Thánh bạn', 'Lên danh sách thăm viếng', 'Chuẩn bị Tiệc Thánh', 'Liên hệ nhà in thiệp mời']
export const FAKE_BB_MISSING = ['2024-08', '2025-02'], FAKE_BB_PDF_ONLY = '2025-06', FAKE_BB_NOTE_ONLY = '2025-09'

async function fakeBienBan(vault: string): Promise<void> {
  const r = mulberry32(20261213)
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]!
  const some = (a: string[]) => [...a].sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * 3))
  await mkdir(join(vault, BB_DIR), { recursive: true })
  for (let y = 2024; y <= 2026; y++) for (let m = 1; m <= 12; m++) {
    const month = `${y}-${String(m).padStart(2, '0')}`
    if ((y === 2026 && m === 12) || FAKE_BB_MISSING.includes(month)) continue
    const base = join(vault, BB_DIR, bbBase(month))
    const t = new Date(y, m - 1, 10 + Math.floor(r() * 15), 20)
    if (month !== FAKE_BB_NOTE_ONLY) { await writeFile(`${base}.pdf`, fakePdf(`Bien ban hop BCS ${month}`, 6 + Math.floor(r() * 12))); await utimes(`${base}.pdf`, t, t) }
    if (month === FAKE_BB_PDF_ONLY) continue
    const n = newBBNote(month)
    let body = setBBSection(n.body, 'summary', pick(BB_SUMMARY))
    body = setBBSection(body, 'decisions', some(BB_DECISIONS).map(d => `- ${d}`).join('\n'))
    body = setBBSection(body, 'todo', some(BB_TODOS).map(d => `- [${r() < 0.5 ? 'x' : ' '}] ${d}`).join('\n'))
    await writeFile(`${base}.md`, serializeNote(null, n.data, body))
    await utimes(`${base}.md`, t, t) // the note dates from its month, like the PDF (T-307 minor)
  }
}

// Plan 9 History (docs/plans/plan-9.md decision 18), its own stream: two versions, đến 2020 (no video) and đến 2025 (a video
// file in Ảnh & Video), each with headings, a table, a task list, a quote, links to three fake people and one name with no
// note, and an embedded photo. The media files are copies of tests/fixtures/media (run from the project folder).
const HIST_EVENTS = ['Nhóm thờ phượng đầu tiên trong nhà một tín hữu', 'Mua được miếng đất xây nhà thờ', 'Khánh thành nhà thờ mới', 'Mở lớp Trường Chúa Nhật cho thiếu nhi', 'Lập Ban Thanh niên', 'Tổ chức trại hè đầu tiên', 'Sửa lại mái nhà thờ sau bão', 'Mở điểm nhóm mới ở xã bên']
export const FAKE_HIST_MISSING = 'Ông Giả Không Có'

async function fakeHistory(vault: string, pkg: string, people: string[]): Promise<void> {
  const r = mulberry32(20261214)
  const media = join(pkg, 'Ảnh & Video', HIST_DIR)
  await mkdir(media, { recursive: true })
  const fixtures = resolve('tests', 'fixtures', 'media')
  await copyFile(join(fixtures, 'nha-tho-1995.jpg'), join(media, 'nhà thờ 1995.jpg'))
  await copyFile(join(fixtures, 'phim.webm'), join(media, 'phim.webm'))
  const who = [0, 1, 2].map(i => people[i] ?? `Người ${i + 1}`)
  const body = (upTo: number) => {
    const years = Array.from({ length: 5 }, (_, i) => 1990 + i * 6 + Math.floor(r() * 5)).filter(y => y <= upTo)
    const rows = years.map((y, i) => `| ${y} | ${HIST_EVENTS[(i * 3 + Math.floor(r() * 3)) % HIST_EVENTS.length]} |`).join('\n')
    return [
      `Hội Thánh bắt đầu từ một nhóm nhỏ nhóm lại trong nhà [[${who[0]}]]. Nhờ ơn Chúa, sau nhiều năm Hội Thánh đã có nhà thờ riêng và các ban ngành sinh hoạt đều đặn.`,
      '',
      '![[Lịch sử/nhà thờ 1995.jpg]]',
      '',
      '## Những mốc chính',
      '',
      '| Năm | Việc |',
      '|---|---|',
      rows,
      '',
      '## Những người phục vụ đầu tiên',
      '',
      `Anh [[${who[1]}|${who[1].split(' ').at(-1)}]] dạy lớp Trường Chúa Nhật, chị [[${who[2]}]] lo phần âm nhạc, và ông [[${FAKE_HIST_MISSING}]] giúp xây nhà thờ.`,
      '',
      '> Hãy nhớ lại những ngày xưa, suy xét những năm của các đời trước. (Phục-truyền 32:7)',
      '',
      '## Việc còn phải làm',
      '',
      `- [x] Chép lại sổ tay của các ông bà đời trước`,
      `- [ ] Hỏi thêm các cụ về những năm ${upTo - 30 + Math.floor(r() * 5)} trở về trước`,
      `- [ ] Tìm thêm ảnh cũ`,
      ''
    ].join('\n')
  }
  for (const [upTo, video] of [[2020, ''], [2025, `${HIST_DIR}/phim.webm`]] as const)
    await writeFile(join(vault, histRel(upTo)), serializeNote(null, { up_to: upTo, video }, body(upTo)), 'utf8')
}

// Plan 9 photos (docs/plans/plan-9.md decision 18), their own stream: three folder albums (Giáng Sinh 2025 exactly two
// photos; Trại hè 2024 with a nested Ngày 2), loose photos on three days, one photo with no date taken (its file date is
// 2026-03-08 10:00), one broken photo and one video. The JPEGs are the History fixture photo with an EXIF date added.
export const FAKE_PHOTO_NO_EXIF = 'ảnh không có ngày chụp.jpg', FAKE_PHOTO_BROKEN = 'ảnh hỏng.jpg', FAKE_VIDEO = 'Sinh hoạt thiếu nhi.webm'
// .heic (plan 9 decision 18, Task F): the two iPhone fixtures as loose photos (2019 day albums by their own EXIF dates)
// and a broken one, the first 4 KB of a fixture.
export const FAKE_HEIC = ['iPhone XS Max.heic', 'iPhone 7.heic'], FAKE_HEIC_BROKEN = 'ảnh hỏng.heic'
export const FAKE_PHOTO_LONG = 'Buổi nhóm cầu nguyện đặc biệt cho các gia đình trong Hội Thánh và cho công tác truyền giáo vùng cao năm nay.jpg'

async function fakePhotos(pkg: string): Promise<void> {
  const r = mulberry32(20261215)
  const media = join(pkg, 'Ảnh & Video'), fixtures = resolve('tests', 'fixtures', 'media')
  const jpeg = await readFile(join(fixtures, 'nha-tho-1995.jpg'))
  const two = (n: number) => String(n).padStart(2, '0')
  const put = async (rel: string, bytes: Buffer) => {
    const abs = join(media, rel)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, bytes)
  }
  const shot = (y: number, m: number, d: number) => withDateTaken(jpeg, `${y}:${two(m)}:${two(d)} ${two(8 + Math.floor(r() * 12))}:${two(Math.floor(r() * 60))}:${two(Math.floor(r() * 60))}`)
  await put('Giáng Sinh 2025/Lễ Giáng Sinh tối 24.jpg', withDateTaken(jpeg, '2025:12:24 19:30:00'))
  await put('Giáng Sinh 2025/Ca đoàn thiếu nhi.jpg', withDateTaken(jpeg, '2025:12:24 20:15:00'))
  for (let i = 1, n = 5 + Math.floor(r() * 11); i <= n; i++) await put(`Lễ Phục Sinh 2026/Phục Sinh ${i}.jpg`, shot(2026, 4, 5))
  for (let i = 1, n = 5 + Math.floor(r() * 11); i <= n; i++)
    await put(i % 3 === 0 ? `Trại hè 2024/Ngày 2/Trại hè ${i}.jpg` : `Trại hè 2024/Trại hè ${i}.jpg`, shot(2024, 7, i % 3 === 0 ? 2 : 1))
  const days: [number, number, number][] = [[2025, 11, 16], [2026, 1, 1], [2026, 2, 22]]
  for (let i = 0; i < 6; i++) { const [y, m, d] = days[Math.floor(i / 2)]!; await put(i === 5 ? FAKE_PHOTO_LONG : `Ảnh lẻ ${i + 1}.jpg`, shot(y, m, d)) }
  await put(FAKE_PHOTO_NO_EXIF, jpeg)
  const t = new Date(2026, 2, 8, 10, 0, 0)
  await utimes(join(media, FAKE_PHOTO_NO_EXIF), t, t) // no date taken: the album uses this file date
  await put(FAKE_PHOTO_BROKEN, Buffer.from(Array.from({ length: 2048 }, () => Math.floor(r() * 256))))
  await copyFile(join(fixtures, 'phim.webm'), join(media, FAKE_VIDEO))
  const heic = resolve('tests', 'fixtures', 'heic')
  await copyFile(join(heic, 'heic-iphone.heic'), join(media, FAKE_HEIC[0]!))
  await copyFile(join(heic, 'heic-iphone7.heic'), join(media, FAKE_HEIC[1]!))
  await put(FAKE_HEIC_BROKEN, (await readFile(join(heic, 'heic-iphone7.heic'))).subarray(0, 4096))
  const now = new Date()
  await utimes(join(media, FAKE_VIDEO), now, now) // Windows copyFile keeps the fixture's file date; the video's album is today (T-382)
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
  await fakeDocuments(vault)
  await fakeBienBan(vault)
  await fakeHistory(vault, pkg, files.map(f => f[0]))
  await fakePhotos(pkg)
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
