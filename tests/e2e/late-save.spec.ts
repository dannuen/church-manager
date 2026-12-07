// A save that ends late never takes the text of a form the pastor typed after it (T-277 finding 1, T-279, CONSTITUTION 2).
// Each test holds the first Lưu, closes that form, asks for another one, types, and lets the first save end.
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

type Locator = ReturnType<Page['locator']>
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, app: ElectronApplication | null = null

const person = (name: string, status: string) => `---\nho_ten: ${name}\ntrang_thai:\n  - ten: ${status}\n    tu: "2010"\n---\n`
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  const vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(vault, 'Người', 'An Thử.md'), person('An Thử', 'Tín hữu'))
  await writeFile(join(vault, 'Người', 'Bình Thử.md'), person('Bình Thử', 'Thân hữu'))
  await writeFile(join(vault, 'Người', 'Cúc Thử.md'), person('Cúc Thử', 'Tín hữu'))
  await writeFile(join(vault, 'Người', 'Dung Thử.md'), '---\nho_ten: Dung Thử\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\nban_nganh:\n  - ten: "[[Thiếu niên]]"\n    tu: "2015"\n---\n')
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ Thử.md'), '---\nten: Nhiệm kỳ Thử\ntu: "2020-01"\nden: "2022-01"\nthanh_vien:\n  - nguoi: "[[Dung Thử]]"\n    vi_tri: Thư ký\n---\n')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Thử.md'), '---\nten: Gia đình Thử\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2015"\nthanh_vien:\n  - nguoi: "[[An Thử]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\n')
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  try { await app?.close() } finally { app = null; await rm(root, { recursive: true, force: true }) }
})

const btn = (win: Page, name: string) => win.getByRole('button', { name, exact: true })
/** Opens `page`, clicks `clicks`, and from then on holds every save until release(). */
async function start(page: string, ...clicks: string[]): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: page, exact: true }).click()
  for (const c of clicks) await btn(win, c).click()
  await app.evaluate(({ ipcMain }) => {
    const g = globalThis as any
    g.gate = new Promise<void>(r => { g.release = r })
    for (const name of ['church:saveNote', 'church:createNote']) {
      const real = (ipcMain as any)._invokeHandlers.get(name)
      ipcMain.removeHandler(name)
      ipcMain.handle(name, async (e, ...a) => { await g.gate; return real(e, ...a) })
    }
  })
  return win
}
const release = () => app!.evaluate(() => { (globalThis as any).release() })
const drop = (win: Page) => win.getByRole('alertdialog').getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
/** Lưu (held), then Huỷ and Bỏ chữ đã gõ: the form is closed, its save still runs. */
async function saveAndClose(win: Page) {
  await btn(win, 'Lưu').click()
  await btn(win, 'Huỷ').click()
  await drop(win)
  await expect(btn(win, 'Huỷ')).toHaveCount(0)
}
/** `openNext` asks for the second form while the save runs. The app may open it at once or only after the save; in both cases
 *  the text typed in `box` is still there once the save has ended (`saved` is on screen). */
async function keeps(win: Page, openNext: () => Promise<unknown>, box: Locator, text: string, saved: Locator) {
  await openNext()
  await win.waitForTimeout(300)
  const atOnce = await box.count() > 0
  if (atOnce) await box.fill(text)
  await release()
  await expect(saved, 'the first save is done').toBeVisible()
  await win.waitForTimeout(300) // the late save would close the form right after
  if (!atOnce) { await openNext(); await box.fill(text) }
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  await expect(box, 'the typed text is still there').toHaveValue(text)
}

test('Person page', async () => {
  const win = await start('Người', 'Tất cả')
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('Bình Thử')
  await btn(win, 'Bình Thử').click()
  await btn(win, 'Đổi trạng thái').click()
  await win.getByLabel('Trạng thái mới').selectOption('Tín hữu')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm mốc').click(), win.getByLabel('Loại mốc'), 'Báp-têm', win.locator('.person-status', { hasText: 'Tín hữu' }))
})

