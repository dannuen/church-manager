// Chi phái pages (plan 4 Task 4, T-109). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseFamily } from '../../src/core/families'
import { lock, unlock } from './lock'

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
  await fixture()
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const pad = (n: number) => String(n).padStart(2, '0')
const now = new Date(), month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
const note = async (folder: string, name: string) => parseNote(await readFile(join(vault, folder, `${name}.md`), 'utf8'))

// A small Chi phái next to the fake church's 8: two current families (Tô Thị Hai is in both, counted once), a past member,
// an ended family, a family that moved to a Chi phái known only from links, and a broken Chi phái note.
const P = (name: string, status: string, birth: string) => `---\nho_ten: ${name}\nngay_sinh: "${birth}"\ntrang_thai:\n  - ten: ${status}\n    tu: "2010"\n---\n`
const F = (ten: string, cp: string, members: string) => `---\nten: ${ten}\ndia_chi: ""\nchi_phai:\n${cp}thanh_vien:\n${members}---\n`
const M = (who: string, vai: string, den = '') => `  - nguoi: "[[${who}]]"\n    vai: ${vai}\n    tu: "2018"\n${den ? `    den: "${den}"\n` : ''}`
const CP = (ten: string, den = '') => `  - ten: "[[${ten}]]"\n    tu: "2018"\n${den ? `    den: "${den}"\n` : ''}`
async function fixture() {
  const w = (folder: string, name: string, text: string) => writeFile(join(vault, folder, `${name}.md`), text)
  await w('Người', 'Tô Văn Một', P('Tô Văn Một', 'Tín hữu', '1980-05-10'))
  await w('Người', 'Tô Thị Hai', P('Tô Thị Hai', 'Thân hữu', '2015-02-03'))
  await w('Người', 'Tô Văn Ba', P('Tô Văn Ba', 'Khách', '1990'))
  await w('Người', 'Tô Thị Bốn', P('Tô Thị Bốn', 'Tín hữu', '1970'))
  await w('Chi phái', 'Chi phái Tô', `---\nten: Chi phái Tô\ntruong:\n  - nguoi: "[[Tô Văn Một]]"\n    tu: "2018"\n---\nNhóm họp tối thứ Sáu.\n`)
  await w('Chi phái', 'Chi phái Hỏng', `---\nten: "Chi phái Hỏng\ntruong: []\n---\n`)
  await w('Gia đình', 'Gia đình Tô Văn Một', F('Gia đình Tô Văn Một', CP('Chi phái Tô'), M('Tô Văn Một', 'Chủ hộ') + M('Tô Thị Hai', 'Con') + M('Tô Thị Bốn', 'Bà', '2020')))
  await w('Gia đình', 'Gia đình Tô Văn Ba', F('Gia đình Tô Văn Ba', CP('Chi phái Tô'), M('Tô Văn Ba', 'Chủ hộ') + M('Tô Thị Hai', 'Cháu')))
  await w('Gia đình', 'Gia đình Tô Cũ', F('Gia đình Tô Cũ', CP('Chi phái Tô'), M('Tô Văn Ba', 'Chủ hộ', '2019')))
  await w('Gia đình', 'Gia đình Tô Xa', F('Gia đình Tô Xa', CP('Chi phái Tô', '2022') + `  - ten: "[[Chi phái Lẻ]]"\n    tu: "2022"\n`, M('Tô Thị Bốn', 'Chủ hộ')))
}

