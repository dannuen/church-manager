// Ảnh & Video, the pages (plan 9 Task D; GOAL checks 8, 11, 12). The years, the album covers, the grid, the viewer with
// ◀ ▶, ← →, Esc and a video; an empty folder and a broken photo; and no file in Ảnh & Video changed by opening, Quét lại
// or viewing (SHA-256 of every file before and after; the list and the previews only in the Hub cache).
// Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); every app is closed with app.close()
// (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch, FAKE_PHOTO_BROKEN, FAKE_VIDEO } from '../../scripts/fake-church'
import { withDateTaken } from './exif'
import { sizedJpeg, setPageSize, viewerFit } from './viewer-fit'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, media: string, id: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  media = join(pkg, 'Ảnh & Video')
  id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

// Every file under a folder with its SHA-256 (a folder is listed with '').
async function prints(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const rel of await readdir(dir, { recursive: true })) {
    const buf = await readFile(join(dir, rel)).catch(() => null)
    out[rel] = buf ? createHash('sha256').update(buf).digest('hex') : ''
  }
  return out
}

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  return win
}
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
const today = () => { const d = new Date(); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` }

test('checks 8 and 12: years, covers, the grid, the viewer with ◀ ▶ ← → Esc; Ảnh & Video unchanged, cache only in the Hub', async () => {
  const before = await prints(media)
  const win = await open()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await expect(rail.getByRole('button', { name: 'Ảnh & Video' })).toHaveAttribute('aria-current', 'page')

  // The years, newest first; the newest is shown.
  const years = win.getByRole('group', { name: 'Năm' })
  await expect(years.getByRole('button', { name: '2024' })).toBeVisible()
  const names = await years.getByRole('button').allTextContents()
  expect(names).toEqual([...names].sort().reverse())
  await expect(years.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true')

  // 2025: the Giáng Sinh 2025 cover with its first photo, its name and its count.
  await years.getByRole('button', { name: '2025' }).click()
  await expect(years.getByRole('button', { name: '2025' })).toHaveAttribute('aria-pressed', 'true')
  const cover = win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' })
  await expect(cover).toContainText('Giáng Sinh 2025')
  await expect(cover).toContainText('2 ảnh')
  await loaded(cover.locator('img'))

  // The album: its grid, oldest first; the rail still marks Ảnh & Video.
  await cover.click()
  await expect(win.getByRole('heading', { name: 'Giáng Sinh 2025' })).toBeVisible()
  await expect(rail.getByRole('button', { name: 'Ảnh & Video' })).toHaveAttribute('aria-current', 'page')
  const grid = win.getByRole('list', { name: 'Giáng Sinh 2025' })
  await expect(grid.getByRole('button')).toHaveCount(2)
  expect(await grid.getByRole('button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')))).toEqual(['Lễ Giáng Sinh tối 24.jpg', 'Ca đoàn thiếu nhi.jpg'])
  for (const img of await grid.locator('img').all()) await loaded(img)

  // The viewer: Enter on a tile opens it; the name and date; ◀ ▶ off at the ends; ← → and the buttons; Esc closes it.
  await grid.getByRole('button', { name: 'Lễ Giáng Sinh tối 24.jpg' }).focus()
  await win.keyboard.press('Enter')
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer).toBeVisible()
  await expect(viewer).toContainText('Lễ Giáng Sinh tối 24.jpg')
  await expect(viewer).toContainText('24/12/2025 19:30')
  await loaded(viewer.locator('img'))
  const prev = viewer.getByRole('button', { name: 'Ảnh trước' }), next = viewer.getByRole('button', { name: 'Ảnh sau' })
  await expect(prev).toBeDisabled()
  await win.keyboard.press('ArrowRight')
  await expect(viewer).toContainText('Ca đoàn thiếu nhi.jpg')
  await expect(viewer).toContainText('24/12/2025 20:15')
  await expect(next).toBeDisabled()
  await win.keyboard.press('ArrowRight') // at the end: stays
  await expect(viewer).toContainText('Ca đoàn thiếu nhi.jpg')
  await win.keyboard.press('ArrowLeft')
  await expect(viewer).toContainText('Lễ Giáng Sinh tối 24.jpg')
  await next.click()
  await expect(viewer).toContainText('Ca đoàn thiếu nhi.jpg')
  // The image kept whole inside the window (every shape: the test 'checks 8 and 17: … whole inside the window').
  expect(await viewerFit(win)).toEqual([])
  await win.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  // The focus is on the tile of the photo shown last.
  await expect(grid.getByRole('button', { name: 'Ca đoàn thiếu nhi.jpg' })).toBeFocused()
  // Đóng closes it too.
  await grid.getByRole('button', { name: 'Ca đoàn thiếu nhi.jpg' }).click()
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await expect(viewer).toHaveCount(0)

  // Các album goes back to that year; Quét lại runs and the covers come back.
  await win.getByRole('button', { name: 'Các album' }).click()
  await expect(years.getByRole('button', { name: '2025' })).toHaveAttribute('aria-pressed', 'true')
  await win.getByRole('button', { name: 'Quét lại' }).click()
  await expect(win.getByRole('button', { name: 'Quét lại' })).toBeEnabled()
  await expect(win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' })).toBeVisible()

  // A video plays in the viewer (the album of today holds the loose video and the broken photo).
  const y = String(new Date().getFullYear())
  await years.getByRole('button', { name: y }).click()
  await win.getByRole('button', { name: new RegExp(`^${today().replace(/\//g, '\\/')}, \\d+ ảnh$`) }).click()
  const day = win.getByRole('list', { name: today() })
  await day.getByRole('button', { name: FAKE_VIDEO }).click()
  const video = viewer.locator('video')
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState >= 1 && !v.error && v.duration > 0)).toBe(true)
  await win.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  // Check 12: nothing in Ảnh & Video changed; the list and the previews are in <Hub>/cache/<id> only.
  await app!.close(); app = null
  expect(await prints(media)).toEqual(before)
  const cache = join(hub, 'cache', id)
  expect((await readdir(cache)).sort()).toEqual(['photos.json', 'thumbs'])
  const thumbs = await readdir(join(cache, 'thumbs'))
  expect(thumbs.length).toBeGreaterThan(2)
  expect(thumbs.every(n => /^[0-9a-f]{40}\.png$/.test(n))).toBe(true)
})

