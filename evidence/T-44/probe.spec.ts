// T-44 Reviewer probes of the real window. Fake data in a temp folder (os.tmpdir(), outside OneDrive). Run after `npm run build`:
//   npx playwright test --config evidence/T-44/pw.config.ts
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, userData: string, pkg: string, churchId: string
const apps: ElectronApplication[] = []

async function launch(): Promise<ElectronApplication> {
  const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  apps.push(app)
  return app
}
const churchJson = () => join(pkg, 'Vault', '_app', 'church.json')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t44-'))
  expect(root).not.toMatch(/onedrive/i)
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  churchId = JSON.parse(await readFile(churchJson(), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: churchId, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: churchId }))
})
test.afterEach(async () => {
  for (const a of apps.splice(0)) await a.close().catch(() => {})
  await rm(root, { recursive: true, force: true })
})

const active = (win: Page) => win.evaluate(() => {
  const e = document.activeElement as HTMLElement
  const cs = getComputedStyle(e)
  return { tag: e.tagName, label: e.getAttribute('aria-label') ?? e.textContent?.trim() ?? '', outline: `${cs.outlineStyle} ${cs.outlineWidth}`, disabled: (e as HTMLButtonElement).disabled }
})

async function tabTo(win: Page, label: string, max = 80) {
  for (let i = 0; i < max; i++) {
    await win.keyboard.press('Tab')
    const a = await active(win)
    if (a.label === label) return a
  }
  throw new Error(`Tab never reached "${label}"`)
}

async function logText(): Promise<string> {
  const dir = join(pkg, 'Vault', '_log')
  const names = await readdir(dir).catch(() => [] as string[])
  return (await Promise.all(names.map(n => readFile(join(dir, n), 'utf8')))).join('')
}

test('keyboard only: edit, remove, undo, add, reset, save; focus is visible; own save is not logged', async () => {
  const app = await launch()
  const win = await app.firstWindow()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('20')
  const logBefore = await logText()

  const first = await tabTo(win, 'Sửa bố cục')
  console.log('focus on first Tab stop:', JSON.stringify(first))
  expect(first.outline).toMatch(/^solid [23]/) // 3px in CSS; the screen scale makes it 2.86
  await win.keyboard.press('Enter')
  await expect(win.getByRole('button', { name: 'Xong' })).toBeVisible()
  console.log('focus after Enter on Sửa bố cục:', JSON.stringify(await active(win)))

  const rm1 = await tabTo(win, 'Bỏ ô Tài chính')
  expect(rm1.outline).toMatch(/^solid [23]/)
  await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(3)
  console.log('focus after removing a tile:', JSON.stringify(await active(win)))

  await tabTo(win, 'Hoàn tác'); await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(4)

  await tabTo(win, 'Bỏ ô Tài chính'); await win.keyboard.press('Enter')
  await tabTo(win, 'Thêm ô'); await win.keyboard.press('Enter')
  await tabTo(win, 'Tài chính'); await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(4)

  await tabTo(win, 'Bỏ ô Thăm tuần này'); await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(3)
  await tabTo(win, 'Chuyển ô Người sang phải'); await win.keyboard.press('Enter')
  await tabTo(win, 'Cỡ 2×1 cho ô Tài chính'); await win.keyboard.press('Space')
  await tabTo(win, 'Mặc định'); await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(4)
  await tabTo(win, 'Hoàn tác'); await win.keyboard.press('Enter')
  await expect(win.locator('.tile')).toHaveCount(3)
  await tabTo(win, 'Xong'); await win.keyboard.press('Enter')
  await expect(win.getByRole('button', { name: 'Sửa bố cục' })).toBeVisible()

  const saved = JSON.parse(await readFile(join(hub, '_app', 'layouts', `${churchId}.json`), 'utf8'))
  console.log('saved layout:', JSON.stringify(saved))
  expect(saved.tiles).toHaveLength(3)

  await win.waitForTimeout(2500) // longer than the watcher's longest wait
  expect(await logText()).toBe(logBefore) // the app's own layout save is not an outside edit
  console.log('Vault/_app after save:', await readdir(join(pkg, 'Vault', '_app')))
})

