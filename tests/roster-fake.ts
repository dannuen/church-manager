// A made-up roster for tests (plan 10a; GOAL "Kiểu phải thử"). Fake names and words only (CONSTITUTION 13); nothing here is
// a case in app code. scripts/fake-church.ts makes no roster (check 1 starts with none): specs write this one themselves.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readSetup, type RosterSetup } from '../src/core/roster'
import { writeYear, type Cells, type OffDays } from '../src/core/roster-file'
import { serializeNote } from '../src/core/note'

export type FakeItem = { ten: string; so_nguoi?: number; khi?: Record<string, unknown>; le?: number[] }
export type FakeService = { ten: string; ngay: Record<string, unknown>; le?: { ten: string; gio?: string }[]; tiet_muc: FakeItem[]; tu_nhap_het?: boolean }

const ONE = [{ ten: 'Lễ sáng', gio: '08:00' }]
const TWO = [{ ten: 'Lễ 1', gio: '07:00' }, { ten: 'Lễ 2', gio: '09:30' }]
const SUN = { kieu: 'tuan', thu: [0], cach: 1 }

/** The fourteen shapes of GOAL "Kiểu phải thử" (check 2), each as the services it needs. */
export const SHAPES: Record<string, FakeService[]> = {
  'Đầy đủ': [{ ten: 'Thờ phượng Chúa nhật', ngay: SUN, le: TWO, tiet_muc: [
    { ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến', so_nguoi: 2 }, { ten: 'Ban hát', le: [0] }, { ten: 'Hát dẫn' },
    { ten: 'Chia sẻ', le: [1] }, { ten: 'Tiệc thánh', so_nguoi: 5, khi: { kieu: 'dau_thang' } }] }],
  'Tối giản': [{ ten: 'Nhóm Chúa nhật', ngay: SUN, le: ONE, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến', so_nguoi: 2 }] }],
  'Một lễ, có ban hát': [{ ten: 'Chúa nhật có ban hát', ngay: SUN, le: ONE, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }, { ten: 'Ban hát' }] }],
  'Một lễ, không ban hát': [{ ten: 'Chúa nhật một lễ', ngay: SUN, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }, { ten: 'Cầu nguyện' }] }],
  'Hai lễ giống hệt nhau': [{ ten: 'Hai lễ giống nhau', ngay: SUN, le: TWO, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }, { ten: 'Ban hát' }] }],
  'Lễ 2 rút gọn': [{ ten: 'Lễ 2 gọn', ngay: SUN, le: TWO, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }, { ten: 'Chia sẻ', le: [0] }, { ten: 'Ban hát', le: [0] }] }],
  'Năm lễ giống nhau': [{ ten: 'Năm lễ', ngay: SUN, le: [1, 2, 3, 4, 5].map(n => ({ ten: `Lễ ${n}`, gio: `${String(5 + 2 * n).padStart(2, '0')}:00` })),
    tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }, { ten: 'Ban hát' }] }],
  'Ba lễ khác nhau': [{ ten: 'Ba lễ', ngay: SUN, le: [{ ten: 'Lễ sớm' }, { ten: 'Lễ giữa' }, { ten: 'Lễ chiều' }], tiet_muc: [
    { ten: 'Hướng dẫn chương trình', le: [0, 1] }, { ten: 'Ban hát', le: [0] }, { ten: 'Chia sẻ', le: [1] }, { ten: 'Dâng hiến', le: [2] }, { ten: 'Đàn', le: [2] }] }],
  'Chúa nhật và Thứ Năm': [
    { ten: 'Chúa nhật', ngay: SUN, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến' }] },
    { ten: 'Bồi linh Thứ Năm', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Cầu nguyện' }, { ten: 'Chia sẻ' }] }],
  'Buổi không đều': [
    { ten: 'Cầu nguyện tháng', ngay: { kieu: 'thang', thu: 3, tuan: [2] }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }] },
    { ten: 'Ngày truyền giảng', ngay: { kieu: 'rieng', ngay: ['2027-03-14', '2027-12-24'] }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Đàn' }] }],
  'Cầu nguyện hàng ngày': [{ ten: 'Cầu nguyện hàng ngày', ngay: { kieu: 'hang_ngay', tru: [] }, tiet_muc: [{ ten: 'Cầu nguyện' }] }],
  'Không nhóm Chúa nhật': [{ ten: 'Thanh niên Thứ Bảy', ngay: { kieu: 'tuan', thu: [6], cach: 1 }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Hát dẫn' }] }],
  'Một cột': [{ ten: 'Một cột', ngay: SUN, tiet_muc: [{ ten: 'Đàn' }] }],
  'Tự nhập hết': [{ ten: 'Ban Truyền thông', ngay: SUN, tu_nhap_het: true, tiet_muc: [{ ten: 'Máy quay' }, { ten: 'Trình chiếu' }] }],
}

/** Check 3: Sunday, Thursday weekly, Wednesday of week 2, every day but Sunday, and 24/12, on one page. */
export const CHECK3: FakeService[] = [
  { ten: 'Chúa nhật', ngay: SUN, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến', so_nguoi: 2 }, { ten: 'Tiệc thánh', so_nguoi: 5, khi: { kieu: 'dau_thang' } }] },
  { ten: 'Bồi linh', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Chia sẻ' }] },
  { ten: 'Cầu nguyện tháng', ngay: { kieu: 'thang', thu: 3, tuan: [2] }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }] },
  { ten: 'Cầu nguyện sáng', ngay: { kieu: 'hang_ngay', tru: [0] }, tiet_muc: [{ ten: 'Cầu nguyện' }] },
  { ten: 'Đêm Giáng Sinh', ngay: { kieu: 'rieng', ngay: ['2027-12-24'] }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Đàn' }] },
]

/** The setup's frontmatter for these services, with ids unique across services (plan 10a, Ids). */
export function setupData(services: FakeService[], tu = '2027-01-01'): Record<string, unknown> {
  let b = 0, l = 0, t = 0
  const buoi = services.map(s => {
    const le = (s.le ?? [{ ten: 'Lễ sáng' }]).map(x => ({ id: `l${++l}`, ...x }))
    return { id: `b${++b}`, ten: s.ten, ngay: s.ngay, le, ...(s.tu_nhap_het ? { tu_nhap_het: true } : {}),
      tiet_muc: s.tiet_muc.map(i => ({ id: `t${++t}`, ten: i.ten, so_nguoi: i.so_nguoi ?? 1, ...(i.khi ? { khi: i.khi } : {}),
        ...(i.le ? { le: i.le.map(k => le[k].id) } : {}), ...(s.tu_nhap_het ? { cach_chia: { kieu: 'tu_nhap' } } : {}) })) }
  })
  return { loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu, buoi }], danh_sach: [], luat: [], nhap: [] }
}

export function readFake(data: Record<string, unknown>): RosterSetup {
  const { setup, problems } = readSetup(structuredClone(data))
  if (!setup || problems.length) throw new Error(`fake roster is not readable: ${JSON.stringify(problems)}`)
  return setup
}

export const ROSTER_DIR = join('Roster', 'Lịch phục vụ')

/** Writes `Cách đặt lịch.md` and, for each year given, `<năm>.md` with those cells, into a fake church's vault. */
export async function writeRoster(vault: string, data: Record<string, unknown>, years: Record<number, { cells?: Cells; offDays?: OffDays }> = {}): Promise<void> {
  const dir = join(vault, ROSTER_DIR)
  await mkdir(dir, { recursive: true })
  const setup = readFake(data)
  for (const [y, v] of Object.entries(years)) {
    const { data: d, body } = writeYear(null, setup, Number(y), v.cells ?? {}, v.offDays ?? {})
    await writeFile(join(dir, `${y}.md`), serializeNote(null, d, body))
  }
  await writeFile(join(dir, 'Cách đặt lịch.md'), serializeNote(null, data, ''))
}
