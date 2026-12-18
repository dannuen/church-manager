// Xếp vào album (plan 9 Task G; GOAL checks 16 and the move part of 15; decisions 16 and 17): Chọn, tick photos, Xếp vào
// album, pick an album or type a new name, one question, then the files move into that folder of Ảnh & Video. A same-name
// file there is skipped and named, never overwritten; one log line per moved file with the old and the new path; the date
// taken does not change, so a photo keeps its year; a .heic moves like a .jpg, byte for byte the same.
// Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); every app is closed with app.close()
// (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch, FAKE_HEIC } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, media: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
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

const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const moves = async () => (await log()).match(/· Chuyển ảnh: .*$/gm) ?? []
const files = async (dir: string) => (await readdir(dir).catch(() => [])).map(n => n.normalize('NFC')).sort()
const sha = async (abs: string) => createHash('sha256').update(await readFile(abs)).digest('hex')

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  return win
}
const year = (win: Page, y: string) => win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: y }).click()
// Lễ Phục Sinh 2026 has 5 to 15 photos (the fake church's stream): open it, enter choose mode, tick `names`.
async function chooseEaster(win: Page, names: string[]) {
  await year(win, '2026')
  await win.getByRole('button', { name: /^Lễ Phục Sinh 2026, \d+ ảnh$/ }).click()
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  const grid = win.getByRole('list', { name: 'Lễ Phục Sinh 2026' })
  for (const n of names) await grid.getByRole('checkbox', { name: n }).check()
  return win.getByRole('toolbar', { name: 'Chọn ảnh' })
}

test('check 16: an existing album: the picker, the question, Huỷ keeps all; Chuyển moves, a log line each, the date stays', async () => {
  const easter = join(media, 'Lễ Phục Sinh 2026')
  const three = ['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg', 'Phục Sinh 3.jpg']
  const before = await Promise.all(three.map(async n => ({ sha: await sha(join(easter, n)), mtime: (await stat(join(easter, n))).mtimeMs })))
  const win = await open()
  const bar = await chooseEaster(win, [])
  await expect(bar.getByRole('button', { name: 'Xếp vào album' })).toBeDisabled() // nothing ticked yet
  for (const n of three) await win.getByRole('checkbox', { name: n }).check()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 3 ảnh')
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()

  // The picker: the other folder albums sorted, the one shown left out, then Album mới; Escape goes back to the button.
  const picker = win.getByRole('dialog', { name: 'Xếp 3 ảnh vào album' })
  const radios = picker.getByRole('radio')
  await expect(picker.locator('label')).toHaveText(['Giáng Sinh 2025', 'Lịch sử', 'Trại hè 2024', 'Album mới'])
  await expect(radios.first()).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Xếp vào album' })).toBeFocused()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 3 ảnh') // still in choose mode

  // Pick Giáng Sinh 2025 (already checked: the first), Chuyển, then Huỷ the question: nothing moves.
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('heading')).toHaveText("Chuyển 3 ảnh vào album 'Giáng Sinh 2025'?")
  await expect(ask).toContainText('Các tệp sẽ được chuyển vào thư mục Giáng Sinh 2025 trong Ảnh & Video. Tệp nào trùng tên với tệp đã có trong album sẽ được giữ nguyên chỗ cũ và bỏ qua.')
  await expect(ask).not.toContainText('tạo mới')
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  expect(await files(join(media, 'Giáng Sinh 2025'))).toEqual(['Ca đoàn thiếu nhi.jpg', 'Lễ Giáng Sinh tối 24.jpg'])
  expect(await moves()).toEqual([])

  // Again, and Chuyển.
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  await picker.getByRole('radio', { name: 'Giáng Sinh 2025' }).check()
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  await ask.getByRole('button', { name: 'Chuyển' }).click()
  await expect(win.getByRole('status').filter({ hasText: "Đã chuyển 3 ảnh vào album 'Giáng Sinh 2025'." })).toBeVisible()
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 0 ảnh')
  for (const n of three) await expect(win.getByRole('checkbox', { name: n })).toHaveCount(0)
  expect(await files(join(media, 'Giáng Sinh 2025'))).toEqual(['Ca đoàn thiếu nhi.jpg', 'Lễ Giáng Sinh tối 24.jpg', ...three])
  for (const n of three) expect(await files(easter)).not.toContain(n)
  // The same file: same bytes and the same modified time, so the same date taken.
  for (const [i, n] of three.entries()) {
    expect(await sha(join(media, 'Giáng Sinh 2025', n))).toBe(before[i]!.sha)
    expect((await stat(join(media, 'Giáng Sinh 2025', n))).mtimeMs).toBe(before[i]!.mtime)
  }
  expect((await moves()).sort()).toEqual(three.map(n => `· Chuyển ảnh: Lễ Phục Sinh 2026/${n} → Giáng Sinh 2025/${n}`)) // in album order

  // Giáng Sinh 2025 now has 5 photos, still in 2025 (its first photo), running to Easter 2026 by their dates taken.
  await win.getByRole('button', { name: 'Xong' }).click()
  await win.getByRole('button', { name: 'Các album' }).click()
  await year(win, '2025')
  await win.getByRole('button', { name: 'Giáng Sinh 2025, 5 ảnh' }).click()
  await expect(win.locator('.album-meta')).toContainText('24/12/2025 – 5/4/2026')
})

