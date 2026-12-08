// Click-through of the real app window. Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { makeFakeChurch } from '../../scripts/fake-church'
import { insideCount } from './inside'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, pkg: string, churchId: string
const apps: ElectronApplication[] = []

async function launch(): Promise<ElectronApplication> {
  const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  apps.push(app)
  return app
}

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 100, name: 'Tam Dân' })
  churchId = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: churchId, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
})
test.afterEach(async () => {
  for (const a of apps.splice(0)) await a.close().catch(() => {})
  await rm(root, { recursive: true, force: true })
})

test('open a church, live people tile, edit with undo, layout kept after restart', async () => {
  let app = await launch()
  let win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()

  await expect(win.locator('.band')).toContainText('Hội Thánh')
  await expect(win.locator('.cell')).toHaveCount(6)
  const people = win.locator('.tile[data-module="people"] .big')
  // The tile counts Inside people (plan 3 Task 5): a new Tín hữu adds one.
  const inside = await insideCount(join(pkg, 'Vault'))
  await expect(people).toHaveText(String(inside))

  await writeFile(join(pkg, 'Vault', 'Người', 'Đỗ Thị Mới.md'), '---\nho_ten: Đỗ Thị Mới\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\n')
  await expect(people).toHaveText(String(inside + 1), { timeout: 2000 })

  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
  await expect(win.locator('.tile')).toHaveCount(4)
  await win.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(win.locator('.tile')).toHaveCount(5)
  // money is 1x1 at the bottom left (plan 5 decision 16): 3x1 would cover bcs and roster-week, so that size is not offered
  await expect(win.getByRole('button', { name: 'Cỡ 3×1 cho ô Tài chính' })).toBeDisabled()

  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(win.locator('.tile')).toHaveCount(4)
  await app.close()

  app = await launch() // reopens the last church straight away
  win = await app.firstWindow()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText(String(inside + 1))
  await expect(win.locator('.tile')).toHaveCount(4)
  await expect(win.locator('.tile[data-module="care-week"]')).toHaveCount(0)
})

test('create church: a double click makes one church; a raw error shows a plain sentence', async () => {
  const parent = join(root, 'Mới')
  await mkdir(parent)
  const app = await launch()
  await app.evaluate(({ dialog }, dir) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [dir] })) as any }, parent)
  const win = await app.firstWindow()
  await win.getByLabel('Tên Hội Thánh mới').fill('Thử Nghiệm')
  await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).dblclick()
  await expect(win.locator('.band')).toContainText('Hội Thánh Thử Nghiệm')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('0')
  expect(await readdir(parent)).toEqual(['Hội Thánh Thử Nghiệm'])
  const list = JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
  expect(list.filter((c: any) => c.name === 'Thử Nghiệm')).toHaveLength(1)

  // The main process too: two creates sent at once share one run and make one church.
  const [a, b] = await win.evaluate(() => Promise.all([window.church.createChurch('Hai'), window.church.createChurch('Hai')]))
  expect(a).toEqual(b)
  expect((await readdir(parent)).sort()).toEqual(['Hội Thánh Hai', 'Hội Thánh Thử Nghiệm'])

  // Back to the start screen is not built in this Goal: break the Hub list and restart to see the plain sentence.
  await app.close()
  await writeFile(join(hub, '_app', 'churches.json'), '{x')
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
  const app2 = await launch()
  const win2 = await app2.firstWindow()
  await expect(win2.getByRole('alert')).toContainText('Không đọc được danh sách Hội Thánh trong thư mục Hub')
  await expect(win2.getByRole('alert')).not.toContainText('JSON')
})

