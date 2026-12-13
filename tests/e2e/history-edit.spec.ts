// Lịch sử Hội Thánh, writing (plan 9 Task B, T-354; GOAL checks 4 second half, 5, 6). Run `npm run build` first.
// Fake church in a temp folder only (CONSTITUTION 13); every app is closed with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, utimes } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const YEAR = new Date().getFullYear()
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
const hist = (name: string) => join(vault, 'Lịch sử', name)
const log = async () => { let s = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8'); return s }
const count = (s: string, line: string) => s.split(line).length - 1

test('check 5: Sửa shows the preview as typed; Lưu writes the file and one log line; Huỷ and Escape ask and keep the file', async () => {
  const win = await open()
  const file = hist('Lịch sử - đến 2025.md')
  const before = await readFile(file, 'utf8')
  const sua = win.getByRole('button', { name: 'Sửa', exact: true })
  await sua.click()
  const ed = win.getByRole('form', { name: 'Sửa Lịch sử Hội Thánh đến 2025' })
  await expect(ed).toBeVisible()
  const box = ed.getByRole('textbox', { name: 'Bài viết' })
  await expect(box).toBeFocused()
  await expect(ed.getByRole('textbox', { name: 'Video' })).toHaveValue('Lịch sử/phim.webm')
  const preview = ed.getByRole('region', { name: 'Xem trước' }).locator('article')
  await expect(preview.locator('table')).toBeVisible()
  // The preview follows each key, before any Lưu.
  await box.press('Control+End')
  await box.pressSequentially('\n\n## Năm mới thêm\n\nDòng mới của bài.')
  await expect(preview.getByRole('heading', { name: 'Năm mới thêm' })).toBeVisible()
  expect(await readFile(file, 'utf8')).toBe(before)
  // The two columns stand side by side.
  const [a, b] = [await box.boundingBox(), await preview.boundingBox()]
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1)
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(40)

  await ed.getByRole('button', { name: 'Lưu' }).click()
  await expect(ed).toHaveCount(0)
  await expect(win.locator('article.article').getByRole('heading', { name: 'Năm mới thêm' })).toBeVisible()
  await expect(sua).toBeFocused()
  const after = await readFile(file, 'utf8')
  expect(after).toContain('Dòng mới của bài.')
  expect(after).toMatch(/^---\nup_to: 2025\nvideo: Lịch sử\/phim\.webm\n---\n/) // the video key keeps its place
  expect(count(await log(), 'Sửa lịch sử [[Lịch sử - đến 2025]]')).toBe(1)

  // Another Sửa: Huỷ with typed text asks; Ở lại keeps the text; Bỏ chữ đã gõ closes and the file stays as it was.
  await sua.click()
  await box.pressSequentially('chữ sẽ bỏ')
  await ed.getByRole('button', { name: 'Huỷ' }).click()
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(box).toHaveValue(/chữ sẽ bỏ/)
  await box.press('Escape')
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(ed).toHaveCount(0)
  await expect(sua).toBeFocused()
  expect(await readFile(file, 'utf8')).toBe(after)
  // Huỷ with nothing typed closes at once; Lưu with nothing changed writes no line.
  await sua.click(); await ed.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0); await expect(ed).toHaveCount(0)
  await sua.click(); await ed.getByRole('button', { name: 'Lưu' }).click()
  await expect(ed).toHaveCount(0)
  expect(count(await log(), 'Sửa lịch sử [[Lịch sử - đến 2025]]')).toBe(1)
})

test('check 5: a bad Video is refused and nothing saved; an outside edit is refused once and the typed text stays; Alt+← asks', async () => {
  const win = await open()
  const file = hist('Lịch sử - đến 2025.md')
  const before = await readFile(file, 'utf8')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const ed = win.getByRole('form', { name: 'Sửa Lịch sử Hội Thánh đến 2025' })
  const vid = ed.getByRole('textbox', { name: 'Video' })
  for (const [v, words] of [['../../x.mp4', 'đi ra ngoài thư mục đó'], ['javascript:alert(1)', 'chỉ nhận một tệp'], ['Lịch sử/a.txt', 'không phải video']]) {
    await vid.fill(v)
    await ed.getByRole('button', { name: 'Lưu' }).click()
    await expect(ed.getByRole('alert')).toContainText(words)
    expect(await readFile(file, 'utf8')).toBe(before)
  }
  await vid.fill('https://youtu.be/abc')
  // A change made outside the app after Sửa opened: refused, the text stays; the next Lưu saves over the copy now read.
  const box = ed.getByRole('textbox', { name: 'Bài viết' })
  await box.fill('Bài viết lại.')
  await writeFile(file, before.replace('Những mốc chính', 'Sửa ngoài app'))
  const t = new Date(Date.now() + 5000); await utimes(file, t, t)
  await expect(win.locator('.hist')).toBeVisible()
  await expect.poll(async () => { await ed.getByRole('button', { name: 'Lưu' }).click(); return ed.getByRole('alert').textContent() }).toContain('sửa bên ngoài ứng dụng')
  await expect(box).toHaveValue('Bài viết lại.')
  expect(await readFile(file, 'utf8')).toContain('Sửa ngoài app')
  // Alt+← with typed text asks first.
  await win.keyboard.press('Alt+ArrowLeft')
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(ed).toBeVisible()
  await ed.getByRole('button', { name: 'Lưu' }).click()
  await expect(ed).toHaveCount(0)
  const now = await readFile(file, 'utf8')
  expect(now).toMatch(/^---\nup_to: 2025\nvideo: https:\/\/youtu\.be\/abc\n---\nBài viết lại\.\n?$/)
  await expect(win.getByRole('button', { name: 'Xem video' })).toBeVisible()
})