test('check 16: a new name makes a new folder; a bad name is refused and makes nothing', async () => {
  const win = await open()
  const bar = await chooseEaster(win, ['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg'])
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  const picker = win.getByRole('dialog', { name: 'Xếp 2 ảnh vào album' })
  const box = picker.getByRole('textbox', { name: 'Tên album mới' })
  await box.fill('Cảm tạ / 2026')
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  await expect(picker.getByRole('alert')).toContainText('Tên album chưa dùng được.')
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  await box.fill('CON')
  await box.press('Enter')
  await expect(picker.getByRole('alert')).toContainText('Chưa có thư mục nào được tạo.')
  expect(await files(media)).not.toContain('CON')

  await box.fill('  Lễ   Cảm Tạ 2026 ')
  await expect(picker.getByRole('radio', { name: 'Album mới' })).toBeChecked()
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('heading')).toHaveText("Chuyển 2 ảnh vào album 'Lễ Cảm Tạ 2026'?")
  await expect(ask).toContainText('Nếu chưa có thư mục Lễ Cảm Tạ 2026, thư mục này sẽ được tạo mới.')
  await ask.getByRole('button', { name: 'Chuyển' }).click()
  await expect(win.getByRole('status').filter({ hasText: "Đã chuyển 2 ảnh vào album 'Lễ Cảm Tạ 2026'." })).toBeVisible()
  expect(await files(join(media, 'Lễ Cảm Tạ 2026'))).toEqual(['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg'])
  expect((await moves()).sort()).toEqual(['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg'].map(n => `· Chuyển ảnh: Lễ Phục Sinh 2026/${n} → Lễ Cảm Tạ 2026/${n}`))
  await win.getByRole('button', { name: 'Xong' }).click()
  await win.getByRole('button', { name: 'Các album' }).click()
  await year(win, '2026')
  await expect(win.getByRole('button', { name: 'Lễ Cảm Tạ 2026, 2 ảnh' })).toBeVisible()
})

test('check 16: a same-name file in the album is skipped and named, both files unchanged; the other one moves', async () => {
  await writeFile(join(media, 'Giáng Sinh 2025', 'Phục Sinh 1.jpg'), 'đã có sẵn trong album')
  const loose = await sha(join(media, 'Lễ Phục Sinh 2026', 'Phục Sinh 1.jpg'))
  const win = await open()
  const bar = await chooseEaster(win, ['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg'])
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  const picker = win.getByRole('dialog', { name: 'Xếp 2 ảnh vào album' })
  await picker.getByRole('radio', { name: 'Giáng Sinh 2025' }).check()
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Chuyển' }).click()
  await expect(win.getByRole('status').filter({ hasText: "Đã chuyển 1 ảnh vào album 'Giáng Sinh 2025'." })).toBeVisible()
  await expect(win.getByRole('alert')).toHaveText("Album 'Giáng Sinh 2025' đã có tệp trùng tên nên 1 tệp này được giữ nguyên chỗ cũ, không ghi đè: Phục Sinh 1.jpg.")
  expect(await readFile(join(media, 'Giáng Sinh 2025', 'Phục Sinh 1.jpg'), 'utf8')).toBe('đã có sẵn trong album')
  expect(await sha(join(media, 'Lễ Phục Sinh 2026', 'Phục Sinh 1.jpg'))).toBe(loose)
  expect(await files(join(media, 'Giáng Sinh 2025'))).toContain('Phục Sinh 2.jpg')
  expect(await moves()).toEqual(['· Chuyển ảnh: Lễ Phục Sinh 2026/Phục Sinh 2.jpg → Giáng Sinh 2025/Phục Sinh 2.jpg'])
})