test('first start: only a name is asked, no folder dialog; the church is found again when the settings are lost', async () => {
  const home = join(root, 'home')
  process.env.CM_E2E_HOME = home // the launched app gets it; never the real user folder
  try {
    await rm(join(userData, 'settings.json'))
    let app = await launch()
    await app.evaluate(({ dialog }) => { dialog.showOpenDialog = (async () => { throw new Error('a folder dialog opened') }) as any })
    let win = await app.firstWindow()
    await expect(win.getByText(join(home, 'Church Manager'))).toBeVisible()
    await expect(win.getByRole('button', { name: 'Chọn thư mục Hub' })).toBeHidden()
    await win.screenshot({ path: 'test-results/first-start.png' })
    await win.getByLabel('Tên Hội Thánh mới').fill('Đầu Tiên')
    await win.keyboard.press('Enter')
    await expect(win.locator('.band')).toContainText('Hội Thánh Đầu Tiên')
    expect((await readdir(join(home, 'Church Manager'))).sort()).toEqual(['Hội Thánh Đầu Tiên', '_app', 'private'].sort())
    await app.close()

    app = await launch() // reopens it straight away
    win = await app.firstWindow()
    await expect(win.locator('.band')).toContainText('Hội Thánh Đầu Tiên')
    await app.close()

    await rm(join(userData, 'settings.json'))
    app = await launch()
    win = await app.firstWindow()
    await win.getByRole('button', { name: 'Đầu Tiên' }).click()
    await expect(win.locator('.band')).toContainText('Hội Thánh Đầu Tiên')
  } finally { delete process.env.CM_E2E_HOME }
})

test('the window stays on the app page and opens no other window (T-46)', async () => {
  const other = join(root, 'other.html')
  await writeFile(other, '<!doctype html><title>other</title><body>other page</body>')
  const app = await launch()
  const win = await app.firstWindow()
  await expect(win.getByRole('button', { name: 'Tam Dân' })).toBeVisible()
  await win.evaluate(u => { location.href = u }, pathToFileURL(other).href)
  await win.waitForTimeout(1000)
  expect(win.url()).toMatch(/\/renderer\/index\.html$/)
  // Read the page directly: Playwright's title() and locators lose track after a stopped navigation.
  expect(await win.evaluate(() => [document.title, document.body.innerText.includes('Tam Dân')])).toEqual(['Church Manager', true])
  // A closed local port stands in for an outside address, so the test sends nothing out.
  expect(await win.evaluate(() => window.open('http://127.0.0.1:9/') === null)).toBe(true)
  await win.waitForTimeout(500)
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1)
})

test('a broken note on the people tile: a warning with its name, never written, gone once fixed (T-47)', async () => {
  const app = await launch()
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  const tile = win.locator('.tile[data-module="people"]')
  const inside = await insideCount(join(pkg, 'Vault')) // a broken or status-less note is not Inside
  await expect(tile.locator('.big')).toHaveText(String(inside))
  await expect(tile.locator('.warn')).toHaveCount(0)

  const file = join(pkg, 'Vault', 'Người', 'Lê Văn Hỏng.md')
  const bad = '---\r\nho_ten: [Lê Văn Hỏng\r\nngay_sinh: : :\r\n---\r\nChữ của mục sư.\r\n'
  await writeFile(file, bad)
  await expect(tile.locator('.warn')).toContainText('1 ghi chú đang bị lỗi, ứng dụng không ghi vào chúng', { timeout: 2000 })
  await expect(tile.locator('.big')).toHaveText(String(inside))
  await tile.locator('.warn summary').click()
  await expect(tile.locator('.warn li')).toHaveText(['Lê Văn Hỏng'])
  await expect(tile.locator('.warn')).not.toContainText('error')
  await win.waitForTimeout(500)
  expect(await readFile(file, 'utf8')).toBe(bad)

  await writeFile(file, '---\nho_ten: Lê Văn Hỏng\n---\n')
  await expect(tile.locator('.warn')).toHaveCount(0, { timeout: 2000 })
  await expect(tile.locator('.big')).toHaveText(String(inside))
})

test('Đổi Hội Thánh goes back to the start screen and changes nothing on disk (T-50)', async () => {
  const listFile = join(hub, '_app', 'churches.json')
  const listBefore = await readFile(listFile, 'utf8')
  const app = await launch()
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.band')).toContainText('Hội Thánh Tam Dân')

  const back = win.getByRole('button', { name: 'Đổi Hội Thánh' })
  await back.focus()
  await win.keyboard.press('Enter')
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  await expect(win.locator('.band')).toHaveCount(0)
  expect(await readFile(listFile, 'utf8')).toBe(listBefore)
  expect(await readdir(join(pkg, 'Vault', 'Người'))).toHaveLength(100)

  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.band')).toContainText('Hội Thánh Tam Dân')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText(String(await insideCount(join(pkg, 'Vault'))))
})