async function openList(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' }).click()
  await expect(win.getByRole('heading', { name: 'Chi phái', exact: true })).toBeVisible()
  return win
}
const row = (win: Page, name: string) => win.locator('.chiphai-table tbody tr').filter({ has: win.getByRole('button', { name, exact: true }) })
async function openCp(win: Page, name: string) {
  await row(win, name).getByRole('button', { name, exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText(name)
  return win.locator('.page[data-page="chiphai"]')
}

test('Chi phái list: Trưởng, family count and people count (current members only), a link-only Chi phái and a broken note; Thêm Chi phái', async () => {
  // Expected counts from the files: not-ended families by their current Chi phái, distinct current members.
  const fams = await Promise.all((await readdir(join(vault, 'Gia đình'))).filter(f => f.endsWith('.md')).map(async f => {
    const n = parseNote(await readFile(join(vault, 'Gia đình', f), 'utf8'))
    return parseFamily({ rel: `Gia đình/${f}`, name: f.slice(0, -3), data: n.data, body: n.body, error: n.error, mtimeMs: 0 })
  }))
  const win = await openList()
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' })).toHaveAttribute('aria-current', 'page')
  for (let i = 1; i <= 8; i++) {
    const name = `Chi phái ${i}`, fs = fams.filter(f => !f.ended && f.chiPhai === name)
    const people = new Set(fs.flatMap(f => f.members.map(m => m.person)))
    expect(fs.length).toBeGreaterThan(0)
    await expect(row(win, name).locator('td.count-families')).toHaveText(String(fs.length))
    await expect(row(win, name).locator('td.count-people')).toHaveText(String(people.size))
    await expect(row(win, name).locator('td.leader')).not.toHaveText('Chưa có Trưởng')
  }
  const to = row(win, 'Chi phái Tô')
  await expect(to.locator('td.leader')).toHaveText('Tô Văn Một')
  await expect(to.locator('td.count-families')).toHaveText('2')
  await expect(to.locator('td.count-people')).toHaveText('3')
  const le = row(win, 'Chi phái Lẻ')
  await expect(le).toContainText('Chưa có ghi chú')
  await expect(le.locator('td.count-families')).toHaveText('1')
  await expect(le.locator('td.count-people')).toHaveText('1')
  await expect(row(win, 'Chi phái Hỏng').locator('td.leader')).toHaveText('Ghi chú có lỗi')

  // Thêm Chi phái: refused names write nothing; a free name makes `Chi phái/<tên>.md` with ten and truong.
  const before = (await readdir(join(vault, 'Chi phái'))).sort(), log0 = await logText()
  await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  const form = win.getByRole('form', { name: 'Thêm Chi phái' })
  await expect(form.getByLabel('Tên Chi phái')).toBeFocused()
  await form.getByLabel('Tên Chi phái').fill('chi phái tô')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Đã có một gia đình hoặc Chi phái tên này. Hãy đặt tên khác, ví dụ thêm tên đường hoặc một chữ ngắn để phân biệt. Không có gì bị ghi đè.')
  await form.getByLabel('Tên Chi phái').fill('Chi phái A:B')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Tên không được có các ký tự')
  await form.getByLabel('Tên Chi phái').fill('   ')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy gõ tên.') // T-132 (b)
  await win.waitForTimeout(300)
  expect((await readdir(join(vault, 'Chi phái'))).sort()).toEqual(before)
  expect(await logText()).toBe(log0)
  await form.getByLabel('Tên Chi phái').fill('Chi phái Mới')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(row(win, 'Chi phái Mới')).toBeVisible()
  const n = await note('Chi phái', 'Chi phái Mới')
  expect(Object.keys(n.data)).toEqual(['ten', 'truong'])
  expect(n.data).toEqual({ ten: 'Chi phái Mới', truong: [] })
  await expect(row(win, 'Chi phái Mới').locator('td.leader')).toHaveText('Chưa có Trưởng')
  await expect(row(win, 'Chi phái Mới').locator('td.count-families')).toHaveText('0')
  await expect.poll(logText).toContain('Thêm Chi phái: [[Chi phái Mới]]')
})

test('Chi phái page: Theo gia đình, Theo người sortable by each column, Đổi Trưởng Chi phái keeps the old one under Các Trưởng trước', async () => {
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.chiphai-leader')).toContainText('Tô Văn Một')
  await expect(page.locator('.chiphai-body')).toHaveText('Nhóm họp tối thứ Sáu.')

  // Theo gia đình: the two current families with their current members; not the ended one, nor the one that moved.
  const byFam = page.getByRole('region', { name: 'Theo gia đình' })
  await expect(byFam.locator('li.chiphai-family')).toHaveCount(2)
  await expect(byFam.getByRole('button', { name: 'Gia đình Tô Văn Một', exact: true })).toBeVisible()
  await expect(byFam.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true })).toBeVisible()
  await expect(byFam).not.toContainText('Gia đình Tô Cũ')
  await expect(byFam).not.toContainText('Tô Thị Bốn')

  // Theo người: each person once.
  await page.getByRole('button', { name: 'Theo người' }).click()
  const table = page.locator('.chiphai-people')
  const names = () => table.locator('tbody tr td:first-child').allTextContents()
  await expect(table.locator('thead th')).toHaveText(['Họ tên', 'Tuổi', 'Sinh nhật', 'Lớp', 'Trạng thái'])
  await expect.poll(names).toEqual(['Tô Thị Hai', 'Tô Văn Ba', 'Tô Văn Một'])
  await expect(table.locator('tbody tr').nth(0).locator('td').nth(2)).toHaveText('2015-02-03')
  await expect(table.locator('tbody tr').nth(0).locator('td').nth(3)).not.toHaveText('')
  const sort = async (col: string, want: string[]) => { await table.getByRole('button', { name: col, exact: true }).click(); await expect.poll(names).toEqual(want) }
  await sort('Họ tên', ['Tô Văn Một', 'Tô Văn Ba', 'Tô Thị Hai']) // already ascending: a second click turns it
  await expect(table.locator('th', { hasText: 'Họ tên' })).toHaveAttribute('aria-sort', 'descending')
  await sort('Tuổi', ['Tô Thị Hai', 'Tô Văn Ba', 'Tô Văn Một'])
  await sort('Tuổi', ['Tô Văn Một', 'Tô Văn Ba', 'Tô Thị Hai'])
  await sort('Sinh nhật', ['Tô Thị Hai', 'Tô Văn Một', 'Tô Văn Ba']) // by month, then day; no month last
  await sort('Sinh nhật', ['Tô Văn Một', 'Tô Thị Hai', 'Tô Văn Ba'])
  await sort('Lớp', ['Tô Thị Hai', 'Tô Văn Ba', 'Tô Văn Một'])
  await sort('Lớp', ['Tô Văn Một', 'Tô Văn Ba', 'Tô Thị Hai'])
  await sort('Trạng thái', ['Tô Văn Ba', 'Tô Thị Hai', 'Tô Văn Một']) // Khách, Thân hữu, Tín hữu
  await sort('Trạng thái', ['Tô Văn Một', 'Tô Thị Hai', 'Tô Văn Ba'])
  await expect(table.locator('th', { hasText: 'Trạng thái' })).toHaveAttribute('aria-sort', 'descending')

  // Đổi Trưởng Chi phái: a bad date and a person not in Người are refused; a blank date is this month.
  const file = join(vault, 'Chi phái', 'Chi phái Tô.md'), text0 = await readFile(file, 'utf8')
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await expect(form.getByLabel('Trưởng mới')).toBeFocused()
  await form.getByLabel('Trưởng mới').fill('Người Không Có')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy chọn một người có trong danh sách Người.')
  await form.getByLabel('Trưởng mới').fill('Tô Văn Ba')
  await form.getByLabel('Từ ngày').fill('2026-13')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Ngày chưa đúng. Hãy gõ năm, năm-tháng hoặc năm-tháng-ngày, ví dụ 2026-11.')
  await win.waitForTimeout(300)
  expect(await readFile(file, 'utf8')).toBe(text0)
  await form.getByLabel('Từ ngày').fill('')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.chiphai-leader')).toContainText('Tô Văn Ba')
  const past = page.getByRole('region', { name: 'Các Trưởng trước' })
  await expect(past).toContainText(`Tô Văn Một · từ 2018 · đến ${month}`)
  const n = await note('Chi phái', 'Chi phái Tô')
  expect(n.data.truong).toEqual([{ nguoi: '[[Tô Văn Một]]', tu: '2018', den: month }, { nguoi: '[[Tô Văn Ba]]', tu: month }])
  expect(n.body).toBe('Nhóm họp tối thứ Sáu.\n')
  await expect.poll(logText).toContain('Đổi Trưởng Chi phái [[Chi phái Tô]] → [[Tô Văn Ba]]')

  // Sửa ghi chú: the notes only.
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  await page.getByLabel('Ghi chú chung').fill('Họp tối thứ Bảy.')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.chiphai-body')).toHaveText('Họp tối thứ Bảy.')
  expect((await note('Chi phái', 'Chi phái Tô')).data.truong).toHaveLength(2)
  await expect.poll(logText).toContain('Sửa Chi phái [[Chi phái Tô]]')
})

