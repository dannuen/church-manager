// Cài đặt: per-church settings kept in the Hub (plan 6 Task 2, T-175; GOAL check 2; docs/plans/plan-6.md decision 6).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const settingsDir = () => join(hub, '_app', 'settings')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
async function openSettings(win: Page) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Cài đặt' }).click()
  await expect(win.locator('.page[data-page="settings"] h2')).toHaveText('Cài đặt')
}
const perWeek = (win: Page) => win.getByRole('textbox', { name: 'Số lần thăm mỗi tuần' })

test('Số lần thăm mỗi tuần 3 and Tính theo Gia đình are kept after a restart, in the Hub and not in the vault', async () => {
  let win = await launch()
  await openSettings(win)
  // The defaults: 2 a week, by person.
  await expect(perWeek(win)).toHaveValue('2')
  await expect(win.getByRole('radio', { name: 'Người' })).toBeChecked()
  await perWeek(win).fill('3')
  await win.getByRole('radio', { name: 'Gia đình' }).check()
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  const saved = JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8'))
  expect(saved.care).toMatchObject({ perWeek: 3, mode: 'gia_dinh' })
  // A Hub setting writes no _log line (PLAN Data section).
  expect(await readdir(join(vault, '_log')).catch(() => [])).toEqual([])
  await win.screenshot({ path: 'test-results/evidence/T-175/settings-saved.png' })

  await app!.close(); app = null
  win = await launch()
  await openSettings(win)
  await expect(perWeek(win)).toHaveValue('3')
  await expect(win.getByRole('radio', { name: 'Gia đình' })).toBeChecked()
  await expect(win.getByRole('radio', { name: 'Người' })).not.toBeChecked()
})

test('a number outside 1 to 20 is refused with a plain sentence and nothing is saved', async () => {
  const win = await launch()
  await openSettings(win)
  for (const n of ['0', '21', '2.5', '', '1,5', '-3', 'ba']) {
    await perWeek(win).fill(n)
    await win.getByRole('button', { name: 'Lưu' }).click()
    await expect(win.getByRole('alert')).toHaveText('Số lần thăm mỗi tuần chưa đúng. Hãy gõ một số nguyên từ 1 đến 20.')
  }
  expect(await readdir(settingsDir()).catch(() => [])).toEqual([])
  // Keyboard only: type a good number and press Enter in the box.
  await perWeek(win).fill('5')
  await perWeek(win).press('Enter')
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  await expect(win.getByRole('alert')).toHaveCount(0)
  expect(JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8')).care.perWeek).toBe(5)
})

test('a broken settings file is moved aside byte for byte, the page says so, and the other keys of a good file stay', async () => {
  const broken = '{ "care": { "perWeek": 7, '
  await mkdir(settingsDir(), { recursive: true })
  await writeFile(join(settingsDir(), `${id}.json`), broken)
  const win = await launch()
  await openSettings(win)
  const files = await readdir(settingsDir())
  const moved = files.find(f => f.startsWith(`${id}.broken-`))!
  expect(moved).toMatch(new RegExp(`^${id}\\.broken-\\d{8}-\\d{6}\\.json$`))
  expect(await readFile(join(settingsDir(), moved), 'utf8')).toBe(broken)
  const notice = win.getByRole('alert')
  await expect(notice).toContainText(`Tệp cài đặt của Hội Thánh này bị lỗi nên ứng dụng đã cất nó sang ${moved} trong thư mục Hub`)
  await expect(notice).toContainText('Không có gì bị xoá.')
  await expect(perWeek(win)).toHaveValue('2') // the defaults
  await win.screenshot({ path: 'test-results/evidence/T-175/settings-moved-aside.png' })

  // Saving now writes a new good file; the moved one is untouched and the notice stays for this session.
  await perWeek(win).fill('4')
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  expect(JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8')).care).toMatchObject({ perWeek: 4, mode: 'nguoi' })
  expect(await readFile(join(settingsDir(), moved), 'utf8')).toBe(broken)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await openSettings(win)
  await expect(win.getByRole('alert')).toContainText(moved)
})

test('keys the page does not show stay in the file after Lưu', async () => {
  await mkdir(settingsDir(), { recursive: true })
  await writeFile(join(settingsDir(), `${id}.json`), JSON.stringify({ sau_nay: { x: 'giữ' }, care: { perWeek: 6, mode: 'gia_dinh', skipped: { 'Nguyễn Văn An': '2026-W49' } } }))
  const win = await launch()
  await openSettings(win)
  await expect(perWeek(win)).toHaveValue('6')
  await expect(win.getByRole('radio', { name: 'Gia đình' })).toBeChecked()
  await win.getByRole('radio', { name: 'Người' }).check()
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  expect(JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8')))
    .toEqual({ sau_nay: { x: 'giữ' }, care: { perWeek: 6, mode: 'nguoi', skipped: { 'Nguyễn Văn An': '2026-W49' } } })
})

test('a file that breaks while the app is open is moved aside on Lưu and the page says so (T-187 finding 1)', async () => {
  const win = await launch()
  await openSettings(win)
  await expect(perWeek(win)).toHaveValue('2')
  const broken = '{ "care": '
  await mkdir(settingsDir(), { recursive: true })
  await writeFile(join(settingsDir(), `${id}.json`), broken)
  await perWeek(win).fill('4')
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  const moved = (await readdir(settingsDir())).find(f => f.startsWith(`${id}.broken-`))!
  expect(await readFile(join(settingsDir(), moved), 'utf8')).toBe(broken)
  await expect(win.getByRole('alert')).toContainText(`ứng dụng đã cất nó sang ${moved}`)
  expect(JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8')).care).toMatchObject({ perWeek: 4 })
})

test('after a read that failed, Lưu saves nothing while the file cannot be read, and keeps the week skips once it can (T-187 finding 4)', async () => {
  // A folder where the file should be: the read fails and the page shows the defaults.
  await mkdir(join(settingsDir(), `${id}.json`), { recursive: true })
  const win = await launch()
  await openSettings(win)
  await expect(win.getByRole('alert')).toHaveCount(1)
  await expect(perWeek(win)).toHaveValue('2')
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveCount(0)
  expect((await readdir(join(settingsDir(), `${id}.json`)))).toEqual([]) // still the folder, nothing written
  // The file comes back with a skip in it: Lưu changes perWeek and mode and keeps the skip.
  await rm(join(settingsDir(), `${id}.json`), { recursive: true })
  await writeFile(join(settingsDir(), `${id}.json`), JSON.stringify({ care: { perWeek: 6, mode: 'gia_dinh', skipped: { 'Nguyễn Văn An': '2026-W49' } } }))
  await perWeek(win).fill('3')
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('status')).toHaveText('Đã lưu.')
  expect(JSON.parse(await readFile(join(settingsDir(), `${id}.json`), 'utf8')))
    .toEqual({ care: { perWeek: 3, mode: 'nguoi', skipped: { 'Nguyễn Văn An': '2026-W49' } } })
})

test('a radio button is a small round control, not a 44px box (T-188 finding 1)', async () => {
  const win = await launch()
  await openSettings(win)
  const box = (await win.getByRole('radio', { name: 'Người' }).boundingBox())!
  expect(box.height).toBeLessThan(24)
  expect(Math.abs(box.width - box.height)).toBeLessThan(2)
})
