// Families page (plan 4 Task 3, first part: T-106). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseFamily } from '../../src/core/families'
import { lock, unlock } from './lock'
import { fold } from '../../src/core/text'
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
const now = new Date(), month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
const families = async () => {
  const dir = join(vault, 'Gia đình')
  return Promise.all((await readdir(dir)).filter(f => f.endsWith('.md')).map(async f => {
    const n = parseNote(await readFile(join(dir, f), 'utf8'))
    return parseFamily({ rel: `Gia đình/${f}`, name: f.slice(0, -3), data: n.data, body: n.body, error: n.error, mtimeMs: 0 })
  }))
}
const ENDED = `---\nten: Gia đình Cũ Đã Đi\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2015"\nthanh_vien:\n  - nguoi: "[[Người Đã Đi]]"\n    vai: Chủ hộ\n    tu: "2015"\n    den: "2020"\n---\n`
const ALONE = `---\nho_ten: Phạm Thị Một Mình\ndia_chi: 12 Lê Lợi\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`

async function openFamilies(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình', exact: true })).toBeVisible()
  return win
}

test('Families page on the 1,000-person church: count of current families, Gia đình cũ, accent-free search under 200 ms', async () => {
  await writeFile(join(vault, 'Gia đình', 'Gia đình Cũ Đã Đi.md'), ENDED)
  const all = await families()
  const current = all.filter(f => !f.ended)
  expect(all.length - current.length).toBeGreaterThanOrEqual(1)
  const win = await openFamilies()
  await expect(win.locator('.families-count')).toHaveText(`${current.length} gia đình`)
  const rows = win.locator('.families-table tbody tr')
  await expect(rows).toHaveCount(current.length)
  const old = win.getByRole('region', { name: 'Gia đình cũ' })
  await expect(old.getByRole('button', { name: 'Gia đình Cũ Đã Đi' })).toBeVisible()
  await expect(win.locator('.families-table').getByText('Gia đình Cũ Đã Đi')).toHaveCount(0)

  // A search change on the whole list renders in under 200 ms (accents and case ignored).
  const t = await win.evaluate(async () => {
    const box = document.querySelector('input[aria-label="Tìm gia đình"]') as HTMLInputElement
    const t0 = performance.now()
    box.value = 'tran'
    box.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise(r => requestAnimationFrame(() => r(null)))
    return { ms: performance.now() - t0, n: document.querySelectorAll('.families-table tbody tr').length }
  })
  expectFast(t.ms, 200, `search "tran" (${t.n} rows)`)
  const want = current.filter(f => [f.name, f.address, ...f.members.map(m => m.person)].some(s => fold(s).includes('tran')))
  expect(want.length).toBeGreaterThan(0)
  expect(want.length).toBeLessThan(current.length)
  await expect(rows).toHaveCount(want.length)
  const t2 = await win.evaluate(async () => {
    const box = document.querySelector('input[aria-label="Tìm gia đình"]') as HTMLInputElement
    const t0 = performance.now()
    box.value = ''
    box.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise(r => requestAnimationFrame(() => r(null)))
    return performance.now() - t0
  })
  expectFast(t2, 200, 'clear search')
  await expect(rows).toHaveCount(current.length)
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('zzzzqq')
  await expect(rows).toHaveCount(0)
  await expect(win.locator('.families-none')).toHaveText('Không tìm thấy gia đình nào với “zzzzqq”. Hãy gõ chữ khác.')
})