test('A link-only Chi phái shows Tạo ghi chú, then Đổi tên; renaming refuses a taken name and every family link follows; a broken note is read-only', async () => {
  const win = await openList()
  let page = await openCp(win, 'Chi phái Lẻ')
  await expect(page.getByRole('button', { name: 'Đổi tên' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Đổi Trưởng Chi phái' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Theo gia đình' }).getByRole('button', { name: 'Gia đình Tô Xa' })).toBeVisible()
  await page.getByRole('button', { name: 'Tạo ghi chú' }).click()
  await expect(page.getByRole('button', { name: 'Đổi tên' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tạo ghi chú' })).toHaveCount(0)
  expect((await note('Chi phái', 'Chi phái Lẻ')).data).toEqual({ ten: 'Chi phái Lẻ', truong: [] })
  await expect.poll(logText).toContain('Thêm Chi phái: [[Chi phái Lẻ]]')

  // Rename Chi phái Tô: names another note uses are refused before anything is saved.
  await win.getByRole('button', { name: 'Quay lại' }).click()
  page = await openCp(win, 'Chi phái Tô')
  const file = join(vault, 'Chi phái', 'Chi phái Tô.md'), text0 = await readFile(file, 'utf8'), log0 = await logText()
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const ren = page.getByRole('form', { name: 'Đổi tên Chi phái' })
  for (const taken of ['chi phái 1', 'Tô Văn Một', 'GIA ĐÌNH TÔ XA']) {
    await ren.getByLabel('Tên mới').fill(taken)
    await ren.getByRole('button', { name: 'Lưu' }).click()
    await expect(ren.getByRole('alert')).toHaveText('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
  }
  await ren.getByLabel('Tên mới').fill('Chi phái A/B')
  await ren.getByRole('button', { name: 'Lưu' }).click()
  await expect(ren.getByRole('alert')).toContainText('Tên không được có các ký tự')
  await win.waitForTimeout(300)
  expect(await readFile(file, 'utf8')).toBe(text0)
  expect(await logText()).toBe(log0)
  await ren.getByLabel('Tên mới').fill('Chi phái Tô Mới')
  await ren.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tô Mới')
  expect(await readFile(file, 'utf8').catch(() => null)).toBeNull()
  expect((await note('Chi phái', 'Chi phái Tô Mới')).data.ten).toBe('Chi phái Tô Mới')
  await expect.poll(async () => (await note('Gia đình', 'Gia đình Tô Văn Một')).data.chi_phai).toEqual([{ ten: '[[Chi phái Tô Mới]]', tu: '2018' }])
  expect((await note('Gia đình', 'Gia đình Tô Xa')).data.chi_phai).toEqual([{ ten: '[[Chi phái Tô Mới]]', tu: '2018', den: '2022' }, { ten: '[[Chi phái Lẻ]]', tu: '2022' }])
  await expect.poll(logText).toContain('Đổi tên Chi phái Tô → Chi phái Tô Mới')
  await expect(page.getByRole('region', { name: 'Theo gia đình' }).locator('li.chiphai-family')).toHaveCount(2)

  // A broken Chi phái note: the warning and no button that writes.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' }).click()
  page = await openCp(win, 'Chi phái Hỏng')
  await expect(page.getByRole('alert')).toHaveText('Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.')
  for (const b of ['Lưu', 'Đổi Trưởng Chi phái', 'Đổi tên', 'Sửa ghi chú', 'Tạo ghi chú']) await expect(page.getByRole('button', { name: b, exact: true })).toHaveCount(0)
})

test('T-130: a Trưởng written by hand as one link is shown as the current Trưởng; Đổi Trưởng Chi phái keeps it under Các Trưởng trước', async () => {
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha', 'Tín hữu', '1975'))
  await writeFile(join(vault, 'Người', 'Lê Văn Mới.md'), P('Lê Văn Mới', 'Tín hữu', '1990'))
  await writeFile(join(vault, 'Chi phái', 'Chi phái Tay.md'), '---\nten: Chi phái Tay\ntruong: "[[Lê Văn Cha]]"\n---\n')
  const win = await openList()
  await expect(row(win, 'Chi phái Tay')).toContainText('Lê Văn Cha')
  const page = await openCp(win, 'Chi phái Tay')
  await expect(page.locator('.chiphai-leader')).toContainText('Lê Văn Cha')
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await form.getByLabel('Trưởng mới').fill('Lê Văn Mới')
  await form.getByLabel('Từ ngày').fill('2026-11')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.chiphai-leader')).toContainText('Lê Văn Mới')
  await expect(page.getByRole('region', { name: 'Các Trưởng trước' })).toContainText('Lê Văn Cha')
  expect((await note('Chi phái', 'Chi phái Tay')).data.truong).toEqual([{ nguoi: '[[Lê Văn Cha]]', den: '2026-11' }, { nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }])
})

test('T-132: Sửa ghi chú never overwrites an Obsidian edit made while the form was open; the typed text stays for Thử lại', async () => {
  await writeFile(join(vault, 'Người', 'Hỏng Thử.md'), `---\nho_ten: "Hỏng Thử\n---\n`)
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  // (a) of the brief: a person whose note is broken is not offered as Trưởng mới.
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  await expect(page.locator('#chiphai-people option[value="Tô Văn Ba"]')).toHaveCount(1)
  await expect(page.locator('#chiphai-people option[value="Hỏng Thử"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Huỷ' }).click()
  const file = join(vault, 'Chi phái', 'Chi phái Tô.md')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  await page.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  // Obsidian appends a line; the page reads it (the watcher), then the pastor presses Lưu.
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng thêm ngoài Ắ.\n')
  await expect(page.locator('.chiphai-body')).toContainText('Dòng thêm ngoài Ắ.')
  await win.waitForTimeout(3000)
  const log0 = await logText()
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect(await readFile(file, 'utf8')).toContain('Dòng thêm ngoài Ắ.')
  expect(await logText()).not.toContain('Sửa Chi phái [[Chi phái Tô]]')
  expect(log0).not.toContain('Sửa Chi phái [[Chi phái Tô]]')
  await expect(page.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  // Lưu again, after the warning: saved from the new copy.
  await page.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng thêm ngoài Ắ.')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Ghi chú chung')).toHaveCount(0)
  expect((await note('Chi phái', 'Chi phái Tô')).body).toBe('Gõ trong ứng dụng.\nDòng thêm ngoài Ắ.')
  await expect.poll(logText).toContain('Sửa Chi phái [[Chi phái Tô]]')
})

test('T-136: a first Lưu that fails for another reason (file held by another program) does not let the next Lưu save over an Obsidian edit', async () => {
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const file = join(vault, 'Chi phái', 'Chi phái Tô.md')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng thêm ngoài Ắ.\n')
  await expect(page.locator('.chiphai-body')).toContainText('Dòng thêm ngoài Ắ.')
  await win.waitForTimeout(1000)
  const ps = await lock(file)
  try {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toHaveText(/^Không làm được việc này/)
  } finally { await unlock(ps) }
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect(await readFile(file, 'utf8')).toContain('Dòng thêm ngoài Ắ.')
  await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  await form.getByRole('button', { name: 'Lưu' }).click() // after the warning: saves
  await expect(form).toHaveCount(0)
  expect((await note('Chi phái', 'Chi phái Tô')).body).toBe('Gõ trong ứng dụng.')
})

test('T-136: Chi phái note deleted outside while Sửa ghi chú is open: Lưu says so, keeps the typed text and makes no file', async () => {
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const file = join(vault, 'Chi phái', 'Chi phái Tô.md')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await rm(file)
  await win.waitForTimeout(1500)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(/^Không tìm thấy ghi chú này nữa/)
  await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  expect(await readdir(join(vault, 'Chi phái'))).not.toContain('Chi phái Tô.md')
})

// T-332 (docs/plans/gop-y-1.md decision 9; GOAL checks 5 and 10): Bỏ khỏi Chi phái, by keyboard.
test('Bỏ khỏi Chi phái: Escape and Huỷ change nothing, a bad or early date writes nothing, Lưu sets only den with one log line; Sửa and Đổi Chi phái still work', async () => {
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const card = (name: string) => page.locator('.chiphai-family').filter({ has: win.getByRole('button', { name, exact: true }) })
  const leaveBtn = (name: string) => card(name).getByRole('button', { name: 'Bỏ khỏi Chi phái' })
  const file0 = await readFile(join(vault, 'Gia đình', 'Gia đình Tô Văn Ba.md'), 'utf8'), log0 = await logText()
  await expect(page.getByRole('button', { name: 'Bỏ khỏi Chi phái' })).toHaveCount(2)

  // Escape: closes the form, focus back on that row's button, nothing written.
  await leaveBtn('Gia đình Tô Văn Ba').focus()
  await win.keyboard.press('Enter')
  const form = page.getByRole('form', { name: 'Bỏ Gia đình Tô Văn Ba khỏi Chi phái' })
  await expect(form.getByLabel('Đến ngày')).toBeFocused()
  await win.keyboard.type('2020')
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
  await expect(leaveBtn('Gia đình Tô Văn Ba')).toBeFocused()
  // Huỷ, reached by Tab: the same.
  await win.keyboard.press('Enter')
  await expect(form.getByLabel('Đến ngày')).toBeFocused()
  await win.keyboard.press('Tab'); await win.keyboard.press('Tab')
  await expect(form.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(form).toHaveCount(0)
  await expect(leaveBtn('Gia đình Tô Văn Ba')).toBeFocused()

  // A date that is not a date, then one before the stay began (2018): refused, nothing written.
  await win.keyboard.press('Enter')
  await win.keyboard.type('tháng sau')
  await win.keyboard.press('Enter')
  await expect(form.getByRole('alert')).toHaveText('Ngày chưa đúng. Hãy gõ năm, năm-tháng hoặc năm-tháng-ngày, ví dụ 2026-11.')
  await form.getByLabel('Đến ngày').fill('2017-12')
  await win.keyboard.press('Enter')
  await expect(form.getByRole('alert')).toHaveText('Ngày này sớm hơn ngày bắt đầu (từ 2018). Hãy gõ một ngày từ 2018 trở về sau.')
  await win.waitForTimeout(300)
  expect(await readFile(join(vault, 'Gia đình', 'Gia đình Tô Văn Ba.md'), 'utf8')).toBe(file0)
  expect(await logText()).toBe(log0)

  // Empty date = this month. Lưu: the row leaves, the focus goes to the other family's button.
  await form.getByLabel('Đến ngày').fill('')
  await win.keyboard.press('Enter')
  await expect(card('Gia đình Tô Văn Ba')).toHaveCount(0)
  await expect(page.locator('.chiphai-count')).toHaveText('1 gia đình · 2 người')
  await expect(leaveBtn('Gia đình Tô Văn Một')).toBeFocused()
  const before = parseNote(file0), after = await note('Gia đình', 'Gia đình Tô Văn Ba')
  expect(Object.keys(after.data)).toEqual(Object.keys(before.data))
  expect(after.data.chi_phai).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: month }])
  expect(after.data.thanh_vien).toEqual(before.data.thanh_vien)
  expect(after.body).toBe(before.body)
  await expect.poll(logText).toContain('[[Gia đình Tô Văn Ba]] rời [[Chi phái Tô]]')
  expect((await logText()).split('[[Gia đình Tô Văn Ba]] rời [[Chi phái Tô]]').length).toBe(2) // exactly one line

  // The family page says Chưa có Chi phái; Sửa saves the address without asking for a Chi phái.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true }).click()
  const fam = win.locator('.page[data-page="family"]')
  await expect(fam.locator('.family-chiphai')).toHaveText('Chưa có Chi phái')
  await fam.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = fam.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Địa chỉ').fill('5 Hùng Vương')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(fam.locator('.family-address')).toHaveText('Địa chỉ: 5 Hùng Vương')
  expect((await note('Gia đình', 'Gia đình Tô Văn Ba')).data.chi_phai).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: month }])
  await expect(fam.locator('.family-chiphai')).toHaveText('Chưa có Chi phái')

  // Added back (Đổi Chi phái only appends): the old stay keeps its dates.
  await fam.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = fam.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption('Chi phái Tô')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(fam.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái Tô')
  expect((await note('Gia đình', 'Gia đình Tô Văn Ba')).data.chi_phai).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: month }, { ten: '[[Chi phái Tô]]', tu: month }])
})

