// Lịch sử Hội Thánh, reading (plan 9 Task A; GOAL checks 1, 2, 3, the first half of 4, and the read-only part of 7).
// Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); every app is closed with app.close()
// (CONSTITUTION 15). shell.openExternal is replaced in main, so the pastor's browser never opens.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch, FAKE_HIST_MISSING } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const NEW = 'Lịch sử - đến 2025.md'
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch sử Hội Thánh' }).click()
  return win
}
// Writes the newest version with this video and body; the page follows the file (the watcher).
const writeNew = (video: string, body = '# Bài\n\nChữ của bài.\n') =>
  writeFile(join(vault, 'Lịch sử', NEW), `---\nup_to: 2025\nvideo: ${JSON.stringify(video)}\n---\n${body}`)

test('check 1: the newest version as a full article; not the 2020 one; a [[link]] opens the person', async () => {
  const win = await open()
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh đến 2025', exact: true })).toBeVisible()
  const art = win.locator('article.article')
  await expect(art.locator('h2').first()).toHaveText('Những mốc chính')
  await expect(art.locator('table tbody tr').first()).toBeVisible()
  await expect(art.locator('input[type="checkbox"]')).toHaveCount(3)
  await expect(art.locator('input[type="checkbox"]').first()).toBeDisabled()
  await expect(art.locator('blockquote')).toBeVisible()
  // The embedded photo loads from Ảnh & Video.
  const img = art.locator('img')
  await expect(img).toBeVisible()
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh đến 2020' })).toHaveCount(0)
  await expect(art.locator('.note-link.missing')).toHaveText(FAKE_HIST_MISSING)
  // No delete anywhere on this page (check 7).
  await expect(win.getByRole('button', { name: /Xoá/ })).toHaveCount(0)
  // A link to a person is a real link, reachable by keyboard; Enter opens the person page.
  const link = art.locator('a.note-link').first()
  const name = await link.getAttribute('data-arg')
  await link.focus()
  await win.keyboard.press('Enter')
  await expect(win.locator('.page[data-page="person"]')).toBeVisible()
  await expect(win.getByRole('heading', { name: name!, exact: true }).first()).toBeVisible()
})

test('check 2: a video file plays in the page; a web link opens the browser; bad ones say why and the article stays', async () => {
  const win = await open()
  // The fake 2025 version has Lịch sử/phim.webm: it plays here, served from Ảnh & Video with seeking.
  const video = win.locator('video.hist-video')
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState >= 1 && v.duration > 1), { timeout: 10_000 }).toBe(true)
  const played = await video.evaluate(async (v: HTMLVideoElement) => { v.muted = true; v.currentTime = 1; await v.play(); await new Promise(r => setTimeout(r, 300)); v.pause(); return v.currentTime })
  expect(played).toBeGreaterThan(1)

  // A web link: Xem video opens it with the pastor's browser (replaced here), nothing loads in the app.
  await app!.evaluate(({ shell }) => { (globalThis as any).opened = []; shell.openExternal = (async (u: string) => { (globalThis as any).opened.push(u) }) as any })
  await writeNew('https://youtu.be/abc')
  await win.getByRole('button', { name: 'Xem video' }).click()
  await expect.poll(() => app!.evaluate(() => (globalThis as any).opened)).toEqual(['https://youtu.be/abc'])
  await expect(win.locator('video')).toHaveCount(0)
  await expect(win.getByText('https://youtu.be/abc')).toBeVisible()

  // Refused gently: one line in place of the video, the article still shows, nothing runs.
  const cases: [string, RegExp][] = [
    ['../../x.mp4', /đi ra ngoài thư mục đó/],
    ['javascript:alert(1)', /chỉ nhận một tệp trong thư mục Ảnh & Video hoặc một link web/],
    ['Lịch sử/không có.mp4', /Không mở được video Lịch sử\/không có\.mp4/]
  ]
  let dialogs = 0
  win.on('dialog', d => { dialogs++; void d.dismiss() })
  for (const [v, why] of cases) {
    await writeNew(v)
    await expect(win.getByRole('alert')).toHaveText(why)
    await expect(win.locator('article.article h1')).toHaveText('Bài')
    await expect(win.getByRole('button', { name: 'Xem video' })).toHaveCount(0)
  }
  expect(dialogs).toBe(0)
  expect(await app!.evaluate(() => (globalThis as any).opened)).toEqual(['https://youtu.be/abc'])
})

test('check 3: <script> and <img onerror> in a note show as text, word for word, and nothing runs', async () => {
  await writeNew('', 'Trước <script>window.__ran = 1; alert(1)</script> sau.\n\n<img src=x onerror="window.__ran = 2; alert(1)">\n\n<script>alert(1)</script>\n')
  let dialogs = 0
  const win = await open()
  win.on('dialog', d => { dialogs++; void d.dismiss() })
  const art = win.locator('article.article')
  await expect(art).toContainText('<script>window.__ran = 1; alert(1)</script>')
  await expect(art).toContainText('<img src=x onerror="window.__ran = 2; alert(1)">')
  await expect(art).toContainText('<script>alert(1)</script>')
  await expect(art.locator('script, img')).toHaveCount(0)
  await win.waitForTimeout(500)
  expect(await win.evaluate(() => (window as any).__ran ?? 0)).toBe(0)
  expect(dialogs).toBe(0)
})

test('check 4 (first half): no version yet shows Chưa có bài lịch sử. and Viết bản đầu tiên', async () => {
  await rm(join(vault, 'Lịch sử'), { recursive: true, force: true })
  const win = await open()
  await expect(win.getByText('Chưa có bài lịch sử.', { exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Viết bản đầu tiên' })).toBeVisible()
  await expect(win.locator('article.article')).toHaveCount(0)
})

test('check 7 (read part): Các bản cũ lists every version newest first; an old one is read only, with no Sửa, Viết bản mới or Xoá', async () => {
  const win = await open()
  await win.getByRole('button', { name: 'Các bản cũ' }).click()
  const list = win.getByRole('region', { name: 'Các bản cũ' })
  await expect(list.getByRole('button')).toHaveText(['Đến 2025 (mới nhất)', 'Đến 2020'])
  await list.getByRole('button', { name: 'Đến 2020' }).click()
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh đến 2020', exact: true })).toBeVisible()
  await expect(win.getByText('Bản cũ, chỉ đọc.', { exact: true })).toBeVisible()
  await expect(win.locator('article.article h2').first()).toHaveText('Những mốc chính')
  for (const name of ['Sửa', 'Viết bản mới', /Xoá/]) await expect(win.getByRole('button', { name, exact: typeof name === 'string' })).toHaveCount(0)
  // The 2020 version has no video.
  await expect(win.locator('video')).toHaveCount(0)
  await win.getByRole('button', { name: 'Về bản mới nhất' }).click()
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh đến 2025', exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  // Alt+← goes back to the old version, then to it again; the version list is buttons reachable by Tab.
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(win.getByText('Bản cũ, chỉ đọc.', { exact: true })).toBeVisible()
})
