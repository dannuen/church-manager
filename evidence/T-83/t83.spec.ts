// T-83 Reviewer probe tests for commit 62606df (T-66, person page). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-83/playwright.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm, stat, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

const file = (name: string) => join(vault, 'Người', name)
const person = (name: string, text: string) => writeFile(file(name), text)
const raw = (name: string) => readFile(file(name), 'utf8')
const data = async (name: string) => parseNote(await raw(name)).data
const exists = (p: string) => stat(p).then(() => true, () => false)

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t83-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 5, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await person('Lê Thị Mai.md', '---\nho_ten: Lê Thị Mai\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\nGhi chú chung của Mai.\n')
  await person('Đỗ Văn Liên.md', '---\nho_ten: Đỗ Văn Liên\nnguoi_cham_soc: "[[Lê Thị Mai]]"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\nBạn của [[Lê Thị Mai]].\n')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await chmod(file('Đỗ Văn Liên.md'), 0o666).catch(() => {})
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, name: string, search: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const edit = (win: Page) => win.getByRole('button', { name: 'Sửa', exact: true }).click()
const save = (win: Page) => win.getByRole('button', { name: 'Lưu', exact: true }).click()
const saved = (win: Page) => expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible() // the form closed

test('P1: a rename stopped by a locked note can be finished with a second Lưu', async () => {
  await chmod(file('Đỗ Văn Liên.md'), 0o444) // another program holds a note that links to Mai
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('alert')).toBeVisible()
  console.log('P1 sentence after the first Lưu:', await win.getByRole('alert').innerText())
  console.log('P1 ho_ten in the file after the first Lưu:', (await data('Lê Thị Mai.md')).ho_ten)
  await chmod(file('Đỗ Văn Liên.md'), 0o666) // the other program is closed
  await save(win) // the pastor tries again
  await win.waitForTimeout(2500)
  console.log('P1 form still open after the second Lưu:', await win.getByLabel('Họ tên').count())
  console.log('P1 ho_ten now:', (await data('Lê Thị Mai.md').catch(() => ({ ho_ten: '(file moved)' }))).ho_ten)
  expect(await exists(file('Lê Thị Mai Anh.md')), 'the file has the new name after the retry').toBe(true)
  expect(await raw('Đỗ Văn Liên.md')).toContain('[[Lê Thị Mai Anh]]')
})