test('check 11: a broken photo shows Không mở được in its box, the others show; the viewer says so and ◀ ▶ still work', async () => {
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: String(new Date().getFullYear()) }).click()
  await win.getByRole('button', { name: new RegExp(`^${today().replace(/\//g, '\\/')}, \\d+ ảnh$`) }).click()
  const day = win.getByRole('list', { name: today() })
  const broken = day.getByRole('button', { name: FAKE_PHOTO_BROKEN })
  await expect(broken).toContainText('Không mở được')
  // A screen reader hears it too (T-391 finding 2): the label is the name and the same words.
  await expect(broken).toHaveAccessibleName(`${FAKE_PHOTO_BROKEN}, Không mở được`)
  await expect(day.getByRole('button', { name: FAKE_VIDEO })).toHaveAccessibleName(FAKE_VIDEO)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  await expect(day.getByRole('checkbox', { name: FAKE_PHOTO_BROKEN })).toHaveAccessibleName(`${FAKE_PHOTO_BROKEN}, Không mở được`)
  await win.getByRole('button', { name: 'Xong', exact: true }).click()
  // The video has a play sign, not Không mở được.
  await expect(day.getByRole('button', { name: FAKE_VIDEO }).locator('.photo-play')).toHaveCount(1)
  await expect(day.getByRole('button', { name: FAKE_VIDEO })).not.toContainText('Không mở được')
  // Another album's photos are fine.
  await win.getByRole('button', { name: 'Các album' }).click()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2025' }).click()
  await win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' }).click()
  for (const img of await win.getByRole('list', { name: 'Giáng Sinh 2025' }).locator('img').all()) await loaded(img)
  // In the viewer: Không mở được, and the arrows go on.
  await win.getByRole('button', { name: 'Các album' }).click()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: String(new Date().getFullYear()) }).click()
  await win.getByRole('button', { name: new RegExp(`^${today().replace(/\//g, '\\/')}, \\d+ ảnh$`) }).click()
  await win.getByRole('button', { name: FAKE_PHOTO_BROKEN }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.getByText('Không mở được')).toBeVisible()
  const i = await day.getByRole('button').evaluateAll((bs, n) => bs.findIndex(b => b.getAttribute('aria-label')!.startsWith(n)), FAKE_PHOTO_BROKEN)
  await win.keyboard.press(i === 0 ? 'ArrowRight' : 'ArrowLeft')
  await expect(viewer).not.toContainText(FAKE_PHOTO_BROKEN)
  await win.keyboard.press('Escape')
})

