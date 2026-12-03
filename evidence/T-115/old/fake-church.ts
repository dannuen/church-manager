// Makes a fake church package for tests and demos. Never point it at real church folders.
import { mkdir, writeFile, readFile, stat, realpath } from 'node:fs/promises'
import { join, resolve, dirname, basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { serializeNote } from '../../../src/core/note'
import { DEFAULT_LAYOUT } from '../../../src/core/layout'
import { defaultListFiles } from '../../../src/core/lists'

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

export async function makeFakeChurch(dir: string, opts: { people?: number; name?: string } = {}): Promise<string> {
  const name = opts.name ?? 'Ân Điển'
  const people = opts.people ?? 1000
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
  for (const [f, data] of files) await writeFile(join(vault, 'Người', `${f}.md`), serializeNote(null, data, ''), 'utf8')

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
  for (const [f, data] of fams) await writeFile(join(vault, 'Gia đình', `${f}.md`), serializeNote(null, data, ''), 'utf8')
  for (const [k, ten] of CP.entries()) {
    const now = `[[${files[Math.floor(r3() * people)][0]}]]`
    const truong = k % 3 === 0 && people > 0
      ? [{ nguoi: `[[${files[Math.floor(r3() * people)][0]}]]`, tu: '2015', den: '2022' }, { nguoi: now, tu: '2022' }]
      : people > 0 ? [{ nguoi: now, tu: year3(2015, 2024) }] : []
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
