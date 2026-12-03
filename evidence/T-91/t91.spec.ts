// T-91 Reviewer probes in the real window for 19b0c35 (T-90). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-91/playwright.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

const file = (name: string) => join(vault, 'Người', name)
const person = (name: string, text: string) => writeFile(file(name), text)
const raw = (name: string) => readFile(file(name), 'utf8')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t91-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 5, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await person('Lê Thị Mai.md', '---\nho_ten: Lê Thị Mai\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\nGhi chú chung của Mai.\n')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  for (const f of await readdir(join(vault, 'Người')).catch(() => [] as string[])) await chmod(file(f), 0o666).catch(() => {})
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, name: string, search: string, row = name) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await win.locator('.people-table').getByRole('button', { name: row, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const edit = (win: Page) => win.getByRole('button', { name: 'Sửa', exact: true }).click()
const save = (win: Page) => win.getByRole('button', { name: 'Lưu', exact: true }).click()
const saved = (win: Page) => expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible() // the form closed
const alerts = async (win: Page) => (await win.getByRole('alert').allInnerTexts()).join(' || ')
const cr = (s: string) => s.replace(/\r/g, '<CR>')

// ---------- a file written by hand, with everything at once ----------
const HAND = [
  '---', '# hồ sơ viết tay', 'ho_ten: Viết Tay # tên', 'ma: 007 # giữ', 'diem: .inf', 'tb: .nan', 'mau: &m [a, b] # ngang', 'ban: *m',
  'goc: &g', '  ghi: chung', 'hop:', '  <<: *g', '  them: 01',
  'dien_thoai:', '  # số chính', '  - so: "0901 111 111" # gọi buổi tối', '    ghi: số của mẹ', '  - nhan: "Nhà: cũ"', '    so: 0281234567', '    uu_tien: 01', '  - 0903 333 333',
  'email: [a@b.c, "0123@x.y"]', 'ngay_rieng:', '  - ngay: 2010-05-20', '    lap_lai: true', '  - ten: "Giờ: lễ"', '    ngay: 2011',
  'que: ' + 'Đà Nẵng'.normalize('NFD'), '2020: năm', 'zalo: "0909"', '---', 'Thân bài ' + 'tiếng Việt'.normalize('NFD') + '.', '',
]
for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const) {
  test(`W1 ${en}: a hand-written file (.inf, .nan, anchor, alias, merge key, comments, leading zeros, flow and block lists, NFD): change only Zalo, every other byte stays`, async () => {
    const before = HAND.join(eol)
    await person('Viết Tay.md', before)
    const win = await launch()
    await openPerson(win, 'Viết Tay', 'viet tay')
    await edit(win)
    await win.getByLabel('Zalo').fill('0911')
    await save(win); await saved(win)
    const text = await raw('Viết Tay.md')
    if (text !== before.replace('"0909"', '"0911"')) console.log(`W1 ${en} file after:\n` + cr(text))
    expect(text).toBe(before.replace('"0909"', '"0911"'))
  })
  test(`W2 ${en}: the same file: change the number of the phone with no label and the date with no name: only those two lines change`, async () => {
    const before = HAND.join(eol)
    await person('Viết Tay.md', before)
    const win = await launch()
    await openPerson(win, 'Viết Tay', 'viet tay')
    await edit(win)
    const ph = win.getByLabel('Điện thoại'), dt = win.getByLabel('Ngày đáng nhớ khác')
    console.log(`W2 ${en} boxes show:`, JSON.stringify(await ph.inputValue()), JSON.stringify(await dt.inputValue()))
    await ph.fill((await ph.inputValue()).replace('0901 111 111', '0901 111 112'))
    await dt.fill((await dt.inputValue()).replace('2010-05-20', '2010-05-21'))
    await save(win); await saved(win)
    const text = await raw('Viết Tay.md'), want = before.replace('0901 111 111', '0901 111 112').replace('2010-05-20', '2010-05-21')
    if (text !== want) console.log(`W2 ${en} file after:\n` + cr(text))
    expect(text).toBe(want)
  })
}

// ---------- the Coder's stated gap, in the real form ----------
test('W3: a line is added and the number of a phone with no label is changed in one save: its other key stays', async () => {
  const before = '---\nho_ten: Không Nhãn\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - nhan: B\n    so: "2"\n---\n'
  await person('Không Nhãn.md', before)
  const win = await launch()
  await openPerson(win, 'Không Nhãn', 'khong nhan')
  await edit(win)
  const box = win.getByLabel('Điện thoại')
  await box.fill((await box.inputValue()).replace('0901 111 111', '0901 111 112') + '\nMới: 0903')
  await save(win); await saved(win)
  const text = await raw('Không Nhãn.md')
  console.log('W3 file after:\n' + text)
  expect.soft(text, 'the new number is saved').toContain('0901 111 112')
  expect.soft(text, 'the other key of that phone is kept').toContain('số của mẹ')
})
test('W4: a line is added and the date of a date with no name is changed in one save: it stays a date and keeps its other key', async () => {
  const before = '---\nho_ten: Ngày Trơn\nngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n---\n'
  await person('Ngày Trơn.md', before)
  const win = await launch()
  await openPerson(win, 'Ngày Trơn', 'ngay tron')
  await edit(win)
  await win.getByLabel('Ngày đáng nhớ khác').fill('2010-05-21\nCưới: 2012-01-01')
  await save(win); await saved(win)
  const text = await raw('Ngày Trơn.md')
  console.log('W4 file after:\n' + text)
  expect.soft(text, 'still a date').toContain('ngay: 2010-05-21')
  expect.soft(text, 'the other key is kept').toContain('lap_lai: true')
})

// ---------- a key that YAML reads as a number ----------
test('W5: a note with year keys that hold links (2023: ["[[Lê Thị Mai]]"]): renaming Mai fixes the links in place and leaves no old link', async () => {
  const before = '---\n2023: ["[[Lê Thị Mai]]", "[[Trần B]]"] # ban chấp sự\n2024:\n  - "[[Lê Thị Mai]]"\n---\nBan chấp sự qua các năm.\n'
  await writeFile(join(vault, 'Ban chấp sự.md'), before)
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await win.waitForTimeout(1000)
  const text = await readFile(join(vault, 'Ban chấp sự.md'), 'utf8')
  console.log('W5 alerts on the page: ' + JSON.stringify(await alerts(win)) + '\nW5 file after:\n' + text)
  expect.soft(text, 'no link with the old name is left').not.toContain('[[Lê Thị Mai]]')
  expect.soft(text).toBe(before.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]'))
})

// ---------- a refused save never loses typed text ----------
test('W6: a save that main refuses keeps the form open with every typed word; the file is unchanged; the next Lưu saves it', async () => {
  const before = '---\nho_ten: Bị Giữ\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\nzalo: "0909"\n---\nThân bài.\n'
  await person('Bị Giữ.md', before)
  const win = await launch()
  await openPerson(win, 'Bị Giữ', 'bi giu')
  await edit(win)
  await chmod(file('Bị Giữ.md'), 0o444) // stands in for a refusal from main (a held file); step (c) takes the same path in PersonPage.write
  await win.getByLabel('Zalo').fill('0911 đã gõ')
  const box = win.getByLabel('Điện thoại')
  await box.fill((await box.inputValue()) + '\nMới: 0903 đã gõ')
  await win.getByLabel('Địa chỉ').fill('12 đường Đã Gõ')
  await save(win); await win.waitForTimeout(1200)
  console.log('W6 after the refused Lưu: alerts: ' + JSON.stringify(await alerts(win)))
  await expect.soft(win.getByRole('alert').first()).toBeVisible()
  await expect.soft(win.getByLabel('Zalo')).toHaveValue('0911 đã gõ')
  await expect.soft(win.getByLabel('Điện thoại')).toHaveValue(/Mới: 0903 đã gõ/)
  await expect.soft(win.getByLabel('Địa chỉ')).toHaveValue('12 đường Đã Gõ')
  expect.soft(await raw('Bị Giữ.md'), 'the file is unchanged').toBe(before)
  await chmod(file('Bị Giữ.md'), 0o666)
  await save(win); await saved(win)
  const text = await raw('Bị Giữ.md')
  console.log('W6 file after the second Lưu:\n' + text)
  expect.soft(text).toContain('zalo: "0911 đã gõ"') // the old value was quoted, so the quotes stay
  expect.soft(text).toContain('so: 0901234567')
  expect.soft(text).toContain('0903 đã gõ')
  expect.soft(text).toContain('12 đường Đã Gõ')
})
