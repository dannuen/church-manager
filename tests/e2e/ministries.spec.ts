// Ministry pages (plan 5 Task 2, T-144; GOAL checks 2, 3, 4, 9 for ministries). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13). Ages are built from the real today (docs/plans/plan-5.md decision 19).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { lock, unlock } from './lock'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  // No fake people: the fake church's 7 ministries with only the people below, so every count is known.
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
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
const now = new Date(), Y = now.getFullYear(), month = `${Y}-${pad(now.getMonth() + 1)}`
const born = (age: number) => `${Y - age}-01-01` // the birthday is past (or today), so the age is exact
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
const note = async (folder: string, name: string) => parseNote(await readFile(join(vault, folder, `${name}.md`), 'utf8'))
const ban = async (name: string) => (await note('Người', name)).data.ban_nganh as Record<string, unknown>[]

const P = (name: string, birth: string, ban = '', extra = '') =>
  `---\nho_ten: ${name}\nngay_sinh: "${birth}"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n${extra}${ban ? `ban_nganh:\n${ban}` : ''}---\n`
const E = (ten: string, tu: string, vai = '', den = '') => `  - ten: "[[${ten}]]"\n${vai ? `    vai: ${vai}\n` : ''}    tu: "${tu}"\n${den ? `    den: "${den}"\n` : ''}`

async function fixture() {
  const w = (folder: string, name: string, text: string) => writeFile(join(vault, folder, `${name}.md`), text)
  // Too old for Thiếu niên; an unknown key and a closed entry that every save must keep.
  await w('Người', 'Lâm Văn Mười Tám', P('Lâm Văn Mười Tám', born(18), E('Thiếu nhi', '2014', '', '2020') + E('Thiếu niên', '2020'), 'ghi_rieng: giữ nguyên dòng này\n'))
  await w('Người', 'Lâm Thị Không Tuổi', P('Lâm Thị Không Tuổi', '?', E('Thiếu niên', '2021')))
  await w('Người', 'Lâm Văn Mười Lăm', P('Lâm Văn Mười Lăm', born(15), E('Thiếu niên', '2020', 'Thư ký')))
  await w('Người', 'Lâm Văn Mười Hai', P('Lâm Văn Mười Hai', born(12)))
  await w('Người', 'Lâm Văn Ba Ba', P('Lâm Văn Ba Ba', born(33)))
  // 32 in Thiếu nhi: Thanh niên and Ban Ba Mươi both fit, so Chuyển asks which.
  await w('Người', 'Lâm Văn Ba Hai', P('Lâm Văn Ba Hai', born(32), E('Thiếu nhi', '2000')))
  // T-148 finding 3: 45 in Cao niên and already Thư ký in Trung niên.
  await w('Người', 'Lâm Văn Bốn Lăm', P('Lâm Văn Bốn Lăm', born(45), E('Cao niên', '2022') + E('Trung niên', '2023', 'Thư ký')))
  await w('Người', 'Lâm Thị Hát', P('Lâm Thị Hát', born(50), E('Ban Âm nhạc', '2019', 'Trưởng ban')))
  await w('Ban ngành', 'Ban Ba Mươi', '---\nten: Ban Ba Mươi\nloai: tuoi\ntuoi_tu: 30\ntuoi_den: 40\n---\n')
  await w('Ban ngành', 'Ban Hỏng', '---\nten: "Ban Hỏng\nloai: chuc_nang\n---\n')
}

async function openList(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ban ngành' }).click()
  await expect(win.getByRole('heading', { name: 'Ban ngành', exact: true })).toBeVisible()
  await expect(win.locator('.ministry-name').first()).toBeVisible()
  return win
}
async function openMinistry(win: Page, name: string) {
  await win.locator('.page[data-page="ministries"]').getByRole('button', { name, exact: true }).click()
  await expect(win.locator('.ministry-title')).toHaveText(name)
  return win.locator('.page[data-page="ministry"]')
}
const memberRow = (page: ReturnType<Page['locator']>, name: string) => page.locator('.ministry-members tbody tr').filter({ hasText: name })

test('Ministries page: age ministries with range and count, functional ones, broken notes; Thêm ban asks name, kind and range', async () => {
  const win = await openList()
  const page = win.locator('.page[data-page="ministries"]')
  const age = page.getByRole('region', { name: 'Ban theo tuổi' })
  await expect(age.locator('tbody tr')).toHaveCount(6)
  await expect(age.locator('tbody tr').first()).toHaveText(/Thiếu nhi\s*6–11 tuổi\s*1/)
  await expect(age.locator('tbody tr', { hasText: 'Thiếu niên' })).toHaveText(/12–17 tuổi\s*3/)
  await expect(age.locator('tbody tr', { hasText: 'Ban Ba Mươi' })).toHaveText(/30–40 tuổi\s*0/)
  const fn = page.getByRole('region', { name: 'Ban chức năng' })
  await expect(fn.locator('tbody tr')).toHaveCount(2)
  await expect(fn.locator('tbody tr', { hasText: 'Ban Âm nhạc' })).toHaveText(/Ban Âm nhạc\s*1/)
  await expect(page.getByRole('region', { name: 'Ghi chú có lỗi' })).toContainText('Ban Hỏng')

  // Thêm ban, age kind: a bad range is refused and nothing is written.
  await page.getByRole('button', { name: 'Thêm ban' }).click()
  const form = page.getByRole('form', { name: 'Thêm ban' })
  await form.getByLabel('Tên ban').fill('Ban Sinh viên')
  await expect(form.getByLabel('Loại ban')).toHaveValue('tuoi')
  await form.getByLabel('Từ tuổi').fill('25'); await form.getByLabel('Đến tuổi').fill('18')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Độ tuổi chưa đúng. Hãy gõ hai số nguyên từ 0 đến 150, số đầu không lớn hơn số sau, ví dụ 12 và 17.')
  await form.getByLabel('Từ tuổi').fill('18'); await form.getByLabel('Đến tuổi').fill('25')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  await expect(age.locator('tbody tr', { hasText: 'Ban Sinh viên' })).toHaveText(/18–25 tuổi\s*0/)
  const n = await note('Ban ngành', 'Ban Sinh viên')
  expect(Object.keys(n.data)).toEqual(['ten', 'loai', 'tuoi_tu', 'tuoi_den'])
  expect(n.data).toEqual({ ten: 'Ban Sinh viên', loai: 'tuoi', tuoi_tu: 18, tuoi_den: 25 })
  await expect.poll(logText).toContain('Thêm ban: [[Ban Sinh viên]]')

  // Functional kind: no range boxes. A name a person already has is refused.
  await page.getByRole('button', { name: 'Thêm ban' }).click()
  await form.getByLabel('Tên ban').fill('Lâm Văn Mười Lăm')
  await form.getByLabel('Loại ban').selectOption('chuc_nang')
  await expect(form.getByLabel('Từ tuổi')).toHaveCount(0)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Đã có một ban hoặc một ghi chú khác tên này. Hãy đặt tên khác. Không có gì bị ghi đè.')
  await form.getByLabel('Tên ban').fill('Ban Khánh tiết')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(fn.locator('tbody tr', { hasText: 'Ban Khánh tiết' })).toBeVisible()
  expect((await note('Ban ngành', 'Ban Khánh tiết')).data).toEqual({ ten: 'Ban Khánh tiết', loai: 'chuc_nang' })
})

