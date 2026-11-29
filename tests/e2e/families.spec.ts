// Families page (plan 4 Task 3, first part: T-106). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseFamily } from '../../src/core/families'
import { fold } from '../../src/core/text'

const MAIN = resolve('out/main/index.js')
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
  console.log(`search "tran": ${t.n} rows in ${t.ms.toFixed(1)} ms`)
  expect(t.ms).toBeLessThan(200)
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
  expect(t2).toBeLessThan(200)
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
  await expect(bad.getByRole('button')).toHaveCount(0) // no save button, nothing to write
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