test('Family page', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await btn(win, 'Sửa').click()
  await win.getByLabel('Địa chỉ').fill('12 Lê Lợi')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm thành viên').click(), win.getByLabel('Từ ngày'), '2026-12', win.locator('.family-address', { hasText: '12 Lê Lợi' }))
})

test('Chi phái page', async () => {
  const win = await start('Chi phái', 'Chi phái 1')
  await btn(win, 'Đổi Trưởng Chi phái').click()
  await win.getByLabel('Trưởng mới').fill('An Thử')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Sửa ghi chú').click(), win.getByRole('textbox', { name: 'Ghi chú chung' }), 'Chữ mới', win.locator('.chiphai-leader', { hasText: 'An Thử' }))
})

test('Families list', async () => {
  const win = await start('Gia đình')
  const name = win.getByLabel('Tên gia đình')
  await btn(win, 'Lập gia đình mới').click()
  await name.fill('Gia đình Mới')
  await win.getByRole('combobox', { name: 'Chi phái', exact: true }).selectOption('Chi phái 1')
  await win.getByLabel('Thành viên đầu tiên', { exact: true }).last().fill('Cúc Thử')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Lập gia đình mới').click(), name, 'Gia đình Hai', btn(win, 'Gia đình Mới'))
})

test('Chi phái list', async () => {
  const win = await start('Chi phái')
  const name = win.getByLabel('Tên Chi phái')
  await btn(win, 'Thêm Chi phái').click()
  await name.fill('Chi phái 98')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm Chi phái').click(), name, 'Chi phái 99', btn(win, 'Chi phái 98'))
})

test('Ministries list', async () => {
  const win = await start('Ban ngành')
  const name = win.getByLabel('Tên ban')
  await btn(win, 'Thêm ban').click()
  await name.fill('Ban Thử')
  await win.getByLabel('Loại ban').selectOption('chuc_nang')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm ban').click(), name, 'Ban Hai', btn(win, 'Ban Thử'))
})

test('Ministry page', async () => {
  const win = await start('Ban ngành', 'Thiếu niên')
  const who = win.getByRole('combobox', { name: 'Người', exact: true })
  await btn(win, 'Thêm người').click()
  await who.fill('An Thử')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm người').click(), who, 'Cúc Thử', win.locator('.ministry-members tr', { hasText: 'An Thử' }))
})

test('Ministry page: the second form asked for over the first, through the question', async () => {
  const win = await start('Ban ngành', 'Thiếu niên')
  await btn(win, 'Thêm người').click()
  await win.getByRole('combobox', { name: 'Người', exact: true }).fill('An Thử')
  await btn(win, 'Lưu').click()
  const rows = win.locator('.ministry-members tr')
  let asks = true // only while the first form is open
  const openNext = async () => { await rows.filter({ hasText: 'Dung Thử' }).getByRole('button', { name: 'Rời ban' }).click(); if (asks) await drop(win); asks = false }
  await keeps(win, openNext, win.getByLabel('Đến ngày'), '2026-12', rows.filter({ hasText: 'An Thử' }))
})

test('Ban Chấp sự: a form of the term', async () => {
  const win = await start('Ban Chấp sự')
  const who = win.getByRole('combobox', { name: 'Người', exact: true })
  await btn(win, 'Thêm Chấp sự').click()
  await who.fill('An Thử')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Thêm Chấp sự').click(), who, 'Cúc Thử', win.locator('.bcs-members tr', { hasText: 'An Thử' }))
})

test('Ban Chấp sự: Nhiệm kỳ mới', async () => {
  const win = await start('Ban Chấp sự')
  const from = win.getByLabel('Từ tháng'), to = win.getByLabel('Đến tháng')
  await btn(win, 'Nhiệm kỳ mới').click()
  await from.fill('2040-01')
  await to.fill('2042-01')
  await saveAndClose(win)
  await keeps(win, () => btn(win, 'Nhiệm kỳ mới').click(), to, '2050-01', btn(win, 'Nhiệm kỳ 2040-2042'))
})
