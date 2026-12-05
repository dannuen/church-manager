// Thăm viếng: the Cần thăm flag, Ghi lần thăm and the visit lists (plan 6 Task 3, T-174; GOAL checks 3 and 4; docs/plans/plan-6.md decision 12).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). Dates come from the real today.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { lock, unlock } from './lock'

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
  await expect(bad).toContainText('Ngày chưa đúng. Hãy sửa tệp')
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
  // Huỷ (Escape) on typed text asks first (T-183), then closes the form with nothing saved.
  await form.getByLabel('Ngày').press('Escape')
  await win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' }).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(form).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Ghi lần thăm' })).toBeFocused()
})

// T-181 (T-179 findings 1, 2): the flagged person is written before the new visit, so a person file another program holds
// stops the save with nothing written; Lưu again writes ONE visit and ONE log line; a later visit gets its own line.
test('a held person file stops Ghi lần thăm with nothing saved; Lưu again writes one visit and one log line', async () => {
  const anFile = join(vault, 'Người', `${AN}.md`)
  await writeFile(anFile, person(AN, `can_tham:\n  ly_do: Bệnh\n  tu: "${TODAY}"\n`))
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm', exact: true }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(AN)
  const ps = await lock(anFile, 'Read')
  try {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toBeVisible()
  } finally { await unlock(ps) }
  await expect(form.getByRole('alert')).toHaveText(`Chưa có gì thay đổi. Một chương trình khác đang mở ${AN}. Hãy đóng chương trình đó rồi thử lại.`)
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])
  expect(await logText()).not.toContain('Ghi lần thăm')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([`${TODAY} ${AN}.md`])
  expect((await logText()).match(/Ghi lần thăm \[\[/g)).toHaveLength(1)
  expect((await read(`Người/${AN}.md`)).data.can_tham).toBeUndefined()
  // A second, separate visit to him: its own file and its own log line.
  await win.getByRole('button', { name: 'Xong' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm', exact: true }).click()
  await form.getByLabel('Thăm ai').fill(AN)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect((await readdir(join(vault, 'Thăm viếng'))).sort()).toEqual([`${TODAY} ${AN} (2).md`, `${TODAY} ${AN}.md`])
  expect((await logText()).match(/Ghi lần thăm \[\[/g)).toHaveLength(2)
})

// T-181 (T-179 finding 3): Xong, the rail or Quay lại with an unsaved Ghi chú riêng asks first, on the visit form and the family page.
test('an unsaved private note on the visit form or the family page asks before it is dropped', async () => {
  const win = await launch()
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(AN)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  await win.getByLabel('Ghi chú riêng').fill('Riêng tư chưa lưu')
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('Riêng tư chưa lưu')
  await rail(win).getByRole('button', { name: 'Người' }).click() // leaving the page asks too
  await expect(ask).toBeVisible()
  await win.keyboard.press('Escape') // Escape in the question = Ở lại
  await expect(ask).toHaveCount(0)
  await win.getByRole('button', { name: 'Xong' }).click()
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(win.getByRole('button', { name: 'Ghi lần thăm' })).toBeVisible()
  // Saved text closes with no question.
  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  await form.getByLabel('Thăm ai').fill(BINH)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.getByLabel('Ghi chú riêng').fill('Đã lưu riêng')
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Ghi lần thăm' })).toBeVisible()

  // The family page holds the way out the same way.
  await rail(win).getByRole('button', { name: 'Gia đình' }).click()
  await win.locator('.family-name', { hasText: FAM }).first().click()
  await win.getByLabel('Ghi chú riêng').fill('Gia đình riêng tư')
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('Gia đình riêng tư')
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.locator('.people-table')).toBeVisible()
})

// T-181 (T-179 finding 4): PLAN Data says `loai` is required; with every Loại thăm hidden the form refuses in a plain sentence.
test('with every Loại thăm hidden, Lưu is refused with a plain sentence and nothing is saved', async () => {
  await writeFile(join(vault, 'Danh sách', 'Loại thăm.md'), '---\nmuc:\n  - Tại nhà\n  - Bệnh viện\nan:\n  - Tại nhà\n  - Bệnh viện\n---\n')
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(AN)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Chưa có Loại thăm nào để chọn')
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])
})

// T-183 (T-180 finding 1): a name typed in Đi cùng without Thêm is not dropped on Lưu; an unknown one stops the save.
test('a companion typed in Đi cùng but not added with Thêm is saved; an unknown one is refused and nothing is saved', async () => {
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(AN)
  await form.getByLabel('Đi cùng').fill('Không có ai')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Tên trong ô Đi cùng không có trong danh sách Người. Hãy chọn một người trong danh sách, hoặc xoá tên đó, rồi bấm Lưu.')
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])
  expect(await logText()).not.toContain('Ghi lần thăm')
  await form.getByLabel('Đi cùng').fill(BINH)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect((await read(`Thăm viếng/${TODAY} ${AN}.md`)).data.nguoi_di).toEqual([`[[${BINH}]]`])
})

