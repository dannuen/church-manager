// T-59 Reviewer probe of commit 561ec95. Not part of the app's tests. Fake data in a temp folder only.
// Run from the project root after `npm run build`:
//   npx playwright test --config evidence/T-59/playwright.config.ts
import { test, expect, _electron, type ElectronApplication } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, userData: string, churchId: string
let app: ElectronApplication

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t59-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 10, name: 'Tam Dân' })
  churchId = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: churchId, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
})
test.afterEach(async () => {
  await app.close().catch(() => {})
  await rm(root, { recursive: true, force: true })
})

const exists = (p: string) => access(p).then(() => true, () => false)
// Sends a cancelable Escape to the window and says whether a handler swallowed it.
const escapeSwallowed = (win: import('@playwright/test').Page) =>
  win.evaluate(() => !window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true })))

test('two changes, one undo: the question stays (still true); second undo closes it; nothing on disk', async () => {
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.tile')).toHaveCount(4)
  const ask = win.getByRole('alertdialog', { name: 'Bỏ thay đổi bố cục?' })
  const leave = win.getByRole('button', { name: 'Đổi Hội Thánh' })
  const personal = join(hub, '_app', 'layouts', `${churchId}.json`)

  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
  await expect(win.locator('.tile')).toHaveCount(2)
  await leave.click()
  await expect(ask).toBeVisible()
  await win.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(win.locator('.tile')).toHaveCount(3)
  await expect(ask).toBeVisible() // one change still unsaved: the text is still true
  await win.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(win.locator('.tile')).toHaveCount(4)
  await expect(ask).toHaveCount(0)
  await expect(leave).toHaveAttribute('aria-expanded', 'false')
  expect(await exists(personal)).toBe(false) // ask, stay, undo wrote no layout file
})

test('Escape is swallowed only while the question is open; the Thêm ô menu is not touched', async () => {
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await expect(win.locator('.tile')).toHaveCount(4)
  const ask = win.getByRole('alertdialog', { name: 'Bỏ thay đổi bố cục?' })
  const leave = win.getByRole('button', { name: 'Đổi Hội Thánh' })
  const add = win.getByRole('button', { name: 'Thêm ô' })

  expect(await escapeSwallowed(win)).toBe(false) // dashboard, no edit
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  await add.click()
  await expect(add).toHaveAttribute('aria-expanded', 'true')
  expect(await escapeSwallowed(win)).toBe(false) // edit mode, menu open, question closed
  await expect(add).toHaveAttribute('aria-expanded', 'true')

  await leave.click()
  await expect(ask).toBeVisible()
  expect(await escapeSwallowed(win)).toBe(true) // question open: Escape = stay
  await expect(ask).toHaveCount(0)
  await expect(leave).toBeFocused()
  await expect(win.locator('.tile')).toHaveCount(3) // the edit stays
  await expect(add).toHaveAttribute('aria-expanded', 'true') // menu untouched

  expect(await escapeSwallowed(win)).toBe(false) // closed again: handler lets Escape through

  // Leave for real, then Escape on the start screen is not swallowed (Frame is gone).
  await leave.click()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  expect(await escapeSwallowed(win)).toBe(false)
})