// T-333 (docs/plans/gop-y-1.md decisions 6 to 8, 14; GOAL checks 4, 6, 10): Thêm gia đình, the picker.
// Extra families for these tests: one that left Chi phái Lẻ in 2023 (no Chi phái now), one in Chi phái Lẻ, one whose stay ends in 2099.
async function morePeople() {
  const w = (folder: string, name: string, text: string) => writeFile(join(vault, folder, `${name}.md`), text)
  await w('Người', 'Khổng Văn Hùng', P('Khổng Văn Hùng', 'Tín hữu', '1975'))
  await w('Người', 'Vũ Thị Năm', P('Vũ Thị Năm', 'Tín hữu', '1982'))
  await w('Gia đình', 'Gia đình Khổng Văn Hùng', F('Gia đình Khổng Văn Hùng', CP('Chi phái Lẻ', '2023'), M('Khổng Văn Hùng', 'Chủ hộ')))
  await w('Gia đình', 'Gia đình Vũ Thị Năm', F('Gia đình Vũ Thị Năm', CP('Chi phái Lẻ'), M('Vũ Thị Năm', 'Chủ hộ')))
}
const pickerOf = (win: Page) => win.getByRole('region', { name: 'Thêm gia đình' })
const pickRow = (win: Page, name: string) => pickerOf(win).locator('li').filter({ has: win.getByRole('checkbox', { name, exact: true }) })
const cpOf = async (name: string) => (await note('Gia đình', name)).data.chi_phai
const addLines = async () => (await logText()).split('\n').filter(l => l.includes('gia đình vào [[Chi phái Tô]]'))