// T-185 (T-184 finding A): clicking Thêm with an empty or unknown name shows the sentence, not "[object PointerEvent]".
test('clicking Thêm with an empty or unknown name shows a plain sentence', async () => {
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm' }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByRole('button', { name: 'Thêm' }).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy chọn một người có trong danh sách Người.')
  await form.getByLabel('Đi cùng').fill('Người Lạ')
  await form.getByRole('button', { name: 'Thêm' }).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy chọn một người có trong danh sách Người.')
  await expect(form.locator('.visit-goers')).toHaveCount(0)
})

// T-183 (T-180 finding 2): the visit form asks before typed text is dropped, as the person edit form does.
test('a half-typed visit form asks before it is dropped by the rail, Huỷ or Escape; an untouched one closes at once', async () => {
  const win = await launch()
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const opener = win.locator('.care-actions').getByRole('button', { name: 'Ghi lần thăm' })
  await opener.click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByRole('button', { name: 'Huỷ' }).click() // nothing typed: no question
  await expect(form).toHaveCount(0)
  await expect(ask).toHaveCount(0)

  await opener.click()
  await form.getByLabel('Ghi chú ngắn').fill('Ghi dở')
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(form.getByLabel('Ghi chú ngắn')).toHaveValue('Ghi dở')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toBeVisible()
  await win.keyboard.press('Escape') // Escape in the question = Ở lại
  await expect(ask).toHaveCount(0)
  await form.getByLabel('Ghi chú ngắn').press('Escape')
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(form).toHaveCount(0)

  await opener.click()
  await form.getByLabel('Đi cùng').fill(BINH) // a typed companion counts too
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.locator('.people-table')).toBeVisible()
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])

  // Opened from a person page, Huỷ goes back there: one question only, then the person page.
  await openPerson(win, AN)
  await win.locator('section[aria-label="Các lần thăm"]').getByRole('button', { name: 'Ghi lần thăm' }).click()
  await form.getByLabel('Ghi chú ngắn').fill('Ghi dở')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.page[data-page="person"] .person-head h3')).toHaveText(AN)
})

// T-183 (T-180 finding 3): a bad visit row names the file the pastor must fix, also when its YAML is broken.
test('bad visit rows name the file to fix', async () => {
  await writeFile(join(vault, 'Thăm viếng', `2026-02-30 ${AN}.md`), visitFile('2026-02-30', AN))
  await writeFile(join(vault, 'Thăm viếng', 'Hỏng.md'), '---\nngay: [\n---\n')
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const bad = win.locator('.care-bad')
  await expect(bad.locator('tbody tr')).toHaveCount(2)
  await expect(bad).toContainText(`Ngày chưa đúng. Hãy sửa tệp Thăm viếng/2026-02-30 ${AN}.md trong Obsidian.`)
  await expect(bad).toContainText('Ghi chú có lỗi. Hãy sửa tệp Thăm viếng/Hỏng.md trong Obsidian.')
})

