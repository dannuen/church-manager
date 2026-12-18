// Xoá ảnh (plan 9 Task E; GOAL checks 13 and 14; decisions 15 and 17): one photo from the viewer, and many from Chọn with
// one question. shell.trashItem is replaced in main by a move into the test's temp folder, so the pastor's Recycle Bin is
// never touched (as plan 8). Also the board notes of T-357: the viewer follows the photo it shows (not a place in the
// list), the next item after a delete shows right in a mixed album, and a delete in a 10,000-photo album does not freeze
// the window. Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); every app is closed with
// app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { withDateTaken } from './exif'
import { expectFast } from '../timing'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, media: string, bin: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData'); bin = join(root, 'bin')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(bin)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault'); media = join(pkg, 'Ảnh & Video')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true, maxRetries: 5 })
})

const JPEG = () => readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const files = async (dir: string) => (await readdir(dir)).map(n => n.normalize('NFC')).sort()

// The app with its Recycle Bin replaced: a move into `bin`; a file whose name is `refuse` throws, as a file held open does.
// `slow`: each move waits that many ms first, as the real Recycle Bin takes about 2 s (T-379 minor 3).
async function open(refuse = '', slow = 0): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  await app.evaluate(({ shell }, [bin, refuse, slow]) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    shell.trashItem = (async (p: string) => {
      if (slow) await new Promise(r => setTimeout(r, Number(slow)))
      if (refuse && path.basename(p).normalize('NFC') === refuse) throw new Error('EBUSY: the file is open in another program')
      fs.renameSync(p, path.join(bin, `${Date.now()}-${Math.random()} ${path.basename(p)}`))
    }) as any
  }, [bin, refuse, String(slow)])
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  return win
}
const albumOf = async (win: Page, title: string, n: number) => {
  const year = /\d{4}/.exec(title)?.[0]
  if (year) await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: year }).click()
  await win.getByRole('button', { name: `${title}, ${n} ảnh` }).click()
  return win.getByRole('list', { name: title })
}
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)

// Photo, video, photo (board note 2 of T-357): each deletion shows the next item right, photo or video, and the previous
// when the deleted one was last.
async function mixed(names: string[]) {
  const jpeg = await JPEG()
  await mkdir(join(media, 'Trộn 2022'), { recursive: true })
  for (const [i, n] of names.entries())
    // The first photo sets the year; the rest have no usable date (2099), so they take their file date, as the video does,
    // and their names set the order (as photos.spec.ts).
    await writeFile(join(media, 'Trộn 2022', n), n.endsWith('.webm') ? await readFile(join('tests', 'fixtures', 'media', 'phim.webm')) : withDateTaken(jpeg, i ? '2099:01:01 10:00:00' : '2022:05:01 10:00:00'))
}

test('check 13: Xoá in the viewer asks with the name; Huỷ keeps it; Xoá sends it to the Recycle Bin, one log line, the next photo shows', async () => {
  await mixed(['1 a.jpg', '2 phim.webm', '3 b.jpg'])
  const win = await open()
  const grid = await albumOf(win, 'Trộn 2022', 3)
  await grid.getByRole('button', { name: '1 a.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.locator('.viewer-name')).toHaveText('1 a.jpg')

  // Huỷ: nothing happens, the photo is still there and shown.
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('heading')).toHaveText('Xoá ảnh?')
  await expect(ask).toContainText('Tệp 1 a.jpg sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần.')
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await win.keyboard.press('ArrowRight') // the arrows belong to the question while it is open, not to the viewer
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(viewer).toBeVisible()
  await expect(viewer.locator('.viewer-name')).toHaveText('1 a.jpg')
  expect(await files(join(media, 'Trộn 2022'))).toEqual(['1 a.jpg', '2 phim.webm', '3 b.jpg'])

  // Xoá: to the bin, one line, and the video after it plays (not Không mở được).
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('2 phim.webm')
  await expect(viewer.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible()
  await expect.poll(() => viewer.locator('video').evaluate((v: HTMLVideoElement) => v.readyState >= 1 && !v.error)).toBe(true)
  await expect(viewer.locator('.viewer-date')).toContainText('1 / 2')
  expect(await files(join(media, 'Trộn 2022'))).toEqual(['2 phim.webm', '3 b.jpg'])
  expect((await readdir(bin)).some(n => n.normalize('NFC').endsWith(' 1 a.jpg'))).toBe(true)
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Trộn 2022/1 a.jpg'])

  // The video: the photo after it shows.
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('3 b.jpg')
  await loaded(viewer.locator('img'))
  await win.waitForTimeout(300) // a late error from the element left behind would land here
  await expect(viewer.getByText('Không mở được')).toHaveCount(0)

  // The last photo of the album: the viewer closes and the page goes to the album list.
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer).toHaveCount(0)
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByRole('button', { name: /^Trộn 2022,/ })).toHaveCount(0)
  expect(await files(join(media, 'Trộn 2022'))).toEqual([])
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Trộn 2022/1 a.jpg', '· Xoá ảnh: Trộn 2022/2 phim.webm', '· Xoá ảnh: Trộn 2022/3 b.jpg'])
})

