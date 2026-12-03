// T-121 Reviewer probes for T-107 (commit 3861696), through the real window. Run from the project folder:
//   npx playwright test --config evidence/T-121/playwright.config.ts
// Needs the build in out/. Fake church in a temp folder only (CONSTITUTION rule 13).
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
const LE = `---\nten: Gia đình Lê Văn Cha\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[Lê Thị Con]]"\n    vai: Con\n    tu: "2016"\n---\nGhi chú cũ.\n`
const FILE = () => join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t121-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  for (const n of ['Lê Văn Cha', 'Lê Thị Con', 'Lê Văn Mới']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
  await writeFile(FILE(), LE)
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
async function openFamily(name = 'Gia đình Lê Văn Cha'): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  return win
}
async function tryRename(win: Page, name: string) {
  const page = win.locator('.page[data-page="family"]')
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const form = page.getByRole('form', { name: 'Đổi tên gia đình' })
  await form.getByLabel('Tên mới').fill(name)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(800)
  return page
}

// Finding 1: a name the page check does not know (a note outside Gia đình, Chi phái, Người) but main refuses.
test('Đổi tên to the name of a list note (Chức vụ): refused, so nothing may change', async () => {
  expect(await stat(join(vault, 'Danh sách', 'Chức vụ.md')).then(() => true, () => false), 'the fake church has Danh sách/Chức vụ.md').toBe(true)
  const win = await openFamily()
  const log0 = await logText()
  const page = await tryRename(win, 'Chức vụ')
  console.log('ALERTS', JSON.stringify(await page.getByRole('alert').allTextContents()))
  console.log('FILES', (await readdir(join(vault, 'Gia đình'))).filter(f => f.includes('Lê Văn Cha') || f.includes('Chức')))
  console.log('FILE NOW\n' + await readFile(FILE(), 'utf8'))
  console.log('NEW LOG LINES\n' + (await logText()).slice(log0.length))
  // The old name typed again is taken as "no change": the page offers no way back to ten = the file name.
  const again = await page.getByRole('button', { name: 'Đổi tên' }).count()
  if (again) { await tryRename(win, 'Gia đình Lê Văn Cha'); console.log('AFTER TYPING THE OLD NAME BACK\n' + (await readFile(FILE(), 'utf8')).split('\n')[1]) }
  expect(await readFile(FILE(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
})

// Finding 2: an empty name.
test('Đổi tên with an empty name: refused, so nothing may change', async () => {
  const win = await openFamily()
  const log0 = await logText()
  const page = await tryRename(win, '   ')
  console.log('ALERTS', JSON.stringify(await page.getByRole('alert').allTextContents()))
  console.log('FILE NOW\n' + await readFile(FILE(), 'utf8'))
  console.log('NEW LOG LINES\n' + (await logText()).slice(log0.length))
  expect(await readFile(FILE(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
})

test('names the page must refuse with nothing saved: taken (case, NFD), a person, a Chi phái, : / \\ and CON', async () => {
  const win = await openFamily()
  const log0 = await logText()
  const page = win.locator('.page[data-page="family"]')
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const form = page.getByRole('form', { name: 'Đổi tên gia đình' })
  for (const n of ['CHI PHÁI 1', 'Lê Văn Mới'.normalize('NFD'), 'lê văn mới', 'a:b', 'a/b', 'a\\b', 'CON', 'x.', '[[x]]']) {
    await form.getByLabel('Tên mới').fill(n)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert'), n).toBeVisible()
    console.log(`"${n}" ->`, await form.getByRole('alert').textContent())
  }
  await win.waitForTimeout(400)
  expect(await readFile(FILE(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
})

test('dates: odd ones are refused with nothing saved; a future Đến ngày is taken as it is', async () => {
  const win = await openFamily()
  const log0 = await logText()
  const page = win.locator('.page[data-page="family"]')
  await page.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  const leave = page.getByRole('form', { name: 'Rời gia đình' })
  for (const d of ['2026-13', '2026-02-30', '31/12/2026', '2026-1', 'hôm qua', '?', '２０２６']) {
    await leave.getByLabel('Đến ngày').fill(d)
    await leave.getByRole('button', { name: 'Lưu' }).click()
    await expect(leave.getByRole('alert'), d).toContainText('Ngày chưa đúng')
  }
  await win.waitForTimeout(300)
  expect(await readFile(FILE(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
  await leave.getByLabel('Đến ngày').fill('2031-01')
  await leave.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Thành viên cũ' })).toContainText('Lê Thị Con')
  console.log('FUTURE LEAVE', (await readFile(FILE(), 'utf8')).split('\n').filter(l => l.includes('den')), await page.getByRole('region', { name: 'Thành viên cũ' }).textContent())
  // Thêm thành viên: the same person typed in NFD with spaces is still refused; a name not in Người is refused.
  const t1 = await readFile(FILE(), 'utf8')
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const add = page.getByRole('form', { name: 'Thêm thành viên' })
  await add.getByLabel('Người').fill('  ' + 'Lê Văn Cha'.normalize('NFD') + ' ')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(add.getByRole('alert')).toContainText('đang là thành viên của gia đình này')
  await add.getByLabel('Người').fill('Người Không Có')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(add.getByRole('alert')).toContainText('Hãy chọn một người có trong danh sách Người')
  await win.waitForTimeout(300)
  expect(await readFile(FILE(), 'utf8')).toBe(t1)
})

test('a broken family note: its page has no button that writes and no private-note box', async () => {
  const broken = LE.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: "3 Lý Thái Tổ')
  await writeFile(FILE(), broken)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('region', { name: 'Ghi chú có lỗi' }).getByRole('button', { name: 'Gia đình Lê Văn Cha' }).click()
  const page = win.locator('.page[data-page="family"]')
  await expect(page.getByRole('alert')).toContainText('Ghi chú có lỗi, hãy sửa trong Obsidian')
  console.log('BUTTONS', JSON.stringify(await page.getByRole('button').allTextContents()))
  expect(await page.getByRole('button').allTextContents()).toEqual(['Quay lại', 'Xem tất cả gia đình']) // the frame's back button and the link to the list
  await expect(page.locator('textarea, input, select')).toHaveCount(0)
  expect(await readFile(FILE(), 'utf8')).toBe(broken)
})