// T-183 (T-180 finding 5, CONSTITUTION 14): a 200-letter reason or note with no spaces wraps; no side scroll, names stay whole.
test('a 200-letter reason or short note with no spaces does not squeeze the table or scroll the page sideways', async () => {
  const long = 'x'.repeat(200)
  await writeFile(join(vault, 'Người', `${AN}.md`), person(AN, `can_tham:\n  ly_do: ${long}\n  tu: "${TODAY}"\n`))
  await writeFile(join(vault, 'Thăm viếng', `${TODAY} ${AN}.md`), visitFile(TODAY, AN, 'Tại nhà', `${'y'.repeat(300)}\n`))
  const win = await launch()
  const noSideScroll = () => win.locator('.page').evaluate(el => el.scrollWidth <= el.clientWidth)
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  const name = win.locator('.care-flagged tbody tr td').first()
  await expect(name).toContainText(AN)
  expect(await noSideScroll()).toBe(true)
  // The name keeps its words on one line (about one line high), not one word per line.
  expect((await name.locator('.person-name').boundingBox())!.height).toBeLessThan(40)
  const note = win.locator('.care-visits .visit-note')
  expect(await note.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  // T-185 (T-184 finding C): with the long reason in the table, every other name, date and button stays on one line, 1280 to 3840 wide.
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH, `can_tham:\n  ly_do: Bệnh\n  tu: "${TODAY}"\n`))
  await expect(win.locator('.care-flagged tbody tr')).toHaveCount(2)
  for (const w of [1280, 1920, 2560, 3840]) {
    await app!.evaluate(({ BrowserWindow }, w) => {
      const bw = BrowserWindow.getAllWindows()[0]
      bw.maximize()
      bw.webContents.setZoomFactor(bw.getContentSize()[0] / w)
    }, w)
    await win.waitForFunction(w => Math.abs(window.innerWidth - w) <= 2, w)
    await win.waitForTimeout(150)
    // Each text in a cell other than Lý do: its line boxes all share one top, so it is on one line.
    const broken = await win.locator('.care-flagged tbody td:not(.care-reason)').evaluateAll(tds => tds.flatMap(td => {
      const walk = document.createTreeWalker(td, NodeFilter.SHOW_TEXT), out: string[] = []
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent!.trim()) continue
        const g = document.createRange(); g.selectNodeContents(n)
        if (new Set([...g.getClientRects()].map(r => Math.round(r.top))).size > 1) out.push(n.textContent!.trim())
      }
      return out
    }))
    expect(broken, `at ${w}`).toEqual([])
    expect(await noSideScroll(), `at ${w}`).toBe(true)
  }
  await openPerson(win, AN)
  await expect(win.locator('.care-flag-line')).toContainText(long.slice(0, 20))
  expect(await noSideScroll()).toBe(true)
})