test('check 13: deleting the last item shows the one before it (photo, then video)', async () => {
  await mixed(['1 a.jpg', '2 phim.webm', '3 b.jpg'])
  const win = await open()
  const grid = await albumOf(win, 'Trộn 2022', 3)
  await grid.getByRole('button', { name: '3 b.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' }), ask = win.getByRole('alertdialog')
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('2 phim.webm')
  await expect.poll(() => viewer.locator('video').evaluate((v: HTMLVideoElement) => v.readyState >= 1 && !v.error)).toBe(true)
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('1 a.jpg')
  await loaded(viewer.locator('img'))
  await expect(viewer.getByText('Không mở được')).toHaveCount(0)
  await expect(viewer.getByRole('button', { name: 'Ảnh sau' })).toBeDisabled()
})

test('board note 3: a photo added earlier in the album while the viewer is open changes neither the photo shown nor the one deleted', async () => {
  const jpeg = await JPEG()
  await mkdir(join(media, 'Tĩnh tâm 2023'), { recursive: true })
  await writeFile(join(media, 'Tĩnh tâm 2023', 'b.jpg'), withDateTaken(jpeg, '2023:06:02 10:00:00'))
  await writeFile(join(media, 'Tĩnh tâm 2023', 'c.jpg'), withDateTaken(jpeg, '2023:06:03 10:00:00'))
  const win = await open()
  const grid = await albumOf(win, 'Tĩnh tâm 2023', 2)
  await grid.getByRole('button', { name: 'b.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.locator('.viewer-name')).toHaveText('b.jpg')
  await expect(viewer.locator('.viewer-date')).toContainText('1 / 2')
  // An older photo arrives (a check scan finds it): it goes before b.jpg in the album.
  await writeFile(join(media, 'Tĩnh tâm 2023', 'a.jpg'), withDateTaken(jpeg, '2023:06:01 10:00:00'))
  await win.evaluate(() => new Promise<void>(res => { const stop = window.church.onPhotos(e => { if (e.kind === 'list') { stop(); setTimeout(res, 200) } }); void window.church.rescanPhotos() }))
  await expect(viewer.locator('.viewer-date')).toContainText('2 / 3')
  await expect(viewer.locator('.viewer-name')).toHaveText('b.jpg')
  await expect(viewer.locator('img')).toHaveAttribute('alt', 'b.jpg')
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await expect(win.getByRole('alertdialog')).toContainText('Tệp b.jpg sẽ')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('c.jpg')
  expect(await files(join(media, 'Tĩnh tâm 2023'))).toEqual(['a.jpg', 'c.jpg'])
})

test('check 14: Chọn, the count, Chọn tất cả, one question for many; a file held open is named, the rest go; no album delete', async () => {
  const jpeg = await JPEG()
  const dir = join(media, 'Thánh ca 2024')
  await mkdir(dir, { recursive: true })
  const names = ['a 1.jpg', 'b 2.jpg', 'c 3.jpg', 'd 4.jpg', 'Ảnh đang mở.jpg']
  for (const [i, n] of names.entries()) await writeFile(join(dir, n), withDateTaken(jpeg, `2024:03:0${i + 1} 10:00:00`))
  const win = await open('Ảnh đang mở.jpg')
  const grid = await albumOf(win, 'Thánh ca 2024', 5)
  // No way to delete the album or a folder: no such button, before or in choose mode.
  await expect(win.getByRole('button', { name: /xoá album|xoá thư mục/i })).toHaveCount(0)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  await expect(bar.getByRole('button', { name: 'Xoá 0 ảnh' })).toBeDisabled()
  // Three ticks, by mouse and by keyboard.
  await grid.getByRole('checkbox', { name: 'a 1.jpg' }).check()
  await grid.getByRole('checkbox', { name: 'b 2.jpg' }).check()
  await grid.getByRole('checkbox', { name: 'c 3.jpg' }).focus()
  await win.keyboard.press('Space')
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 3 ảnh')
  await expect(bar.getByRole('button', { name: 'Xoá 3 ảnh' })).toBeEnabled()
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 5 ảnh')
  await bar.getByRole('button', { name: 'Bỏ chọn tất cả' }).click()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await expect(win.getByRole('button', { name: /xoá album|xoá thư mục/i })).toHaveCount(0)

  // One question; Huỷ changes nothing.
  await bar.getByRole('button', { name: 'Xoá 5 ảnh' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('heading')).toHaveText('Xoá 5 ảnh?')
  await expect(ask).toContainText('5 tệp sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần.')
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  expect(await files(dir)).toHaveLength(5)
  await bar.getByRole('button', { name: 'Xoá 5 ảnh' }).click()
  await ask.getByRole('button', { name: 'Xoá 5 ảnh' }).click()
  await expect(ask).toHaveCount(0)

  // Four went, each with its line; the one held open is named, stays, and stays chosen.
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 4 ảnh.' })).toBeVisible()
  await expect(win.getByRole('alert')).toHaveText('Không chuyển được 1 tệp vào Thùng rác nên tệp đó vẫn còn nguyên: Ảnh đang mở.jpg. Hãy đóng chương trình đang mở tệp đó rồi thử lại. Các ảnh khác đã được xoá.')
  expect(await files(dir)).toEqual(['Ảnh đang mở.jpg'])
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(names.slice(0, 4).map(n => `· Xoá ảnh: Thánh ca 2024/${n}`))
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 1 ảnh')
  await expect(grid.getByRole('checkbox', { name: 'Ảnh đang mở.jpg' })).toBeChecked()
  await expect(bar.getByRole('button').first()).toBeFocused()

  // Xong (or Escape) leaves choose mode: the tiles open the viewer again.
  await win.keyboard.press('Escape')
  await expect(bar).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Chọn', exact: true })).toBeFocused()
  await expect(grid.getByRole('button', { name: 'Ảnh đang mở.jpg' })).toBeVisible()
})

test('T-397: Chọn tất cả and Xoá empty the album: the album list it goes back to still says Đã xoá N ảnh.', async () => {
  const jpeg = await JPEG()
  const dir = join(media, 'Tĩnh tâm 2021')
  await mkdir(dir, { recursive: true })
  for (const n of [1, 2, 3]) await writeFile(join(dir, `t ${n}.jpg`), withDateTaken(jpeg, `2021:06:0${n} 10:00:00`))
  const win = await open()
  await albumOf(win, 'Tĩnh tâm 2021', 3)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await bar.getByRole('button', { name: 'Xoá 3 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 3 ảnh' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible() // the album list
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 3 ảnh.' })).toBeVisible()
  expect(await files(dir)).toEqual([])
  // Said once: gone after the page is left and opened again.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá' })).toHaveCount(0)
})

test('check 14: two chosen files with the same name in one album are named with their folder when they stay', async () => {
  const jpeg = await JPEG()
  const dir = join(media, 'Lễ 2021')
  await mkdir(join(dir, 'Sáng'), { recursive: true }); await mkdir(join(dir, 'Chiều'), { recursive: true })
  await writeFile(join(dir, 'Sáng', 'ảnh.jpg'), withDateTaken(jpeg, '2021:04:04 08:00:00'))
  await writeFile(join(dir, 'Chiều', 'ảnh.jpg'), withDateTaken(jpeg, '2021:04:04 16:00:00'))
  const win = await open('ảnh.jpg')
  await albumOf(win, 'Lễ 2021', 2)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await bar.getByRole('button', { name: 'Xoá 2 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 2 ảnh' }).click()
  await expect(win.getByRole('alert')).toContainText('Không chuyển được 2 tệp vào Thùng rác nên các tệp đó vẫn còn nguyên: Lễ 2021/Sáng/ảnh.jpg, Lễ 2021/Chiều/ảnh.jpg.')
  await expect(win.getByRole('alert')).not.toContainText('Các ảnh khác')
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá' })).toHaveCount(0)
  await expect(win.locator('.album').getByRole('status').filter({ hasText: 'Đã chọn 2 ảnh' })).toBeVisible()
})

test('T-380: Chọn tất cả in an album with a twin name (NFC and NFD): the twin is named and kept, the rest go', async () => {
  const jpeg = await JPEG()
  const dir = join(media, 'Đôi 2019')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'Ảnh.jpg'), withDateTaken(jpeg, '2019:05:01 10:00:00'))
  await writeFile(join(dir, 'Ảnh.jpg'.normalize('NFD')), withDateTaken(jpeg, '2019:05:02 10:00:00'))
  await writeFile(join(dir, 'b.jpg'), withDateTaken(jpeg, '2019:05:03 10:00:00'))
  const win = await open()
  await albumOf(win, 'Đôi 2019', 3)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await bar.getByRole('button', { name: 'Xoá 3 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 3 ảnh' }).click()
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible()
  await expect(win.getByRole('alert')).toHaveText('Ứng dụng không xoá Đôi 2019/Ảnh.jpg vì trong thư mục có hai tệp cùng tên này, nên không biết bạn muốn xoá tệp nào. Không tệp nào trong hai tệp đó bị đụng tới. Hãy đổi tên một trong hai tệp trong File Explorer, rồi bấm Quét lại. Các ảnh khác đã được xoá.')
  await expect(win.getByRole('alert')).not.toContainText('lưu')
  expect(await files(dir)).toEqual(['Ảnh.jpg', 'Ảnh.jpg'])
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Đôi 2019/b.jpg'])
})

const four = async (title: string) => {
  const jpeg = await JPEG(), dir = join(media, title)
  await mkdir(dir, { recursive: true })
  for (const i of [1, 2, 3, 4]) await writeFile(join(dir, `p${i}.jpg`), withDateTaken(jpeg, `2024:07:0${i} 10:00:00`))
  return dir
}
const focusedName = (win: Page) => win.evaluate(() => { const a = document.activeElement as HTMLElement; return a === document.body ? 'BODY' : (a.getAttribute('aria-label') || a.textContent || a.tagName).trim() })
const inViewer = (win: Page) => win.evaluate(() => !!document.activeElement?.closest('dialog.viewer'))

test('T-379 finding 1: after the delete question closes the keyboard stays in the viewer (Huỷ on Xoá, Xoá on Đóng); ← → Tab Esc still work', async () => {
  await four('Phím 2024')
  const win = await open()
  const grid = await albumOf(win, 'Phím 2024', 4)
  await grid.getByRole('button', { name: 'p1.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' }), ask = win.getByRole('alertdialog')
  await expect(viewer.getByRole('button', { name: 'Đóng' })).toBeFocused()

  // Huỷ: the focus back on Xoá; → moves on.
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0)
  await expect(viewer.getByRole('button', { name: 'Xoá', exact: true })).toBeFocused()
  await win.keyboard.press('ArrowRight')
  await expect(viewer.locator('.viewer-name')).toHaveText('p2.jpg')

  // Xoá: the focus on Đóng, never BODY; → and ← move; Tab goes Ảnh trước, Ảnh sau, Xoá, Đóng.
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('p3.jpg')
  await expect(viewer.getByRole('button', { name: 'Đóng' })).toBeFocused()
  expect(await focusedName(win)).not.toBe('BODY')
  await win.keyboard.press('ArrowRight')
  await expect(viewer.locator('.viewer-name')).toHaveText('p4.jpg')
  await win.keyboard.press('ArrowLeft')
  await expect(viewer.locator('.viewer-name')).toHaveText('p3.jpg')
  const order: string[] = []
  for (let k = 0; k < 4; k++) { await win.keyboard.press('Tab'); expect(await inViewer(win)).toBe(true); order.push(await focusedName(win)) }
  expect(order).toEqual(['Ảnh trước', 'Ảnh sau', 'Xoá', 'Đóng'])
  await win.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
})

test('T-379 minor 3: while the Recycle Bin works the viewer says Đang chuyển p1.jpg vào Thùng rác… and Xoá waits', async () => {
  await four('Chậm 2024')
  const win = await open('', 1500)
  const grid = await albumOf(win, 'Chậm 2024', 4)
  await grid.getByRole('button', { name: 'p1.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  // The sign names the file (T-384 optional 4), so after → it never reads as being about the photo shown.
  const sign = viewer.getByRole('status').filter({ hasText: 'Đang chuyển p1.jpg vào Thùng rác…' })
  await expect(sign).toBeVisible()
  await expect(viewer.getByRole('button', { name: 'Đóng' })).toBeFocused() // set as the question closes (T-384 optional 3)
  await expect(viewer.getByRole('button', { name: 'Xoá', exact: true })).toBeDisabled()
  await expect(viewer.locator('.viewer-name')).toHaveText('p1.jpg')
  expect(await inViewer(win)).toBe(true)
  await expect(viewer.locator('.viewer-name')).toHaveText('p2.jpg')
  await expect(sign).toHaveCount(0)
  await expect(viewer.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible()
  await expect(viewer.getByRole('button', { name: 'Xoá', exact: true })).toBeEnabled()
  expect(await inViewer(win)).toBe(true)
})

test('T-379 minors 2 and 3: Chọn says Đang chuyển vào Thùng rác… while it works; a photo gone outside the app drops out of the ticks, a held one stays', async () => {
  const dir = await four('Mất 2024')
  const win = await open('p4.jpg', 800)
  const grid = await albumOf(win, 'Mất 2024', 4)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await rm(join(dir, 'p2.jpg')) // deleted in File Explorer; the list still has it until a scan
  await bar.getByRole('button', { name: 'Xoá 4 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 4 ảnh' }).click()
  const sign = win.locator('.album').getByRole('status').filter({ hasText: 'Đang chuyển vào Thùng rác…' })
  await expect(sign).toBeVisible()
  await expect(bar.getByRole('button', { name: /^Xoá \d+ ảnh$/ })).toBeDisabled()
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 2 ảnh.' })).toBeVisible()
  await expect(sign).toHaveCount(0)
  expect(await focusedName(win)).not.toBe('BODY')
  await expect(bar.getByRole('button').first()).toBeFocused()
  // p2 is gone: not ticked, not counted; p4 (held open) stays ticked.
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 1 ảnh')
  await expect(bar.getByRole('button', { name: 'Xoá 1 ảnh' })).toBeEnabled()
  await expect(grid.getByRole('checkbox', { name: 'p4.jpg' })).toBeChecked()
  // A scan takes p2 out of the list; the count stays right.
  await win.evaluate(() => new Promise<void>(res => { const stop = window.church.onPhotos(e => { if (e.kind === 'list') { stop(); setTimeout(res, 200) } }); void window.church.rescanPhotos() }))
  await expect(grid.getByRole('checkbox', { name: 'p2.jpg' })).toHaveCount(0)
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 1 ảnh')
})

test('T-384 must-fix 1: while a delete runs Escape and Đóng do nothing; a file held open is told in the viewer, the focus stays in it', async () => {
  await four('Giữ 2024')
  const win = await open('p2.jpg', 1500)
  const grid = await albumOf(win, 'Giữ 2024', 4)
  await grid.getByRole('button', { name: 'p2.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  const sign = viewer.getByRole('status').filter({ hasText: 'Đang chuyển p2.jpg vào Thùng rác…' })
  await expect(sign).toBeVisible()
  await win.keyboard.press('Escape')
  await win.keyboard.press('Enter') // the focus is on Đóng
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await expect(viewer).toBeVisible()
  expect(await inViewer(win)).toBe(true)
  // Main answers: the file was held open. The viewer, still open, says so; nothing went to the Recycle Bin.
  await expect(viewer.getByRole('alert')).toContainText('p2.jpg', { timeout: 15_000 })
  await expect(sign).toHaveCount(0)
  expect(await inViewer(win)).toBe(true)
  expect(await focusedName(win)).not.toBe('BODY')
  expect(await readdir(bin)).toEqual([])
  expect(await files(join(media, 'Giữ 2024'))).toEqual(['p1.jpg', 'p2.jpg', 'p3.jpg', 'p4.jpg'])
  // Once main has answered, Đóng closes again.
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await expect(viewer).toHaveCount(0)
})

test('T-388: while a delete runs Alt+← (Quay lại) leaves neither the viewer nor the album; a held file is told in the viewer', async () => {
  await four('Giữ 2024')
  const win = await open('p2.jpg', 1500)
  const grid = await albumOf(win, 'Giữ 2024', 4)
  await grid.getByRole('button', { name: 'p2.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.getByRole('status').filter({ hasText: 'Đang chuyển p2.jpg vào Thùng rác…' })).toBeVisible()
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(viewer).toBeVisible()
  await expect(grid).toBeAttached()
  await expect(viewer.getByRole('alert')).toHaveText('Không chuyển được 1 tệp vào Thùng rác nên tệp đó vẫn còn nguyên: p2.jpg. Hãy đóng chương trình đang mở tệp đó rồi thử lại.', { timeout: 15_000 })
  expect(await inViewer(win)).toBe(true)
  await expect(viewer.locator('.viewer-name')).toHaveText('p2.jpg') // Alt+← is not ◀: the photo the answer is about stays
  // The delete has answered: Quay lại works again.
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(grid).toHaveCount(0)
})

test('T-388: in Chọn the rail, Các album and Alt+← do not leave while a delete runs; the held file is told on the album page', async () => {
  await four('Giữ 2024')
  const win = await open('p2.jpg', 1500)
  const grid = await albumOf(win, 'Giữ 2024', 4)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  for (const how of ['rail', 'Các album', 'Alt+←'] as const) {
    await grid.getByRole('checkbox', { name: 'p2.jpg' }).check()
    await bar.getByRole('button', { name: 'Xoá 1 ảnh' }).click()
    await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 1 ảnh' }).click()
    const sign = win.locator('.album').getByRole('status').filter({ hasText: 'Đang chuyển vào Thùng rác…' })
    await expect(sign).toBeVisible()
    if (how === 'rail') await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
    else if (how === 'Các album') await win.getByRole('button', { name: 'Các album' }).click()
    else await win.keyboard.press('Alt+ArrowLeft')
    await expect(bar, how).toBeVisible()
    await expect(win.getByRole('alert'), how).toHaveText('Không chuyển được 1 tệp vào Thùng rác nên tệp đó vẫn còn nguyên: p2.jpg. Hãy đóng chương trình đang mở tệp đó rồi thử lại.', { timeout: 15_000 })
    await expect(sign).toHaveCount(0)
    await expect(grid.getByRole('checkbox', { name: 'p2.jpg' })).toBeChecked()
    await grid.getByRole('checkbox', { name: 'p2.jpg' }).uncheck()
  }
  expect(await readdir(bin)).toEqual([])
  // Answered: the rail leaves again.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await expect(grid).toHaveCount(0)
})

test('T-388: closing the window during a delete asks nothing (no "Bỏ thay đổi chưa lưu?") and the window closes', async () => {
  await four('Giữ 2024')
  const win = await open('', 5000)
  const grid = await albumOf(win, 'Giữ 2024', 4)
  await grid.getByRole('button', { name: 'p2.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.getByRole('status').filter({ hasText: 'Đang chuyển p2.jpg vào Thùng rác…' })).toBeVisible()
  expect(await win.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented })).toBe(false)
  const gone = win.waitForEvent('close', { timeout: 5000 })
  await app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close())
  await gone
})

test('T-388: Windows silent past the time limit: the viewer lets go with one plain sentence; the late answer still shows, one call only', async () => {
  await four('Chậm 2024')
  const win = await open('', 6000)
  await win.evaluate(() => { (window as { cmTrashWait?: number }).cmTrashWait = 1500 })
  const grid = await albumOf(win, 'Chậm 2024', 4)
  await grid.getByRole('button', { name: 'p2.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  const sign = viewer.getByRole('status').filter({ hasText: 'Đang chuyển p2.jpg vào Thùng rác…' })
  await expect(sign).toBeVisible()
  await expect(viewer.getByRole('alert')).toHaveText('Windows chưa trả lời sau 60 giây, nên chưa biết ảnh đã vào Thùng rác chưa. Việc xoá có thể vẫn xong sau đó. Bạn có thể rời trang này; lát nữa hãy bấm Quét lại ở trang Ảnh & Video rồi xem lại.')
  await expect(sign).toHaveCount(0)
  await expect(viewer.getByRole('button', { name: 'Xoá', exact: true })).toBeEnabled()
  // Main's call goes on: its answer still shows, the file went once, one log line.
  await expect(viewer.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible({ timeout: 15_000 })
  expect(await readdir(bin)).toHaveLength(1)
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Chậm 2024/p2.jpg'])
  // And after the limit the viewer closes, and Quay lại leaves.
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await expect(viewer).toHaveCount(0)
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(grid).toHaveCount(0)
})

test('T-388: Chọn, Windows silent past the time limit: the page lets go; the late answer unticks only what it settled and updates the list', async () => {
  const dir = await four('Chậm 2024')
  const win = await open('p4.jpg', 6000)
  await win.evaluate(() => { (window as { cmTrashWait?: number }).cmTrashWait = 1500 })
  const grid = await albumOf(win, 'Chậm 2024', 4)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await grid.getByRole('checkbox', { name: 'p1.jpg' }).check()
  await grid.getByRole('checkbox', { name: 'p4.jpg' }).check()
  await bar.getByRole('button', { name: 'Xoá 2 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 2 ảnh' }).click()
  await expect(win.getByRole('alert')).toContainText('Windows chưa trả lời sau 60 giây')
  await expect(win.locator('.album').getByRole('status').filter({ hasText: 'Đang chuyển vào Thùng rác…' })).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Xong' })).toBeEnabled()
  // The pastor ticks one more meanwhile: the late answer must leave it ticked.
  await grid.getByRole('checkbox', { name: 'p3.jpg' }).check()
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible({ timeout: 15_000 })
  await expect(win.getByRole('alert')).toContainText('nên tệp đó vẫn còn nguyên: p4.jpg.')
  await expect(grid.getByRole('checkbox', { name: 'p1.jpg' })).toHaveCount(0)
  await expect(grid.getByRole('checkbox', { name: 'p3.jpg' })).toBeChecked()
  await expect(grid.getByRole('checkbox', { name: 'p4.jpg' })).toBeChecked()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 2 ảnh')
  expect(await readdir(bin)).toHaveLength(1)
  expect(await files(dir)).toEqual(['p2.jpg', 'p3.jpg', 'p4.jpg'])
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Chậm 2024/p1.jpg'])
})

test('T-383 M2: Enter held on the question\'s Xoá deletes once and the viewer stays open (no close and reopen)', async () => {
  await four('Giữ phím 2024')
  const win = await open('', 800)
  const grid = await albumOf(win, 'Giữ phím 2024', 4)
  await grid.getByRole('button', { name: 'p1.jpg' }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  const ask = win.getByRole('alertdialog')
  await ask.getByRole('button', { name: 'Xoá' }).focus()
  // A real key hold: one keydown, then repeats (Playwright marks every later down() before the up() as repeat).
  let closed = 0
  await win.keyboard.down('Enter')
  for (let k = 0; k < 40; k++) { await win.waitForTimeout(50); await win.keyboard.down('Enter'); if (!(await viewer.count())) closed++ }
  await win.keyboard.up('Enter')
  expect(closed, 'times the viewer was found closed while Enter was held').toBe(0)
  await expect(viewer.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible()
  await expect(viewer).toBeVisible()
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Giữ phím 2024/p1.jpg'])
  // In Chọn too: a held Enter on the question's Xoá leaves the ticks alone.
  await viewer.getByRole('button', { name: 'Đóng' }).click()
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await grid.getByRole('checkbox', { name: 'p2.jpg' }).check()
  await bar.getByRole('button', { name: 'Xoá 1 ảnh' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá 1 ảnh' }).focus()
  await win.keyboard.down('Enter')
  for (let k = 0; k < 20; k++) { await win.waitForTimeout(50); await win.keyboard.down('Enter') }
  await win.keyboard.up('Enter')
  await expect(win.getByRole('status').filter({ hasText: 'Đã xoá 1 ảnh.' })).toBeVisible()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toHaveLength(2)
})

test('T-384 optional 2: a ticked photo that left the list stays unticked when a file of the same name comes back', async () => {
  const dir = await four('Về 2024')
  const win = await open()
  const grid = await albumOf(win, 'Về 2024', 4)
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await grid.getByRole('checkbox', { name: 'p2.jpg' }).check()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 1 ảnh')
  const rescan = () => win.evaluate(() => new Promise<void>(res => { const stop = window.church.onPhotos(e => { if (e.kind === 'list') { stop(); setTimeout(res, 200) } }); void window.church.rescanPhotos() }))
  const p2 = await readFile(join(dir, 'p2.jpg'))
  await rm(join(dir, 'p2.jpg')) // deleted in File Explorer
  await rescan()
  await expect(grid.getByRole('checkbox', { name: 'p2.jpg' })).toHaveCount(0)
  await writeFile(join(dir, 'p2.jpg'), p2) // a file of the same name put back
  await rescan()
  await expect(grid.getByRole('checkbox', { name: 'p2.jpg' })).not.toBeChecked()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
})

test('board note 5: deleting one photo in a 10,000-photo album does not freeze the window', async () => {
  test.setTimeout(170_000)
  const jpeg = withDateTaken(await JPEG(), '2020:08:01 09:00:00')
  const dir = join(media, 'Lớn 2020')
  await mkdir(dir, { recursive: true })
  for (let i = 0; i < 10_000; i += 500) await Promise.all(Array.from({ length: 500 }, (_, k) => writeFile(join(dir, `ảnh ${String(i + k).padStart(5, '0')}.jpg`), jpeg)))
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2020' }).click({ timeout: 120_000 })
  const grid = await albumOf(win, 'Lớn 2020', 10_000)
  await grid.locator('[data-i="0"]').click() // by place: a role query over 10,000 tiles is too slow
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.locator('.viewer-name')).toHaveText('ảnh 00000.jpg')
  await win.waitForTimeout(500)
  // The longest gap between two frames from the Xoá click until the next photo is shown and the page is quiet again.
  await win.evaluate(() => {
    const w = window as any
    w.__gap = 0; let last = performance.now()
    const tick = (t: number) => { w.__gap = Math.max(w.__gap, t - last); last = t; if (!w.__stop) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Xoá' }).click()
  await expect(viewer.locator('.viewer-name')).toHaveText('ảnh 00001.jpg')
  await expect(viewer.locator('.viewer-date')).toContainText('1 / 9999')
  await win.waitForTimeout(1000)
  const gap = await win.evaluate(() => { (window as any).__stop = true; return (window as any).__gap as number })
  console.log(`longest frame gap around one delete in 10,000: ${Math.round(gap)} ms`)
  expect(gap).toBeLessThan(300)
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual(['· Xoá ảnh: Lớn 2020/ảnh 00000.jpg'])
})

// T-395 finding 1: one Chọn tất cả in 10,000 photos used to freeze the window 8-10 s, stop at 6710 and throw
// RangeError (the selection grew one add at a time). Now: all 10,000 in one click, no page error, no long freeze.
test('T-396: Chọn tất cả in a 10,000-photo album chooses all 10,000 at once; Xoá asks for 10000; Bỏ chọn tất cả clears', async () => {
  test.setTimeout(170_000)
  const jpeg = withDateTaken(await JPEG(), '2020:08:01 09:00:00')
  const dir = join(media, 'Lớn 2020')
  await mkdir(dir, { recursive: true })
  for (let i = 0; i < 10_000; i += 500) await Promise.all(Array.from({ length: 500 }, (_, k) => writeFile(join(dir, `ảnh ${String(i + k).padStart(5, '0')}.jpg`), jpeg)))
  const win = await open()
  const errors: string[] = []
  win.on('pageerror', e => errors.push(e.message))
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2020' }).click({ timeout: 120_000 })
  await albumOf(win, 'Lớn 2020', 10_000)
  await win.locator('.album-choose').click() // by class: a role query over 10,000 tiles is too slow
  const bar = win.getByRole('toolbar', { name: 'Chọn ảnh' })
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  await win.waitForTimeout(500)
  await win.evaluate(() => {
    const w = window as any
    w.__gap = 0; w.__stop = false; let last = performance.now()
    const tick = (t: number) => { w.__gap = Math.max(w.__gap, t - last); last = t; if (!w.__stop) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  await bar.getByRole('button', { name: 'Chọn tất cả' }).click()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 10000 ảnh')
  await expect(bar.getByRole('button', { name: 'Bỏ chọn tất cả' })).toBeVisible()
  await win.waitForTimeout(500)
  const gap = await win.evaluate(() => { (window as any).__stop = true; return (window as any).__gap as number })
  expectFast(gap, 1000, 'longest frame gap around Chọn tất cả in 10,000')
  expect(gap).toBeLessThan(2500) // was 8-10 s; the tight limit is under test:timing
  await expect(win.locator('.photo-tile.choosable.on')).toHaveCount(10_000)

  // The question names all 10,000; Huỷ keeps them chosen (deleting 10,000 is the job of the main-side tests).
  await bar.getByRole('button', { name: 'Xoá 10000 ảnh' }).click()
  const ask = win.locator('dialog[open]')
  await expect(ask).toContainText('Xoá 10000 ảnh?')
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 10000 ảnh')

  await bar.getByRole('button', { name: 'Bỏ chọn tất cả' }).click()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  await expect(win.locator('.photo-tile.choosable.on')).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Chọn tất cả' })).toBeVisible()

  // T-395 finding 2: Tab through the tiles shows each whole tile, not only its checkbox.
  await win.setViewportSize({ width: 720, height: 800 })
  await bar.getByRole('button', { name: 'Xong' }).focus()
  for (let k = 0; k < 30; k++) {
    await win.keyboard.press('Tab')
    const out = await win.evaluate(() => {
      const r = document.activeElement!.closest('label')!.getBoundingClientRect()
      return Math.max(0, r.bottom - innerHeight, -r.top)
    })
    expect(out, `tile ${k + 1} out of the window by`).toBeLessThanOrEqual(1)
  }
  expect(errors).toEqual([])
})