test('Lập gia đình mới: Lưu waits for name, Chi phái and a first member; the file has the plan keys; the same name never overwrites', async () => {
  const win = await openFamilies()
  const count0 = (await families()).filter(f => !f.ended).length
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  const form = win.getByRole('region', { name: 'Lập gia đình mới' })
  const save = form.getByRole('button', { name: 'Lưu' })
  await expect(form.getByLabel('Tên gia đình')).toBeFocused()
  await expect(save).toBeDisabled()
  await form.getByLabel('Tên gia đình').fill('Gia đình Thử Nghiệm')
  await form.getByLabel('Địa chỉ').fill('5 Hai Bà Trưng')
  await expect(save).toBeDisabled()
  await form.getByLabel('Chi phái').selectOption('Chi phái 2')
  await expect(save).toBeDisabled() // no first member yet
  const person = (await readdir(join(vault, 'Người'))).filter(f => f.endsWith('.md'))[0].slice(0, -3)
  await form.getByLabel('Thành viên đầu tiên').fill(person)
  await form.getByLabel('Vai trò').selectOption('Chủ hộ')
  await expect(save).toBeEnabled()
  await save.click()
  const file = join(vault, 'Gia đình', 'Gia đình Thử Nghiệm.md')
  await expect.poll(() => readFile(file, 'utf8').catch(() => '')).toContain('ten: Gia đình Thử Nghiệm')
  const d = parseNote(await readFile(file, 'utf8')).data
  expect(Object.keys(d)).toEqual(['ten', 'dia_chi', 'chi_phai', 'thanh_vien'])
  expect(d).toEqual({
    ten: 'Gia đình Thử Nghiệm', dia_chi: '5 Hai Bà Trưng',
    chi_phai: [{ ten: '[[Chi phái 2]]', tu: month }],
    thanh_vien: [{ nguoi: `[[${person}]]`, vai: 'Chủ hộ', tu: month }]
  })
  await expect.poll(logText).toContain('Lập gia đình: [[Gia đình Thử Nghiệm]]')
  await expect(win.locator('.families-count')).toHaveText(`${count0 + 1} gia đình`)
  await expect(form).toHaveCount(0)

  // The same name again: the plain `exists` sentence, nothing overwritten, no log line.
  const text0 = await readFile(file, 'utf8'), log0 = await logText()
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  await form.getByLabel('Tên gia đình').fill('Gia đình Thử Nghiệm')
  await form.getByLabel('Chi phái').selectOption('Chi phái 3')
  await form.getByLabel('Thành viên đầu tiên').fill(person)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Đã có một gia đình hoặc Chi phái tên này. Hãy đặt tên khác, ví dụ thêm tên đường hoặc một chữ ngắn để phân biệt. Không có gì bị ghi đè.')
  await win.waitForTimeout(500)
  expect(await readFile(file, 'utf8')).toBe(text0)
  expect(await logText()).toBe(log0)

  // A bad date and a bad name are refused on the page.
  await form.getByLabel('Tên gia đình').fill('Gia đình A:B')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Tên không được có các ký tự / \\ : * ? " < > | [ ] # ^, không được kết thúc bằng dấu chấm, không được chỉ có dấu chấm và không được là tên Windows giữ riêng như CON, PRN, AUX, NUL, COM1, LPT1. Hãy sửa rồi bấm Lưu lại.')
  await form.getByLabel('Tên gia đình').fill('Gia đình Ngày Sai')
  await form.getByLabel('Từ ngày').fill('2026-13')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Ngày chưa đúng. Hãy gõ năm, năm-tháng hoặc năm-tháng-ngày, ví dụ 2026-11.')
  await win.waitForTimeout(300)
  expect((await readdir(join(vault, 'Gia đình'))).filter(f => /A:B|Ngày Sai/.test(f))).toEqual([])
})

test('Chưa có gia đình lists an Inside person with no family; Lập gia đình một người makes a one-person family after a Chi phái is picked', async () => {
  const personFile = join(vault, 'Người', 'Phạm Thị Một Mình.md')
  await writeFile(personFile, ALONE)
  const win = await openFamilies()
  const none = win.getByRole('region', { name: 'Chưa có gia đình' })
  await expect(none.getByRole('button', { name: 'Phạm Thị Một Mình', exact: true })).toBeVisible()
  await none.getByRole('button', { name: 'Lập gia đình một người cho Phạm Thị Một Mình' }).click()
  const form = win.getByRole('region', { name: 'Lập gia đình mới' })
  await expect(form.getByLabel('Tên gia đình')).toHaveValue('Gia đình Phạm Thị Một Mình')
  await expect(form.getByLabel('Địa chỉ')).toHaveValue('12 Lê Lợi')
  await expect(form.getByLabel('Thành viên đầu tiên')).toHaveValue('Phạm Thị Một Mình')
  await expect(form.getByLabel('Vai trò')).toHaveValue('Chủ hộ')
  const save = form.getByRole('button', { name: 'Lưu' })
  await expect(save).toBeDisabled()
  await form.getByLabel('Chi phái').selectOption('Chi phái 4')
  await save.click()
  const file = join(vault, 'Gia đình', 'Gia đình Phạm Thị Một Mình.md')
  await expect.poll(() => readFile(file, 'utf8').catch(() => '')).toContain('ten: Gia đình Phạm Thị Một Mình')
  expect(parseNote(await readFile(file, 'utf8')).data).toEqual({
    ten: 'Gia đình Phạm Thị Một Mình', dia_chi: '12 Lê Lợi',
    chi_phai: [{ ten: '[[Chi phái 4]]', tu: month }],
    thanh_vien: [{ nguoi: '[[Phạm Thị Một Mình]]', vai: 'Chủ hộ', tu: month }]
  })
  expect(await readFile(personFile, 'utf8')).toBe(ALONE) // no family change writes a person file
  await expect.poll(logText).toContain('Lập gia đình: [[Gia đình Phạm Thị Một Mình]]')
  await expect(none.getByRole('button', { name: 'Phạm Thị Một Mình', exact: true })).toHaveCount(0)
  // The family link opens the family page.
  await win.locator('.families-table').getByRole('button', { name: 'Gia đình Phạm Thị Một Mình' }).click()
  await expect(win.locator('.page[data-page="family"]')).toBeVisible()
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' })).toHaveAttribute('aria-current', 'page')
})