test('Thêm gia đình: rows say their Chi phái, search without accents, the count, a too-early date writes nothing, Lưu moves both with one log line; by keyboard', async () => {
  await morePeople()
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const open = page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' })
  const files0 = await Promise.all(['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng'].map(n => readFile(join(vault, 'Gia đình', `${n}.md`), 'utf8'))), log0 = await logText()

  // Escape closes it without a question and puts the focus back on Thêm gia đình.
  await open.focus(); await win.keyboard.press('Enter')
  const picker = pickerOf(win)
  await expect(picker.getByLabel('Tìm gia đình')).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' })).toBeFocused()

  await win.keyboard.press('Enter')
  await expect(picker.getByLabel('Tìm gia đình')).toBeFocused()
  // Families already here and ended families are not offered; each row says its Chi phái now.
  await expect(picker.getByRole('checkbox', { name: 'Gia đình Tô Văn Một', exact: true })).toHaveCount(0)
  await expect(picker.getByRole('checkbox', { name: 'Gia đình Tô Văn Ba', exact: true })).toHaveCount(0)
  await expect(picker.getByRole('checkbox', { name: 'Gia đình Tô Cũ', exact: true })).toHaveCount(0)
  await expect(pickRow(win, 'Gia đình Tô Xa').locator('.chiphai-pick-cp')).toHaveText('Chi phái Lẻ')
  await expect(pickRow(win, 'Gia đình Khổng Văn Hùng').locator('.chiphai-pick-cp')).toHaveText('Chưa có Chi phái')
  await expect(picker.locator('.chiphai-pick-count')).toHaveText('Hãy chọn ít nhất một gia đình.')
  await expect(picker.getByRole('button', { name: 'Lưu' })).toBeDisabled()

  // Search without accents; Tab to the box, Space ticks it.
  await win.keyboard.type('khong van hung')
  await expect(picker.getByRole('checkbox')).toHaveCount(1)
  await win.keyboard.press('Tab'); await win.keyboard.press('Space')
  await expect(picker.locator('.chiphai-pick-count')).toHaveText('Sẽ thêm 1 gia đình vào Chi phái Tô.')
  await picker.getByLabel('Tìm gia đình').fill('zzzz')
  await expect(picker.getByText('Không có gia đình nào khớp “zzzz”.')).toBeVisible()
  await picker.getByLabel('Tìm gia đình').fill('to xa')
  await picker.getByRole('checkbox', { name: 'Gia đình Tô Xa', exact: true }).check()
  await picker.getByLabel('Tìm gia đình').fill('')
  await expect(picker.getByRole('checkbox', { name: 'Gia đình Khổng Văn Hùng', exact: true })).toBeChecked() // a filtered-out tick stays
  await expect(picker.locator('.chiphai-pick-count')).toHaveText('Sẽ thêm 2 gia đình vào Chi phái Tô, trong đó 1 gia đình chuyển từ Chi phái khác.')

  // A date before Gia đình Khổng Văn Hùng left Chi phái Lẻ (2023): refused before any file is written.
  await picker.getByLabel('Từ ngày').fill('2022-06')
  await picker.getByLabel('Từ ngày').press('Enter')
  await expect(picker.getByRole('alert')).toHaveText('Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của Gia đình Khổng Văn Hùng (2023). Hãy gõ một ngày từ 2023 trở về sau, hoặc bỏ chọn gia đình đó.')
  await win.waitForTimeout(300)
  expect(await Promise.all(['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng'].map(n => readFile(join(vault, 'Gia đình', `${n}.md`), 'utf8')))).toEqual(files0)
  expect(await logText()).toBe(log0)

  // Empty date = this month. Tab to Lưu, Enter: closed, focus back, both families here, old stays kept with an end date.
  await picker.getByLabel('Từ ngày').fill('')
  await win.keyboard.press('Tab')
  await expect(picker.getByRole('button', { name: 'Lưu' })).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(picker).toHaveCount(0)
  await expect(page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' })).toBeFocused()
  await expect(page.locator('.chiphai-count')).toHaveText('4 gia đình · 5 người')
  expect(await cpOf('Gia đình Tô Xa')).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: '2022' }, { ten: '[[Chi phái Lẻ]]', tu: '2022', den: month }, { ten: '[[Chi phái Tô]]', tu: month }])
  expect(await cpOf('Gia đình Khổng Văn Hùng')).toEqual([{ ten: '[[Chi phái Lẻ]]', tu: '2018', den: '2023' }, { ten: '[[Chi phái Tô]]', tu: month }])
  await expect.poll(addLines).toEqual([expect.stringContaining('Thêm 2 gia đình vào [[Chi phái Tô]]: [[Gia đình Khổng Văn Hùng]], [[Gia đình Tô Xa]]')])
  // Chi phái Lẻ no longer has Gia đình Tô Xa.
  await win.getByRole('button', { name: 'Xem tất cả Chi phái' }).click()
  const le = await openCp(win, 'Chi phái Lẻ')
  await expect(le.locator('.chiphai-family')).toHaveText([/Gia đình Vũ Thị Năm/])
})