// T-198 (GOAL check 4 as changed 2026-12-04, PLAN plan 6 decision 18): a visit also takes off related family marks.
const flagLine = (ly_do: string) => `can_tham:\n  ly_do: ${ly_do}\n  tu: "${day(-5)}"\n`
const famFile = (name: string, members: string, extra = '') => `---\nten: ${name}\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n${members}${extra}---\n`
const member = (who: string, den = '') => `  - nguoi: "[[${who}]]"\n    vai: Con\n    tu: "2010"\n${den ? `    den: "${den}"\n` : ''}`
async function visitFor(win: Page, who: string) {
  await rail(win).getByRole('button', { name: 'Thăm viếng' }).click()
  await win.getByRole('button', { name: 'Ghi lần thăm', exact: true }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await form.getByLabel('Thăm ai').fill(who)
  return form
}

test('counting people: a visit to a member takes off the family mark too, Giữ đánh dấu keeps it; a left family and a non-flag value stay', async () => {
  const OLD = 'Gia đình Cũ', TWO = 'Gia đình Hai'
  await writeFile(join(vault, 'Người', `${AN}.md`), person(AN, flagLine('Bệnh')))
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), famFile(FAM, member(AN) + member(BINH), flagLine('Mới đến')))
  await writeFile(join(vault, 'Gia đình', `${OLD}.md`), famFile(OLD, member(AN, '2015') + member(BINH, '2015') + member('Ai Khác'), flagLine('Ngưng nhóm')))
  await writeFile(join(vault, 'Gia đình', `${TWO}.md`), famFile(TWO, member(AN), 'can_tham: ""\n'))
  const win = await launch()

  // Bình has no mark of her own, but the box shows because her family's mark would come off; ticked, nothing comes off.
  let form = await visitFor(win, BINH)
  await expect(form.locator('.visit-marks')).toHaveText(`Lưu sẽ bỏ đánh dấu cần thăm: ${FAM} (Mới đến).`)
  await form.getByLabel('Giữ đánh dấu').check()
  await expect(form.locator('.visit-marks')).toHaveText(`Đánh dấu cần thăm được giữ: ${FAM} (Mới đến).`)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.getByRole('button', { name: 'Xong' }).click()
  expect((await read(`Gia đình/${FAM}.md`)).data.can_tham).toEqual({ ly_do: 'Mới đến', tu: day(-5) })

  // An: his own mark and his current family's come off together; the family he left and Gia đình Hai's "" are untouched.
  form = await visitFor(win, AN)
  await expect(form.locator('.visit-marks')).toHaveText(`Lưu sẽ bỏ đánh dấu cần thăm: ${AN} (Bệnh), ${FAM} (Mới đến).`)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect((await read(`Người/${AN}.md`)).data.can_tham).toBeUndefined()
  const fam = await read(`Gia đình/${FAM}.md`)
  expect(fam.data.can_tham).toBeUndefined()
  expect(Object.keys(fam.data)).toEqual(['ten', 'dia_chi', 'chi_phai', 'thanh_vien'])
  expect((await read(`Gia đình/${OLD}.md`)).data.can_tham).toEqual({ ly_do: 'Ngưng nhóm', tu: day(-5) })
  expect(await readFile(join(vault, 'Gia đình', `${TWO}.md`), 'utf8')).toBe(famFile(TWO, member(AN), 'can_tham: ""\n'))
  const log = await logText()
  expect(log).toContain(`Ghi lần thăm [[${BINH}]]\n`)
  expect(log).toContain(`Ghi lần thăm [[${AN}]]; bỏ đánh dấu cần thăm [[${AN}]] (Bệnh), [[${FAM}]] (Mới đến)`)

  // Counting people, a visit to the family takes off only its own mark: Bình's stays, and with nothing to take off no box shows.
  await win.getByRole('button', { name: 'Xong' }).click()
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH, flagLine('Bệnh')))
  form = await visitFor(win, FAM)
  await expect(form.getByLabel('Giữ đánh dấu')).toHaveCount(0)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect((await read(`Người/${BINH}.md`)).data.can_tham).toEqual({ ly_do: 'Bệnh', tu: day(-5) })
})

// T-200 (T-199 findings 3, 6): a 200-letter family reason with no spaces wraps in the form's marks line at 1280 wide;
// the line is announced when it changes and is tied to the Giữ đánh dấu tick box.
test('the marks line wraps a 200-letter reason with no spaces at 1280 wide, is announced and describes Giữ đánh dấu', async () => {
  const long = 'x'.repeat(200)
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), famFile(FAM, member(AN), flagLine(long)))
  const win = await launch()
  await app!.evaluate(({ BrowserWindow }) => {
    const bw = BrowserWindow.getAllWindows()[0]
    bw.maximize()
    bw.webContents.setZoomFactor(bw.getContentSize()[0] / 1280)
  })
  await win.waitForFunction(() => Math.abs(window.innerWidth - 1280) <= 2)
  const form = await visitFor(win, AN)
  const marks = form.locator('.visit-marks')
  await expect(marks).toContainText(long)
  expect(await win.locator('.page').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  expect(await marks.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await expect(marks).toHaveAttribute('aria-live', 'polite')
  await expect(form.getByLabel('Giữ đánh dấu')).toHaveAccessibleDescription(`Lưu sẽ bỏ đánh dấu cần thăm: ${FAM} (${long}).`)
  await form.getByLabel('Giữ đánh dấu').check()
  await expect(form.getByLabel('Giữ đánh dấu')).toHaveAccessibleDescription(`Đánh dấu cần thăm được giữ: ${FAM} (${long}).`)
})

