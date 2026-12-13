// Page router and rail navigation (plan 3 Task 2). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

test('rail goes to a page, Alt+← and Quay lại go back, every rail item is a focusable button', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await expect(win.locator('.grid')).toBeVisible()
  await expect(rail.getByRole('button', { name: 'Trang chủ' })).toHaveAttribute('aria-current', 'page')

  await rail.getByRole('button', { name: 'Người' }).click()
  await expect(win.getByRole('heading', { name: 'Người', exact: true })).toBeVisible()
  await expect(win.locator('.people-table')).toBeVisible() // the People page itself (Task 5)
  await expect(rail.getByRole('button', { name: 'Người' })).toHaveAttribute('aria-current', 'page')
  await expect(win.locator('.grid')).toBeHidden()

  await win.keyboard.press('Alt+ArrowLeft')
  await expect(win.locator('.grid')).toBeVisible()

  // Quay lại does the same; Về trang chủ leaves a page that does not exist.
  // Tuần này (roster-week) is still a Placeholder with no page (plan 7 decision 13: Tài chính has its page now).
  await rail.getByRole('button', { name: 'Tuần này' }).click()
  await expect(win.getByText('Chưa có trang này')).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()
  await rail.getByRole('button', { name: 'Tuần này' }).click()
  await win.getByRole('button', { name: 'Về trang chủ' }).click()
  await expect(win.locator('.grid')).toBeVisible()

  // The people, Ban Chấp sự, Thăm tuần này and Tài chính tiles have a page (the care tile opens Thăm viếng, plan 6 decision 9;
  // Tài chính, plan 7 decision 13): the people tile's Xem tất cả opens the People page.
  await expect(win.getByRole('button', { name: 'Xem tất cả' })).toHaveCount(4)
  await win.locator('.tile[data-module="people"]').getByRole('button', { name: 'Xem tất cả' }).click()
  await expect(win.locator('.people-table')).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()

  // Tài liệu (T-290) has its own rail item, after Tài chính and before Danh sách, and is marked while its page is open.
  const names = await rail.getByRole('button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') ?? b.textContent!.trim()))
  expect(names.indexOf('Tài liệu')).toBe(names.indexOf('Tài chính') + 1)
  // Plan 9 (T-353): Lịch sử Hội Thánh comes after Tài liệu and before Danh sách (decision Bridge and pages).
  expect(names.indexOf('Lịch sử Hội Thánh')).toBe(names.indexOf('Tài liệu') + 1)
  // Plan 9 (T-356): Ảnh & Video comes after Lịch sử Hội Thánh and before Danh sách; one album keeps it marked.
  expect(names.indexOf('Ảnh & Video')).toBe(names.indexOf('Lịch sử Hội Thánh') + 1)
  expect(names.indexOf('Danh sách')).toBe(names.indexOf('Ảnh & Video') + 1)
  await rail.getByRole('button', { name: 'Tài liệu' }).click()
  await expect(rail.getByRole('button', { name: 'Tài liệu' })).toHaveAttribute('aria-current', 'page')
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()
  await rail.getByRole('button', { name: 'Lịch sử Hội Thánh' }).click()
  await expect(rail.getByRole('button', { name: 'Lịch sử Hội Thánh' })).toHaveAttribute('aria-current', 'page')
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh', exact: true })).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()
  await rail.getByRole('button', { name: 'Ảnh & Video' }).click()
  await expect(rail.getByRole('button', { name: 'Ảnh & Video' })).toHaveAttribute('aria-current', 'page')
  await expect(win.getByRole('heading', { name: 'Ảnh & Video', exact: true })).toBeVisible()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2025' }).click()
  await win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' }).click()
  await expect(win.getByRole('heading', { name: 'Giáng Sinh 2025' })).toBeVisible()
  await expect(rail.getByRole('button', { name: 'Ảnh & Video' })).toHaveAttribute('aria-current', 'page')
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' })).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()

  // Tab reaches every rail item, each with a visible focus ring.
  const items = rail.getByRole('button')
  const n = await items.count()
  expect(n).toBeGreaterThanOrEqual(5)
  await win.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  for (let i = 0; i < n; i++) {
    await win.keyboard.press('Tab')
    const el = items.nth(i)
    await expect(el).toBeFocused()
    expect(await el.evaluate(e => getComputedStyle(e).outlineStyle)).not.toBe('none')
  }

  // An unsaved layout edit survives a visit to a page.
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
  await rail.getByRole('button', { name: 'Người' }).click()
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(win.locator('.tile')).toHaveCount(4)
  await expect(win.getByRole('button', { name: 'Xong' })).toBeVisible()
  await win.getByRole('button', { name: 'Hoàn tác' }).click()
  await win.getByRole('button', { name: 'Xong' }).click()
})

// T-195 (T-194 finding 2, CONSTITUTION 14): in a short window (1280 × 680, Full HD at 150 %; 1280 × 736 maximized here)
// every rail item, Cài đặt last, sits whole inside the window with its label, and a click at its centre lands on it.
// Measured without scrolling: Playwright's own clicks scroll by themselves, so they cannot see this.
test('every rail item shows whole in a short window, label included', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  for (const [w, h] of [[1280, 680], [1280, 736]]) {
    await app.evaluate(({ BrowserWindow }, s) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(s[0], s[1]) }, [w, h])
    await win.waitForFunction(s => window.innerWidth === s[0] && window.innerHeight === s[1], [w, h])
    const bad = await win.evaluate(() => [...document.querySelectorAll('.rail .rail-item')].flatMap(b => {
      const r = b.getBoundingClientRect(), label = b.querySelector('.rail-label')!.getBoundingClientRect()
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      const ok = r.top >= 0 && r.bottom <= window.innerHeight && label.height >= 10 && label.bottom <= r.bottom && !!hit && b.contains(hit)
      return ok ? [] : [`${b.getAttribute('aria-label')} ${Math.round(r.top)}-${Math.round(r.bottom)} label ${Math.round(label.height)}`]
    }))
    expect({ w, h, bad }).toEqual({ w, h, bad: [] })
  }
})
