// People page and people tile (plan 3 Task 5). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote, serializeNote } from '../../src/core/note'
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

// T-331 (gop-y-1 decisions 1-3, GOAL checks 1-3 and the US1 part of 10): the Chi phái track on the People page.
// Added to this spec's own temp church: a person in two families of two Chi phái, and a family with no Chi phái.
async function cpFixture() {
  const w = (folder: string, name: string, text: string) => writeFile(join(vault, folder, `${name}.md`), text)
  const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: "1980-05-10"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
  const M = (who: string) => `  - nguoi: "[[${who}]]"\n    vai: Chủ hộ\n    tu: "2018"\n`
  const CP = (ten: string) => `chi_phai:\n  - ten: "[[${ten}]]"\n    tu: "2018"\n`
  await w('Người', 'Tô Hai Nhà', P('Tô Hai Nhà'))
  await w('Người', 'Tô Không Chi Phái', P('Tô Không Chi Phái'))
  await w('Gia đình', 'Gia đình Tô Một', `---\nten: Gia đình Tô Một\n${CP('Chi phái 1')}thanh_vien:\n${M('Tô Hai Nhà')}---\n`)
  await w('Gia đình', 'Gia đình Tô Hai', `---\nten: Gia đình Tô Hai\n${CP('Chi phái 2')}thanh_vien:\n${M('Tô Hai Nhà')}---\n`)
  await w('Gia đình', 'Gia đình Không Chi Phái', `---\nten: Gia đình Không Chi Phái\nthanh_vien:\n${M('Tô Không Chi Phái')}---\n`)
}
// Who has no Chi phái, read from the files with the same core rule.
async function noCpCount() {
  const { parseFamily } = await import('../../src/core/families')
  const { peopleChiPhai } = await import('../../src/core/chiphai')
  const fams = await Promise.all((await readdir(join(vault, 'Gia đình'))).filter(f => f.endsWith('.md')).map(async f => {
    const n = parseNote(await readFile(join(vault, 'Gia đình', f), 'utf8'))
    return { rel: `Gia đình/${f}`, name: f.slice(0, -3), data: n.data, body: n.body, error: n.error, mtimeMs: 0 }
  }))
  const m = peopleChiPhai(fams.filter(r => !r.error).map(parseFamily))
  return (await readdir(join(vault, 'Người'))).filter(f => f.endsWith('.md')).filter(f => !m.get(f.slice(0, -3).normalize('NFC'))?.size).length
}

test('Chi phái filter: count equals the Chi phái page, a person in two Chi phái, Chưa có Chi phái, three filters together, keyboard', async () => {
  await cpFixture()
  const none = await noCpCount()
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await rail.getByRole('button', { name: 'Người' }).click()
  const status = (name: string) => win.locator('.people-filters').first().getByRole('button', { name, exact: true })
  const track = win.getByRole('group', { name: 'Lọc theo Chi phái' })
  const cp = (name: string) => track.getByRole('button', { name, exact: true })
  const count = win.locator('.people-count'), rows = win.locator('.people-table tbody tr')
  // Same track look as the status row: Mọi Chi phái first, the 8 fake Chi phái, Chưa có Chi phái last.
  await expect(track).toHaveClass(/people-filters/, { timeout: 15_000 })
  await expect(track.getByRole('button')).toHaveText(['Mọi Chi phái', ...Array.from({ length: 8 }, (_, i) => `Chi phái ${i + 1}`), 'Chưa có Chi phái'])
  await expect(cp('Mọi Chi phái')).toHaveAttribute('aria-pressed', 'true')

  // Check 1: Tất cả + one Chi phái = the people count on that Chi phái's page.
  await status('Tất cả').click()
  await cp('Chi phái 1').click()
  await expect(cp('Chi phái 1')).toHaveAttribute('aria-pressed', 'true')
  const onPeople = Number((await count.textContent())!.replace(/\D/g, ''))
  expect(onPeople).toBeGreaterThan(0)
  await expect(rows).toHaveCount(onPeople)
  await rail.getByRole('button', { name: 'Chi phái' }).click()
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name: 'Chi phái 1', exact: true }).click()
  await expect(win.locator('.chiphai-count')).toHaveText(new RegExp(`· ${onPeople} người$`))
  await rail.getByRole('button', { name: 'Người' }).click()
  await expect(cp('Chi phái 1')).toHaveAttribute('aria-pressed', 'true') // the rail keeps it too

  // Check 2: a person in two families of two Chi phái is in both; Chưa có Chi phái = no family, or a family with no Chi phái.
  const search = win.getByRole('searchbox', { name: 'Tìm người' })
  await search.fill('to hai nha')
  await expect(rows).toHaveCount(1)
  await cp('Chi phái 2').click()
  await expect(rows).toHaveCount(1)
  await cp('Chi phái 3').click()
  await expect(rows).toHaveCount(0)
  // Nobody matches: the sentence names only the filters that are on.
  await expect(win.locator('.people-none')).toHaveText('Không có ai khớp các lựa chọn lọc. Hãy bấm Mọi Chi phái hoặc xoá chữ trong ô tìm.')
  await status('Trong').click()
  await expect(win.locator('.people-none')).toHaveText('Không có ai khớp các lựa chọn lọc. Hãy bấm Tất cả, bấm Mọi Chi phái hoặc xoá chữ trong ô tìm.')
  await search.fill('')
  await status('Tất cả').click()
  await cp('Chưa có Chi phái').click()
  await expect(rows).toHaveCount(none)
  await expect(count).toHaveText(`${none} người`)
  await expect(rows.filter({ hasText: 'Tô Không Chi Phái' })).toHaveCount(1)
  await expect(rows.filter({ hasText: 'Tô Hai Nhà' })).toHaveCount(0)

  // Three filters together: status Trong + Chi phái 1 + search.
  await cp('Chi phái 1').click()
  await status('Trong').click()
  const trong = await rows.count()
  expect(trong).toBeGreaterThan(0)
  expect(trong).toBeLessThanOrEqual(onPeople)
  await expect(rows.and(win.locator('[data-group="trong"]'))).toHaveCount(trong)
  await search.fill('to hai')
  await expect(rows.filter({ hasText: 'Tô Hai Nhà' })).toHaveCount(1)
  await search.fill('')

  // Keyboard: Tab walks the track, Enter or Space presses, the focus ring shows.
  await cp('Mọi Chi phái').focus()
  await win.keyboard.press('Tab')
  await expect(cp('Chi phái 1')).toBeFocused()
  await win.keyboard.press('Tab')
  await expect(cp('Chi phái 2')).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(cp('Chi phái 2')).toHaveAttribute('aria-pressed', 'true')
  expect(await cp('Chi phái 2').evaluate(e => getComputedStyle(e).outlineStyle)).not.toBe('none')
  await cp('Chưa có Chi phái').focus()
  await win.keyboard.press(' ')
  await expect(cp('Chưa có Chi phái')).toHaveAttribute('aria-pressed', 'true')
})