test('check 6: Viết bản mới copies the newest into this year; a year already there, or not a year, is refused and nothing written', async () => {
  const win = await open()
  const old = await readFile(hist('Lịch sử - đến 2025.md'), 'utf8')
  const moi = win.getByRole('button', { name: 'Viết bản mới' })
  await moi.click()
  const form = win.getByRole('form', { name: 'Viết bản mới' })
  const year = form.getByRole('spinbutton', { name: 'Đến năm' })
  await expect(year).toHaveValue(String(YEAR))
  await expect(year).toBeFocused()
  await form.getByRole('button', { name: 'Tạo bản mới' }).click()
  await expect(form).toHaveCount(0)
  await expect(win.getByRole('heading', { name: `Lịch sử Hội Thánh đến ${YEAR}`, exact: true })).toBeVisible()
  const made = await readFile(hist(`Lịch sử - đến ${YEAR}.md`), 'utf8')
  expect(made).toBe(old.replace('up_to: 2025', `up_to: ${YEAR}`)) // same body and video
  expect(count(await log(), `Viết bản lịch sử mới [[Lịch sử - đến ${YEAR}]]`)).toBe(1)

  // The same year again, and 2025: refused, the files unchanged.
  for (const y of [String(YEAR), '2025']) {
    await moi.click()
    await year.fill(y)
    await form.getByRole('button', { name: 'Tạo bản mới' }).click()
    await expect(form.getByRole('alert')).toHaveText(`Đã có bản lịch sử đến năm ${y}. Hãy chọn năm khác. Không có gì bị ghi đè.`)
    await form.getByRole('button', { name: 'Huỷ' }).click()
  }
  expect(await readFile(hist(`Lịch sử - đến ${YEAR}.md`), 'utf8')).toBe(made)
  expect(await readFile(hist('Lịch sử - đến 2025.md'), 'utf8')).toBe(old)
  await moi.click(); await year.fill('26')
  await form.getByRole('button', { name: 'Tạo bản mới' }).click()
  await expect(form.getByRole('alert')).toHaveText('Năm chưa đúng. Hãy gõ năm có 4 chữ số, ví dụ 2027.')
  // An older year makes the file and opens it as an old version.
  await year.fill('2022')
  await form.getByRole('button', { name: 'Tạo bản mới' }).click()
  await expect(win.getByText('Bản cũ, chỉ đọc.')).toBeVisible()
  await expect(win.getByRole('heading', { name: 'Lịch sử Hội Thánh đến 2022', exact: true })).toBeVisible()
  expect(existsSync(hist('Lịch sử - đến 2022.md'))).toBe(true)
  expect(count(await log(), 'Viết bản lịch sử mới')).toBe(2)
})

test('check 4: Viết bản đầu tiên asks the year, opens the editor; Huỷ leaves no file; Lưu makes the first version', async () => {
  await rm(join(vault, 'Lịch sử'), { recursive: true, force: true })
  const win = await open()
  await expect(win.getByText('Chưa có bài lịch sử.')).toBeVisible()
  const first = win.getByRole('button', { name: 'Viết bản đầu tiên' })
  await first.click()
  const form = win.getByRole('form', { name: 'Viết bản đầu tiên' })
  await expect(form.getByRole('spinbutton', { name: 'Đến năm' })).toHaveValue(String(YEAR))
  await form.getByRole('button', { name: 'Tạo bản mới' }).click()
  const ed = win.getByRole('form', { name: `Lịch sử Hội Thánh đến ${YEAR}` })
  await expect(ed).toBeVisible()
  await ed.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ed).toHaveCount(0)
  await expect(first).toBeFocused()
  expect(existsSync(join(vault, 'Lịch sử')) ? await readdir(join(vault, 'Lịch sử')) : []).toEqual([])

  await first.click()
  await form.getByRole('button', { name: 'Tạo bản mới' }).click()
  await ed.getByRole('textbox', { name: 'Video' }).fill('Lịch sử/phim.webm')
  await ed.getByRole('textbox', { name: 'Bài viết' }).fill('## Buổi đầu\n\nHội Thánh nhóm lại lần đầu.')
  await expect(ed.getByRole('region', { name: 'Xem trước' }).getByRole('heading', { name: 'Buổi đầu' })).toBeVisible()
  await ed.getByRole('button', { name: 'Lưu' }).click()
  await expect(ed).toHaveCount(0)
  await expect(win.getByRole('heading', { name: `Lịch sử Hội Thánh đến ${YEAR}`, exact: true })).toBeVisible()
  await expect(win.locator('article.article')).toContainText('Hội Thánh nhóm lại lần đầu.')
  await expect(win.locator('video.hist-video')).toBeVisible()
  expect(await readFile(hist(`Lịch sử - đến ${YEAR}.md`), 'utf8')).toMatch(new RegExp(`^---\\nup_to: ${YEAR}\\nvideo: Lịch sử/phim\\.webm\\n---\\n## Buổi đầu`))
  expect(count(await log(), `Viết bản lịch sử mới [[Lịch sử - đến ${YEAR}]]`)).toBe(1)
})
