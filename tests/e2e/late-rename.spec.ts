// A rename that ends late never takes the text of a form the pastor opened after it (T-280 finding 1, T-281, CONSTITUTION 2).
// A rename draws the page again under the new name, so no form may open while one runs: the opening buttons wait.
// Each test holds the rename, checks the opening button waits, lets the rename end, then opens the form, types,
// and checks the text stays. From the T-280 probe: its last step (type while the rename runs) is now refused by design,
// so the probe's `keeps` became `waits`; the rest of each case is as the probe had it.
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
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
    console.log(`late-rename: app pid ${pid} ${pid && alive(pid) ? 'STILL RUNNING' : 'gone'}`)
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
/** From now on every save and rename waits for release(). `failFirstRename`: the first rename is refused as "file open in another program". */
const hold = (failFirstRename = false) => app!.evaluate(({ ipcMain }, fail) => {
  const g = globalThis as any
  g.gate = new Promise<void>(r => { g.release = r })
  let renames = 0
  for (const name of ['church:saveNote', 'church:renameNote']) {
    const real = (ipcMain as any)._invokeHandlers.get(name)
    ipcMain.removeHandler(name)
    ipcMain.handle(name, async (e, ...a) => {
      if (fail && name === 'church:renameNote' && renames++ === 0) throw new Error('cm:note_locked')
      if (!fail || name === 'church:renameNote') await g.gate
      return real(e, ...a)
    })
  }
}, failFirstRename)
const release = () => app!.evaluate(() => { (globalThis as any).release() })
const drop = (win: Page) => win.getByRole('alertdialog').getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
async function saveAndClose(win: Page) {
  await btn(win, 'Lưu').click()
  await btn(win, 'Huỷ').click()
  await drop(win)
  await expect(btn(win, 'Huỷ')).toHaveCount(0)
}
const has = async (folder: string, start: string) => (await readdir(join(vault, folder))).some(f => f.normalize('NFC').startsWith(start.normalize('NFC')))
/** While the held rename runs, `opener` waits; the rename ends (the new file is on disk); then the form opens and keeps `text`. */
async function waits(win: Page, opener: string, box: Locator, text: string, folder: string, newFile: string) {
  await expect(btn(win, opener), 'no second form opens while the rename runs').toBeDisabled()
  await release()
  await expect.poll(() => has(folder, newFile), { message: 'the late rename is done on disk', timeout: 15_000 }).toBe(true)
  await btn(win, opener).click()
  await box.fill(text)
  await win.waitForTimeout(500)
  await expect(win.getByRole('alertdialog'), 'no question was asked').toHaveCount(0)
  await expect(box, 'the typed text is still there').toHaveValue(text)
}

test('(a) BcsPage: Sửa ngày with a new file name ends late, Thêm Chấp sự opened after it', async () => {
  const win = await start('Ban Chấp sự', 'Nhiệm kỳ 2060-2062')
  await hold()
  await btn(win, 'Sửa ngày').click()
  await win.getByLabel('Đến tháng').fill('2063-01')
  await saveAndClose(win)
  await waits(win, 'Thêm Chấp sự', win.getByRole('combobox', { name: 'Người', exact: true }), 'An Thử', 'Ban Chấp sự', 'Nhiệm kỳ 2060-2063')
})

test('(a) BcsPage: Thử lại ends late, Thêm Chấp sự opened after it', async () => {
  const win = await start('Ban Chấp sự', 'Nhiệm kỳ 2060-2062')
  await hold(true)
  await btn(win, 'Sửa ngày').click()
  await win.getByLabel('Đến tháng').fill('2063-01')
  await btn(win, 'Lưu').click()
  await btn(win, 'Thử lại').click() // the rename now waits
  await waits(win, 'Thêm Chấp sự', win.getByRole('combobox', { name: 'Người', exact: true }), 'An Thử', 'Ban Chấp sự', 'Nhiệm kỳ 2060-2063')
})

test('(b) PersonPage: Sửa with a new name ends late, Thêm mốc opened after it', async () => {
  const win = await start('Người', 'Tất cả')
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('An Thử')
  await btn(win, 'An Thử').click()
  await hold()
  await btn(win, 'Sửa').click()
  await win.getByLabel('Họ tên', { exact: true }).fill('An Thử Mới')
  await saveAndClose(win)
  await waits(win, 'Thêm mốc', win.getByLabel('Loại mốc'), 'Báp-têm', 'Người', 'An Thử Mới')
})

test('(b) FamilyPage: Đổi tên ends late, Thêm thành viên opened after it', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await hold()
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Gia đình Thử Hai')
  await saveAndClose(win)
  await waits(win, 'Thêm thành viên', win.getByLabel('Từ ngày'), '2026-12', 'Gia đình', 'Gia đình Thử Hai')
})

test('(b) FamilyPage: Thử lại ends late, Thêm thành viên opened after it', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await hold(true)
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Gia đình Thử Hai')
  await btn(win, 'Lưu').click()
  if (await btn(win, 'Huỷ').count()) { await btn(win, 'Huỷ').click(); if (await win.getByRole('alertdialog').count()) await drop(win) } // the stopped rename leaves its form open
  await btn(win, 'Thử lại').click() // the rename now waits
  await waits(win, 'Thêm thành viên', win.getByLabel('Từ ngày'), '2026-12', 'Gia đình', 'Gia đình Thử Hai')
})

test('(b) ChiPhaiPage: Đổi tên ends late, Sửa ghi chú opened after it', async () => {
  const win = await start('Chi phái', 'Chi phái 1')
  await hold()
  await btn(win, 'Đổi tên').click()
  await win.getByLabel('Tên mới').fill('Chi phái 77')
  await saveAndClose(win)
  await waits(win, 'Sửa ghi chú', win.getByRole('textbox', { name: 'Ghi chú chung' }), 'Chữ mới', 'Chi phái', 'Chi phái 77')
})
