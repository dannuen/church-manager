// Nhập lịch có sẵn (T-415; GOAL US6, check 11, edge cases "bảng riêng" and "nhập lại"). The four made-up fixtures
// (tests/fixtures/roster, CONSTITUTION 13) are put in Roster/ of a fake church, imported through the page, and the files
// it wrote are read back. The source files must keep every byte. Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { readSetup } from '../../src/core/roster'
import { readYear, cellKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const FIXTURES = ['hai-ngay-mot-hang.md', 'ban-dan-2027.md', 'truyen-thong-2027.md', 'xuat-cong-cu-cu.md']
let root: string, userData: string, vault: string, app: ElectronApplication | null = null
const sources: Record<string, Buffer> = {}

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await mkdir(join(vault, 'Roster', 'Cũ'), { recursive: true })
  for (const f of FIXTURES) {
    sources[f] = await readFile(join('tests', 'fixtures', 'roster', f))
    await writeFile(join(vault, 'Roster', f === 'ban-dan-2027.md' ? join('Cũ', f) : f), sources[f])
  }
  await writeFile(join(vault, 'Roster', 'ghi-chu.md'), '# Ghi chú\n\n| Tên | Việc |\n|---|---|\n| Lý Minh | Đàn |\n')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), '2027-02-10')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
const dir = () => join(vault, 'Roster', 'Lịch phục vụ')
const note = async (f: string) => parseNote(await readFile(join(dir(), f), 'utf8'))
async function pick(win: Page, name: string): Promise<void> {
  const other = win.getByRole('button', { name: 'Chọn tệp khác' })
  if (await other.count()) await other.click()
  if (!(await win.locator('.import-file').count())) await win.getByRole('button', { name: 'Nhập lịch có sẵn' }).click()
  await win.locator('.import-file', { hasText: name }).click()
  await expect(win.getByRole('heading', { name })).toBeVisible()
}
async function sourcesUntouched(): Promise<void> {
  for (const f of FIXTURES) expect((await readFile(join(vault, 'Roster', f === 'ban-dan-2027.md' ? join('Cũ', f) : f))).equals(sources[f]), f).toBe(true)
}