test('check 11: an empty Ảnh & Video says what to do; Quét lại then finds a new photo', async () => {
  await rm(media, { recursive: true, force: true }); await mkdir(media)
  const win = await open()
  await expect(win.getByText('Chưa có ảnh nào. Bỏ ảnh vào thư mục Ảnh & Video, rồi bấm Quét lại.')).toBeVisible()
  const again = win.getByRole('button', { name: 'Quét lại' })
  await expect(again).toHaveCount(1)
  await expect(again).toBeEnabled()
  // The pastor drops a photo in, then presses Quét lại.
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  await mkdir(join(media, 'Tĩnh tâm'))
  await writeFile(join(media, 'Tĩnh tâm', 'sáng.jpg'), withDateTaken(jpeg, '2025:05:10 08:00:00'))
  await again.click()
  await expect(win.getByRole('button', { name: 'Tĩnh tâm, 1 ảnh' })).toBeVisible()
  await expect(win.getByText(/Chưa có ảnh nào/)).toHaveCount(0)
})

// An album of photo, video, photo, photo (review T-371): every photo shows, whichever way the arrows came to it.
async function mixedAlbum(): Promise<Page> {
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  await rm(media, { recursive: true, force: true }); await mkdir(join(media, 'Trộn'), { recursive: true })
  await writeFile(join(media, 'Trộn', '1 a.jpg'), withDateTaken(jpeg, '2022:05:01 10:00:00'))
  await writeFile(join(media, 'Trộn', '2 phim.webm'), await readFile(join('tests', 'fixtures', 'media', 'phim.webm')))
  // No usable date taken (2099): the file date, as the video has, so the name sets the order.
  await writeFile(join(media, 'Trộn', '3 b.jpg'), withDateTaken(jpeg, '2099:01:01 10:00:00'))
  await writeFile(join(media, 'Trộn', '4 c.jpg'), withDateTaken(jpeg, '2099:01:01 10:00:00'))
  const win = await open()
  await win.getByRole('button', { name: 'Trộn, 4 ảnh' }).click()
  const grid = win.getByRole('list', { name: 'Trộn' })
  expect(await grid.getByRole('button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')))).toEqual(['1 a.jpg', '2 phim.webm', '3 b.jpg', '4 c.jpg'])
  return win
}