test('Ministry page: member table, Thêm người, Đổi vai trò, Rời ban, Sửa độ tuổi; every change keeps the old entry and writes one log line', async () => {
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo tuổi · 12–17 tuổi')
  await expect(page.locator('.ministry-members thead th')).toHaveText(['Họ tên', 'Vai trò', 'Tuổi', 'Việc'])
  await expect(memberRow(page, 'Lâm Văn Mười Lăm')).toHaveText(/Lâm Văn Mười Lăm\s*Thư ký\s*15/)
  await expect(memberRow(page, 'Lâm Thị Không Tuổi')).toHaveText(/Ban viên\s*Đổi vai trò/) // empty Tuổi cell

  // Thêm người, with the age-ministry roles; a second time is refused.
  await page.getByRole('button', { name: 'Thêm người' }).click()
  let form = page.getByRole('form', { name: 'Thêm người' })
  await expect(form.getByLabel('Vai trò').locator('option')).toHaveText(['Ban viên', 'Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên'])
  await form.getByLabel('Người').fill('Lâm Văn Mười Hai')
  await form.getByLabel('Vai trò').selectOption('Phó ban')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  await expect(memberRow(page, 'Lâm Văn Mười Hai')).toHaveText(/Phó ban\s*12/)
  expect(await ban('Lâm Văn Mười Hai')).toEqual([{ ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: month }])
  await expect.poll(logText).toContain('Thêm [[Lâm Văn Mười Hai]] vào [[Thiếu niên]]')
  await page.getByRole('button', { name: 'Thêm người' }).click()
  await form.getByLabel('Người').fill('Lâm Văn Mười Hai')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Lâm Văn Mười Hai đang ở trong ban này.')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first

  // Đổi vai trò: a date before the entry's start is refused; then the old entry is closed and a new one added.
  await memberRow(page, 'Lâm Văn Mười Lăm').getByRole('button', { name: 'Đổi vai trò' }).click()
  form = page.getByRole('form', { name: 'Đổi vai trò' })
  await form.getByLabel('Vai trò mới').selectOption('Trưởng ban')
  await form.getByLabel('Từ ngày').fill('2019')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Ngày này sớm hơn ngày bắt đầu (từ 2020). Hãy gõ một ngày từ 2020 trở về sau.')
  await form.getByLabel('Từ ngày').fill('')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  await expect(memberRow(page, 'Lâm Văn Mười Lăm')).toHaveText(/Trưởng ban/)
  expect(await ban('Lâm Văn Mười Lăm')).toEqual([
    { ten: '[[Thiếu niên]]', vai: 'Thư ký', tu: '2020', den: month },
    { ten: '[[Thiếu niên]]', vai: 'Trưởng ban', tu: month }
  ])
  await expect.poll(logText).toContain('Đổi vai trò [[Lâm Văn Mười Lăm]] trong [[Thiếu niên]]: Trưởng ban')

  // Rời ban: the entry gets an end date; the person leaves the table.
  await memberRow(page, 'Lâm Văn Mười Hai').getByRole('button', { name: 'Rời ban' }).click()
  await page.getByRole('form', { name: 'Rời ban' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(memberRow(page, 'Lâm Văn Mười Hai')).toHaveCount(0)
  expect(await ban('Lâm Văn Mười Hai')).toEqual([{ ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: month, den: month }])
  await expect.poll(logText).toContain('[[Lâm Văn Mười Hai]] rời [[Thiếu niên]]')

  // Sửa độ tuổi: a bad range is refused; a good one is saved with one log line.
  await page.getByRole('button', { name: 'Sửa độ tuổi' }).click()
  form = page.getByRole('form', { name: 'Sửa độ tuổi' })
  await expect(form.getByLabel('Từ tuổi')).toHaveValue('12')
  await form.getByLabel('Đến tuổi').fill('151')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(/^Độ tuổi chưa đúng/)
  await form.getByLabel('Đến tuổi').fill('18')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo tuổi · 12–18 tuổi')
  expect((await note('Ban ngành', 'Thiếu niên')).data).toEqual({ ten: 'Thiếu niên', loai: 'tuoi', tuoi_tu: 12, tuoi_den: 18 })
  await expect.poll(logText).toContain('Sửa độ tuổi [[Thiếu niên]]: 12–18')
  // 18 now fits: the alert is gone.
  await expect(page.getByRole('region', { name: 'Không còn trong độ tuổi' })).toHaveCount(0)

  // A functional ministry offers only Trưởng ban, and no Sửa độ tuổi.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  const fn = await openMinistry(win, 'Ban Âm nhạc')
  await expect(fn.locator('.ministry-kind')).toHaveText('Ban chức năng')
  await expect(fn.getByRole('button', { name: 'Sửa độ tuổi' })).toHaveCount(0)
  await fn.getByRole('button', { name: 'Thêm người' }).click()
  await expect(fn.getByRole('form', { name: 'Thêm người' }).getByLabel('Vai trò').locator('option')).toHaveText(['Ban viên', 'Trưởng ban'])
})

test('Out-of-range alert: the 18-year-old in Thiếu niên, never the unknown age; Chuyển moves at once, asks which when two fit, and keeps every other line', async () => {
  const win = await openList()
  let page = await openMinistry(win, 'Thiếu niên')
  const alert = page.getByRole('region', { name: 'Không còn trong độ tuổi' })
  await expect(alert.getByRole('heading')).toHaveText('1 người không còn trong độ tuổi')
  await expect(alert).toContainText('Lâm Văn Mười Tám')
  await expect(alert).not.toContainText('Lâm Thị Không Tuổi')
  const before = await readFile(join(vault, 'Người', 'Lâm Văn Mười Tám.md'), 'utf8')
  await alert.getByRole('button', { name: 'Chuyển' }).click()
  await expect(alert).toHaveCount(0)
  await expect(memberRow(page, 'Lâm Văn Mười Tám')).toHaveCount(0)
  const after = await readFile(join(vault, 'Người', 'Lâm Văn Mười Tám.md'), 'utf8')
  expect(after).toContain('ghi_rieng: giữ nguyên dòng này')
  expect(after.startsWith(before.split('ban_nganh:')[0])).toBe(true) // every line before ban_nganh is the same text
  expect(await ban('Lâm Văn Mười Tám')).toEqual([
    { ten: '[[Thiếu nhi]]', tu: '2014', den: '2020' },
    { ten: '[[Thiếu niên]]', tu: '2020', den: month },
    { ten: '[[Thanh niên]]', tu: month }
  ])
  await expect.poll(logText).toContain('Chuyển [[Lâm Văn Mười Tám]] từ [[Thiếu niên]] sang [[Thanh niên]]')
  expect((await logText()).match(/Chuyển \[\[Lâm Văn Mười Tám\]\]/g)).toHaveLength(1)

  // Two ministries fit a 32-year-old: Chuyển asks which; Huỷ changes nothing.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Thiếu nhi')
  const a2 = page.getByRole('region', { name: 'Không còn trong độ tuổi' })
  await expect(a2.getByRole('heading')).toHaveText('1 người không còn trong độ tuổi')
  await a2.getByRole('button', { name: 'Chuyển', exact: true }).click()
  await expect(a2.getByRole('button', { name: /^Chuyển sang / })).toHaveText(['Chuyển sang Ban Ba Mươi', 'Chuyển sang Thanh niên'])
  await a2.getByRole('button', { name: 'Huỷ' }).click()
  expect(await ban('Lâm Văn Ba Hai')).toEqual([{ ten: '[[Thiếu nhi]]', tu: '2000' }])
  await a2.getByRole('button', { name: 'Chuyển', exact: true }).click()
  await a2.getByRole('button', { name: 'Chuyển sang Ban Ba Mươi' }).click()
  await expect(a2).toHaveCount(0)
  expect(await ban('Lâm Văn Ba Hai')).toEqual([{ ten: '[[Thiếu nhi]]', tu: '2000', den: month }, { ten: '[[Ban Ba Mươi]]', tu: month }])
  await expect.poll(logText).toContain('Chuyển [[Lâm Văn Ba Hai]] từ [[Thiếu nhi]] sang [[Ban Ba Mươi]]')

  // T-148 finding 3: already Thư ký in the target: only the old entry closes; no second open entry, the role stays.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Cao niên')
  await page.getByRole('region', { name: 'Không còn trong độ tuổi' }).getByRole('button', { name: 'Chuyển' }).click()
  await expect(page.getByRole('region', { name: 'Không còn trong độ tuổi' })).toHaveCount(0)
  expect(await ban('Lâm Văn Bốn Lăm')).toEqual([{ ten: '[[Cao niên]]', tu: '2022', den: month }, { ten: '[[Trung niên]]', vai: 'Thư ký', tu: '2023' }])
  await expect.poll(logText).toContain('Chuyển [[Lâm Văn Bốn Lăm]] từ [[Cao niên]] sang [[Trung niên]]')
})

test('Person page: Ban ngành lists current memberships and roles; a known age with no age ministry gets Gợi ý and Thêm vào ban', async () => {
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  await memberRow(page, 'Lâm Văn Mười Lăm').getByRole('button', { name: 'Lâm Văn Mười Lăm' }).click()
  const person = win.locator('.page[data-page="person"]')
  const sec = person.getByRole('region', { name: 'Ban ngành' })
  await expect(sec.locator('li')).toHaveText(['Thiếu niên · Thư ký · từ 2020'])
  await expect(sec.locator('.person-suggest')).toHaveCount(0)

  // Lâm Văn Mười Hai: 12, in no ministry.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-table').getByRole('button', { name: 'Lâm Văn Mười Hai', exact: true }).click()
  await expect(sec.locator('.person-suggest')).toHaveText('Gợi ý: Thiếu niên')
  await expect(sec).toContainText('Chưa ở ban nào.')
  await sec.getByRole('button', { name: 'Thêm vào ban' }).click()
  await expect(sec.locator('li')).toHaveText([`Thiếu niên · Ban viên · từ ${month}`])
  await expect(sec.locator('.person-suggest')).toHaveCount(0)
  expect(await ban('Lâm Văn Mười Hai')).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
  await expect.poll(logText).toContain('Thêm [[Lâm Văn Mười Hai]] vào [[Thiếu niên]]')

  // 33: two age ministries fit, one button each. The ministry name opens its page.
  await person.getByRole('button', { name: 'Quay lại' }).click()
  await win.locator('.people-table').getByRole('button', { name: 'Lâm Văn Ba Ba', exact: true }).click()
  await expect(sec.locator('.person-suggest')).toHaveText('Gợi ý: Ban Ba Mươi, Thanh niên')
  await expect(sec.getByRole('button', { name: /^Thêm vào / })).toHaveText(['Thêm vào Ban Ba Mươi', 'Thêm vào Thanh niên'])
  // Unknown age: no suggestion.
  await person.getByRole('button', { name: 'Quay lại' }).click()
  await win.locator('.people-table').getByRole('button', { name: 'Lâm Thị Không Tuổi', exact: true }).click()
  await expect(sec.locator('li')).toHaveText(['Thiếu niên · Ban viên · từ 2021'])
  await expect(sec.locator('.person-suggest')).toHaveCount(0)
  await sec.getByRole('button', { name: 'Thiếu niên' }).click()
  await expect(win.locator('.ministry-title')).toHaveText('Thiếu niên')
})

test('Safe saves: a broken ministry is read only; an Obsidian edit while a form is open is never overwritten', async () => {
  const win = await openList()
  // Broken note: no button that saves.
  let page = await openMinistry(win, 'Ban Hỏng')
  await expect(page.getByRole('alert')).toHaveText('Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.')
  for (const b of ['Thêm người', 'Sửa độ tuổi', 'Đổi vai trò', 'Rời ban', 'Lưu']) await expect(page.getByRole('button', { name: b })).toHaveCount(0)
  await page.getByRole('button', { name: 'Quay lại' }).click()

  // Đổi vai trò form open, then the person file is edited in Obsidian: the outside edit survives the save.
  page = await openMinistry(win, 'Thiếu niên')
  const file = join(vault, 'Người', 'Lâm Văn Mười Lăm.md')
  await memberRow(page, 'Lâm Văn Mười Lăm').getByRole('button', { name: 'Đổi vai trò' }).click()
  const form = page.getByRole('form', { name: 'Đổi vai trò' })
  await form.getByLabel('Vai trò mới').selectOption('Thủ quỹ')
  await writeFile(file, (await readFile(file, 'utf8')).replace('ho_ten: Lâm Văn Mười Lăm\n', 'ho_ten: Lâm Văn Mười Lăm\nzalo: "0909 sửa ngoài"\n'))
  await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  // Either the copy on screen already had the edit (saved on top of it) or main refused (note_changed): never lost.
  await expect.poll(async () => (await readFile(file, 'utf8')).includes('zalo: "0909 sửa ngoài"')).toBe(true)
  // Wait for the save to finish (the form closes or shows its refusal) before choosing the branch (T-207: it raced).
  await expect.poll(async () => (await form.count()) === 0 || (await form.getByRole('alert').count()) > 0).toBe(true)
  if (await form.count()) await expect(form.getByRole('alert')).toHaveText(/^Ghi chú vừa được sửa bên ngoài ứng dụng/)
  else expect(await ban('Lâm Văn Mười Lăm')).toContainEqual({ ten: '[[Thiếu niên]]', vai: 'Thủ quỹ', tu: month })
  expect(await readFile(file, 'utf8')).toContain('zalo: "0909 sửa ngoài"')

  // Sửa độ tuổi after an outside edit: refused with the edit sentence; nothing written over, no log line.
  if (await form.count()) await form.getByRole('button', { name: 'Huỷ' }).click()
  const mfile = join(vault, 'Ban ngành', 'Thiếu niên.md')
  await page.getByRole('button', { name: 'Sửa độ tuổi' }).click()
  const edit = page.getByRole('form', { name: 'Sửa độ tuổi' })
  await edit.getByLabel('Đến tuổi').fill('19')
  await writeFile(mfile, (await readFile(mfile, 'utf8')) + 'Ghi chú thêm ngoài Ắ.\n')
  await expect(page.locator('.ministry-body')).toHaveText('Ghi chú thêm ngoài Ắ.')
  await win.waitForTimeout(3000)
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect((await note('Ban ngành', 'Thiếu niên')).data.tuoi_den).toBe(17)
  expect(await logText()).not.toContain('Sửa độ tuổi [[Thiếu niên]]')
  // Lưu again: saved on top of the newer copy, the outside line kept.
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  const n = await note('Ban ngành', 'Thiếu niên')
  expect(n.data.tuoi_den).toBe(19)
  expect(n.body).toContain('Ghi chú thêm ngoài Ắ.')
  await expect.poll(logText).toContain('Sửa độ tuổi [[Thiếu niên]]: 12–19')
})

// T-151 (T-150 F1 and other findings 1, 2): Chuyển never ends an entry before it starts; focus never drops to the page.
test('Chuyển refuses an end before a future start; focus returns after Thêm ban, Thêm người and Chuyển; Escape cancels the choice', async () => {
  const later = `${Y + 1}-06`
  await writeFile(join(vault, 'Người', 'Lâm Văn Tương Lai.md'), P('Lâm Văn Tương Lai', born(20), E('Thiếu niên', later)))
  const win = await openList()
  const list = win.locator('.page[data-page="ministries"]')
  await list.getByRole('button', { name: 'Thêm ban' }).click()
  await win.keyboard.press('Escape')
  await expect(list.getByRole('button', { name: 'Thêm ban' })).toBeFocused()
  await list.getByRole('button', { name: 'Thêm ban' }).click()
  await list.getByRole('form', { name: 'Thêm ban' }).getByLabel('Tên ban').fill('Ban Thăm viếng')
  await list.getByRole('form', { name: 'Thêm ban' }).getByLabel('Loại ban').selectOption('chuc_nang')
  await list.getByRole('form', { name: 'Thêm ban' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(list.getByRole('button', { name: 'Thêm ban' })).toBeFocused()

  let page = await openMinistry(win, 'Thiếu niên')
  const add = page.getByRole('button', { name: 'Thêm người' })
  await add.click()
  await win.keyboard.press('Escape')
  await expect(add).toBeFocused()
  await add.click()
  await page.getByRole('form', { name: 'Thêm người' }).getByLabel('Người').fill('Lâm Văn Mười Hai')
  await page.getByRole('form', { name: 'Thêm người' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(add).toBeFocused()

  // F1: one target, so Chuyển saves at once; this month is before the start: refused, nothing written.
  const file = join(vault, 'Người', 'Lâm Văn Tương Lai.md')
  const before = await readFile(file, 'utf8')
  const alert = page.getByRole('region', { name: 'Không còn trong độ tuổi' })
  await alert.locator('li', { hasText: 'Lâm Văn Tương Lai' }).getByRole('button', { name: 'Chuyển' }).click()
  await expect(page.getByRole('alert')).toHaveText(`Ngày này sớm hơn ngày bắt đầu (từ ${later}). Hãy gõ một ngày từ ${later} trở về sau.`)
  expect(await readFile(file, 'utf8')).toBe(before)
  expect(await logText()).not.toContain('Chuyển [[Lâm Văn Tương Lai]]')

  // Two targets: the choice opens with focus in it; Escape cancels it back to Chuyển; after the move focus is on Thêm người.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Thiếu nhi')
  const a2 = page.getByRole('region', { name: 'Không còn trong độ tuổi' })
  await a2.getByRole('button', { name: 'Chuyển', exact: true }).click()
  await expect(a2.getByRole('button', { name: 'Chuyển sang Ban Ba Mươi' })).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(a2.getByRole('button', { name: /^Chuyển sang / })).toHaveCount(0)
  await expect(a2.getByRole('button', { name: 'Chuyển', exact: true })).toBeFocused()
  expect(await ban('Lâm Văn Ba Hai')).toEqual([{ ten: '[[Thiếu nhi]]', tu: '2000' }])
  await a2.getByRole('button', { name: 'Chuyển', exact: true }).click()
  await a2.getByRole('button', { name: 'Chuyển sang Ban Ba Mươi' }).click()
  await expect(a2).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Thêm người' })).toBeFocused()
})

// T-151 (T-150 F2, docs/plans/plan-5.md decision 8): a person in a broken age-ministry note gets no suggestion.
test('Person page: no suggestion while the person is in a ministry whose note is broken', async () => {
  await writeFile(join(vault, 'Ban ngành', 'Ban Mười Mấy.md'), '---\nten: Ban Mười Mấy\nloai: tuoi\ntuoi_tu: 10\ntuoi_den: 15\n---\n')
  await writeFile(join(vault, 'Ban ngành', 'Thiếu niên.md'), '---\nten: "Thiếu niên\nloai: tuoi\n---\n')
  const win = await openList()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-table').getByRole('button', { name: 'Lâm Văn Mười Lăm', exact: true }).click()
  const sec = win.locator('.page[data-page="person"]').getByRole('region', { name: 'Ban ngành' })
  await expect(sec.locator('li')).toHaveText(['Thiếu niên · Thư ký · từ 2020'])
  await expect(sec.locator('.person-suggest')).toHaveCount(0)
  await expect(sec.getByRole('button', { name: /^Thêm vào/ })).toHaveCount(0)
})

// T-160: Đổi vai trò and Rời ban act only on the person they were opened for. Left the ministry in Obsidian while the form
// was open: Lưu writes nothing and says why (before, it did nothing and said nothing).
test('a member who left in Obsidian while Đổi vai trò or Rời ban is open: Lưu writes nothing and says why', async () => {
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  const file = join(vault, 'Người', 'Lâm Văn Mười Lăm.md')
  const gone = 'Lâm Văn Mười Lăm không còn trong ban này (đã được sửa bên ngoài ứng dụng). Chưa có gì được lưu.'
  for (const [btn, form] of [['Đổi vai trò', 'Đổi vai trò'], ['Rời ban', 'Rời ban']]) {
    await writeFile(file, P('Lâm Văn Mười Lăm', born(15), E('Thiếu niên', '2020', 'Thư ký')))
    await expect(memberRow(page, 'Lâm Văn Mười Lăm')).toHaveCount(1)
    await memberRow(page, 'Lâm Văn Mười Lăm').getByRole('button', { name: btn }).click()
    const f = page.getByRole('form', { name: form })
    if (btn === 'Đổi vai trò') await f.getByLabel('Vai trò mới').selectOption('Thủ quỹ')
    const left = P('Lâm Văn Mười Lăm', born(15), E('Thiếu niên', '2020', 'Thư ký', '2025'))
    await writeFile(file, left)
    await expect(memberRow(page, 'Lâm Văn Mười Lăm')).toHaveCount(0)
    await win.waitForTimeout(3000)
    await f.getByRole('button', { name: 'Lưu' }).click()
    await expect(page.getByText(gone)).toBeVisible()
    await expect(f).toHaveCount(0)
    expect(await readFile(file, 'utf8')).toBe(left)
  }
  expect(await logText()).not.toMatch(/Đổi vai trò \[\[Lâm Văn Mười Lăm\]\]|\[\[Lâm Văn Mười Lăm\]\] rời/)
})

test('Gender ministries: Thêm ban, the suggestion on the person page, the wrong-gender alert, Sửa giới tính', async () => {
  const sex = (g: string) => `gioi_tinh: ${g}\nghi_rieng: giữ nguyên dòng này\n`
  await writeFile(join(vault, 'Người', 'Lâm Thị Ba Mươi.md'), P('Lâm Thị Ba Mươi', born(30), E('Thanh niên', '2020'), sex('nữ')))
  await writeFile(join(vault, 'Người', 'Lâm Văn Nhầm.md'), P('Lâm Văn Nhầm', born(40), E('Ban Phụ nữ', '2020'), sex('nam')))
  await writeFile(join(vault, 'Ban ngành', 'Ban Thiếu.md'), '---\nten: Ban Thiếu\nloai: gioi_tinh\n---\n')
  const win = await openList()
  const list = win.locator('.page[data-page="ministries"]')
  const group = list.getByRole('region', { name: 'Ban theo giới tính' })
  await expect(group.locator('tbody tr')).toHaveText([/Ban Nam giới\s*Nam\s*0/, /Ban Phụ nữ\s*Nữ\s*1/, /Ban Thiếu\s*Chưa có giới tính\s*0/])

  // Thêm ban: no gender, then a bad age, are refused; nothing is written.
  await list.getByRole('button', { name: 'Thêm ban' }).click()
  const form = list.getByRole('form', { name: 'Thêm ban' })
  await form.getByLabel('Tên ban').fill('Ban Các Bà')
  await form.getByLabel('Loại ban').selectOption('Theo giới tính')
  await expect(form.getByLabel('Từ tuổi')).toHaveValue('18')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy chọn Nam hoặc Nữ.')
  await form.getByRole('combobox', { name: /^Giới tính/ }).selectOption('Nữ')
  await form.getByLabel('Từ tuổi').fill('151')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Tuổi chưa đúng. Hãy gõ một số nguyên từ 0 đến 150, ví dụ 18.')
  expect(await logText()).not.toContain('Ban Các Bà')
  await form.getByLabel('Từ tuổi').fill('50')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(group.locator('tbody tr', { hasText: 'Ban Các Bà' })).toHaveText(/Nữ\s*0/)
  expect(Object.entries((await note('Ban ngành', 'Ban Các Bà')).data)).toEqual([['ten', 'Ban Các Bà'], ['loai', 'gioi_tinh'], ['gioi_tinh', 'nữ'], ['tuoi_tu', 50]])
  await expect.poll(logText).toContain('Thêm ban: [[Ban Các Bà]]')

  // The man in Ban Phụ nữ: an alert with Rời ban only; the pickers offer the age roles.
  const page = await openMinistry(win, 'Ban Phụ nữ')
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo giới tính · Nữ, từ 18 tuổi')
  const alert = page.getByRole('region', { name: 'Không hợp giới tính' })
  await expect(alert.getByRole('heading')).toHaveText('1 người không hợp giới tính')
  await expect(alert.locator('li')).toContainText('Lâm Văn Nhầm · nam')
  await expect(page.getByRole('button', { name: /^Chuyển/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Thêm người' }).click()
  await expect(page.getByLabel('Vai trò').locator('option')).toHaveText(['Ban viên', 'Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên'])
  await page.getByRole('button', { name: 'Huỷ' }).click()
  await alert.getByRole('button', { name: 'Rời ban' }).click()
  await page.getByRole('form', { name: 'Rời ban' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(alert).toHaveCount(0)
  expect(await ban('Lâm Văn Nhầm')).toEqual([{ ten: '[[Ban Phụ nữ]]', tu: '2020', den: month }])

  // Sửa giới tính after an outside edit: refused with the edit sentence, then saved on top of the newer copy.
  const mfile = join(vault, 'Ban ngành', 'Ban Phụ nữ.md')
  await page.getByRole('button', { name: 'Sửa giới tính' }).click()
  const edit = page.getByRole('form', { name: 'Sửa giới tính' })
  await expect(edit.getByLabel('Giới tính')).toHaveValue('nữ')
  await edit.getByLabel('Từ tuổi').fill('20')
  await writeFile(mfile, (await readFile(mfile, 'utf8')) + 'Ghi chú thêm ngoài.\n')
  await expect(page.locator('.ministry-body')).toHaveText('Ghi chú thêm ngoài.')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toContainText('Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect((await note('Ban ngành', 'Ban Phụ nữ')).data.tuoi_tu).toBe(18)
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo giới tính · Nữ, từ 20 tuổi')
  expect((await note('Ban ngành', 'Ban Phụ nữ')).body).toContain('Ghi chú thêm ngoài.')
  await expect.poll(logText).toContain('Sửa giới tính [[Ban Phụ nữ]]: Nữ, từ 20 tuổi')

  // A hand-made note with no gender can be completed on its page.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  await openMinistry(win, 'Ban Thiếu')
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo giới tính · Chưa có giới tính')
  await page.getByRole('button', { name: 'Sửa giới tính' }).click()
  await edit.getByLabel('Giới tính').selectOption('Nam')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.ministry-kind')).toHaveText('Ban theo giới tính · Nam, từ 18 tuổi')

  // A woman of 30, already in an age ministry: the gender suggestion still shows; the unknown key stays.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-table').getByRole('button', { name: 'Lâm Thị Ba Mươi', exact: true }).click()
  const sec = win.locator('.page[data-page="person"]').getByRole('region', { name: 'Ban ngành' })
  await expect(sec.locator('.person-suggest')).toHaveText('Gợi ý: Ban Phụ nữ')
  await sec.getByRole('button', { name: 'Thêm vào Ban Phụ nữ' }).click()
  await expect(sec.locator('.person-suggest')).toHaveCount(0)
  expect(await ban('Lâm Thị Ba Mươi')).toEqual([{ ten: '[[Thanh niên]]', tu: '2020' }, { ten: '[[Ban Phụ nữ]]', tu: month }])
  expect((await note('Người', 'Lâm Thị Ba Mươi')).data.ghi_rieng).toBe('giữ nguyên dòng này')
  await expect.poll(async () => (await logText()).split('Thêm [[Lâm Thị Ba Mươi]] vào [[Ban Phụ nữ]]').length).toBe(2)
})

// T-334 (gop-y-1 decisions 10-13, GOAL checks 7, 8, 9 and the keyboard part of 10): the suggestion section on a ministry page.
async function suggestPeople() {
  const w = (name: string, text: string) => writeFile(join(vault, 'Người', `${name}.md`), text)
  await w('Lâm Thị Mười Bốn', P('Lâm Thị Mười Bốn', born(14), '', 'gioi_tinh: nữ\n'))
  await w('Lâm Văn Khách', `---\nho_ten: Lâm Văn Khách\nngay_sinh: "${born(13)}"\ntrang_thai:\n  - ten: Khách\n    tu: "2024"\n---\n`)
  await w('Lâm Văn Kết Thúc', `---\nho_ten: Lâm Văn Kết Thúc\nngay_sinh: "${born(14)}"\ntrang_thai:\n  - ten: Nghỉ nhóm\n    tu: "2024"\n---\n`)
  await w('Lâm Văn Hỏng', `---\nho_ten: "Lâm Văn Hỏng\nngay_sinh: "${born(14)}"\n---\n`)
  await w('Lâm Thị Hai Mươi', P('Lâm Thị Hai Mươi', born(20), E('Thanh niên', '2024'), 'gioi_tinh: nữ\n'))
  await w('Lâm Văn Không Giới', P('Lâm Văn Không Giới', born(25), E('Thanh niên', '2024')))
}
const suggest = (page: ReturnType<Page['locator']>) => page.locator('section.ministry-suggest')

test('Ministry suggestions: age and gender ministries list who fits and is not in; nobody else; functional ministries have none; nothing is written', async () => {
  await suggestPeople()
  const win = await openList()
  let page = await openMinistry(win, 'Thiếu niên')
  const sec = suggest(page)
  await expect(sec.getByRole('heading')).toHaveText('Người hợp tuổi chưa vào ban (3)')
  await expect(sec.locator('tbody tr')).toHaveText([/^Lâm Thị Mười Bốn\s*14\s*Tín hữu\s*Thêm$/, /^Lâm Văn Khách\s*13\s*Khách\s*Thêm$/, /^Lâm Văn Mười Hai\s*12\s*Tín hữu\s*Thêm$/])
  await expect(sec.getByRole('button', { name: 'Thêm tất cả (3 người)' })).toBeVisible()
  // Placed before the member table.
  expect(await page.evaluate(() => {
    const s = document.querySelector('.ministry-suggest')!, t = document.querySelector('.ministry-members')!
    return !!(s.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)
  })).toBe(true)

  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Ban Phụ nữ')
  await expect(suggest(page).getByRole('heading')).toHaveText('Người hợp giới tính chưa vào ban (1)')
  await expect(suggest(page).locator('tbody tr')).toHaveText([/^Lâm Thị Hai Mươi\s*20\s*Tín hữu\s*Thêm$/])
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Ban Nam giới')
  await expect(suggest(page)).toHaveCount(0) // the only man of 18+ has no gender written
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Ban Âm nhạc')
  await expect(page.locator('.ministry-members')).toBeVisible()
  await expect(suggest(page)).toHaveCount(0)

  // The person page suggests the same ministry.
  await page.getByRole('button', { name: 'Quay lại' }).click()
  page = await openMinistry(win, 'Ban Phụ nữ')
  await suggest(page).getByRole('button', { name: 'Lâm Thị Hai Mươi', exact: true }).click()
  await expect(win.locator('.page[data-page="person"]').getByRole('region', { name: 'Ban ngành' }).locator('.person-suggest')).toHaveText('Gợi ý: Ban Phụ nữ')

  // Nobody was added by opening pages.
  expect(await ban('Lâm Văn Mười Hai')).toBeUndefined()
  expect(await ban('Lâm Thị Mười Bốn')).toBeUndefined()
  expect(await logText()).toBe('')
})

test('Ministry suggestions: Thêm saves one person at once; Thêm tất cả asks, Huỷ and Escape change nothing, yes adds all with one log line', async () => {
  await suggestPeople()
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  const sec = suggest(page)
  await sec.getByRole('button', { name: 'Thêm Lâm Văn Khách' }).click()
  await expect(memberRow(page, 'Lâm Văn Khách')).toContainText('Ban viên')
  await expect(sec.getByRole('heading')).toHaveText('Người hợp tuổi chưa vào ban (2)')
  await expect(sec.getByRole('button', { name: 'Thêm Lâm Văn Mười Hai' })).toBeFocused() // the next row's Thêm
  expect(await ban('Lâm Văn Khách')).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
  await expect.poll(logText).toContain('Thêm [[Lâm Văn Khách]] vào [[Thiếu niên]]')

  // Keyboard: Thêm tất cả opens the question; Escape is Huỷ and the focus goes back.
  const all = sec.getByRole('button', { name: 'Thêm tất cả (2 người)' })
  await all.focus(); await win.keyboard.press('Enter')
  const ask = win.getByRole('alertdialog', { name: 'Thêm tất cả vào Thiếu niên?' })
  const [y, mo] = month.split('-')
  await expect(ask).toContainText(`2 người trong danh sách gợi ý sẽ vào Thiếu niên với vai trò Ban viên, từ tháng ${Number(mo)}/${y}.`)
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(all).toBeFocused()
  await all.click(); await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0)
  expect(await ban('Lâm Văn Mười Hai')).toBeUndefined()

  await all.click(); await ask.getByRole('button', { name: 'Thêm 2 người' }).click()
  await expect(sec).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Thêm người' })).toBeFocused()
  for (const n of ['Lâm Thị Mười Bốn', 'Lâm Văn Mười Hai']) {
    await expect(memberRow(page, n)).toContainText('Ban viên')
    expect(await ban(n)).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
  }
  await expect.poll(logText).toContain('Thêm 2 người vào [[Thiếu niên]]: [[Lâm Thị Mười Bốn]], [[Lâm Văn Mười Hai]]')
  expect((await logText()).split('Thêm 2 người vào').length).toBe(2)
  // The people that did not fit were not touched.
  for (const n of ['Lâm Văn Kết Thúc', 'Lâm Thị Không Tuổi']) expect((await ban(n)) ?? []).not.toContainEqual(expect.objectContaining({ tu: month }))
})

test('Ministry suggestions: 10 rows first, Xem hết shows the rest and goes away; Thêm tất cả takes everyone, also those behind Xem hết', async () => {
  for (let i = 1; i <= 12; i++) await writeFile(join(vault, 'Người', `Em Số ${String(i).padStart(2, '0')}.md`), P(`Em Số ${String(i).padStart(2, '0')}`, born(16)))
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  const sec = suggest(page)
  await expect(sec.getByRole('heading')).toHaveText('Người hợp tuổi chưa vào ban (13)')
  await expect(sec.locator('tbody tr')).toHaveCount(10)
  const more = sec.getByRole('button', { name: 'Xem hết (13 người)' })
  await more.focus(); await win.keyboard.press('Enter')
  await expect(sec.locator('tbody tr')).toHaveCount(13)
  await expect(more).toHaveCount(0)
  await expect(sec.locator('tbody tr').nth(10).getByRole('button', { name: /^Thêm / })).toBeFocused()
  await sec.getByRole('button', { name: 'Thêm tất cả (13 người)' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Thêm 13 người' }).click()
  await expect(sec).toHaveCount(0)
  await expect(page.locator('.ministry-count')).toHaveText('16 người')
  expect(await ban('Em Số 12')).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
})

test('Ministry suggestions: Thêm tất cả refused by an Obsidian edit names the person, writes nothing; Thử lại adds all, keeps the edit, one log line', async () => {
  await suggestPeople()
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  const sec = suggest(page)
  await sec.getByRole('button', { name: 'Thêm tất cả (3 người)' }).click()
  const rel = join(vault, 'Người', 'Lâm Văn Khách.md')
  await writeFile(rel, (await readFile(rel, 'utf8')).replace('---\n', '---\nghi_chu_ngoai: sửa trong Obsidian\n'))
  await win.getByRole('alertdialog').getByRole('button', { name: 'Thêm 3 người' }).click() // before the watcher (300 ms) reads the edit
  await expect(sec.getByRole('alert')).toContainText('Chưa có gì thay đổi. Ghi chú Lâm Văn Khách vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Thử lại.')
  await expect(sec.getByRole('button', { name: 'Thử lại' })).toBeFocused()
  for (const n of ['Lâm Thị Mười Bốn', 'Lâm Văn Khách', 'Lâm Văn Mười Hai']) expect(await ban(n)).toBeUndefined()
  await sec.getByRole('button', { name: 'Thử lại' }).click()
  await expect(sec).toHaveCount(0)
  for (const n of ['Lâm Thị Mười Bốn', 'Lâm Văn Khách', 'Lâm Văn Mười Hai']) expect(await ban(n)).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
  expect((await note('Người', 'Lâm Văn Khách')).data.ghi_chu_ngoai).toBe('sửa trong Obsidian')
  await expect.poll(logText).toContain('Thêm 3 người vào [[Thiếu niên]]: [[Lâm Thị Mười Bốn]], [[Lâm Văn Khách]], [[Lâm Văn Mười Hai]]')
  expect((await logText()).split('Thêm 3 người vào').length).toBe(2)
})

test('T-345: after a stopped Thêm tất cả, a row\'s own Thêm ends it: Thử lại goes, Thêm tất cả comes back and adds the rest', async () => {
  await suggestPeople()
  const win = await openList()
  const page = await openMinistry(win, 'Thiếu niên')
  const sec = suggest(page)
  const ps = await lock(join(vault, 'Người', 'Lâm Văn Khách.md'), 'Read')
  try {
    await sec.getByRole('button', { name: 'Thêm tất cả (3 người)' }).click()
    await win.getByRole('alertdialog').getByRole('button', { name: 'Thêm 3 người' }).click()
    await expect(sec.getByRole('alert')).toContainText('Đã lưu một phần.')
    await expect(sec.getByRole('button', { name: 'Thử lại' })).toBeVisible()
    await sec.getByRole('button', { name: 'Thêm Lâm Văn Mười Hai', exact: true }).click()
    await expect(memberRow(page, 'Lâm Văn Mười Hai')).toHaveCount(1)
    await expect(sec.getByRole('button', { name: 'Thử lại' })).toHaveCount(0)
    await expect(sec.getByRole('alert')).toHaveCount(0)
    await expect(sec.getByRole('button', { name: 'Thêm tất cả (1 người)' })).toBeVisible()
  } finally { await unlock(ps) }
  await sec.getByRole('button', { name: 'Thêm tất cả (1 người)' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Thêm 1 người' }).click()
  await expect(sec).toHaveCount(0)
  for (const n of ['Lâm Thị Mười Bốn', 'Lâm Văn Khách', 'Lâm Văn Mười Hai']) expect(await ban(n)).toEqual([{ ten: '[[Thiếu niên]]', tu: month }])
  await expect.poll(logText).toContain('Thêm 1 người vào [[Thiếu niên]]: [[Lâm Văn Khách]]')
  const t = await logText()
  expect(t.split('Thêm 3 người vào').length).toBe(2) // the stopped batch: its one line
  expect(t).toContain('Thêm [[Lâm Văn Mười Hai]] vào [[Thiếu niên]]')
})
