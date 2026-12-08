// A rename never drops typed text without asking (T-282 finding 1, T-283, CONSTITUTION 2). A rename draws the page again
// under the new name, so every text box on the four pages is checked against it:
// - Thử lại with a form that holds typed text asks "Bỏ chữ chưa lưu?" first (approved by the user on 2026-12-08);
//   "Ở lại" keeps the text and moves nothing, "Bỏ chữ đã gõ" finishes the rename. BcsPage counts Nhiệm kỳ mới too.
// - Đổi tên (FamilyPage) and Sửa (PersonPage) cannot be pressed while Cần thăm is open (approved the same day).
// - Cần thăm text typed after Đổi tên opened, or during Thử lại, follows the page to the new name, as the private note does.
//   (PersonPage hides Cần thăm while Sửa is open, theme.css `.person:has(> .people-add[aria-label='Sửa thông tin'])`.)
// From the T-282 reviewer probe (evidence/T-282/retry-open-form.spec.ts): its "asks or keeps" check became the two
// answers of the question, and its case 5 became the disabled Đổi tên. Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13); every app ends with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

type Locator = ReturnType<Page['locator']>
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null, pid = 0
const alive = (p: number) => { try { process.kill(p, 0); return true } catch { return false } }

const person = (name: string) => `---\nho_ten: ${name}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(vault, 'Người', 'An Thử.md'), person('An Thử'))
  await writeFile(join(vault, 'Người', 'Cúc Thử.md'), person('Cúc Thử'))
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ 2060-2062.md'), '---\nten: Nhiệm kỳ 2060-2062\ntu: "2060-01"\nden: "2062-01"\nthanh_vien:\n  - nguoi: "[[Cúc Thử]]"\n    vi_tri: Thư ký\n---\n')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Thử.md'), '---\nten: Gia đình Thử\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2015"\nthanh_vien:\n  - nguoi: "[[An Thử]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\n')
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  try { await app?.close() } finally {
    for (let i = 0; i < 50 && pid && alive(pid); i++) await new Promise(r => setTimeout(r, 100))
    console.log(`retry-open-form: app pid ${pid} ${pid && alive(pid) ? 'STILL RUNNING' : 'gone'}`)
    app = null
    await rm(root, { recursive: true, force: true })
  }
})

const btn = (win: Page, name: string) => win.getByRole('button', { name, exact: true })
async function start(page: string, ...clicks: string[]): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  pid = app.process().pid ?? 0
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: page, exact: true }).click()
  for (const c of clicks) await btn(win, c).click()
  return win
}
async function openPerson(win: Page) {
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('An Thử')
  await btn(win, 'An Thử').click()
}
/** The first rename is refused as "file open in another program"; every later one runs as usual. */
const failFirstRename = () => app!.evaluate(({ ipcMain }) => {
  let renames = 0
  const real = (ipcMain as any)._invokeHandlers.get('church:renameNote')
  ipcMain.removeHandler('church:renameNote')
  ipcMain.handle('church:renameNote', async (e, ...a) => {
    if (renames++ === 0) throw new Error('cm:note_locked')
    return real(e, ...a)
  })
})
const has = async (folder: string, start: string) => (await readdir(join(vault, folder))).some(f => f.normalize('NFC').startsWith(start.normalize('NFC')))
const ask = (win: Page) => win.getByRole('alertdialog')
/** Close the form the stopped rename left open, if any. */
async function closeForm(win: Page) {
  if (!await btn(win, 'Huỷ').count()) return
  await btn(win, 'Huỷ').click()
  if (await ask(win).count()) await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(btn(win, 'Huỷ')).toHaveCount(0)
}
/** After the failed rename: open the form, type, press Thử lại. It asks; Ở lại keeps the text, Bỏ chữ đã gõ finishes the rename. */
async function retryWithText(win: Page, opener: string, box: () => Locator, text: string, folder: string, newFile: string) {
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await btn(win, opener).click()
  await box().fill(text)
  await btn(win, 'Thử lại').click()
  await expect(ask(win), 'Thử lại asks before it drops typed text').toBeVisible()
  await expect(ask(win)).toContainText('Bỏ chữ chưa lưu?')
  await ask(win).getByRole('button', { name: 'Ở lại' }).click()
  await expect(ask(win)).toHaveCount(0)
  await expect(box(), 'Ở lại keeps the typed text').toHaveValue(text)
  expect(await has(folder, newFile), 'Ở lại moves nothing').toBe(false)
  await btn(win, 'Thử lại').click()
  await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect.poll(() => has(folder, newFile), { message: 'the rename finishes after Bỏ chữ đã gõ', timeout: 15_000 }).toBe(true)
}
/** Opens Cần thăm on the page, picks Khác and types a reason. */
async function careText(win: Page, text: string): Promise<() => Locator> {
  await btn(win, 'Đánh dấu cần thăm').click()
  await win.getByRole('radio', { name: 'Khác' }).check()
  const box = () => win.getByLabel('Lý do khác')
  await box().fill(text)
  return box
}

test('FamilyPage: Thử lại while Thêm thành viên holds typed text asks first', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await failFirstRename()
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Gia đình Thử Hai')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await closeForm(win)
  await retryWithText(win, 'Thêm thành viên', () => win.getByLabel('Từ ngày'), '2026-12', 'Gia đình', 'Gia đình Thử Hai')
})

test('PersonPage: Thử lại while Thêm mốc holds typed text asks first', async () => {
  const win = await start('Người', 'Tất cả')
  await openPerson(win)
  await failFirstRename()
  await btn(win, 'Sửa').click()
  await win.getByLabel('Họ tên', { exact: true }).fill('An Thử Mới')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await closeForm(win)
  await retryWithText(win, 'Thêm mốc', () => win.getByLabel('Loại mốc'), 'Báp-têm', 'Người', 'An Thử Mới')
})

test('ChiPhaiPage: Thử lại while Sửa ghi chú holds typed text asks first', async () => {
  const win = await start('Chi phái', 'Chi phái 1')
  await failFirstRename()
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Chi phái 77')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await closeForm(win)
  await retryWithText(win, 'Sửa ghi chú', () => win.getByRole('textbox', { name: 'Ghi chú chung' }), 'Chữ mới', 'Chi phái', 'Chi phái 77')
})

test('BcsPage: Thử lại while Nhiệm kỳ mới holds typed text asks first', async () => {
  const win = await start('Ban Chấp sự', 'Nhiệm kỳ 2060-2062')
  await failFirstRename()
  await btn(win, 'Sửa ngày').click()
  await win.getByLabel('Đến tháng').fill('2063-01')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await retryWithText(win, 'Nhiệm kỳ mới', () => win.getByLabel('Từ tháng'), '2071-03', 'Ban Chấp sự', 'Nhiệm kỳ 2060-2063')
})

test('FamilyPage: Đổi tên cannot be pressed while Cần thăm is open', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  const box = await careText(win, 'Chữ riêng của mục sư')
  await expect(btn(win, 'Đổi tên')).toBeDisabled()
  await win.getByRole('form', { name: 'Đánh dấu cần thăm' }).getByRole('button', { name: 'Huỷ' }).click()
  await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(box()).toHaveCount(0)
  await expect(btn(win, 'Đổi tên'), 'Cần thăm closed: Đổi tên works again').toBeEnabled()
})

test('PersonPage: Sửa cannot be pressed while Cần thăm is open', async () => {
  const win = await start('Người', 'Tất cả')
  await openPerson(win)
  await careText(win, 'Chữ riêng của mục sư')
  await expect(btn(win, 'Sửa')).toBeDisabled()
})

test('FamilyPage: Cần thăm text typed after Đổi tên opened follows the rename', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await btn(win, 'Đổi tên').click()
  const form = win.getByRole('form', { name: 'Đổi tên gia đình' })
  await form.getByLabel('Tên mới').fill('Gia đình Thử Hai')
  const box = await careText(win, 'Chữ riêng của mục sư')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect.poll(() => has('Gia đình', 'Gia đình Thử Hai'), { timeout: 15_000 }).toBe(true)
  await expect(win.getByRole('heading', { name: 'Gia đình Thử Hai' })).toBeVisible()
  await expect(box(), 'the Cần thăm text is still there').toHaveValue('Chữ riêng của mục sư')
})

test('FamilyPage: Thử lại while Cần thăm holds text keeps that text', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await failFirstRename()
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Gia đình Thử Hai')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await closeForm(win)
  const box = await careText(win, 'Chữ riêng của mục sư')
  const before = await box().elementHandle()
  await btn(win, 'Thử lại').click()
  await expect.poll(() => before!.evaluate(e => e.isConnected), { message: 'the page is drawn again under the new name' }).toBe(false)
  await expect.poll(() => has('Gia đình', 'Gia đình Thử Hai'), { timeout: 15_000 }).toBe(true)
  await expect(win.getByRole('heading', { name: 'Gia đình Thử Hai' })).toBeVisible()
  await expect(box(), 'the Cần thăm text is still there').toHaveValue('Chữ riêng của mục sư')
})

test('PersonPage: Thử lại while Cần thăm holds text keeps that text', async () => {
  const win = await start('Người', 'Tất cả')
  await openPerson(win)
  await failFirstRename()
  await btn(win, 'Sửa').click()
  await win.getByLabel('Họ tên', { exact: true }).fill('An Thử Mới')
  await btn(win, 'Lưu').click()
  await expect(btn(win, 'Thử lại')).toBeVisible()
  await closeForm(win)
  const box = await careText(win, 'Chữ riêng của mục sư')
  const before = await box().elementHandle()
  await btn(win, 'Thử lại').click()
  await expect.poll(() => before!.evaluate(e => e.isConnected), { message: 'the page is drawn again under the new name' }).toBe(false)
  await expect.poll(() => has('Người', 'An Thử Mới'), { timeout: 15_000 }).toBe(true)
  await expect(win.getByRole('heading', { name: 'An Thử Mới', level: 3 })).toBeVisible()
  await expect(box(), 'the Cần thăm text is still there').toHaveValue('Chữ riêng của mục sư')
})