test('Thêm gia đình after Bỏ khỏi Chi phái: the family comes back, no earlier than its end; the family page refuses an early Đổi Chi phái and Sửa', async () => {
  await writeFile(join(vault, 'Gia đình', 'Gia đình Hẹn.md'), F('Gia đình Hẹn', CP('Chi phái Lẻ', '2099-01'), M('Tô Thị Bốn', 'Chủ hộ')))
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const card = page.locator('.chiphai-family').filter({ has: win.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true }) })
  await card.getByRole('button', { name: 'Bỏ khỏi Chi phái' }).click()
  await page.getByRole('form', { name: 'Bỏ Gia đình Tô Văn Ba khỏi Chi phái' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(card).toHaveCount(0)

  // The family page: Đổi Chi phái before the end just written is refused (no tick to undo there).
  await card.page().getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true }).click()
  const fam = win.locator('.page[data-page="family"]')
  await fam.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = fam.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption('Chi phái Tô')
  await move.getByLabel('Từ ngày').fill('2020')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(move.getByRole('alert')).toHaveText(`Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của Gia đình Tô Văn Ba (${month}). Hãy gõ một ngày từ ${month} trở về sau.`)
  expect(await cpOf('Gia đình Tô Văn Ba')).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: month }])
  await move.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('alertdialog').locator('button.drop').click() // the typed date is dropped on purpose

  // Sửa on a family whose stay ends in 2099: adding a Chi phái this month is refused.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('button', { name: 'Gia đình Hẹn', exact: true }).click()
  await fam.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = fam.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Chi phái').selectOption('Chi phái Tô')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toHaveText('Lịch sử Chi phái của Gia đình Hẹn có ngày 2099-01, sau tháng này, nên ở đây không chọn được Chi phái. Hãy để ô Chi phái là "Chưa có Chi phái", rồi bấm Đổi Chi phái trên trang gia đình và gõ một ngày từ 2099-01 trở về sau.') // T-342: Sửa has no date box
  expect(await cpOf('Gia đình Hẹn')).toEqual([{ ten: '[[Chi phái Lẻ]]', tu: '2018', den: '2099-01' }])
  await edit.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('alertdialog').locator('button.drop').click()

  // Back through Thêm gia đình: its row says Chưa có Chi phái; an earlier date is refused; empty date adds it back.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' }).click()
  const again = await openCp(win, 'Chi phái Tô')
  await again.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
  await expect(pickRow(win, 'Gia đình Tô Văn Ba').locator('.chiphai-pick-cp')).toHaveText('Chưa có Chi phái')
  await pickerOf(win).getByRole('checkbox', { name: 'Gia đình Tô Văn Ba', exact: true }).check()
  await pickerOf(win).getByLabel('Từ ngày').fill('2020')
  await pickerOf(win).getByRole('button', { name: 'Lưu' }).click()
  await expect(pickerOf(win).getByRole('alert')).toHaveText(`Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của Gia đình Tô Văn Ba (${month}). Hãy gõ một ngày từ ${month} trở về sau, hoặc bỏ chọn gia đình đó.`)
  await pickerOf(win).getByLabel('Từ ngày').fill('')
  await pickerOf(win).getByRole('button', { name: 'Lưu' }).click()
  await expect(pickerOf(win)).toHaveCount(0)
  await expect(again.locator('.chiphai-family').filter({ has: win.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true }) })).toHaveCount(1)
  expect(await cpOf('Gia đình Tô Văn Ba')).toEqual([{ ten: '[[Chi phái Tô]]', tu: '2018', den: month }, { ten: '[[Chi phái Tô]]', tu: month }])
  await expect.poll(addLines).toEqual([expect.stringContaining('Thêm 1 gia đình vào [[Chi phái Tô]]: [[Gia đình Tô Văn Ba]]')])
})