test('check 11: four markdown files are imported with the right days, columns and names; every name locked; the sources keep every byte', async () => {
  test.setTimeout(120_000)
  const win = await launch()
  await win.getByRole('button', { name: 'Nhập lịch có sẵn' }).click()
  // Only the pastor's files of Roster/ and below; a file without a date column says so and cannot be imported.
  await expect(win.locator('.import-file')).toHaveCount(5)
  await win.locator('.roster-import').screenshot({ path: 'evidence/T-415/chon-tep.png' })
  await pick(win, 'ghi-chu')
  await expect(win.getByRole('alert')).toHaveText('Không thấy bảng có cột ngày trong tệp này. Hãy chọn tệp khác.')
  await expect(win.getByRole('button', { name: 'Nhập', exact: true })).toBeDisabled()

  // Two days in one row: two services, every odd place listed with what the app does.
  await pick(win, 'hai-ngay-mot-hang')
  const services = win.locator('section.roster-service')
  await expect(services).toHaveCount(2)
  await expect(services.nth(0).getByLabel('Tên buổi nhóm')).toHaveValue('Thứ Năm')
  await expect(services.nth(1).getByLabel('Tên buổi nhóm')).toHaveValue('Chúa nhật')
  await expect(services.nth(1).locator('.import-meta')).toContainText('từ 06/12/2026 đến 10/01/2027')
  const sun = services.nth(1).locator('.import-problems')
  await expect(sun.locator('li', { hasText: '~~Lê Thị Bình~~ → Hồ Gia' })).toContainText('Giữ nguyên cả hai tên và mũi tên.')
  await expect(sun.locator('li', { hasText: '~~Ngô Em~~' })).toContainText('Giữ nguyên chữ gạch ngang.')
  await expect(services.nth(0).locator('.import-problems li', { hasText: 'OFF' })).toContainText('ngày này thành ngày nghỉ')
  await expect(services.nth(0).locator('.import-problems li', { hasText: 'ghi chú: đổi giờ' })).toContainText('không nhập')
  await sun.getByLabel('Chỉ giữ tên mới: Hồ Gia').check()
  await win.locator('.roster-import').screenshot({ path: 'evidence/T-415/xem-truoc-hai-ngay.png' })
  await win.getByRole('button', { name: 'Nhập', exact: true }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()

  let setup = readSetup((await note('Cách đặt lịch.md')).data).setup!
  expect(setup.phien.at(-1)!.buoi.map(s => s.ten)).toEqual(['Thứ Năm', 'Chúa nhật'])
  const cn = setup.phien.at(-1)!.buoi[1]
  const col = (ten: string) => `${cn.le[0].id}:${cn.tiet_muc.find(t => t.ten === ten)!.id}:*`
  const y26 = readYear(await note('2026.md'), setup, 2026), y27 = readYear(await note('2027.md'), setup, 2027)
  expect(y26.cells[cellKey(cn.id, '2026-12-20', col('Hướng dẫn'))]).toEqual([{ text: 'Hồ Gia', locked: true }])
  // December to January: 03/01 is in 2027.md.
  expect(y27.cells[cellKey(cn.id, '2027-01-03', col('Hướng dẫn'))]).toEqual([{ text: 'Trần Văn An', locked: true }])
  expect([...Object.values(y26.cells), ...Object.values(y27.cells)].flat().every(s => s.locked)).toBe(true)
  expect(Object.values(y26.offDays)).toContain('OFF')

  // The old tool's export: the separate Hát Dẫn table asks where it goes; Nhập waits for the answer.
  await pick(win, 'xuat-cong-cu-cu')
  await expect(win.locator('fieldset.import-ask')).toBeVisible()
  await expect(win.getByRole('button', { name: 'Nhập', exact: true })).toBeDisabled()
  await win.locator('.roster-import').screenshot({ path: 'evidence/T-415/bang-rieng-hoi.png' })
  await expect(win.getByRole('status').filter({ hasText: 'Còn 1 câu hỏi chưa trả lời ở trên.' })).toBeVisible()
  await win.getByLabel('Gộp vào Chúa nhật · Lễ 1').check()
  await win.getByRole('button', { name: 'Nhập', exact: true }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()

  // The band calendar (columns change by quarter) and the media calendar (in a folder below Roster/ too).
  for (const f of ['ban-dan-2027', 'truyen-thong-2027']) {
    await pick(win, f)
    await win.getByRole('button', { name: 'Nhập', exact: true }).click()
    await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  }
  setup = readSetup((await note('Cách đặt lịch.md')).data).setup!
  expect(setup.phien.at(-1)!.buoi.map(s => s.ten)).toEqual(['Thứ Năm', 'Chúa nhật', 'Chúa nhật', 'Lịch Ban Đàn', 'Lịch Ban Truyền Thông'])
  expect(setup.nhap.map(n => n.tep)).toEqual(['Roster/hai-ngay-mot-hang.md', 'Roster/xuat-cong-cu-cu.md', 'Roster/Cũ/ban-dan-2027.md', 'Roster/truyen-thong-2027.md'])
  const band = setup.phien.at(-1)!.buoi[3]
  expect(band.tiet_muc.map(t => t.ten)).toEqual(['Keyboard', 'Guitar'])
  expect(setup.phien.find(v => v.tu <= '2027-01-03' && v.buoi.some(s => s.id === band.id))!.buoi.find(s => s.id === band.id)!.tiet_muc.map(t => t.ten)).toEqual(['Organ', 'Guitar'])
  // The roster page shows them, names with the lock mark.
  await expect(win.locator('.roster-sheet', { hasText: 'Lịch Ban Đàn' })).toBeVisible()
  await expect(win.getByRole('img', { name: 'Ô khoá' }).first()).toBeVisible()
  await sourcesUntouched()
  // Nothing else was written in Roster/.
  expect((await readdir(join(vault, 'Roster'))).sort()).toEqual(['Cũ', 'Lịch phục vụ', 'ghi-chu.md', 'hai-ngay-mot-hang.md', 'truyen-thong-2027.md', 'xuat-cong-cu-cu.md'])
})

test('the same file again says it is already in and asks; Không nhập writes nothing; a file with no year asks it', async () => {
  test.setTimeout(60_000)
  await writeFile(join(vault, 'Roster', 'khong-nam.md'), '| Ngày | Đàn |\n|---|---|\n| 03/01 | Lý Minh |\n')
  const win = await launch()
  await win.getByRole('button', { name: 'Nhập lịch có sẵn' }).click()
  await pick(win, 'khong-nam')
  await expect(win.getByRole('button', { name: 'Nhập', exact: true })).toBeDisabled()
  await win.getByLabel('Lịch này của năm nào?').fill('2027')
  await expect(win.locator('.import-meta')).toContainText('1 ngày, từ 03/01/2027 đến 03/01/2027')
  await expect(win.getByRole('button', { name: 'Nhập', exact: true })).toBeEnabled()
  await pick(win, 'truyen-thong-2027')
  await win.getByRole('button', { name: 'Nhập', exact: true }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  const before = await readFile(join(dir(), 'Cách đặt lịch.md'))
  await pick(win, 'truyen-thong-2027')
  await expect(win.getByRole('status').filter({ hasText: 'Tệp này đã được nhập ngày 10/02/2027.' })).toBeVisible()
  await win.getByRole('button', { name: 'Nhập', exact: true }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Tệp này đã được nhập ngày 10/02/2027. Nhập lại sẽ thêm một lần nữa.')
  await ask.getByRole('button', { name: 'Không nhập' }).click()
  await expect(ask).toHaveCount(0)
  expect((await readFile(join(dir(), 'Cách đặt lịch.md'))).equals(before)).toBe(true)
  await sourcesUntouched()
})
