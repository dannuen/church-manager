// Thăm viếng: the Cần thăm flag, Ghi lần thăm and the visit lists (plan 6 Task 3, T-174; GOAL checks 3 and 4; PLAN decision 12).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). Dates come from the real today.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

const pad = (n: number) => String(n).padStart(2, '0')
const day = (k: number) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const TODAY = day(0)
const AN = 'Nguyễn Văn An', BINH = 'Trần Thị Bình', FAM = 'Gia đình Nguyễn Văn An'
const person = (name: string, extra = '') => `---\nho_ten: ${name}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n${extra}---\n`
const visitFile = (ngay: string, tham: string, loai = 'Tại nhà', body = '') => `---\nngay: "${ngay}"\ntham: "[[${tham}]]"\nnguoi_di: []\nloai: ${loai}\n---\n${body}`
const read = async (rel: string) => parseNote(await readFile(join(vault, rel), 'utf8'))
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
async function allVaultText(dir = vault): Promise<string> {
  let s = ''
  for (const e of await readdir(dir, { withFileTypes: true })) s += e.isDirectory() ? await allVaultText(join(dir, e.name)) : await readFile(join(dir, e.name), 'utf8')
  return s
}

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  // An has a key the app does not know: it must survive the flag and the visit.
  await writeFile(join(vault, 'Người', `${AN}.md`), person(AN, 'so_thich: câu cá\n'))
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH))
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), `---\nten: ${FAM}\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n  - nguoi: "[[${AN}]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[${BINH}]]"\n    vai: Vợ\n    tu: "2010"\n---\n`)
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' })
async function openPerson(win: Page, name: string) {
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-table .person-name', { hasText: name }).click()
  await expect(win.locator('.page[data-page="person"] .person-head h3')).toHaveText(name)
}
async function flag(win: Page, reason: string, other = '') {
  const box = win.locator('section[aria-label="Cần thăm"]')
  await box.getByRole('button', { name: /Đánh dấu cần thăm|Sửa lý do/ }).click()
  await box.getByRole('radio', { name: reason }).check()
  if (other) await box.getByLabel('Lý do khác').fill(other)
  await box.getByRole('button', { name: 'Lưu' }).click()
}

test('flag Bệnh, then Ghi lần thăm clears it; a second visit the same day makes (2) and Giữ đánh dấu keeps the flag', async () => {
  const win = await launch()
  await openPerson(win, AN)
  await flag(win, 'Bệnh')
  await expect(win.locator('.care-flag-line')).toContainText('Cần thăm: Bệnh')
  let an = await read(`Người/${AN}.md`)
  expect(an.data.can_tham).toEqual({ ly_do: 'Bệnh', tu: TODAY })
  expect(Object.keys(an.data)).toEqual(['ho_ten', 'trang_thai', 'so_thich', 'can_tham'])

  // The Thăm viếng page lists him with the reason.
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const row = win.locator('.care-flagged tbody tr')
  await expect(row).toHaveCount(1)
  await expect(row).toContainText(AN)
  await expect(row).toContainText('Bệnh')
  await expect(row).toContainText(`từ ${TODAY}`)

  // Ghi lần thăm from his page: the form is filled in for him; Lưu, a private note, Xong goes back to his page.
  await openPerson(win, AN)
  await win.locator('section[aria-label="Các lần thăm"]').getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await expect(form.getByLabel('Thăm ai')).toHaveValue(AN)
  await expect(form.getByLabel('Ngày')).toHaveValue(TODAY)
  await expect(form.getByLabel('Giữ đánh dấu')).not.toBeChecked()
  await form.getByLabel('Đi cùng').fill(BINH)
  await form.getByRole('button', { name: 'Thêm' }).click()
  await form.getByLabel('Loại').selectOption('Bệnh viện')
  await form.getByLabel('Ghi chú ngắn').fill('Cầu nguyện chung')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  await win.getByLabel('Ghi chú riêng').fill('Điều riêng tư XYZ')
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(win.locator('.page[data-page="person"] .person-head h3')).toHaveText(AN)

  const v = await read(`Thăm viếng/${TODAY} ${AN}.md`)
  expect(v.data).toEqual({ ngay: TODAY, tham: `[[${AN}]]`, nguoi_di: [`[[${BINH}]]`], loai: 'Bệnh viện' })
  expect(Object.keys(v.data)).toEqual(['ngay', 'tham', 'nguoi_di', 'loai'])
  expect(v.body.trim()).toBe('Cầu nguyện chung')
  an = await read(`Người/${AN}.md`)
  expect(an.data.can_tham).toBeUndefined()
  expect(an.data.so_thich).toBe('câu cá')
  await expect(win.locator('.care-flag-line')).toHaveCount(0)
  await expect(win.locator('section[aria-label="Các lần thăm"] tbody tr').first()).toContainText(TODAY)
  await expect(win.locator('section[aria-label="Các lần thăm"] tbody tr').first()).toContainText('Cầu nguyện chung')

  // The private note is in the Hub, never in the church folder.
  expect(await readFile(join(hub, 'private', id, 'Thăm viếng', `${TODAY} ${AN}.md`), 'utf8')).toBe('Điều riêng tư XYZ')
  expect(await allVaultText()).not.toContain('XYZ')

  // Flag again, a second visit the same day with Giữ đánh dấu: its own file, the flag stays.
  await flag(win, 'Khác', 'Mất việc')
  await win.locator('section[aria-label="Các lần thăm"]').getByRole('button', { name: 'Ghi lần thăm' }).click()
  await form.getByLabel('Giữ đánh dấu').check()
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.getByRole('button', { name: 'Xong' }).click()
  const v2 = await read(`Thăm viếng/${TODAY} ${AN} (2).md`)
  expect(v2.data.loai).toBe('Tại nhà')
  expect((await read(`Người/${AN}.md`)).data.can_tham).toEqual({ ly_do: 'Mất việc', tu: TODAY })
  await expect(win.locator('section[aria-label="Các lần thăm"] tbody tr')).toHaveCount(2)

  // Bỏ đánh dấu: no question, the key goes, the log keeps the reason.
  await win.locator('section[aria-label="Cần thăm"]').getByRole('button', { name: 'Bỏ đánh dấu' }).click()
  await expect(win.locator('.care-flag-line')).toHaveCount(0)
  expect((await read(`Người/${AN}.md`)).data.can_tham).toBeUndefined()

  const log = await logText()
  expect(log).toContain(`Đánh dấu cần thăm [[${AN}]]: Bệnh`)
  expect(log).toContain(`Đánh dấu cần thăm [[${AN}]]: Mất việc`)
  expect(log).toContain(`Bỏ đánh dấu cần thăm [[${AN}]] (Mất việc)`)
  expect(log.match(new RegExp(`Ghi lần thăm \\[\\[${AN}\\]\\]`, 'g'))).toHaveLength(2)
  expect(log).not.toContain('Cầu nguyện chung')
  expect(log).not.toContain('XYZ')
})

