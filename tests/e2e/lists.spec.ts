// Lists page (plan 3 Task 4). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { insideCount } from './inside'
import { expectFast } from '../timing'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const logLines = async () => {
  const files = await readdir(join(vault, '_log')).catch(() => [] as string[])
  let n = 0
  for (const f of files) n += (await readFile(join(vault, '_log', f), 'utf8')).split('\n').filter(l => l.startsWith('- ')).length
  return n
}

test('rename Tín hữu on a 1,000-person church: one log line, untouched files byte-identical, count unchanged', async () => {
  const people = join(vault, 'Người')
  const before = new Map<string, string>()
  for (const f of await readdir(people)) before.set(f, await readFile(join(people, f), 'utf8'))
  const users = [...before].filter(([, t]) => t.includes('ten: Tín hữu\n')).map(([f]) => f)
  const others = [...before].filter(([, t]) => !t.includes('Tín hữu')).map(([f]) => f)
  expect(users.length).toBeGreaterThan(600)
  expect(others.length).toBeGreaterThan(50)
  const log0 = await logLines()
  const inside = await insideCount(vault) // the people tile counts Inside people (plan 3 Task 5)

  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText(String(inside))
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  await expect(win.getByRole('heading', { name: 'Danh sách', exact: true })).toBeVisible()
  for (const h of ['Trạng thái', 'Chức vụ', 'Vai trò gia đình', 'Loại thăm']) await expect(win.getByRole('heading', { name: h, exact: true })).toBeVisible()

  await win.getByRole('button', { name: 'Đổi tên Tín hữu', exact: true }).click()
  const box = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' })
  await box.fill('Tín hữu chính thức')
  const t0 = Date.now()
  await box.press('Enter')
  await expect(win.getByRole('button', { name: 'Đổi tên Tín hữu chính thức', exact: true })).toBeVisible({ timeout: 20000 })
  // T-100 (T-99 finding 1): 751 files in a few seconds again (4.5 to 17 s on this PC before, 19 to 24 s for T-99). Quiet machine only.
  const ms = Date.now() - t0
  expectFast(ms, 6000, `rename of ${users.length} people`)

  expect(await logLines()).toBe(log0 + 1)
  const log = (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
  expect(log).toContain('Đổi tên trạng thái Tín hữu → Tín hữu chính thức')
  for (const f of others) expect(await readFile(join(people, f), 'utf8'), f).toBe(before.get(f))
  for (const f of users.slice(0, 50)) {
    const t = await readFile(join(people, f), 'utf8')
    expect(t, f).toContain('ten: Tín hữu chính thức\n')
    expect(t, f).not.toContain('ten: Tín hữu\n')
  }
  expect(await readFile(join(vault, 'Danh sách', 'Trạng thái.md'), 'utf8')).toContain('- Tín hữu chính thức')

  // A taken name is refused with a plain sentence; nothing is written.
  await win.getByRole('button', { name: 'Đổi tên Khách', exact: true }).click()
  await win.getByRole('textbox', { name: 'Tên mới cho Khách' }).fill('Thân hữu')
  await win.getByRole('textbox', { name: 'Tên mới cho Khách' }).press('Enter')
  await expect(win.getByRole('alert')).toContainText('Đã có')
  await win.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first
  expect(await logLines()).toBe(log0 + 1)

  // The last visible status in a group cannot be hidden.
  await expect(win.getByRole('button', { name: 'Ẩn Khách', exact: true })).toBeDisabled()

  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText(String(inside))
})

test('add, hide and show an item; each is one log line in the list file only', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  const log0 = await logLines()

  await win.getByRole('textbox', { name: 'Thêm chức vụ' }).fill('Chấp sự')
  await win.getByRole('textbox', { name: 'Thêm chức vụ' }).press('Enter')
  await expect(win.getByRole('button', { name: 'Đổi tên Chấp sự', exact: true })).toBeVisible()
  await win.getByRole('button', { name: 'Ẩn Mục sư', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Hiện Mục sư', exact: true })).toBeVisible()
  const file = await readFile(join(vault, 'Danh sách', 'Chức vụ.md'), 'utf8')
  expect(file).toContain('- Chấp sự')
  expect(file).toMatch(/an:\n  - Mục sư/)
  expect(await logLines()).toBe(log0 + 2)

  // Keyboard: Tab reaches the list buttons with a visible focus ring.
  const btn = win.getByRole('button', { name: 'Hiện Mục sư', exact: true })
  await win.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  for (let i = 0; i < 250 && !(await btn.evaluate(e => e === document.activeElement)); i++) await win.keyboard.press('Tab')
  await expect(btn).toBeFocused()
  expect(await btn.evaluate(e => getComputedStyle(e).outlineStyle)).not.toBe('none')
  await win.keyboard.press('Enter')
  await expect(win.getByRole('button', { name: 'Ẩn Mục sư', exact: true })).toBeVisible()
})

// T-77 (T-75 finding 1): an Obsidian edit made just before Lưu is refused with a plain sentence, the typed name stays, Thử lại finishes.
test('a list edited in Obsidian just before Lưu: note_changed sentence, typed text kept, the edit kept, Thử lại works', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  await win.getByRole('button', { name: 'Đổi tên Truyền đạo', exact: true }).click()
  const box = win.getByRole('textbox', { name: 'Tên mới cho Truyền đạo' })
  await box.fill('Truyền đạo viên')
  const rel = join(vault, 'Danh sách', 'Chức vụ.md')
  await writeFile(rel, (await readFile(rel, 'utf8')).replace('  - Trưởng lão', '  - Trưởng lão\n  - Chấp sự'))
  await box.press('Enter') // before the watcher (300 ms) and the screen have read the edit
  // gop-y-1 decision 6 (T-333): the batch was refused in its first pass, so the sentence names the list and says nothing changed.
  await expect(win.getByRole('alert')).toContainText('Chưa có gì thay đổi. Ghi chú Chức vụ vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Thử lại.')
  await expect(box).toHaveValue('Truyền đạo viên')
  expect(await readFile(rel, 'utf8')).toContain('- Chấp sự')
  await expect(win.getByRole('button', { name: 'Đổi tên Chấp sự', exact: true })).toBeVisible() // the screen read the new copy
  await win.getByRole('alert').getByRole('button', { name: 'Thử lại' }).click()
  await expect(win.getByRole('button', { name: 'Đổi tên Truyền đạo viên', exact: true })).toBeVisible({ timeout: 20000 })
  const after = await readFile(rel, 'utf8')
  expect(after).toContain('- Chấp sự')
  expect(after).toContain('- Truyền đạo viên')
})
