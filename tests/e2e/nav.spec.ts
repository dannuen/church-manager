// Page router and rail navigation (plan 3 Task 2). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from '@playwright/test'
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
  await rail.getByRole('button', { name: 'Tài chính' }).click()
  await expect(win.getByText('Chưa có trang này')).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.locator('.grid')).toBeVisible()
  await rail.getByRole('button', { name: 'Tài chính' }).click()
  await win.getByRole('button', { name: 'Về trang chủ' }).click()
  await expect(win.locator('.grid')).toBeVisible()

  // Only the people and Ban Chấp sự tiles have a page: the people tile's Xem tất cả opens the People page.
  await expect(win.getByRole('button', { name: 'Xem tất cả' })).toHaveCount(2)
  await win.locator('.tile[data-module="people"]').getByRole('button', { name: 'Xem tất cả' }).click()
  await expect(win.locator('.people-table')).toBeVisible()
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
