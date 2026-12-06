// People page and people tile (plan 3 Task 5). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { fold } from '../../src/core/text'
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

const pad = (n: number) => String(n).padStart(2, '0')
const logLines = async () => {
  let n = 0
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) n += (await readFile(join(vault, '_log', f), 'utf8')).split('\n').filter(l => l.startsWith('- ')).length
  return n
}

test('people tile: Inside count, Thân hữu, birthdays this week', async () => {
  const now = new Date()
  await writeFile(join(vault, 'Người', 'Đỗ Thị Sinh Nhật.md'),
    `---\nho_ten: Đỗ Thị Sinh Nhật\nngay_sinh: 1980-${pad(now.getMonth() + 1)}-${pad(now.getDate())}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`)
  const inside = await insideCount(vault)
  const files = await readdir(join(vault, 'Người'))
  let friends = 0
  for (const f of files) {
    const st = (parseNote(await readFile(join(vault, 'Người', f), 'utf8')).data.trang_thai ?? []) as { ten: string; den?: string }[]
    if (st.some(e => e.ten === 'Thân hữu' && !e.den)) friends++
  }
  expect(inside).toBeLessThan(files.length)
  expect(friends).toBeGreaterThan(0)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const tile = win.locator('.tile[data-module="people"]')
  // T-262: a cold start on 1,000 people shows the tile after about 3 s on an idle PC and 4-5 s or more under load,
  // so the default 5 s ran out in the full check (the birthday was fine). The first wait gets 15 s, as rename-t125.spec.ts gives its slow form.
  await expect(tile.locator('.big')).toHaveText(String(inside), { timeout: 15_000 })
  await expect(tile).toContainText(`Thân hữu: ${friends}`)
  await expect(tile.getByText('Sinh nhật tuần này')).toBeVisible()
  await expect(tile.getByRole('button', { name: 'Đỗ Thị Sinh Nhật' })).toBeVisible()
})

test('People page on 1,000 people: filters, accent-free search, fast filter, add with the same-name rule', async () => {
  const inside = await insideCount(vault)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await expect(win.getByRole('heading', { name: 'Người', exact: true })).toBeVisible()
  const rows = win.locator('.people-table tbody tr')
  const chip = (name: string) => win.locator('.people-filters').getByRole('button', { name, exact: true })
  for (const c of ['Trong', 'Ngoài', 'Đang đến', 'Đã kết thúc', 'Tất cả']) await expect(chip(c)).toBeVisible()
  await expect(chip('Trong')).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(inside)

  // A filter change on 1,000 rows renders in under 200 ms.
  const t = await win.evaluate(async () => {
    const b = [...document.querySelectorAll('.people-filters button')].find(x => x.textContent?.trim() === 'Tất cả') as HTMLButtonElement
    const t0 = performance.now()
    b.click()
    await new Promise(r => requestAnimationFrame(() => r(null)))
    return { ms: performance.now() - t0, n: document.querySelectorAll('.people-table tbody tr').length }
  })
  expect(t.n).toBe(1000)
  expectFast(t.ms, 200, `filter change to Tất cả (${t.n} rows)`)

  await chip('Ngoài').click()
  const outside = await win.locator('.people-table tbody td.status').allTextContents()
  expect(outside.length).toBeGreaterThan(0)
  for (const s of outside) expect(['Liên hệ', 'Thân hữu']).toContain(s.trim())
  await chip('Đã kết thúc').click()
  const ended = await win.locator('.people-table tbody td.status').allTextContents()
  expect(ended.length).toBeGreaterThan(0)
  for (const s of ended) expect(['Nghỉ nhóm', 'Chuyển Hội Thánh', 'Dứt phép thông công', 'Về với Chúa']).toContain(s.trim())

  await chip('Tất cả').click()
  const search = win.getByRole('searchbox', { name: 'Tìm người' })
  await search.fill('nguyen van')
  await expect(rows).not.toHaveCount(1000)
  const names = await win.locator('.people-table tbody td.name').allTextContents()
  expect(names.length).toBeGreaterThan(0)
  for (const n of names) expect(fold(n)).toMatch(/nguyen/)
  for (const n of names) expect(fold(n)).toMatch(/van/)
  await search.fill('')

  // Thêm người: a new file with status Khách since this month.
  const now = new Date(), month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  const add = async (birth: string) => {
    await win.getByRole('button', { name: 'Thêm người' }).click()
    await win.getByLabel('Họ tên').fill('Lê Thị Mai')
    await win.getByLabel('Giới tính').selectOption('nữ')
    await win.getByLabel('Ngày sinh').fill(birth)
    await win.getByRole('button', { name: 'Lưu' }).click()
  }
  await add('1990')
  const mai = join(vault, 'Người', 'Lê Thị Mai.md')
  await expect.poll(() => readFile(mai, 'utf8').catch(() => '')).toContain('ho_ten')
  const d = parseNote(await readFile(mai, 'utf8')).data
  expect(Object.keys(d)).toEqual(['ho_ten', 'gioi_tinh', 'ngay_sinh', 'trang_thai'])
  expect(d).toEqual({ ho_ten: 'Lê Thị Mai', gioi_tinh: 'nữ', ngay_sinh: '1990', trang_thai: [{ ten: 'Khách', tu: month }] })
  await chip('Đang đến').click()
  await expect(win.locator('.people-table tbody td.name', { hasText: 'Lê Thị Mai' })).toHaveCount(1)

  // A second Lê Thị Mai gets the birth year; a third is asked for a short tag and nothing is written until given.
  await add('1990')
  await expect.poll(() => readFile(join(vault, 'Người', 'Lê Thị Mai (1990).md'), 'utf8').catch(() => '')).toContain('ho_ten: Lê Thị Mai')
  await expect(win.locator('.people-table tbody td.name', { hasText: 'Lê Thị Mai' })).toHaveCount(2)
  const files0 = (await readdir(join(vault, 'Người'))).length, log0 = await logLines()
  await add('1990')
  const tag = win.getByLabel('Chữ ngắn để phân biệt')
  await expect(tag).toBeVisible()
  await win.waitForTimeout(500)
  expect((await readdir(join(vault, 'Người'))).length).toBe(files0)
  expect(await logLines()).toBe(log0)
  await tag.fill('Q7')
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect.poll(() => readFile(join(vault, 'Người', 'Lê Thị Mai (Q7).md'), 'utf8').catch(() => '')).toContain('ho_ten: Lê Thị Mai')
  await expect.poll(logLines).toBe(log0 + 1) // the log line follows the file
  await expect(win.locator('.people-table tbody td.name', { hasText: 'Lê Thị Mai' })).toHaveCount(3)
})

