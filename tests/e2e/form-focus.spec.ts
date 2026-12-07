// The focus after a form closes (T-265, keyboard asks Goal, Done check 3): Huỷ, Escape, Bỏ chữ đã gõ and Lưu all put it
// back on the button that opened the form, although most of those buttons are drawn again. A button that is gone after
// Lưu leaves the focus on the first button of the same group. Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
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
  await writeFile(join(vault, 'Người', 'Dung Thử.md'), person('Dung Thử', 'Tín hữu'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Thử.md'), '---\nten: Gia đình Thử\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2015"\nthanh_vien:\n  - nguoi: "[[An Thử]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\n')
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function start(page: string, ...clicks: string[]): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: page, exact: true }).click()
  for (const c of clicks) await btn(win, c).click()
  return win
}
const btn = (win: Page, name: string) => win.getByRole('button', { name, exact: true })
/** Presses Enter on `b` from the keyboard, so the focus sits on it. */
async function press(b: Locator) { await b.focus(); await b.press('Enter') }

/** Closes the form `opener` opens by Huỷ, by Escape, and both ways with typed text through Bỏ chữ đã gõ. `box` is a field of that form. */
async function closings(win: Page, opener: Locator, box: Locator, type: () => Promise<unknown>) {
  const back = async (how: string) => {
    await expect(box, how).toHaveCount(0)
    await expect(win.getByRole('alertdialog'), how).toHaveCount(0)
    await expect(opener, how).toBeFocused()
  }
  for (const how of ['Huỷ', 'Escape']) {
    const close = () => (how === 'Huỷ' ? press(btn(win, 'Huỷ')) : box.press('Escape'))
    await press(opener)
    await expect(box).toBeVisible()
    await close()
    await back(how)
    await press(opener)
    await type()
    await close()
    await press(win.getByRole('alertdialog').getByRole('button', { name: 'Bỏ chữ đã gõ' }))
    await back(`${how}, Bỏ chữ đã gõ`)
  }
}
/** Lưu from the keyboard; the form is gone and the focus is on `to`. */
async function saves(win: Page, box: Locator, to: Locator) {
  await press(btn(win, 'Lưu'))
  await expect(box).toHaveCount(0)
  await expect(to).toBeFocused()
}

test('Families: Lập gia đình mới and Lập gia đình một người', async () => {
  const win = await start('Gia đình')
  const add = btn(win, 'Lập gia đình mới'), name = win.getByLabel('Tên gia đình'), cp = win.getByRole('combobox', { name: 'Chi phái', exact: true })
  await closings(win, add, name, () => name.fill('Gia đình Mới'))
  await press(add)
  await name.fill('Gia đình Mới')
  await cp.selectOption('Chi phái 1')
  await win.getByLabel('Thành viên đầu tiên', { exact: true }).last().fill('Cúc Thử')
  await saves(win, name, add)

  const one = btn(win, 'Lập gia đình một người cho Dung Thử')
  await closings(win, one, name, () => name.fill('Gia đình Khác'))
  // After Lưu that person has a family, so the row and its button are gone: the focus goes to Lập gia đình mới.
  await press(one)
  await cp.selectOption('Chi phái 1')
  await saves(win, name, add)
  await expect(one).toHaveCount(0)
})

test('Chi phái list: Thêm Chi phái', async () => {
  const win = await start('Chi phái')
  const add = btn(win, 'Thêm Chi phái'), name = win.getByLabel('Tên Chi phái')
  await closings(win, add, name, () => name.fill('Chi phái 99'))
  await press(add)
  await name.fill('Chi phái 99')
  await saves(win, name, add)
})

test('Family page: every form', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  const add = btn(win, 'Thêm thành viên'), move = btn(win, 'Đổi Chi phái'), edit = btn(win, 'Sửa'), ren = btn(win, 'Đổi tên')
  const who = win.getByRole('combobox', { name: 'Người', exact: true }), since = win.getByLabel('Từ ngày'), until = win.getByLabel('Đến ngày')
  const cp = win.getByLabel('Chi phái mới'), addr = win.getByLabel('Địa chỉ'), name = win.getByLabel('Tên mới')

  await closings(win, add, who, () => who.fill('Cúc Thử'))
  await press(add); await who.fill('Cúc Thử'); await saves(win, who, add)
  await closings(win, move, cp, () => since.fill('2026'))
  await press(move); await cp.selectOption('Chi phái 2'); await saves(win, cp, move)
  await closings(win, edit, addr, () => addr.fill('12 Lê Lợi'))
  await press(edit); await addr.fill('12 Lê Lợi'); await saves(win, addr, edit)
  await closings(win, ren, name, () => name.fill('Gia đình Đổi'))
  // A new name draws the page again under that name: the focus is on its Đổi tên.
  await press(ren); await name.fill('Gia đình Đổi'); await saves(win, name, ren)
  await expect(win.locator('.family-title')).toHaveText('Gia đình Đổi')

  const leave = btn(win, 'Rời gia đình: Cúc Thử')
  await closings(win, leave, until, () => until.fill('2026'))
  // Another form opened over typed text: Bỏ chữ đã gõ puts the focus in the new form, and Huỷ goes back to the new opener.
  await press(add); await who.fill('An'); await press(leave)
  await press(win.getByRole('alertdialog').getByRole('button', { name: 'Bỏ chữ đã gõ' }))
  await expect(until).toBeFocused()
  await press(btn(win, 'Huỷ'))
  await expect(leave).toBeFocused()
  // After Lưu the row and its button are gone: the focus goes to the first button, Thêm thành viên.
  await press(leave); await saves(win, until, add)
  await expect(leave).toHaveCount(0)
})