test('edit controls stay inside their tile (not cut off) at the default and at a small window', async () => {
  const app = await launch()
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  const cut = () => win.evaluate(() => [...document.querySelectorAll('.tile')].flatMap(t => {
    const r = t.getBoundingClientRect()
    return [...t.querySelectorAll('.controls button')].filter(b => { const x = b.getBoundingClientRect(); return x.bottom > r.bottom + 0.5 || x.right > r.right + 0.5 || x.top < r.top - 0.5 }).map(b => b.getAttribute('aria-label'))
  }))
  const size = () => win.evaluate(() => `${innerWidth}x${innerHeight}`)
  console.log('default window', await size(), 'cut-off buttons:', JSON.stringify(await cut()))
  expect(await cut()).toEqual([])
  for (const [w, h] of [[1024, 700], [800, 600]]) {
    await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setContentSize(s[0], s[1]), [w, h])
    await win.waitForTimeout(300)
    console.log('window', await size(), 'cut-off buttons:', JSON.stringify(await cut()))
  }
})

test('names and layout from disk show as text, never as markup; junk layout falls back', async () => {
  const evil = '<img src=x onerror="document.title=\'PWNED\'">'
  const info = JSON.parse(await readFile(churchJson(), 'utf8'))
  await writeFile(churchJson(), JSON.stringify({ ...info, name: evil }))
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: churchId, name: evil, dir: pkg, archived: false }]))
  await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
  await writeFile(join(hub, '_app', 'layouts', `${churchId}.json`), JSON.stringify({ tiles: [{ module: evil, col: 0, row: 0, w: 1, h: 1 }, { module: 'people', col: 1, row: 0, w: 1, h: 1 }] }))
  let app = await launch()
  let win = await app.firstWindow()
  await expect(win.locator('.band')).toContainText(evil)
  await expect(win.locator('.tile')).toHaveCount(2)
  expect(await win.locator('img').count()).toBe(0)
  expect(await win.title()).not.toBe('PWNED')
  console.log('unknown module tile shows:', JSON.stringify(await win.locator('.tile').first().innerText()))
  await app.close()

  // Junk Hub layout (overlap, off grid): the church default / built-in default is used, nothing crashes.
  await writeFile(join(hub, '_app', 'layouts', `${churchId}.json`), JSON.stringify({ tiles: [{ module: 'people', col: 0, row: 0, w: 3, h: 2 }, { module: 'money', col: 2, row: 1, w: 9, h: 1 }, null, 'a'] }))
  app = await launch()
  win = await app.firstWindow()
  await expect(win.locator('.tile')).toHaveCount(4)
})

test('PROBE: the window can be sent to another local page, and that page gets window.church', async () => {
  const page = join(root, 'other.html')
  await writeFile(page, '<!doctype html><title>other</title><body>other page</body>')
  const app = await launch()
  const win = await app.firstWindow()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('20')
  await win.evaluate(u => { location.href = u }, pathToFileURL(page).href).catch(() => {})
  await win.waitForTimeout(1500)
  const title = await win.title()
  const got = title === 'other' ? await win.evaluate(async () => ({ bridge: typeof (window as any).church, list: await (window as any).church?.listChurches?.().catch((e: any) => String(e)) })) : null
  console.log('after navigation: title =', JSON.stringify(title), 'result =', JSON.stringify(got))
  // A closed local port stands in for an outside address, so the probe itself sends nothing out.
  const popup = await win.evaluate(() => { const w = window.open('http://127.0.0.1:9/'); return w ? 'opened' : 'blocked' }).catch(e => 'threw ' + e)
  await win.waitForTimeout(1000)
  const count = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)
  console.log('window.open of a web address:', popup, '; app windows now:', count)
})