test('Đổi Hội Thánh with unsaved layout edits asks first: stay keeps them, leave drops them (T-53)', async () => {
  const saved = join(hub, '_app', 'layouts', `${churchId}.json`)
  const app = await launch()
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.tile')).toHaveCount(5)
  expect(await win.locator('body').innerText()).not.toMatch(/vault/i)

  // Edit mode with nothing changed: leaves at once.
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  await win.getByRole('button', { name: 'Tam Dân' }).click()

  // A change, then undo back to the start: nothing unsaved, so no question.
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await win.getByRole('button', { name: 'Hoàn tác' }).click()
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  await win.getByRole('button', { name: 'Tam Dân' }).click()

  // An unsaved change: the question shows, focus on the safe choice.
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  const ask = win.getByRole('alertdialog', { name: 'Bỏ thay đổi bố cục?' })
  await expect(ask).toBeVisible()
  await expect(ask.getByRole('button', { name: 'Ở lại' })).toBeFocused()

  // Escape = stay: the edit is still there, still in edit mode.
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.tile')).toHaveCount(4)
  await expect(win.getByRole('button', { name: 'Xong' })).toBeVisible()

  // The stay button by keyboard.
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await expect(ask.getByRole('button', { name: 'Ở lại' })).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.tile')).toHaveCount(4)

  // Leave: start screen, nothing saved.
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  expect(await win.locator('body').innerText()).not.toMatch(/vault/i)
  await expect(readFile(saved, 'utf8')).rejects.toThrow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.tile')).toHaveCount(5)
  await expect(win.getByRole('button', { name: 'Sửa bố cục' })).toBeVisible()
})

test('the leave question locks the page behind: Xong and Hoàn tác cannot be pressed under it, Escape works with focus outside, mouse Ở lại (T-57, T-264)', async () => {
  const app = await launch()
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.tile')).toHaveCount(5)
  const ask = win.getByRole('alertdialog', { name: 'Bỏ thay đổi bố cục?' })
  const leave = win.getByRole('button', { name: 'Đổi Hội Thánh' })

  // Mouse click on Ở lại: closes, the edit stays.
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await leave.click()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.tile')).toHaveCount(4)

  // Escape with focus outside the question still closes it (= stay).
  await leave.click()
  await expect(ask).toBeVisible()
  await win.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); document.body.focus() })
  await expect(ask.getByRole('button', { name: 'Ở lại' })).not.toBeFocused()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.tile')).toHaveCount(4)

  // T-264: the question is a modal <dialog>, so the page behind is locked. A forced click on Hoàn tác or Xong
  // with the question open changes nothing: the question and the edit stay (before T-264 the click went through).
  await leave.click()
  await expect(ask).toBeVisible()
  await win.getByRole('button', { name: 'Hoàn tác' }).click({ force: true })
  await win.getByRole('button', { name: 'Xong' }).click({ force: true })
  await expect(ask).toBeVisible()
  await expect(win.locator('.tile')).toHaveCount(4)
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(leave).toBeFocused()

  // Xong after the question: saved, so leaving is direct.
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(win.getByRole('button', { name: 'Sửa bố cục' })).toBeVisible()
  await leave.click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
})

test('a listed church whose folder is not a church: the plain sentence has no "Vault" (T-53)', async () => {
  const empty = join(root, 'Không phải')
  await mkdir(empty)
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: 'x1', name: 'Hỏng', dir: empty, archived: false }]))
  const app = await launch()
  const win = await app.firstWindow()
  expect(await win.locator('body').innerText()).not.toMatch(/vault/i)
  await win.getByRole('button', { name: 'Hỏng' }).click()
  await expect(win.getByRole('alert')).toContainText('Thư mục này không phải là một Hội Thánh.')
  expect(await win.locator('body').innerText()).not.toMatch(/vault/i)
})
