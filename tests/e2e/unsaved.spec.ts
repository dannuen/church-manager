// Typed text is never dropped without a question: leaving a page, closing the window, typing while a save runs.
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(vault, 'Người', 'An Thử.md'), '---\nho_ten: An Thử\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Thử.md'), '---\nten: Gia đình Thử\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2015"\nthanh_vien:\n  - nguoi: "[[An Thử]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\n')
  await mkdir(join(vault, 'Tài chính', 'Quỹ'), { recursive: true })
  for (const q of ['Quỹ A', 'Quỹ B']) await writeFile(join(vault, 'Tài chính', 'Quỹ', `${q}.md`), `---\nten: ${q}\nmo: "2026-01-01"\nkhoan: []\n---\n`)
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  // A test that failed while its stub answers Ở lại would keep the app open: answer "leave" again before closing.
  await app?.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 1 }).catch(() => {})
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true })
const ask = (win: Page) => win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
async function openPerson(win: Page) {
  await rail(win, 'Người').click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('An Thử')
  await win.getByRole('button', { name: 'An Thử', exact: true }).click()
}

/** Holds every call of one bridge function until release(). */
async function hold(channel: string): Promise<() => Promise<void>> {
  await app!.evaluate(({ ipcMain }, ch) => {
    const g = globalThis as any, real = (ipcMain as any)._invokeHandlers.get(ch)
    g.gate = new Promise<void>(r => { g.release = r })
    ipcMain.removeHandler(ch)
    ipcMain.handle(ch, async (e, ...a) => { await g.gate; return real(e, ...a) })
  }, channel)
  return () => app!.evaluate(() => { (globalThis as any).release() })
}

/** Types in `box`, tries to leave: Ở lại keeps the text, Bỏ và rời đi leaves. */
async function guarded(win: Page, box: ReturnType<Page['getByRole']>, text: string, drop = 'Bỏ và rời đi') {
  await box.fill(text)
  await rail(win, 'Danh sách').click()
  await expect(ask(win)).toBeVisible()
  await ask(win).getByRole('button', { name: 'Ở lại' }).click()
  await expect(box).toHaveValue(text)
  await rail(win, 'Danh sách').click()
  await ask(win).getByRole('button', { name: drop }).click()
  await expect(win.locator('.page[data-page="lists"]')).toBeVisible()
}

test('leaving asks first: Thêm người, Lập gia đình mới, Sửa gia đình, Sửa ghi chú Chi phái; nothing typed asks nothing', async () => {
  const win = await start()
  await rail(win, 'Người').click()
  await win.getByRole('button', { name: 'Thêm người' }).click()
  await guarded(win, win.getByRole('textbox', { name: 'Họ tên', exact: true }), 'Người Mới', 'Bỏ chữ đã gõ')

  await rail(win, 'Gia đình').click()
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  await rail(win, 'Danh sách').click() // nothing typed
  await expect(win.locator('.page[data-page="lists"]')).toBeVisible()
  await rail(win, 'Gia đình').click()
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  await guarded(win, win.getByRole('textbox', { name: 'Tên gia đình' }), 'Gia đình Mới')

  await rail(win, 'Gia đình').click()
  await win.getByRole('button', { name: 'Gia đình Thử', exact: true }).click()
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await guarded(win, win.getByRole('textbox', { name: 'Địa chỉ' }), '12 Lê Lợi')

  await rail(win, 'Chi phái').click()
  await win.getByRole('button', { name: 'Chi phái 1', exact: true }).click()
  await win.getByRole('button', { name: 'Sửa ghi chú' }).click()
  await guarded(win, win.getByRole('textbox', { name: 'Ghi chú chung' }), 'Chữ mới')
})

test('a fund line asks before another fund or page; the year drafts stay when only the fund changes', async () => {
  const win = await start()
  await rail(win, 'Tài chính').click()
  const note1 = win.getByRole('textbox', { name: 'Ghi chú tháng 1', exact: true })
  await note1.fill('nháp năm')
  const funds = win.getByRole('group', { name: 'Quỹ', exact: true })
  await funds.getByRole('button', { name: 'Quỹ A' }).click()
  const thu = win.getByRole('textbox', { name: 'Thu', exact: true })
  await thu.fill('5000')
  await funds.getByRole('button', { name: 'Quỹ B' }).click()
  await ask(win).getByRole('button', { name: 'Ở lại' }).click()
  await expect(thu).toHaveValue('5000')
  await funds.getByRole('button', { name: 'Quỹ Tự trị' }).click()
  await ask(win).getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(note1).toHaveValue('nháp năm')
  await funds.getByRole('button', { name: 'Quỹ B' }).click()
  await expect(ask(win)).toHaveCount(0)
  await note1.waitFor({ state: 'detached' })
  await rail(win, 'Danh sách').click()
  await expect(ask(win)).toBeVisible() // the year draft
})