test('check 8: in an album of photos and a video, ← → both ways show every photo and play the video', async () => {
  const win = await mixedAlbum()
  await win.getByRole('list', { name: 'Trộn' }).getByRole('button', { name: '1 a.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  const shows = async (name: string) => {
    await expect(viewer.locator('.viewer-name')).toHaveText(name)
    if (name.endsWith('.webm')) await expect.poll(() => viewer.locator('video').evaluate((v: HTMLVideoElement) => v.readyState >= 1 && !v.error)).toBe(true)
    else await loaded(viewer.locator('img'))
    await win.waitForTimeout(300) // a late error from the element left behind would land here
    await expect(viewer.getByText('Không mở được')).toHaveCount(0)
  }
  await shows('1 a.jpg')
  for (const name of ['2 phim.webm', '3 b.jpg', '4 c.jpg']) { await win.keyboard.press('ArrowRight'); await shows(name) }
  for (const name of ['3 b.jpg', '2 phim.webm', '1 a.jpg']) { await win.keyboard.press('ArrowLeft'); await shows(name) }
  await win.keyboard.press('Escape')
})

test('check 8: a new list while a video is shown does not make the video again or send it back to the start', async () => {
  const win = await mixedAlbum()
  await win.getByRole('list', { name: 'Trộn' }).getByRole('button', { name: '2 phim.webm' }).click()
  const video = win.getByRole('dialog', { name: 'Xem ảnh' }).locator('video')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState >= 1 && v.duration > 1)).toBe(true)
  // Stopped at 1.5 s and marked; a check scan then sends a new list.
  await video.evaluate(async (v: HTMLVideoElement) => { v.pause(); v.currentTime = 1.5; (v as any).mark = 'same'; await new Promise(r => v.addEventListener('seeked', r, { once: true })) })
  await win.evaluate(() => new Promise<void>(res => { const stop = window.church.onPhotos(e => { if (e.kind === 'list') { stop(); setTimeout(res, 300) } }); void window.church.rescanPhotos() }))
  expect(await video.evaluate((v: HTMLVideoElement) => ({ mark: (v as any).mark, t: v.currentTime }))).toEqual({ mark: 'same', t: 1.5 })
})

test('check 11: a scan that fails says so; with no list yet, only that a scan failed; the sentence stays when the page is opened again', async () => {
  const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' })
  const LAST = 'Không quét được thư mục Ảnh & Video lúc này. Danh sách ảnh đang hiện là lần quét trước. Hãy xem thư mục còn đó không, rồi bấm Quét lại.'
  const FIRST = 'Không quét được thư mục Ảnh & Video lúc này. Hãy xem thư mục còn đó không, rồi bấm Quét lại.'
  // A list on screen, then the folder is gone and Quét lại fails: the sentence above the last list.
  const win = await open()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Quét lại' })).toBeEnabled()
  await rm(media, { recursive: true, force: true })
  await win.getByRole('button', { name: 'Quét lại' }).click()
  await expect(win.getByRole('alert')).toHaveText(LAST)
  await expect(win.locator('.photo-cover').first()).toBeVisible()
  await expect(win.locator('.photos-status')).not.toContainText('Đang quét')
  // Away and back: still said.
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await rail(win).getByRole('button', { name: 'Ảnh & Video' }).click()
  await expect(win.getByRole('alert')).toHaveText(LAST)
  await app!.close(); app = null

  // A new start with no list cached and the folder still gone: only that the scan failed, no count, Quét lại there.
  await rm(join(hub, 'cache'), { recursive: true, force: true })
  const win2 = await open()
  await expect(win2.getByRole('alert')).toHaveText(FIRST)
  await expect(win2.locator('.photos-status')).toHaveText('')
  await expect(win2.getByRole('button', { name: 'Quét lại' })).toBeEnabled()
  await rail(win2).getByRole('button', { name: 'Người' }).click()
  await rail(win2).getByRole('button', { name: 'Ảnh & Video' }).click()
  await expect(win2.getByRole('alert')).toHaveText(FIRST)
})

test('check 11: a media folder that is not allowed (inside Vault) is the page\'s only sentence', async () => {
  const file = join(media, '..', 'Vault', '_app', 'church.json')
  await writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, 'utf8')), media: 'Ảnh' }, null, 2) + '\n')
  const win = await open()
  await expect(win.getByRole('alert')).toContainText('Thư mục ảnh của Hội Thánh này')
  await expect(win.getByRole('alert')).toHaveCount(1)
  await expect(win.getByRole('button', { name: 'Quét lại' })).toHaveCount(0)
  await expect(win.getByRole('group', { name: 'Năm' })).toHaveCount(0)
  await expect(win.getByText('Đang quét ảnh', { exact: false })).toHaveCount(0)
})