test('Chi phái page: every form', async () => {
  const win = await start('Chi phái', 'Chi phái 1')
  const lead = btn(win, 'Đổi Trưởng Chi phái'), notes = btn(win, 'Sửa ghi chú'), ren = btn(win, 'Đổi tên')
  const who = win.getByLabel('Trưởng mới'), text = win.getByRole('textbox', { name: 'Ghi chú chung' }), name = win.getByLabel('Tên mới')
  await closings(win, lead, who, () => who.fill('An Thử'))
  await press(lead); await who.fill('An Thử'); await saves(win, who, lead)
  await closings(win, notes, text, () => text.fill('Chữ mới'))
  await press(notes); await text.fill('Chữ mới'); await saves(win, text, notes)
  await closings(win, ren, name, () => name.fill('Chi phái Đổi'))
  await press(ren); await name.fill('Chi phái Đổi'); await saves(win, name, ren)
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Đổi')
})

test('Person page: every form', async () => {
  const win = await start('Người', 'Tất cả')
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('Bình Thử')
  await btn(win, 'Bình Thử').click()
  const edit = btn(win, 'Sửa'), stat = btn(win, 'Đổi trạng thái'), moc = btn(win, 'Thêm mốc'), believe = btn(win, 'Tin Chúa')
  const addr = win.getByLabel('Địa chỉ'), newStatus = win.getByLabel('Trạng thái mới'), kind = win.getByLabel('Loại mốc'), day = win.getByLabel('Ngày tin Chúa')
  const full = win.getByRole('textbox', { name: 'Họ tên', exact: true })

  await closings(win, edit, addr, () => addr.fill('12 Lê Lợi'))
  await press(edit); await addr.fill('12 Lê Lợi'); await saves(win, addr, edit)
  await closings(win, moc, kind, () => kind.fill('Báp-têm'))
  await press(moc); await kind.fill('Báp-têm'); await saves(win, kind, moc)
  await closings(win, believe, day, () => day.fill('2020-01-02'))
  // After Lưu the person is no longer a Thân hữu, so Tin Chúa is gone: the focus goes to the first button, Sửa.
  await press(believe); await saves(win, day, edit)
  await expect(believe).toHaveCount(0)
  await closings(win, stat, newStatus, () => newStatus.selectOption('Tín hữu'))
  await press(stat); await newStatus.selectOption('Tín hữu'); await saves(win, newStatus, stat)
  // A new name draws the page again under that name: the focus is on its Sửa.
  await press(edit); await full.fill('Bình Đổi'); await saves(win, full, edit)
  await expect(win.locator('.person h3').first()).toHaveText('Bình Đổi')
})

test('a slow Lưu does not take the focus from the box the pastor types in by then', async () => {
  const win = await start('Gia đình', 'Gia đình Thử')
  await app!.evaluate(({ ipcMain }) => { // holds the save until release()
    const g = globalThis as any, real = (ipcMain as any)._invokeHandlers.get('church:saveNote')
    g.gate = new Promise<void>(r => { g.release = r })
    ipcMain.removeHandler('church:saveNote')
    ipcMain.handle('church:saveNote', async (e, ...a) => { await g.gate; return real(e, ...a) })
  })
  const addr = win.getByLabel('Địa chỉ'), note = win.getByRole('textbox', { name: /Ghi chú riêng/ })
  await btn(win, 'Sửa').click()
  await addr.fill('12 Lê Lợi')
  await btn(win, 'Lưu').click()
  await note.click()
  await note.pressSequentially('đang gõ')
  await app!.evaluate(() => { (globalThis as any).release() })
  await expect(addr).toHaveCount(0)
  await expect(win.locator('.family-address')).toContainText('12 Lê Lợi')
  await win.waitForTimeout(200) // the focus would move right after the form is gone
  await expect(note).toBeFocused()
})