test('the family page shows family and member visits newest first, and its own flag; the care page lists the family', async () => {
  await writeFile(join(vault, 'Thăm viếng', `${day(-30)} ${FAM}.md`), visitFile(day(-30), FAM, 'Tại nhà', 'Thăm cả nhà'))
  await writeFile(join(vault, 'Thăm viếng', `${day(-5)} ${BINH}.md`), visitFile(day(-5), BINH, 'Điện thoại'))
  await writeFile(join(vault, 'Thăm viếng', `${day(-60)} ${AN}.md`), visitFile(day(-60), AN, 'Tin nhắn'))
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Gia đình' }).click()
  await win.locator('.family-name', { hasText: FAM }).first().click()
  const rows = win.locator('section[aria-label="Các lần thăm"] tbody tr')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toContainText(day(-5))
  await expect(rows.nth(0)).toContainText(BINH)
  await expect(rows.nth(1)).toContainText('Thăm cả nhà')
  await expect(rows.nth(2)).toContainText(day(-60))

  await flag(win, 'Ngưng nhóm')
  expect((await read(`Gia đình/${FAM}.md`)).data.can_tham).toEqual({ ly_do: 'Ngưng nhóm', tu: TODAY })
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const row = win.locator('.care-flagged tbody tr')
  await expect(row).toContainText(FAM)
  await expect(row).toContainText('Gia đình')
  await expect(row).toContainText('Ngưng nhóm')
  // Các lần thăm on the Thăm viếng page lists every visit.
  await expect(win.locator('.care-visits tbody tr')).toHaveCount(3)
})

test('a future date is refused and saves nothing; a hand-written future or broken visit is listed with a warning and not counted', async () => {
  await writeFile(join(vault, 'Thăm viếng', `${day(3)} ${AN}.md`), visitFile(day(3), AN))
  await writeFile(join(vault, 'Thăm viếng', `2026-02-30 ${AN}.md`), visitFile('2026-02-30', AN))
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const bad = win.locator('.care-bad')
  await expect(bad).toBeVisible()
  await expect(bad.locator('tbody tr')).toHaveCount(2)
  await expect(bad).toContainText('Ngày ở tương lai')
  await expect(bad).toContainText('Ngày chưa đúng, hãy sửa trong Obsidian')
  await expect(win.locator('.care-visits')).toContainText('Chưa có lần thăm nào.')

  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(AN)
  await form.getByLabel('Ngày').fill(day(1))
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Ngày này chưa tới')
  await form.getByLabel('Ngày').fill('2026-13-01')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Ngày chưa đúng')
  await form.getByLabel('Ngày').fill(TODAY)
  await form.getByLabel('Thăm ai').fill('Không có ai')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Hãy chọn một người hoặc một gia đình có trong danh sách.')
  expect((await readdir(join(vault, 'Thăm viếng'))).sort()).toEqual([`${day(3)} ${AN}.md`, `2026-02-30 ${AN}.md`].sort())
  // Huỷ (Escape) closes the form with nothing saved.
  await form.getByLabel('Ngày').press('Escape')
  await expect(form).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Ghi lần thăm' })).toBeFocused()
})