// Review T-372: the viewer keeps every shape of photo, and a video, whole inside the window; nothing scrolls; a small
// photo is never blown up; the name (two lines when long), the count and the arrows stay inside too.
const SHAPES: [string, number, number][] = [
  ['1 ngang.jpg', 3000, 2000], ['2 dọc.jpg', 1200, 2400], ['3 vuông.jpg', 2000, 2000], ['4 nhỏ.jpg', 60, 40],
  ['5 toàn cảnh.jpg', 6000, 1000], ['6 rất cao.jpg', 600, 4000],
  ['7 Buổi nhóm cầu nguyện đặc biệt cho các gia đình trong Hội Thánh, cho công tác truyền giáo vùng cao và cho các em thiếu nhi trong kỳ nghỉ hè năm nay.jpg', 3000, 2000]
]
async function shapesAlbum(): Promise<Page> {
  await rm(media, { recursive: true, force: true }); await mkdir(join(media, 'Cỡ'), { recursive: true })
  const win = await open()
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  // No usable date taken (2099): the file date, so the name sets the order; the video comes last.
  for (const [name, w, h] of SHAPES) await writeFile(join(media, 'Cỡ', name), withDateTaken(await sizedJpeg(app!, jpeg, w, h), '2099:01:01 10:00:00'))
  await writeFile(join(media, 'Cỡ', '8 phim.webm'), await readFile(join('tests', 'fixtures', 'media', 'phim.webm')))
  await win.getByRole('button', { name: 'Quét lại' }).click()
  await win.getByRole('button', { name: `Cỡ, ${SHAPES.length + 1} ảnh` }).click()
  return win
}

test('checks 8 and 17: every photo shape and a video sit whole inside the window at 1280x800 and 1920x1080, never blown up', async () => {
  test.setTimeout(120_000)
  const win = await shapesAlbum()
  const grid = win.getByRole('list', { name: 'Cỡ' })
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  const problems: string[] = []
  for (const [w, h] of [[1280, 800], [1920, 1080]] as const) {
    await setPageSize(app!, win, w, h)
    await grid.getByRole('button', { name: SHAPES[0]![0] }).click()
    for (let k = 0; k <= SHAPES.length; k++) {
      if (k) await win.keyboard.press('ArrowRight')
      await expect(viewer.locator('.viewer-date')).toContainText(`${k + 1} / ${SHAPES.length + 1}`)
      for (const p of await viewerFit(win)) problems.push(`${k + 1}: ${p}`)
      if (k === 3) // the tiny photo: its own 60x40, not bigger
        expect(await viewer.locator('img').evaluate(i => [Math.round(i.getBoundingClientRect().width), Math.round(i.getBoundingClientRect().height)])).toEqual([60, 40])
      if (k === 6) { // the long name takes two lines, and the photo still fits under it
        const lines = await viewer.locator('.viewer-name').evaluate(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))
        if (w === 1280) expect(lines).toBeGreaterThanOrEqual(2)
      }
    }
    await win.keyboard.press('Escape')
    await expect(viewer).toHaveCount(0)
  }
  expect(problems, problems.join('\n')).toEqual([])
})

test('check 8: Tab in the viewer goes only through its buttons, never onto the viewer box itself', async () => {
  const win = await shapesAlbum()
  await win.getByRole('list', { name: 'Cỡ' }).getByRole('button', { name: SHAPES[1]![0] }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.getByRole('button', { name: 'Đóng' })).toBeFocused()
  const seen: string[] = []
  for (let k = 0; k < 6; k++) {
    await win.keyboard.press('Tab')
    seen.push(await win.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a?.tagName === 'BUTTON' ? a.getAttribute('aria-label') ?? a.textContent!.trim() : `${a?.tagName}.${a?.className}` }))
  }
  expect(seen, seen.join(', ')).toEqual(['Ảnh trước', 'Ảnh sau', 'Xoá', 'Đóng', 'Ảnh trước', 'Ảnh sau']) // Xoá: T-357
})