test('Thêm gia đình, check 6: an outside edit is named and never written over; a locked 2nd of 3 saves in part and Lưu again finishes with one log line', async () => {
  test.skip(process.platform !== 'win32', 'the lock case needs Windows')
  await morePeople()
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  await page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
  const picker = pickerOf(win)
  for (const n of ['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng']) await picker.getByRole('checkbox', { name: n, exact: true }).check()

  // Outside edit of a ticked family while the picker is open: refused and named, nothing written; Lưu again keeps the edit.
  const hung = join(vault, 'Gia đình', 'Gia đình Khổng Văn Hùng.md'), xa0 = await readFile(join(vault, 'Gia đình', 'Gia đình Tô Xa.md'), 'utf8')
  await writeFile(hung, (await readFile(hung, 'utf8')) + 'Viết trong Obsidian.\n')
  await win.waitForTimeout(600)
  await picker.getByRole('button', { name: 'Lưu' }).click()
  await expect(picker.getByRole('alert')).toHaveText('Chưa có gì thay đổi. Ghi chú Gia đình Khổng Văn Hùng vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Lưu.')
  expect(await readFile(join(vault, 'Gia đình', 'Gia đình Tô Xa.md'), 'utf8')).toBe(xa0)
  expect(await readFile(hung, 'utf8')).toContain('Viết trong Obsidian.')
  expect(await addLines()).toEqual([])
  await picker.getByRole('button', { name: 'Lưu' }).click()
  await expect(picker).toHaveCount(0)
  expect(await readFile(hung, 'utf8')).toContain('Viết trong Obsidian.')
  expect((await cpOf('Gia đình Khổng Văn Hùng') as unknown[]).at(-1)).toEqual({ ten: '[[Chi phái Tô]]', tu: month })
  await expect.poll(addLines).toHaveLength(1)

  // Three families from Chi phái Lẻ and none: the 2nd (in 'vi' order) is held by another program.
  await page.getByRole('button', { name: 'Gia đình Tô Văn Ba', exact: true }).waitFor()
  for (const n of ['Gia đình Tô Văn Ba', 'Gia đình Tô Văn Một']) {
    await page.locator('.chiphai-family').filter({ has: win.getByRole('button', { name: n, exact: true }) }).getByRole('button', { name: 'Bỏ khỏi Chi phái' }).click()
    await page.getByRole('form', { name: `Bỏ ${n} khỏi Chi phái` }).getByRole('button', { name: 'Lưu' }).click()
    await expect(page.getByRole('form', { name: `Bỏ ${n} khỏi Chi phái` })).toHaveCount(0)
  }
  await page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
  for (const n of ['Gia đình Tô Văn Ba', 'Gia đình Tô Văn Một', 'Gia đình Vũ Thị Năm']) await picker.getByRole('checkbox', { name: n, exact: true }).check()
  const one = join(vault, 'Gia đình', 'Gia đình Tô Văn Một.md'), one0 = await readFile(one, 'utf8')
  const ps = await lock(one, 'Read')
  try {
    await picker.getByRole('button', { name: 'Lưu' }).click()
    await expect(picker.getByRole('alert')).toHaveText('Đã lưu một phần. Một chương trình khác đang mở Gia đình Tô Văn Một, nên còn 2 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Lưu để làm nốt.')
    await expect(pickRow(win, 'Gia đình Tô Văn Ba').locator('.chiphai-pick-cp')).toHaveText('Đã ở Chi phái này')
    await expect(picker.getByRole('checkbox', { name: 'Gia đình Tô Văn Ba', exact: true })).toBeChecked()
    expect(await readFile(one, 'utf8')).toBe(one0)
  } finally { await unlock(ps) }
  await picker.getByRole('button', { name: 'Lưu' }).click()
  await expect(picker).toHaveCount(0)
  for (const n of ['Gia đình Tô Văn Ba', 'Gia đình Tô Văn Một', 'Gia đình Vũ Thị Năm']) {
    const list = await cpOf(n) as { ten: string; den?: string }[]
    expect(list.filter(e => e.ten === '[[Chi phái Tô]]' && !e.den), n).toHaveLength(1) // never twice
  }
  await expect.poll(addLines).toHaveLength(2) // one line for the stopped-then-finished Lưu
})

