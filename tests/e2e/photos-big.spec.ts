// GOAL check 10, the screen part (plan 9 decision 9): 20,000 photos. The first open shows the count of files looked at and
// the window stays usable while the scan runs; the second open (a new app start, the list from the Hub cache) shows the
// years in under 1 s from the rail click. Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13);
// every app is closed with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { withDateTaken } from './exif'
import { expectFast } from '../timing'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const N = 20_000
let root: string, userData: string, app: ElectronApplication | null = null
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true, maxRetries: 5 })
})

async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}

test('check 10: 20,000 photos: the count while the first scan runs, the window usable; the second open under 1 s', async () => {
  test.setTimeout(150_000)
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  for (let a = 0; a < 40; a++) {
    const dir = join(pkg, 'Ảnh & Video', `Album ${a + 1}`)
    await mkdir(dir, { recursive: true })
    const day = `2023:${String(1 + (a % 12)).padStart(2, '0')}:${String(1 + (a % 28)).padStart(2, '0')}`
    await Promise.all(Array.from({ length: N / 40 }, (_, i) => writeFile(join(dir, `ảnh ${i}.jpg`), withDateTaken(jpeg, `${day} ${String(i % 24).padStart(2, '0')}:00:00`))))
  }

  // First open: the count of files looked at, and the rail still answers while the scan runs.
  let win = await start()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await rail.getByRole('button', { name: 'Ảnh & Video' }).click()
  const status = win.getByRole('status').filter({ hasText: /Đang quét ảnh… [1-9]\d* tệp/ })
  await expect(status).toBeVisible()
  await rail.getByRole('button', { name: 'Người' }).click()
  await expect(win.locator('.people-table')).toBeVisible()
  await rail.getByRole('button', { name: 'Ảnh & Video' }).click()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2023' }).click({ timeout: 90_000 })
  await expect(win.getByRole('button', { name: /^Album \d+, 500 ảnh$/ })).toHaveCount(40)
  await app!.close(); app = null

  // Second open: a new app start reads the list from the Hub cache.
  win = await start()
  const t0 = Date.now()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  await expect(win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2023' })).toBeVisible()
  expectFast(Date.now() - t0, 1000, 'second open of 20,000 photos, rail click to the years')
})