test('P2: when the sentence says "bấm Thử lại", the page has a Thử lại button', async () => {
  await person('Hỏng Liên Kết.md', '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await win.waitForTimeout(1000)
  console.log('P2 file moved:', await exists(file('Lê Thị Mai Anh.md')), '| the broken note still says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3])
  console.log('P2 alerts on the page:', await win.getByRole('alert').count(), '| Thử lại buttons:', await win.getByRole('button', { name: 'Thử lại' }).count())
  // A link was left on the old name, so the page must say so (PLAN error table: links_not_fixed) and offer Thử lại.
  await expect.soft(win.getByRole('alert'), 'the page says some links still use the old name').toContainText('vẫn dùng tên cũ', { timeout: 1000 })
  await expect.soft(win.getByRole('button', { name: 'Thử lại' }), 'a Thử lại button to finish the links').toHaveCount(1, { timeout: 1000 })
})

test('P3: adding a second phone keeps the first number as the file has it (leading 0)', async () => {
  await person('Số Một.md', '---\nho_ten: Số Một\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n---\n')
  const win = await launch()
  await openPerson(win, 'Số Một', 'so mot')
  console.log('P3 phone shown on the page:', await win.locator('.person-facts').first().innerText())
  await edit(win)
  const box = win.getByLabel('Điện thoại')
  await box.fill((await box.inputValue()) + '\nDi động: 0987 654 321')
  await save(win); await saved(win)
  const text = await raw('Số Một.md')
  console.log('P3 file after:\n' + text)
  expect(text).toContain('0901234567')
})

test('P4: typing a phone for a person whose phones are plain text lines does not delete them', async () => {
  await person('Số Hai.md', '---\nho_ten: Số Hai\ndien_thoai:\n  - 0901 234 567\n  - 028 3823 4567\nemail: mai@example.com\n---\n')
  const win = await launch()
  await openPerson(win, 'Số Hai', 'so hai')
  await edit(win)
  console.log('P4 phone box shows:', JSON.stringify(await win.getByLabel('Điện thoại').inputValue()), '| email box shows:', JSON.stringify(await win.getByLabel('Email').inputValue()))
  await win.getByLabel('Điện thoại').fill('Di động: 0987 654 321')
  await win.getByLabel('Email').fill('moi@example.com')
  await save(win); await saved(win)
  const text = await raw('Số Hai.md')
  console.log('P4 file after:\n' + text)
  expect.soft(text, 'old phone 1 kept').toContain('0901 234 567')
  expect.soft(text, 'old phone 2 kept').toContain('028 3823 4567')
  expect.soft(text, 'old email kept').toContain('mai@example.com')
})

test('P5: editing the address of a person with no status adds no status', async () => {
  await person('Không Trạng Thái.md', '---\nho_ten: Không Trạng Thái\n---\n')
  const win = await launch()
  await openPerson(win, 'Không Trạng Thái', 'khong trang thai')
  await edit(win)
  await win.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt')
  await save(win); await saved(win)
  const d = await data('Không Trạng Thái.md')
  console.log('P5 data after:', JSON.stringify(d))
  expect(d.dia_chi).toBe('12 Lý Thường Kiệt')
  expect(d.trang_thai).toBeUndefined()
})

test('P6: typed private text that is not saved yet survives a rename of the person (or the page asks first)', async () => {
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  const typed = 'Chữ riêng đang gõ, chưa lưu'
  await win.getByLabel('Ghi chú riêng').fill(typed)
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await win.waitForTimeout(500)
  const asked = await win.getByRole('alertdialog').count()
  console.log('P6 asked first:', asked, '| private box now:', JSON.stringify(await win.getByLabel('Ghi chú riêng').inputValue()))
  if (!asked) await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(typed)
})

test('P7: a name stored in NFD does not make an untouched form count as typed text', async () => {
  await person('Trần Thị Ánh.md', `---\nho_ten: ${'Trần Thị Ánh'.normalize('NFD')}\ndia_chi: ${'Đà Nẵng'.normalize('NFD')}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n`)
  const before = await raw('Trần Thị Ánh.md')
  const win = await launch()
  await openPerson(win, 'Trần Thị Ánh', 'tran thi anh')
  await edit(win)
  await win.getByRole('button', { name: 'Quay lại' }).click()
  const asked = await win.getByRole('alertdialog').count()
  console.log('P7 asked "Bỏ chữ chưa lưu?" with nothing typed:', asked)
  expect.soft(asked).toBe(0)
  if (asked) await win.getByRole('button', { name: 'Ở lại' }).click()
  else { await openPerson(win, 'Trần Thị Ánh', 'tran thi anh'); await edit(win) }
  // Save with one other field changed: the untouched NFD fields stay byte-identical.
  await win.getByLabel('Zalo').fill('anh.tran')
  await save(win); await saved(win)
  const after = await raw('Trần Thị Ánh.md')
  console.log('P7 untouched NFD address kept as it was:', after.includes(`dia_chi: ${'Đà Nẵng'.normalize('NFD')}`))
  expect.soft(after).toContain(before.split('\n')[1])
  expect.soft(after).toContain(before.split('\n')[2])
})

test('P8: a gender written as "Nam" is not wiped by saving another field', async () => {
  await person('Giới Tính.md', '---\nho_ten: Giới Tính\ngioi_tinh: Nam\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n')
  const win = await launch()
  await openPerson(win, 'Giới Tính', 'gioi tinh')
  await edit(win)
  await win.getByLabel('Địa chỉ').fill('1 Lê Lợi')
  await save(win); await saved(win)
  const d = await data('Giới Tính.md')
  console.log('P8 gioi_tinh after:', JSON.stringify(d.gioi_tinh))
  expect(d.gioi_tinh).toBe('Nam')
})

test('P9: deleting the first phone line does not move its other keys to the next phone', async () => {
  await person('Số Ba.md', '---\nho_ten: Số Ba\ndien_thoai:\n  - nhan: Cũ\n    so: "0901 111 111"\n    ghi: đã bỏ số này\n  - nhan: Mới\n    so: "0902 222 222"\n---\n')
  const win = await launch()
  await openPerson(win, 'Số Ba', 'so ba')
  await edit(win)
  await win.getByLabel('Điện thoại').fill('Mới: 0902 222 222')
  await save(win); await saved(win)
  const d = await data('Số Ba.md')
  console.log('P9 dien_thoai after:', JSON.stringify(d.dien_thoai))
  expect(d.dien_thoai).toEqual([{ nhan: 'Mới', so: '0902 222 222' }])
})

test('P10: a custom date whose name has a colon keeps its name when another line is added', async () => {
  await person('Ngày Riêng.md', '---\nho_ten: Ngày Riêng\nngay_rieng:\n  - ten: "Lễ: kỷ niệm"\n    ngay: "2010-05-20"\n---\n')
  const win = await launch()
  await openPerson(win, 'Ngày Riêng', 'ngay rieng')
  await edit(win)
  const box = win.getByLabel('Ngày đáng nhớ khác')
  await box.fill((await box.inputValue()) + '\nNgày cưới: 2015-06-01')
  await save(win); await saved(win)
  const d = await data('Ngày Riêng.md')
  console.log('P10 ngay_rieng after:', JSON.stringify(d.ngay_rieng))
  expect((d.ngay_rieng as any[])[0]).toEqual({ ten: 'Lễ: kỷ niệm', ngay: '2010-05-20' })
})

test('P11: a broken file has no control named Lưu, Sửa, Đổi trạng thái or Thêm mốc, by mouse or keyboard', async () => {
  await person('Hỏng Tệp.md', '---\nho_ten: [Hỏng Tệp\n---\n')
  const before = await raw('Hỏng Tệp.md')
  const win = await launch()
  await openPerson(win, 'Hỏng Tệp', 'hong tep')
  await expect(win.getByRole('alert')).toHaveText('Ghi chú này có lỗi, hãy sửa trong Obsidian')
  const names: string[] = []
  for (let i = 0; i < 40; i++) {
    await win.keyboard.press('Tab')
    names.push(await win.evaluate(() => (document.activeElement as HTMLElement)?.innerText?.trim() || document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName || ''))
  }
  console.log('P11 Tab stops:', [...new Set(names)].join(' | '))
  expect(names.filter(n => ['Lưu', 'Sửa', 'Đổi trạng thái', 'Thêm mốc', 'Tin Chúa'].includes(n))).toEqual([])
  await win.keyboard.press('Control+s'); await win.keyboard.press('Enter')
  await win.waitForTimeout(500)
  expect(await raw('Hỏng Tệp.md')).toBe(before)
})

test('P12: untrusted text shows as text (no HTML runs) in the name, note, milestone, private note and backlinks', async () => {
  const x = '<img src=x onerror="window.__pwned=1"><b>đậm</b>'
  await person('Thử Chữ.md', `---\nho_ten: Thử Chữ\ndanh_xung: '${x}'\ndia_chi: '${x}'\ntrang_thai:\n  - ten: '${x}'\n    tu: "2015"\nmoc:\n  - loai: '${x}'\n    ngay: "2020"\n    noi: '${x}'\n---\n${x}\n`)
  await mkdir(join(hub, 'private', id, 'Người'), { recursive: true })
  await writeFile(join(hub, 'private', id, 'Người', 'Thử Chữ.md'), x)
  const win = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('thu chu')
  await win.locator('.people-table').getByRole('button', { name: 'Thử Chữ' }).first().click()
  await expect(win.locator('.person-body')).toBeVisible()
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(x)
  console.log('P12 heading:', await win.locator('.person-head h3').innerText(), '| timeline:', await win.locator('.timeline').innerText())
  expect(await win.evaluate(() => (window as any).__pwned)).toBeUndefined()
  expect(await win.locator('.person img, .person b').count()).toBe(0)
  await expect(win.locator('.person-body')).toContainText('<b>đậm</b>')
})