// T-340 (T-338 findings 1 and 3): Enter in Tìm gia đình must not save; a ticked family that cannot be read any more is named by count, not dropped silently.
test('T-340: Enter in Tìm gia đình saves nothing and keeps the picker open with its ticks; Enter in Từ ngày still saves', async () => {
  await morePeople()
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  await page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
  const picker = pickerOf(win)
  for (const n of ['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng']) await picker.getByRole('checkbox', { name: n, exact: true }).check()
  const names = ['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng']
  const files0 = await Promise.all(names.map(n => readFile(join(vault, 'Gia đình', `${n}.md`), 'utf8'))), log0 = await logText()
  await picker.getByLabel('Tìm gia đình').fill('vu thi')
  await picker.getByLabel('Tìm gia đình').press('Enter')
  await win.waitForTimeout(600)
  await expect(picker).toBeVisible()
  await expect(picker.getByLabel('Tìm gia đình')).toHaveValue('vu thi')
  await expect(picker.locator('.chiphai-pick-count')).toHaveText('Sẽ thêm 2 gia đình vào Chi phái Tô, trong đó 1 gia đình chuyển từ Chi phái khác.')
  expect(await Promise.all(names.map(n => readFile(join(vault, 'Gia đình', `${n}.md`), 'utf8')))).toEqual(files0)
  expect(await logText()).toBe(log0)
  // Enter in Từ ngày still saves (the form's own submit).
  await picker.getByLabel('Từ ngày').press('Enter')
  await expect(picker).toHaveCount(0)
  await expect.poll(addLines).toEqual([expect.stringContaining('Thêm 2 gia đình vào [[Chi phái Tô]]: [[Gia đình Khổng Văn Hùng]], [[Gia đình Tô Xa]]')])
})

test('T-340: ticked families deleted or broken outside are counted in a plain sentence; Lưu saves only the readable one', async () => {
  await morePeople()
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  await page.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
  const picker = pickerOf(win)
  for (const n of ['Gia đình Tô Xa', 'Gia đình Khổng Văn Hùng', 'Gia đình Vũ Thị Năm']) await picker.getByRole('checkbox', { name: n, exact: true }).check()
  await expect(picker.locator('.chiphai-pick-gone')).toHaveCount(0)
  await rm(join(vault, 'Gia đình', 'Gia đình Tô Xa.md'))
  await expect(picker.locator('.chiphai-pick-gone')).toHaveText('1 gia đình đã chọn không còn đọc được (bị xoá, đổi tên hoặc ghi chú có lỗi) nên sẽ không được thêm.')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Vũ Thị Năm.md'), '---\nten: "Gia đình Vũ Thị Năm\nchi_phai: []\n---\n')
  await expect(picker.locator('.chiphai-pick-gone')).toHaveText('2 gia đình đã chọn không còn đọc được (bị xoá, đổi tên hoặc ghi chú có lỗi) nên sẽ không được thêm.')
  await expect(picker.locator('.chiphai-pick-count')).toHaveText('Sẽ thêm 1 gia đình vào Chi phái Tô.')
  await picker.getByRole('button', { name: 'Lưu' }).click()
  await expect(picker).toHaveCount(0)
  await expect.poll(addLines).toEqual([expect.stringContaining('Thêm 1 gia đình vào [[Chi phái Tô]]: [[Gia đình Khổng Văn Hùng]]')])
  expect(await readFile(join(vault, 'Gia đình', 'Gia đình Vũ Thị Năm.md'), 'utf8')).toBe('---\nten: "Gia đình Vũ Thị Năm\nchi_phai: []\n---\n')
})

test('T-345: Bỏ khỏi Chi phái pressed before the screen read an outside edit: refused, the next Lưu saves and keeps the edit', async () => {
  const win = await openList()
  const page = await openCp(win, 'Chi phái Tô')
  const name = 'Gia đình Tô Văn Ba', file = join(vault, 'Gia đình', `${name}.md`)
  const card = page.locator('.chiphai-family').filter({ has: win.getByRole('button', { name, exact: true }) })
  await card.getByRole('button', { name: 'Bỏ khỏi Chi phái' }).click()
  const form = page.getByRole('form', { name: `Bỏ ${name} khỏi Chi phái` })
  await expect(form.getByLabel('Đến ngày')).toBeFocused()
  await win.waitForTimeout(1200) // a later mtime than the copy on screen
  await writeFile(file, (await readFile(file, 'utf8')).replace('dia_chi: ""', 'dia_chi: "Sửa trong Obsidian"'))
  await form.getByRole('button', { name: 'Lưu' }).click() // before the watcher (300 ms) reads the edit
  await expect(form.getByRole('alert')).toContainText('Hãy xem lại rồi thử lại')
  expect(await readFile(file, 'utf8')).not.toContain('den:')
  await win.waitForTimeout(1500) // the screen has read the new copy
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  expect((await note('Gia đình', name)).data.dia_chi).toBe('Sửa trong Obsidian')
  expect(JSON.stringify((await note('Gia đình', name)).data.chi_phai)).toContain('den')
  await expect.poll(logText).toContain(`[[${name}]] rời [[Chi phái Tô]]`)
})