test('check 11: covers that said Không mở được while the folder was gone show again after Quét lại with the folder back', async () => {
  const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' })
  const win = await open()
  const year = () => win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2025' })
  const cover = win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' })
  await year().click()
  await loaded(cover.locator('img'))
  // The folder goes away; a new visit to the page asks for the previews again and gets none.
  await rename(media, `${media} đi vắng`)
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await rail(win).getByRole('button', { name: 'Ảnh & Video' }).click()
  await year().click()
  await expect(cover).toContainText('Không mở được')
  // Back again, and Quét lại: the preview comes back without leaving the page.
  await rename(`${media} đi vắng`, media)
  await win.getByRole('button', { name: 'Quét lại' }).click()
  await loaded(cover.locator('img'))
  await expect(cover).not.toContainText('Không mở được')
})

// How many of the pixels in a 3-pixel column band at x (CSS px from the window's left), down the middle of the box, are
// the focus colour. Read from the window itself (Electron's capturePage), so what is clipped or covered does not count. An
// off-screen window can hand back the last frame for a moment, so callers poll.
async function ringPixels(win: Page, x: number, box: { y: number; height: number }): Promise<number> {
  const focus = await win.evaluate(() => {
    const s = document.createElement('i'); s.style.color = 'var(--focus)'; document.body.append(s)
    const c = getComputedStyle(s).color.match(/\d+/g)!.map(Number); s.remove(); return c
  })
  return app!.evaluate(async ({ BrowserWindow }, [x, y, h, focus]) => {
    const img = await BrowserWindow.getAllWindows()[0]!.webContents.capturePage({ x: Math.round(x) - 1, y: Math.round(y), width: 3, height: Math.round(h) })
    const bmp = img.toBitmap(), { width, height } = img.getSize(); let n = 0
    for (let r = Math.round(height * 0.3); r < Math.round(height * 0.7); r++) for (let c = 0; c < width; c++) {
      const i = (r * width + c) * 4 // BGRA
      if (Math.abs(bmp[i + 2]! - focus[0]!) < 24 && Math.abs(bmp[i + 1]! - focus[1]!) < 24 && Math.abs(bmp[i]! - focus[2]!) < 24) n++
    }
    return n
  }, [x, box.y, box.height, focus] as const)
}
// Focus by keys (Shift+Tab, Tab) so :focus-visible shows as it does for a person on the keyboard.
async function keyFocus(win: Page, el: ReturnType<Page['locator']>): Promise<void> {
  await el.focus(); await win.keyboard.press('Shift+Tab'); await win.keyboard.press('Tab')
  await expect(el).toBeFocused()
}

test('check 11: the keyboard focus ring on an album cover and on a photo tile (plain and in Chọn) is drawn and seen', async () => {
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2025' }).click()
  const cover = win.getByRole('button', { name: 'Giáng Sinh 2025, 2 ảnh' })
  await loaded(cover.locator('img'))
  await keyFocus(win, cover)
  const cb = (await cover.boundingBox())!
  await expect.poll(() => ringPixels(win, cb.x - 4, cb), { message: 'ring left of the cover' }).toBeGreaterThan(0)

  await cover.click()
  const grid = win.getByRole('list', { name: 'Giáng Sinh 2025' })
  for (const img of await grid.locator('img').all()) await loaded(img)
  // The tile's li has content-visibility: auto, which clips anything outside it (T-391 finding 1): the ring is inside.
  const tile = grid.getByRole('button').first()
  await keyFocus(win, tile)
  const tb = (await tile.boundingBox())!
  await expect.poll(() => ringPixels(win, tb.x + 3.5, tb), { message: 'ring just inside the tile\'s left edge' }).toBeGreaterThan(0)
  await win.mouse.move(0, 0); await win.keyboard.press('Tab')
  await expect.poll(() => ringPixels(win, tb.x + 3.5, tb), { message: 'no ring once focus moved on' }).toBe(0)

  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const box = grid.getByRole('checkbox').first()
  await keyFocus(win, box)
  await expect.poll(() => ringPixels(win, tb.x + 3.5, tb), { message: 'ring on the tile whose checkbox has focus' }).toBeGreaterThan(0)
})
