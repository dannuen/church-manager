// T-125: the T-121 and T-123 window probes as real tests. Đổi tên of a family and a Chi phái refuses a name main refuses
// (a list note) and a blank name with nothing saved, typing the file name back repairs a wrong `ten`, an end date before
// the start is refused, and a person form never saves the hidden own address. Needs the build in out/.
// Fake church in a temp folder only (CONSTITUTION rule 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
const LE = `---\nten: Gia đình Lê Văn Cha\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái Thử]]"\n    tu: "2020-05"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[Lê Thị Con]]"\n    vai: Con\n    tu: "2016-03"\n---\nGhi chú cũ.\n`
const CP = `---\nten: Chi phái Thử\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2021"\n---\n`
const FAM = () => join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md')
const CPF = () => join(vault, 'Chi phái', 'Chi phái Thử.md')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t125-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  for (const n of ['Lê Văn Cha', 'Lê Thị Con', 'Lê Văn Mới']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
  await writeFile(FAM(), LE)
  await writeFile(CPF(), CP)
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openFamily(win: Page, name = 'Gia đình Lê Văn Cha') {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  return win.locator('.page[data-page="family"]')
}
async function openCp(win: Page, name = 'Chi phái Thử') {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' }).click()
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name, exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText(name)
  return win.locator('.page[data-page="chiphai"]')
}
const TAKEN = 'Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.'

test('family: Đổi tên to a list note name or a blank name saves nothing; the file name repairs a wrong ten; an early Đến ngày is refused', async () => {
  // A ten left wrong (by the old bug, or by hand): typing the file's own name puts it right.
  await writeFile(FAM(), LE.replace('ten: Gia đình Lê Văn Cha', 'ten: Chức vụ'))
  const win = await start()
  const page = await openFamily(win)
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const form = page.getByRole('form', { name: 'Đổi tên gia đình' })
  await expect(form.getByLabel('Tên mới')).toHaveValue('Gia đình Lê Văn Cha')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  await expect.poll(() => readFile(FAM(), 'utf8')).toBe(LE)
  await expect.poll(logText).toContain('Sửa gia đình [[Gia đình Lê Văn Cha]]')

  const log0 = await logText()
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  for (const [n, want] of [['Chức vụ', TAKEN], ['trạng thái', TAKEN], ['', /^Tên không được có/], ['   ', /^Tên không được có/]] as const) {
    await form.getByLabel('Tên mới').fill(n)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert'), `"${n}"`).toHaveText(want)
  }
  await win.waitForTimeout(400)
  expect(await readFile(FAM(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first

  // Rời gia đình and Đổi Chi phái dated before the entry they close.
  await page.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  const leave = page.getByRole('form', { name: 'Rời gia đình' })
  await leave.getByLabel('Đến ngày').fill('2016-02')
  await leave.getByRole('button', { name: 'Lưu' }).click()
  await expect(leave.getByRole('alert')).toHaveText('Ngày này sớm hơn ngày bắt đầu (từ 2016-03). Hãy gõ một ngày từ 2016-03 trở về sau.')
  await leave.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = page.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption({ index: 1 })
  await move.getByLabel('Từ ngày').fill('2019')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(move.getByRole('alert')).toContainText('sớm hơn ngày bắt đầu (từ 2020-05)')
  await win.waitForTimeout(300)
  expect(await readFile(FAM(), 'utf8')).toBe(LE)
  expect(await logText()).toBe(log0)
  await move.getByRole('button', { name: 'Huỷ' }).click()
})

test('Chi phái: Đổi tên to a list note name or a blank name saves nothing; an early Đổi Trưởng is refused', async () => {
  const win = await start()
  const page = await openCp(win)
  const log0 = await logText()
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const form = page.getByRole('form', { name: 'Đổi tên Chi phái' })
  for (const [n, want] of [['Chức vụ', TAKEN], ['', /^Tên không được có/], ['  ', /^Tên không được có/]] as const) {
    await form.getByLabel('Tên mới').fill(n)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert'), `"${n}"`).toHaveText(want)
  }
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const lead = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await lead.getByLabel('Trưởng mới').fill('Lê Văn Mới')
  await lead.getByLabel('Từ ngày').fill('2020-12')
  await lead.getByRole('button', { name: 'Lưu' }).click()
  await expect(lead.getByRole('alert')).toHaveText('Ngày này sớm hơn ngày bắt đầu (từ 2021). Hãy gõ một ngày từ 2021 trở về sau.')
  await win.waitForTimeout(400)
  expect(await readFile(CPF(), 'utf8')).toBe(CP)
  expect(await logText()).toBe(log0)
})

// T-123 finding 1: the person's own address, the person page and the form.
const KEEP = ['---', 'ho_ten: Trần Thử Giữ', 'ten_goi: Cũ', "dia_chi:   'Nhà riêng,  số 5'", 'trang_thai:', '  - ten: Tín hữu', '    tu: "2010"', '---', 'Thân bài.', ''].join('\r\n')
const GIU = (addr: string) => `---\nten: Gia đình Trần Giữ\ndia_chi: ${addr}\nthanh_vien:\n  - nguoi: "[[Trần Thử Giữ]]"\n    vai: Chủ hộ\n---\n`

test('person: address typed, then a family lists the person while the form is open; Lưu keeps the own dia_chi; an empty family address shows the own one', async () => {
  const file = join(vault, 'Người', 'Trần Thử Giữ.md')
  await writeFile(file, KEEP)
  const win = await start()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('Trần Thử Giữ')
  await win.locator('.people-table tbody tr').getByRole('button').first().click()
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  await edit.getByLabel('Địa chỉ', { exact: true }).fill('GÕ NHẦM')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Trần Giữ.md'), GIU('""'))
  await expect(edit.locator('.person-form-family')).toBeVisible({ timeout: 15_000 })
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  expect(await readFile(file, 'utf8')).toBe(KEEP)
  // The family has no address: Liên hệ shows the person's own.
  const contact = win.locator('.person-sections section').filter({ has: win.getByRole('heading', { name: 'Liên hệ' }) })
  await expect(contact).toContainText('Nhà riêng, số 5')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Trần Giữ.md'), GIU('9 Nhà Chung'))
  await expect(contact).toContainText('9 Nhà Chung', { timeout: 15_000 })
})
