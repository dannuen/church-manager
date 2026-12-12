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