test('check 15: a .heic moves like a .jpg, byte for byte; it keeps its 2019 year; its emptied day album sends the page back', async () => {
  const heic = FAKE_HEIC[1]!, was = await sha(join(media, heic))
  const win = await open()
  await year(win, '2019')
  await win.getByRole('button', { name: '20/10/2019, 1 ảnh' }).click()
  await win.getByRole('button', { name: 'Chọn', exact: true }).click()
  await win.getByRole('list', { name: '20/10/2019' }).getByRole('checkbox', { name: heic }).check()
  await win.getByRole('toolbar', { name: 'Chọn ảnh' }).getByRole('button', { name: 'Xếp vào album' }).click()
  const picker = win.getByRole('dialog', { name: 'Xếp 1 ảnh vào album' })
  await picker.getByRole('textbox', { name: 'Tên album mới' }).fill('Ảnh iPhone')
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Chuyển' }).click()
  // The day album is empty now: the page goes to the album list of 2019, where the new album sits.
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByRole('button', { name: /^20\/10\/2019,/ })).toHaveCount(0)
  await year(win, '2019')
  await expect(win.getByRole('button', { name: 'Ảnh iPhone, 1 ảnh' })).toBeVisible()
  expect(await files(join(media, 'Ảnh iPhone'))).toEqual([heic])
  expect(await sha(join(media, 'Ảnh iPhone', heic))).toBe(was)
  expect(await files(media)).not.toContain(heic)
  expect(await moves()).toEqual([`· Chuyển ảnh: ${heic} → Ảnh iPhone/${heic}`])
})

test('T-400 finding 1: an empty folder of the typed name is not called new; the photo goes into that folder', async () => {
  await mkdir(join(media, 'Album trống'))
  const win = await open()
  const bar = await chooseEaster(win, ['Phục Sinh 1.jpg'])
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  const picker = win.getByRole('dialog', { name: 'Xếp 1 ảnh vào album' })
  await picker.getByRole('textbox', { name: 'Tên album mới' }).fill('album TRỐNG')
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('heading')).toHaveText("Chuyển 1 ảnh vào album 'album TRỐNG'?")
  await expect(ask).not.toContainText('Thư mục album TRỐNG sẽ được tạo mới.')
  await ask.getByRole('button', { name: 'Chuyển' }).click()
  await expect(win.getByRole('status').filter({ hasText: "Đã chuyển 1 ảnh vào album 'Album trống'." })).toBeVisible()
  expect(await files(join(media, 'Album trống'))).toEqual(['Phục Sinh 1.jpg'])
  expect(await files(media)).not.toContain('album TRỐNG')
})

test('T-400 finding 2: typing the album shown asks nothing, moves nothing and says the photos are already there', async () => {
  const win = await open()
  const bar = await chooseEaster(win, ['Phục Sinh 1.jpg', 'Phục Sinh 2.jpg'])
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  const picker = win.getByRole('dialog', { name: 'Xếp 2 ảnh vào album' })
  await picker.getByRole('textbox', { name: 'Tên album mới' }).fill('lễ phục sinh 2026')
  await picker.getByRole('button', { name: 'Chuyển' }).click()
  await expect(picker).toHaveCount(0)
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  await expect(win.getByRole('status').filter({ hasText: "Các ảnh đã chọn đã ở trong album 'Lễ Phục Sinh 2026'." })).toBeVisible()
  await expect(win.getByRole('status').filter({ hasText: 'Đã chuyển' })).toHaveCount(0)
  await expect(bar.getByRole('status')).toHaveText('Đã chọn 2 ảnh')
  expect(await moves()).toEqual([])
})

test('T-400 finding 3: each album in the picker is a row at least 44 px tall', async () => {
  const win = await open()
  const bar = await chooseEaster(win, ['Phục Sinh 1.jpg'])
  await bar.getByRole('button', { name: 'Xếp vào album' }).click()
  const rows = win.getByRole('dialog', { name: 'Xếp 1 ảnh vào album' }).locator('.picker-item')
  for (const h of await rows.evaluateAll(ls => ls.map(l => l.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44)
})