test('T-119: a broken family note is listed under Ghi chú có lỗi, not as Gia đình cũ, and nobody is offered a one-person family; a family named like a Chi phái is refused', async () => {
  await writeFile(join(vault, 'Người', 'Phạm Thị Một Mình.md'), ALONE)
  const all = await families()
  const target = all.find(f => !f.ended && !f.rec.error)!
  const file = join(vault, 'Gia đình', `${target.name}.md`)
  const text = await readFile(file, 'utf8')
  const broken = text.replace(/^dia_chi:.*$/m, 'dia_chi: "12 Lê Lợi') // a quote left open in Obsidian
  expect(broken).not.toBe(text)
  await writeFile(file, broken)
  const win = await openFamilies()
  await expect(win.locator('.families-count')).toHaveText(`${all.filter(f => !f.ended).length - 1} gia đình`)
  const bad = win.getByRole('region', { name: 'Ghi chú có lỗi' })
  await expect(bad.getByText(target.name)).toBeVisible()
  await expect(bad.locator('.families-broken')).toHaveText('Ghi chú có lỗi')
  await expect(bad.getByRole('button')).toHaveText([target.name]) // only the link to its page: no save button, nothing to write (T-107)
  await expect(win.getByRole('region', { name: 'Gia đình cũ' }).getByText(target.name)).toHaveCount(0)
  await expect(win.locator('.families-table').getByText(target.name, { exact: true })).toHaveCount(0)
  const none = win.getByRole('region', { name: 'Chưa có gia đình' })
  await expect(none).toContainText('Chưa biết ai chưa có gia đình, vì có ghi chú gia đình bị lỗi')
  await expect(none.getByRole('button', { name: /Lập gia đình một người/ })).toHaveCount(0)
  expect(await readFile(file, 'utf8')).toBe(broken)

  // A new family named like an existing Chi phái note: the plan 4 `exists` sentence, nothing written.
  const before = (await readdir(join(vault, 'Gia đình'))).sort(), log0 = await logText()
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  const form = win.getByRole('region', { name: 'Lập gia đình mới' })
  await form.getByLabel('Tên gia đình').fill('chi phái 1')
  await form.getByLabel('Chi phái').selectOption('Chi phái 1')
  await form.getByLabel('Thành viên đầu tiên').fill('Phạm Thị Một Mình')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Đã có một gia đình hoặc Chi phái tên này. Hãy đặt tên khác, ví dụ thêm tên đường hoặc một chữ ngắn để phân biệt. Không có gì bị ghi đè.')
  await win.waitForTimeout(300)
  expect((await readdir(join(vault, 'Gia đình'))).sort()).toEqual(before)
  expect(await logText()).toBe(log0)
})