// T-80 finding 2: a name with / or \ is refused on the page with a plain sentence; nothing is written anywhere.
test('Thêm người refuses a name with / or \\ and writes nothing', async () => {
  const tree = async () => (await readdir(vault, { recursive: true })).map(String).sort()
  const before = await tree(), log0 = await logLines()
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.getByRole('button', { name: 'Thêm người' }).click()
  for (const name of ['../Lê Thị Mai', 'Lê Thị Mai/Hoa', '..\\Danh sách\\Lê Thị Mai']) {
    await win.getByLabel('Họ tên').fill(name)
    await win.getByRole('button', { name: 'Lưu' }).click()
    await expect(win.getByRole('alert')).toHaveText('Họ tên và chữ phân biệt không được có dấu / hoặc \\. Hãy sửa rồi bấm Lưu lại.')
  }
  await win.waitForTimeout(500)
  expect(await tree()).toEqual(before)
  expect(await logLines()).toBe(log0)
})

// T-81 findings 1-3, 5, 6 (T-87).
test('Thêm người explains a colon, dot or Windows names and a too-long name, and writes nothing', async () => {
  const tree = async () => (await readdir(vault, { recursive: true })).map(String).sort()
  const before = await tree(), log0 = await logLines()
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.getByRole('button', { name: 'Thêm người' }).click()
  const BAD = 'Họ tên và chữ phân biệt không được có các ký tự : * ? " < > | [ ] # ^, không được kết thúc bằng dấu chấm, không được chỉ có dấu chấm và không được là tên Windows giữ riêng như CON, PRN, AUX, NUL, COM1, LPT1. Hãy sửa rồi bấm Lưu lại.'
  for (const name of ['a:b', '.', '..', 'CON', 'lpt1', 'Lê Thị Mai.']) {
    await win.getByLabel('Họ tên').fill(name)
    await win.getByRole('button', { name: 'Lưu' }).click()
    await expect(win.getByRole('alert'), name).toHaveText(BAD)
  }
  await win.getByLabel('Họ tên').fill('Nguyễn '.repeat(61).trim())
  await win.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('alert')).toHaveText('Họ tên quá dài. Họ tên (cùng chữ phân biệt) chỉ được dài tối đa 120 chữ cái. Hãy rút ngắn rồi bấm Lưu lại.')
  await win.waitForTimeout(500)
  expect(await tree()).toEqual(before)
  expect(await logLines()).toBe(log0)
})

test('a search that finds nobody says so; Thêm người by keyboard focuses the name box and Escape closes it', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('zzzzqq')
  await expect(win.locator('.people-count')).toHaveText('0 người')
  await expect(win.locator('.people-none')).toHaveText('Không tìm thấy ai với “zzzzqq” trong nhóm này. Hãy gõ chữ khác hoặc bấm Tất cả.')
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await expect(win.locator('.people-none')).toHaveText('Không tìm thấy ai với “zzzzqq”. Hãy gõ chữ khác hoặc bấm Tất cả.')
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('')
  await expect(win.locator('.people-none')).toHaveCount(0)

  const add = win.getByRole('button', { name: 'Thêm người' })
  await add.focus()
  await win.keyboard.press('Enter')
  await expect(win.getByLabel('Họ tên')).toBeFocused()
  await win.keyboard.type('Lê Văn Phím')
  // T-88 (T-86 finding 6): typed text is not dropped by Escape without asking first.
  const form = win.getByRole('region', { name: 'Thêm người' })
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await win.keyboard.press('Escape')
  await expect(ask).toBeVisible()
  await expect(ask.getByRole('button', { name: 'Ở lại' })).toBeFocused()
  await win.keyboard.press('Escape') // Escape in the question = Ở lại
  await expect(ask).toHaveCount(0)
  await expect(form.getByLabel('Họ tên')).toHaveValue('Lê Văn Phím')
  await expect(form.getByLabel('Họ tên')).toBeFocused()
  await win.keyboard.press('Escape')
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(form).toHaveCount(0)
  await expect(add).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(form.getByLabel('Họ tên')).toHaveValue('')
  await win.keyboard.press('Escape') // nothing typed: closes at once
  await expect(form).toHaveCount(0)
  await expect(ask).toHaveCount(0)
  await expect(add).toBeFocused()
  // T-92 (T-84 finding 3): Huỷ with typed text asks first too.
  await win.keyboard.press('Enter')
  await form.getByLabel('Họ tên').fill('Lê Văn Huỷ')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(form.getByLabel('Họ tên')).toHaveValue('Lê Văn Huỷ')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(form).toHaveCount(0)
})