test('closing the window or reloading with typed text asks; Ở lại keeps it, and with nothing typed it just closes', async () => {
  const win = await start()
  await openPerson(win)
  const note = win.getByRole('textbox', { name: 'Ghi chú riêng' })
  await note.click()
  await note.fill('chưa lưu')
  await app!.evaluate(({ dialog }) => { (globalThis as any).asked = 0; dialog.showMessageBoxSync = () => { (globalThis as any).asked++; return 0 } })
  const asked = () => app!.evaluate(() => (globalThis as any).asked as number)
  await app!.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close() })
  await expect.poll(asked).toBe(1)
  await app!.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].webContents.reload() })
  await expect.poll(asked).toBe(2)
  await expect(note).toHaveValue('chưa lưu')
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  const closed = app!.waitForEvent('close')
  await app!.evaluate(({ BrowserWindow }) => { setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50) })
  await closed // the stub still answers Ở lại, so a question here would keep the app open
  app = null
})

test('Ghi chú riêng: letters typed while it saves stay unsaved; Huỷ in Sửa does not drop its question', async () => {
  const win = await start()
  await openPerson(win)
  const note = win.getByRole('textbox', { name: 'Ghi chú riêng' }), save = win.getByRole('button', { name: 'Lưu ghi chú riêng' })
  await expect(note).toBeEnabled()
  await note.fill('một')
  const release = await hold('church:savePrivate')
  await save.click()
  await note.fill('một hai')
  await release()
  await expect(save).toBeEnabled()
  await expect(win.getByText('Đã lưu.')).toHaveCount(0)
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByRole('textbox', { name: 'Họ tên', exact: true }).fill('An Khác')
  await win.getByRole('button', { name: 'Huỷ', exact: true }).click()
  await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await rail(win, 'Danh sách').click()
  await expect(ask(win)).toBeVisible()
  await ask(win).getByRole('button', { name: 'Ở lại' }).click()
  await save.click() // no false "edited outside"
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  const files = await readdir(hub, { recursive: true })
  const priv = files.filter(f => f.endsWith('An Thử.md') && !f.includes('Vault'))
  expect(priv).toHaveLength(1)
  expect(await readFile(join(hub, priv[0]), 'utf8')).toContain('một hai')
})

test('Tài chính: Chi typed while Thu saves stays and saves next; so does a fund line', async () => {
  const win = await start()
  await rail(win, 'Tài chính').click()
  await win.getByRole('button', { name: 'Năm mới' }).click()
  await win.getByRole('textbox', { name: 'Năm mới' }).fill('2090')
  await win.getByRole('button', { name: 'Mở', exact: true }).click()
  const thu = win.getByRole('textbox', { name: 'Thu tháng 1', exact: true }), chi = win.getByRole('textbox', { name: 'Chi tháng 1', exact: true })
  await thu.fill('1000')
  const release = await hold('church:saveNote')
  await thu.press('Enter')
  await chi.fill('300')
  await release()
  await expect(win.getByRole('button', { name: 'Lưu tháng 1', exact: true })).toBeEnabled()
  await expect(chi).toHaveValue('300')
  await chi.press('Enter')
  await expect(win.locator('tbody[data-month="1"]').getByText('Đã lưu.')).toBeVisible()
  const text = await readFile(join(vault, 'Tài chính', '2090.md'), 'utf8')
  expect(text).toContain('thu: 1000'); expect(text).toContain('chi: 300')

  await win.getByRole('group', { name: 'Quỹ', exact: true }).getByRole('button', { name: 'Quỹ A' }).click()
  const add = win.getByRole('button', { name: 'Thêm khoản' })
  await win.getByRole('textbox', { name: 'Thu', exact: true }).fill('7000')
  const go = await hold('church:saveNote')
  await add.click()
  await win.getByRole('textbox', { name: 'Chi', exact: true }).fill('200')
  await go()
  await expect(add).toBeEnabled()
  await expect(win.getByRole('textbox', { name: 'Thu', exact: true })).toHaveValue('')
  await expect(win.getByRole('textbox', { name: 'Chi', exact: true })).toHaveValue('200')
})