test('Chi phái filter is kept: Quay lại keeps it, a renamed Chi phái falls back to Mọi Chi phái, Đổi Hội Thánh resets it', async () => {
  await cpFixture()
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await rail.getByRole('button', { name: 'Người' }).click()
  const track = win.getByRole('group', { name: 'Lọc theo Chi phái' })
  const cp = (name: string) => track.getByRole('button', { name, exact: true })
  const rows = win.locator('.people-table tbody tr')
  await cp('Chi phái 1').click({ timeout: 15_000 })
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('to hai nha')
  await rows.getByRole('button', { name: 'Tô Hai Nhà' }).click()
  await expect(win.locator('.page[data-page="person"]')).toBeVisible()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(cp('Chi phái 1')).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(1)
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('')

  // Rename the chosen Chi phái on its page: the People page shows Mọi Chi phái and the people of the status filter, never an empty page.
  await rail.getByRole('button', { name: 'Chi phái' }).click()
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name: 'Chi phái 1', exact: true }).click()
  await win.getByRole('button', { name: 'Đổi tên' }).click()
  const ren = win.getByRole('form', { name: 'Đổi tên Chi phái' })
  await ren.getByLabel('Tên mới').fill('Chi phái Một Mới')
  await ren.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Một Mới')
  await rail.getByRole('button', { name: 'Người' }).click()
  await expect(cp('Chi phái Một Mới')).toBeVisible()
  await expect(cp('Chi phái 1')).toHaveCount(0)
  await expect(cp('Mọi Chi phái')).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(await insideCount(vault))

  // Leaving the church sets the filter back (the next church starts with Mọi Chi phái).
  await cp('Chi phái 2').click()
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await win.getByRole('button', { name: 'Tam Dân' }).click()
  await rail.getByRole('button', { name: 'Người' }).click()
  await expect(cp('Mọi Chi phái')).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
  await expect(cp('Chi phái 2')).toHaveAttribute('aria-pressed', 'false')
})

test('a church with no Chi phái shows no Chi phái track', async () => {
  // Every family link to a Chi phái removed, and no Chi phái note: no name at all.
  for (const f of await readdir(join(vault, 'Chi phái'))) await rm(join(vault, 'Chi phái', f), { force: true })
  for (const f of (await readdir(join(vault, 'Gia đình'))).filter(f => f.endsWith('.md'))) {
    const file = join(vault, 'Gia đình', f), n = parseNote(await readFile(file, 'utf8'))
    await writeFile(file, serializeNote(n, { ...n.data, chi_phai: [] }, n.body))
  }
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await expect(win.locator('.people-table tbody tr')).toHaveCount(await insideCount(vault), { timeout: 15_000 })
  await expect(win.getByRole('group', { name: 'Lọc theo Chi phái' })).toHaveCount(0)
})