// T-107: the family page (plan 4 Task 3, second part).
const P = (name: string, status: string, birth: string) => `---\nho_ten: ${name}\nngay_sinh: ${birth}\ntrang_thai:\n  - ten: ${status}\n    tu: "2010"\n---\n`
const LE = `---\nten: Gia đình Lê Văn Cha\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[Lê Thị Con]]"\n    vai: Con\n    tu: "2016"\n---\nGhi chú cũ.\n`
const LA = `---\nten: Gia đình Lạ\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái Lạ]]"\n    tu: "2020"\nthanh_vien:\n  - nguoi: "[[Người Không Có]]"\n    vai: Chủ hộ\n---\n`
async function fixture() {
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha', 'Tín hữu', '1975-01-01'))
  await writeFile(join(vault, 'Người', 'Lê Thị Con.md'), P('Lê Thị Con', 'Thân hữu', '2016-01-01'))
  await writeFile(join(vault, 'Người', 'Lê Văn Mới.md'), P('Lê Văn Mới', 'Tín hữu', '1990'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'), LE)
  await writeFile(join(vault, 'Gia đình', 'Gia đình Lạ.md'), LA)
  await mkdir(join(vault, 'Tài liệu'), { recursive: true })
  await writeFile(join(vault, 'Tài liệu', 'Ghi chép.md'), 'Thăm [[Gia đình Lê Văn Cha]] tuần sau.\n')
}
async function openFamily(win: Page, name: string) {
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const famData = async (name: string) => parseNote(await readFile(join(vault, 'Gia đình', `${name}.md`), 'utf8'))
const allText = async (dir: string): Promise<string> => {
  let s = ''
  for (const f of await readdir(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) s += await readFile(join(f.parentPath, f.name), 'utf8').catch(() => '')
  return s
}

test('T-107 family page: member table, Chưa tin Chúa, Thêm thành viên, Rời gia đình, Đổi Chi phái, Sửa; a blank date is this month', async () => {
  await fixture()
  const win = await openFamilies()
  await openFamily(win, 'Gia đình Lê Văn Cha')
  const page = win.locator('.page[data-page="family"]')
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 1')
  await expect(page.locator('.family-address')).toHaveText('Địa chỉ: 3 Lý Thái Tổ')
  const table = page.locator('.family-members')
  await expect(table.locator('thead th')).toHaveText(['Họ tên', 'Vai trò', 'Tuổi', 'Lớp', 'Trạng thái', ''])
  const cha = table.locator('tbody tr', { hasText: 'Lê Văn Cha' })
  await expect(cha.locator('td')).toHaveText(['Lê Văn Cha', 'Chủ hộ', String(now.getFullYear() - 1975), '', 'Tín hữu', 'Rời gia đình'])
  await expect(table.locator('tbody tr', { hasText: 'Lê Thị Con' }).locator('td').nth(3)).not.toHaveText('')
  await expect(page.locator('.family-unbelievers')).toHaveText('Chưa tin Chúa: Lê Thị Con')
  await expect(page.locator('.family-unbelievers .person-name')).toHaveText(['Lê Thị Con']) // T-164: names in the line are marked like any list

  // Thêm thành viên: a current member is refused; a blank date never reaches the core.
  const log0 = await logText(), text0 = await readFile(join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'), 'utf8')
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const add = page.getByRole('form', { name: 'Thêm thành viên' })
  await expect(add.getByLabel('Người')).toBeFocused()
  await add.getByLabel('Người').fill('Lê Văn Cha')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(add.getByRole('alert')).toHaveText('Lê Văn Cha đang là thành viên của gia đình này. Hãy chọn người khác.')
  await win.waitForTimeout(300)
  expect(await readFile(join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'), 'utf8')).toBe(text0)
  expect(await logText()).toBe(log0)
  await add.getByLabel('Người').fill('Lê Văn Mới')
  await add.getByLabel('Vai trò').selectOption('Cháu')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Mới' })).toBeVisible()
  expect((await famData('Gia đình Lê Văn Cha')).data.thanh_vien).toContainEqual({ nguoi: '[[Lê Văn Mới]]', vai: 'Cháu', tu: month })
  await expect.poll(logText).toContain('Thêm thành viên [[Lê Văn Mới]] vào [[Gia đình Lê Văn Cha]]')

  // Rời gia đình asks a date (blank = this month); the row moves to Thành viên cũ; nothing is deleted.
  await table.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  const leave = page.getByRole('form', { name: 'Rời gia đình' })
  await expect(leave.getByLabel('Đến ngày')).toBeFocused()
  await leave.getByRole('button', { name: 'Lưu' }).click()
  await expect(table.locator('tbody tr', { hasText: 'Lê Thị Con' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Thành viên cũ' })).toContainText('Lê Thị Con')
  expect((await famData('Gia đình Lê Văn Cha')).data.thanh_vien).toContainEqual({ nguoi: '[[Lê Thị Con]]', vai: 'Con', tu: '2016', den: month })
  await expect.poll(logText).toContain('[[Lê Thị Con]] rời [[Gia đình Lê Văn Cha]]')
  await expect(page.locator('.family-unbelievers')).toHaveCount(0)

  // Đổi Chi phái asks a date and keeps the old entry with den.
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = page.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption('Chi phái 3')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 3')
  expect((await famData('Gia đình Lê Văn Cha')).data.chi_phai).toEqual([{ ten: '[[Chi phái 1]]', tu: '2010', den: month }, { ten: '[[Chi phái 3]]', tu: month }])
  await expect.poll(logText).toContain('Đổi Chi phái [[Gia đình Lê Văn Cha]] → [[Chi phái 3]]')

  // Sửa: address and shared notes (FamilyForm in Sửa mode).
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = page.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Địa chỉ').fill('9 Pasteur')
  await edit.getByLabel('Ghi chú chung').fill('Hoàn cảnh mới.')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.family-address')).toHaveText('Địa chỉ: 9 Pasteur')
  const n = await famData('Gia đình Lê Văn Cha')
  expect(n.data.dia_chi).toBe('9 Pasteur')
  expect(n.body.trim()).toBe('Hoàn cảnh mới.')
  expect(Object.keys(n.data)).toEqual(['ten', 'dia_chi', 'chi_phai', 'thanh_vien'])
  await expect.poll(logText).toContain('Sửa gia đình [[Gia đình Lê Văn Cha]]')

  // A Chi phái known only from a link, and a member with no person file: shown, no crash.
  await win.getByRole('button', { name: 'Xem tất cả gia đình' }).click()
  await openFamily(win, 'Gia đình Lạ')
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái Lạ (Chi phái chưa có ghi chú)')
  await expect(page.locator('.family-members tbody tr').locator('td').first()).toHaveText('Người Không Có')
})

test('T-107 family private note stays in the Hub; Đổi tên refuses a name another note uses, then renames and every link follows', async () => {
  await fixture()
  const hub = join(root, 'Hub'), pkg = join(vault, '..')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  const win = await openFamilies()
  await openFamily(win, 'Gia đình Lê Văn Cha')
  const page = win.locator('.page[data-page="family"]')
  const secret = 'Bí mật gia đình QQ-417'
  await page.getByLabel('Ghi chú riêng').fill(secret)
  await page.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(page.getByText('Đã lưu.')).toBeVisible()
  const priv = join(hub, 'private', id, 'Gia đình', 'Gia đình Lê Văn Cha.md')
  expect(await readFile(priv, 'utf8')).toBe(secret)
  expect(await allText(pkg)).not.toContain('QQ-417') // the church folder and its _log
  expect(await allText(join(hub, '_log'))).not.toContain('QQ-417')

  // A name another note uses (a Chi phái, a person, other letter case): refused before anything is saved.
  const file = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'), text0 = await readFile(file, 'utf8'), log0 = await logText()
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const ren = page.getByRole('form', { name: 'Đổi tên gia đình' })
  for (const taken of ['chi phái 2', 'Lê Văn Mới', 'GIA ĐÌNH LẠ']) {
    await ren.getByLabel('Tên mới').fill(taken)
    await ren.getByRole('button', { name: 'Lưu' }).click()
    await expect(ren.getByRole('alert')).toHaveText('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
  }
  await ren.getByLabel('Tên mới').fill('Gia đình A:B')
  await ren.getByRole('button', { name: 'Lưu' }).click()
  await expect(ren.getByRole('alert')).toContainText('Tên không được có các ký tự')
  await win.waitForTimeout(300)
  expect(await readFile(file, 'utf8')).toBe(text0)
  expect(await logText()).toBe(log0)

  await ren.getByLabel('Tên mới').fill('Gia đình Lê Cha Mới')
  await ren.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Lê Cha Mới', exact: true })).toBeVisible()
  const moved = join(vault, 'Gia đình', 'Gia đình Lê Cha Mới.md')
  await expect.poll(() => readFile(join(vault, 'Tài liệu', 'Ghi chép.md'), 'utf8')).toBe('Thăm [[Gia đình Lê Cha Mới]] tuần sau.\n')
  expect((await famData('Gia đình Lê Cha Mới')).data.ten).toBe('Gia đình Lê Cha Mới')
  expect(await readFile(file, 'utf8').catch(() => null)).toBeNull()
  expect(await readFile(moved, 'utf8')).toContain('"[[Lê Văn Cha]]"') // members' links untouched
  await expect.poll(logText).toContain('Đổi tên Gia đình Lê Văn Cha → Gia đình Lê Cha Mới')
  expect(await readFile(join(hub, 'private', id, 'Gia đình', 'Gia đình Lê Cha Mới.md'), 'utf8')).toBe(secret)
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue(secret)
  expect(await allText(pkg)).not.toContain('QQ-417')
})

test('T-107 a broken family note: its page shows Ghi chú có lỗi with no button to save; its member is not offered as a first member', async () => {
  await fixture()
  const file = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md')
  const broken = LE.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: "3 Lý Thái Tổ')
  await writeFile(file, broken)
  const win = await openFamilies()
  const bad = win.getByRole('region', { name: 'Ghi chú có lỗi' })
  await bad.getByRole('button', { name: 'Gia đình Lê Văn Cha' }).click() // the name opens the family page
  const page = win.locator('.page[data-page="family"]')
  await expect(page.getByRole('alert')).toHaveText('Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.')
  for (const b of ['Lưu', 'Sửa', 'Thêm thành viên', 'Đổi Chi phái', 'Đổi tên', 'Lưu ghi chú riêng']) await expect(page.getByRole('button', { name: b, exact: true })).toHaveCount(0)
  await win.getByRole('button', { name: 'Xem tất cả gia đình' }).click()

  // Lập gia đình mới: the member of the broken family (no other family) cannot be picked as first member.
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  const form = win.getByRole('region', { name: 'Lập gia đình mới' })
  await form.getByLabel('Tên gia đình').fill('Gia đình Thử Lỗi')
  await form.getByLabel('Chi phái').selectOption('Chi phái 1')
  await form.getByLabel('Thành viên đầu tiên').fill('Lê Văn Cha')
  await expect(form.getByRole('alert')).toHaveText('Lê Văn Cha có trong ghi chú Gia đình Lê Văn Cha đang bị lỗi, nên chưa biết người này đã có gia đình hay chưa. Hãy sửa ghi chú đó trong Obsidian trước, hoặc chọn người khác.')
  await expect(form.getByRole('button', { name: 'Lưu' })).toBeDisabled()
  await form.getByLabel('Thành viên đầu tiên').fill('Lê Văn Mới')
  await expect(form.getByRole('alert')).toHaveCount(0)
  await expect(form.getByRole('button', { name: 'Lưu' })).toBeEnabled()
  expect(await readFile(file, 'utf8')).toBe(broken)
})

test('T-107 renaming a Vai trò gia đình item on the Lists page rewrites the family files that use it, past entries too (docs/plans/plan-4.md decision 6)', async () => {
  await fixture()
  const before = (await families()).filter(f => [...f.members, ...f.past].some(m => m.role === 'Cháu')).length
  const win = await openFamilies()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  await win.getByRole('button', { name: 'Đổi tên Con', exact: true }).click()
  await win.getByRole('textbox', { name: 'Tên mới cho Con' }).fill('Con cái')
  await win.getByRole('textbox', { name: 'Tên mới cho Con' }).press('Enter')
  await expect(win.getByRole('button', { name: 'Đổi tên Con cái', exact: true })).toBeVisible({ timeout: 20000 })
  const d = (await famData('Gia đình Lê Văn Cha')).data
  expect(d.thanh_vien).toContainEqual({ nguoi: '[[Lê Thị Con]]', vai: 'Con cái', tu: '2016' })
  expect((await families()).some(f => [...f.members, ...f.past].some(m => m.role === 'Con'))).toBe(false)
  expect((await families()).filter(f => [...f.members, ...f.past].some(m => m.role === 'Cháu')).length).toBe(before) // other roles untouched
  expect((await logText()).match(/Đổi tên vai trò gia đình Con → Con cái/g)).toHaveLength(1)
})

// T-108: the person page shows current and past families (plan 4 Task 3, person part).
const FAM = (name: string, addr: string, members: string) => `---\nten: ${name}\ndia_chi: ${addr}\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n${members}---\n`
const VO = '---\nho_ten: Võ Thử Hai\ndia_chi: Nhà riêng cũ\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n'
async function openPersonByName(win: Page, name: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(name)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}

test('T-108 person page: Gia đình links, Gia đình trước đây with dates, "Đang ở 2 gia đình", the form shows the family address; a broken family note is named, not "no family"', async () => {
  const personFile = join(vault, 'Người', 'Võ Thử Hai.md')
  await writeFile(personFile, VO)
  await writeFile(join(vault, 'Người', 'Võ Thử Lỗi.md'), P('Võ Thử Lỗi', 'Tín hữu', '1980'))
  await writeFile(join(vault, 'Người', 'Võ Thử Không.md'), P('Võ Thử Không', 'Tín hữu', '1981'))
  await writeFile(join(vault, 'Người', 'Võ Thử Lẻ.md'), P('Võ Thử Lẻ', 'Tín hữu', '1982'))
  const hai = '  - nguoi: "[[Võ Thử Hai]]"\n    vai: Chủ hộ\n    tu: "2018"\n'
  await writeFile(join(vault, 'Gia đình', 'Gia đình Võ B.md'), FAM('Gia đình Võ B', '2 Bình Minh', hai))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Võ A.md'), FAM('Gia đình Võ A', '1 Ánh Sáng', hai))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Võ Cũ.md'), FAM('Gia đình Võ Cũ', '3 Ngày Xưa', '  - nguoi: "[[Võ Thử Hai]]"\n    vai: Con\n    tu: "2001"\n    den: "2015"\n  - nguoi: "[[Võ Thử Không]]"\n    vai: Mẹ\n    tu: "2001"\n'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Võ Lỗi.md'), FAM('Gia đình Võ Lỗi', '"4 Mở Ngoặc', '  - nguoi: "[[Võ Thử Lỗi]]"\n    vai: Chủ hộ\n'))
  const win = await openFamilies()

  // Review Focus 1: both family pages list the person.
  for (const f of ['Gia đình Võ A', 'Gia đình Võ B']) {
    await openFamily(win, f)
    await expect(win.locator('.family-members tbody tr', { hasText: 'Võ Thử Hai' })).toHaveCount(1)
    await win.getByRole('button', { name: 'Xem tất cả gia đình' }).click()
  }
  await openFamily(win, 'Gia đình Võ B')
  await win.locator('.family-members').getByRole('button', { name: 'Võ Thử Hai', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Võ Thử Hai', exact: true })).toBeVisible()
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' })).toHaveAttribute('aria-current', 'page')

  const fam = win.getByRole('region', { name: 'Gia đình', exact: true })
  await expect(fam.getByRole('alert')).toHaveText('Đang ở 2 gia đình: Gia đình Võ A, Gia đình Võ B')
  await expect(fam.getByRole('button')).toHaveText(['Gia đình Võ A', 'Gia đình Võ B'])
  const past = win.getByRole('region', { name: 'Gia đình trước đây' })
  await expect(past.locator('li')).toHaveText(['Gia đình Võ Cũ · Con · từ 2001 · đến 2015'])
  await expect(win.locator('.person-facts').getByText('1 Ánh Sáng')).toBeVisible() // the family's address, not the person's own
  await expect(win.getByText('Nhà riêng cũ')).toHaveCount(0)

  // Sửa: no own address box; the first family's address (vi order) is shown; saving leaves the person's dia_chi untouched.
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  await expect(edit.getByLabel('Địa chỉ', { exact: true })).toHaveCount(0)
  await expect(edit.locator('.person-form-family')).toHaveText('Địa chỉ của Gia đình Võ A: 1 Ánh Sáng. Hãy sửa địa chỉ ở trang của gia đình.')
  await edit.getByLabel('Tên gọi').fill('Anh Hai')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  const d = parseNote(await readFile(personFile, 'utf8')).data
  expect(d.ten_goi).toBe('Anh Hai')
  expect(d.dia_chi).toBe('Nhà riêng cũ')

  // A family link opens its page; a past family link too.
  await past.getByRole('button', { name: 'Gia đình Võ Cũ' }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Võ Cũ', exact: true })).toBeVisible()
  await win.locator('.family-members').getByRole('button', { name: 'Võ Thử Không', exact: true }).click()
  const one = win.getByRole('region', { name: 'Gia đình', exact: true })
  await expect(one.getByRole('button')).toHaveText(['Gia đình Võ Cũ'])
  await expect(one.getByRole('alert')).toHaveCount(0)
  await expect(win.getByRole('region', { name: 'Gia đình trước đây' })).toContainText('Chưa có')
  await one.getByRole('button', { name: 'Gia đình Võ Cũ' }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Võ Cũ', exact: true })).toBeVisible()

  // A person whose family note is broken: named with a link, never "no family".
  await openPersonByName(win, 'Võ Thử Lỗi')
  const bad = win.getByRole('region', { name: 'Gia đình', exact: true })
  await expect(bad).toContainText('Gia đình: ghi chú có lỗi')
  await expect(bad).not.toContainText('Chưa có gia đình')
  await bad.getByRole('button', { name: 'Gia đình Võ Lỗi' }).click()
  await expect(win.locator('.page[data-page="family"]').getByRole('alert')).toHaveText('Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.')

  // A person in no family says so.
  await openPersonByName(win, 'Võ Thử Lẻ')
  const none = win.getByRole('region', { name: 'Gia đình', exact: true })
  await expect(none).toContainText('Chưa có gia đình.')
  await expect(none.getByRole('button')).toHaveCount(0)
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await expect(win.getByLabel('Địa chỉ', { exact: true })).toBeVisible() // no family: the person's own address box
})

test('T-130: a family whose chi_phai and thanh_vien were written by hand as one link and one map shows them; Đổi Chi phái and Thêm thành viên keep them', async () => {
  await fixture()
  const rel = join(vault, 'Gia đình', 'Gia đình Tay.md')
  await writeFile(rel, '---\nten: Gia đình Tay\nchi_phai: "[[Chi phái 1]]"\nthanh_vien:\n  nguoi: "[[Lê Văn Cha]]"\n  vai: Chủ hộ\n  tu: "2015"\n---\n')
  const win = await openFamilies()
  await openFamily(win, 'Gia đình Tay')
  const page = win.locator('.page[data-page="family"]')
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 1')
  const table = page.locator('.family-members')
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Cha' }).locator('td').nth(1)).toHaveText('Chủ hộ')

  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = page.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption('Chi phái 3')
  await move.getByLabel('Từ ngày').fill('2026-11')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 3')
  expect((await famData('Gia đình Tay')).data.chi_phai).toEqual([{ ten: '[[Chi phái 1]]', den: '2026-11' }, { ten: '[[Chi phái 3]]', tu: '2026-11' }])

  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const add = page.getByRole('form', { name: 'Thêm thành viên' })
  await add.getByLabel('Người').fill('Lê Văn Mới')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Mới' })).toBeVisible()
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Cha' })).toBeVisible()
  const tv = (await famData('Gia đình Tay')).data.thanh_vien as unknown[]
  expect(tv[0]).toEqual({ nguoi: '[[Lê Văn Cha]]', vai: 'Chủ hộ', tu: '2015' })
  expect(tv).toHaveLength(2)
})

test('T-132: Sửa on a family never overwrites an Obsidian edit made while the form was open; untouched fields take the new file', async () => {
  await fixture()
  const win = await openFamilies()
  await openFamily(win, 'Gia đình Lê Văn Cha')
  const page = win.locator('.page[data-page="family"]')
  const file = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md')
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = page.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  // Obsidian changes the address and appends a line to the notes while the form is open.
  await writeFile(file, (await readFile(file, 'utf8')).replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài') + 'Dòng thêm ngoài Ắ.\n')
  await expect(page.locator('.family-address')).toHaveText('Địa chỉ: 7 Đường Ngoài')
  await win.waitForTimeout(3000)
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  let text = await readFile(file, 'utf8')
  expect(text).toContain('Dòng thêm ngoài Ắ.')
  expect(text).toContain('dia_chi: 7 Đường Ngoài')
  expect(await logText()).not.toContain('Sửa gia đình [[Gia đình Lê Văn Cha]]')
  await expect(edit.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  // Lưu again: the typed notes are saved; the untouched address keeps the outside edit.
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Sửa gia đình' })).toHaveCount(0)
  const n = await famData('Gia đình Lê Văn Cha')
  expect(n.data.dia_chi).toBe('7 Đường Ngoài')
  expect(n.body).toBe('Gõ trong ứng dụng.')
  await expect.poll(logText).toContain('Sửa gia đình [[Gia đình Lê Văn Cha]]')

  // An untouched notes box keeps an outside notes edit: only the typed address is new.
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  await page.getByRole('region', { name: 'Sửa gia đình' }).getByLabel('Địa chỉ').fill('9 Pasteur')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng hai ngoài.\n')
  await expect(page.locator('.family-address')).toHaveText('Địa chỉ: 7 Đường Ngoài')
  await win.waitForTimeout(3000)
  await page.getByRole('region', { name: 'Sửa gia đình' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Sửa gia đình' }).getByRole('alert')).toBeVisible()
  await page.getByRole('region', { name: 'Sửa gia đình' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Sửa gia đình' })).toHaveCount(0)
  text = await readFile(file, 'utf8')
  expect(text).toContain('Dòng hai ngoài.')
  expect(parseNote(text).data.dia_chi).toBe('9 Pasteur')
})

test('T-136: a first Lưu that fails for another reason (file held by another program) does not let the next Lưu save over an Obsidian edit', async () => {
  await fixture()
  const win = await openFamilies()
  await openFamily(win, 'Gia đình Lê Văn Cha')
  const page = win.locator('.page[data-page="family"]')
  const file = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md')
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = page.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng thêm ngoài Ắ.\n')
  await expect(page.locator('.family-body')).toContainText('Dòng thêm ngoài Ắ.')
  await win.waitForTimeout(1000)
  const ps = await lock(file)
  try {
    await edit.getByRole('button', { name: 'Lưu' }).click()
    await expect(edit.getByRole('alert')).toHaveText(/^Không làm được việc này/)
  } finally { await unlock(ps) }
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect(await readFile(file, 'utf8')).toContain('Dòng thêm ngoài Ắ.')
  await expect(edit.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  await edit.getByRole('button', { name: 'Lưu' }).click() // after the warning: saves
  await expect(edit).toHaveCount(0)
  expect((await famData('Gia đình Lê Văn Cha')).body).toBe('Gõ trong ứng dụng.')
})