test('Báo cáo năm names an amount it could not read, on screen and in the saved file; the two fixed statuses cannot be renamed', async () => {
  await writeFile(join(vault, 'Tài chính', '2091.md'), "---\nthang:\n  '01':\n    thu: 5000000\n  '03':\n    thu: 812.347\n---\n")
  const win = await start()
  await rail(win, 'Tài chính').click()
  await win.getByRole('combobox', { name: 'Năm' }).selectOption('2091')
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  await expect(win.locator('.report-unread li')).toHaveText(['Tháng 3/2091: 812.347'])
  await win.getByRole('button', { name: 'Lưu báo cáo' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  expect(await readFile(join(vault, 'Tài chính', 'Báo cáo 2091.md'), 'utf8')).toContain('- Tháng 3/2091: 812.347')

  await rail(win, 'Danh sách').click()
  await expect(win.getByRole('button', { name: 'Đổi tên Thân hữu' })).toBeDisabled()
  await expect(win.getByRole('button', { name: 'Đổi tên Tân tín hữu' })).toBeDisabled()
  await expect(win.getByRole('button', { name: 'Đổi tên Khách' })).toBeEnabled()
})

// Findings 9 to 12 of docs/kiem-tra-2026-12-07.md, and the forms left over from finding 2.
const box = (win: Page, name: string) => win.getByRole('textbox', { name, exact: true })
const btn = (win: Page, name: string) => win.getByRole('button', { name, exact: true })
const UNREADABLE = /Ứng dụng đang không đọc được ghi chú này/

test('a note that cannot be read for a moment keeps the open form: typed text stays, Lưu is off, then works again', async () => {
  const win = await start()
  for (const [file, open, label, text, key] of [
    [join(vault, 'Người', 'An Thử.md'), () => openPerson(win), 'Tên gọi', 'Bé An', /ten_goi: "?Bé An/],
    [join(vault, 'Gia đình', 'Gia đình Thử.md'), async () => { await rail(win, 'Gia đình').click(); await btn(win, 'Gia đình Thử').click() }, 'Địa chỉ', '12 Lê Lợi', /dia_chi: "?12 Lê Lợi/],
  ] as const) {
    const good = await readFile(file, 'utf8')
    await open()
    await btn(win, 'Sửa').click()
    await box(win, label).fill(text)
    await writeFile(file, '---\nho_ten: [An\n')
    await expect(win.getByText(UNREADABLE)).toBeVisible()
    await expect(box(win, label)).toHaveValue(text)
    await expect(btn(win, 'Lưu')).toBeDisabled()
    await writeFile(file, good)
    await expect(win.getByText(UNREADABLE)).toHaveCount(0)
    await expect(box(win, label)).toHaveValue(text)
    await btn(win, 'Lưu').click()
    await expect(win.getByText(/vừa được sửa bên ngoài/)).toBeVisible() // it was: the file is newer than the form
    await btn(win, 'Lưu').click()
    await expect(btn(win, 'Sửa')).toBeVisible()
    expect(await readFile(file, 'utf8')).toMatch(key)
    // With no form open the page says the note is broken, as before.
    await writeFile(file, '---\nho_ten: [An\n')
    await expect(win.getByText(/có lỗi, hãy sửa trong Obsidian/)).toBeVisible()
    await writeFile(file, good)
    await expect(btn(win, 'Sửa')).toBeVisible()
  }
})

test('Cần thăm saved while Sửa is open is not an outside edit; a real one before it still is', async () => {
  // The family page: the person page hides Cần thăm while Sửa is open.
  const win = await start()
  const file = join(vault, 'Gia đình', 'Gia đình Thử.md')
  await rail(win, 'Gia đình').click()
  await btn(win, 'Gia đình Thử').click()
  const edit = win.getByRole('region', { name: 'Sửa gia đình' })
  await btn(win, 'Sửa').click()
  await box(win, 'Địa chỉ').fill('12 Lê Lợi')
  await btn(win, 'Đánh dấu cần thăm').click()
  await win.getByRole('form', { name: 'Đánh dấu cần thăm' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(btn(win, 'Sửa lý do')).toBeVisible()
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  const text = await readFile(file, 'utf8')
  expect(text).toContain('12 Lê Lợi'); expect(text).toContain('ly_do: Bệnh')

  await btn(win, 'Sửa').click()
  await box(win, 'Địa chỉ').fill('34 Lê Lợi')
  await writeFile(file, text.replace('vai: Chủ hộ', 'vai: Vợ'))
  await expect(win.locator('.family-members')).toContainText('Vợ')
  await btn(win, 'Bỏ đánh dấu').click()
  await expect(btn(win, 'Đánh dấu cần thăm')).toBeVisible()
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText(/vừa được sửa bên ngoài/)).toBeVisible()
})

test('a rename that ends after the pastor left: the page now open keeps its name, Quay lại finds the new one', async () => {
  const win = await start()
  await openPerson(win)
  await btn(win, 'Sửa').click()
  await box(win, 'Họ tên').fill('An Đổi')
  const release = await hold('church:renameNote')
  await btn(win, 'Lưu').click()
  await expect.poll(() => readFile(join(vault, 'Người', 'An Thử.md'), 'utf8')).toContain('ho_ten: An Đổi')
  await rail(win, 'Gia đình').click()
  await btn(win, 'Gia đình Thử').click()
  await release()
  await expect(win.locator('.family-members')).toContainText('An Đổi')
  await expect(win.locator('.family-title')).toHaveText('Gia đình Thử')
  await btn(win, 'Quay lại').click()
  await btn(win, 'Quay lại').click()
  await expect(win.locator('.person h3').first()).toHaveText('An Đổi')
})

test('the day turns over while the app is open: the date at the top follows', async () => {
  const win = await start()
  await win.evaluate(() => (window as any).__setToday('2031-03-04'))
  await expect(win.locator('.today')).toContainText('2031')
})

test('the other forms ask too, on leaving and on Huỷ or Escape', async () => {
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ 2025-2027.md'), '---\nten: Nhiệm kỳ 2025-2027\ntu: "2025-01"\nden: "2027-01"\nthanh_vien: []\n---\n')
  const win = await start()
  const open = async (page: string, ...clicks: string[]) => { await rail(win, page).click(); for (const c of clicks) await btn(win, c).click() }
  /** Escape asks; Ở lại keeps the text; Huỷ asks; Bỏ chữ đã gõ closes the form. */
  const closing = async (label: string, text: string) => {
    const b = box(win, label)
    await b.fill(text)
    await b.press('Escape')
    await ask(win).getByRole('button', { name: 'Ở lại' }).click()
    await expect(b).toHaveValue(text)
    await btn(win, 'Huỷ').click()
    await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
    await expect(b).toHaveCount(0)
    await expect(ask(win)).toHaveCount(0)
  }
  await open('Chi phái', 'Thêm Chi phái'); await closing('Tên Chi phái', 'Chi phái 99')
  await btn(win, 'Thêm Chi phái').click(); await guarded(win, box(win, 'Tên Chi phái'), 'Chi phái 99')
  await open('Chi phái', 'Chi phái 1', 'Sửa ghi chú'); await closing('Ghi chú chung', 'Chữ mới')
  await open('Gia đình', 'Lập gia đình mới'); await closing('Tên gia đình', 'Gia đình Mới')
  await open('Gia đình', 'Gia đình Thử', 'Sửa'); await closing('Địa chỉ', '12 Lê Lợi')
  await open('Ban ngành', 'Thêm ban'); await closing('Tên ban', 'Ban Mới')
  await btn(win, 'Thêm ban').click(); await guarded(win, box(win, 'Tên ban'), 'Ban Mới')
  await open('Ban ngành'); await win.locator('.ministry-name').first().click()
  await btn(win, 'Thêm người').click(); await closing('Từ ngày', '2026')
  await btn(win, 'Thêm người').click(); await guarded(win, box(win, 'Từ ngày'), '2026')
  await open('Ban Chấp sự', 'Nhiệm kỳ mới'); await closing('Đến tháng', '2035-01')
  await btn(win, 'Sửa ngày').click(); await closing('Đến tháng', '2035-01')
  await btn(win, 'Sửa ngày').click(); await guarded(win, box(win, 'Đến tháng'), '2035-01')

  await openPerson(win)
  await btn(win, 'Thêm mốc').click()
  await box(win, 'Nơi').fill('Đà Nẵng')
  await btn(win, 'Huỷ').click()
  await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await btn(win, 'Thêm mốc').click()
  await expect(box(win, 'Nơi')).toHaveValue('')
  await guarded(win, box(win, 'Nơi'), 'Đà Nẵng')

  // Danh sách (the page guarded() goes to) and Cài đặt.
  await btn(win, 'Đổi tên Khách').click()
  const name = box(win, 'Tên mới cho Khách')
  await name.fill('Khách mới')
  await name.press('Escape')
  await ask(win).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(name).toHaveCount(0)
  await box(win, 'Thêm chức vụ').fill('Thử')
  await rail(win, 'Cài đặt').click()
  await ask(win).getByRole('button', { name: 'Bỏ và rời đi' }).click()
  const week = box(win, 'Số lần thăm mỗi tuần')
  await expect(week).toBeEnabled()
  await guarded(win, week, '7')
  await rail(win, 'Cài đặt').click()
  await expect(week).toBeEnabled()
  await week.fill('7')
  await btn(win, 'Lưu').click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  await rail(win, 'Danh sách').click() // saved: no question
  await expect(win.locator('.page[data-page="lists"]')).toBeVisible()
})