test('counting families: a family visit takes off its current members\' marks; a held or outside-edited member file is all or nothing', async () => {
  const OLDM = 'Lê Văn Cũ'
  await mkdir(join(hub, '_app', 'settings'), { recursive: true })
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ care: { perWeek: 2, mode: 'gia_dinh' } }))
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH, flagLine('Bệnh')))
  await writeFile(join(vault, 'Người', `${OLDM}.md`), person(OLDM, flagLine('Bệnh')))
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), famFile(FAM, member(AN) + member(BINH) + member(OLDM, '2020'), flagLine('Mới đến')))
  const win = await launch()
  const form = await visitFor(win, FAM)
  await expect(form.locator('.visit-marks')).toHaveText(`Lưu sẽ bỏ đánh dấu cần thăm: ${FAM} (Mới đến), ${BINH} (Bệnh).`)

  // Bình's file held by another program: nothing is written, not the visit, not the family.
  const binhFile = join(vault, 'Người', `${BINH}.md`)
  const ps = await lock(binhFile)
  try {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toBeVisible()
  } finally { await unlock(ps) }
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])
  expect((await read(`Gia đình/${FAM}.md`)).data.can_tham).toEqual({ ly_do: 'Mới đến', tu: day(-5) })
  expect(await logText()).not.toContain('Ghi lần thăm')

  // Bình's file edited outside the app: the form shows the new reason, and Lưu keeps the outside text.
  await writeFile(binhFile, person(BINH, flagLine('Ngưng nhóm')) + 'Sửa ngoài Ắ.\n')
  await expect(form.locator('.visit-marks')).toHaveText(`Lưu sẽ bỏ đánh dấu cần thăm: ${FAM} (Mới đến), ${BINH} (Ngưng nhóm).`)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([`${TODAY} ${FAM}.md`])
  expect((await read(`Gia đình/${FAM}.md`)).data.can_tham).toBeUndefined()
  const binh = await read(`Người/${BINH}.md`)
  expect(binh.data.can_tham).toBeUndefined()
  expect(binh.body).toContain('Sửa ngoài Ắ.')
  expect((await read(`Người/${OLDM}.md`)).data.can_tham).toEqual({ ly_do: 'Bệnh', tu: day(-5) })
  expect((await logText()).match(/Ghi lần thăm \[\[/g)).toHaveLength(1)
  expect(await logText()).toContain(`Ghi lần thăm [[${FAM}]]; bỏ đánh dấu cần thăm [[${FAM}]] (Mới đến), [[${BINH}]] (Ngưng nhóm)`)
})

test('counting families: a member file held for writing stops part-way; Lưu again finishes with one log line naming every mark', async () => {
  await mkdir(join(hub, '_app', 'settings'), { recursive: true })
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ care: { perWeek: 2, mode: 'gia_dinh' } }))
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH, flagLine('Bệnh')))
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), famFile(FAM, member(AN) + member(BINH), flagLine('Mới đến')))
  const win = await launch()
  const form = await visitFor(win, FAM)
  await expect(form.locator('.visit-marks')).toHaveText(`Lưu sẽ bỏ đánh dấu cần thăm: ${FAM} (Mới đến), ${BINH} (Bệnh).`)
  const ps = await lock(join(vault, 'Người', `${BINH}.md`), 'Read')
  try {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toContainText('Đã lưu một phần.')
  } finally { await unlock(ps) }
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([])
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  expect(await readdir(join(vault, 'Thăm viếng'))).toEqual([`${TODAY} ${FAM}.md`])
  expect((await read(`Gia đình/${FAM}.md`)).data.can_tham).toBeUndefined()
  expect((await read(`Người/${BINH}.md`)).data.can_tham).toBeUndefined()
  const log = await logText()
  expect(log.match(/Ghi lần thăm \[\[/g)).toHaveLength(1)
  expect(log).toContain(`Ghi lần thăm [[${FAM}]]; bỏ đánh dấu cần thăm [[${FAM}]] (Mới đến), [[${BINH}]] (Bệnh)`)
})
