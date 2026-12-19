// Lịch phục vụ, editing (T-411; GOAL checks 5, 6 and 13, plan 10a "Pages, rail and tile", "Same cell edited in both
// places"). Made-up names only (CONSTITUTION 13), in a fake church in a temp folder. Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { CHECK3, setupData, writeRoster } from '../roster-fake'
import { cellKey } from '../../src/core/roster-file'
import { serializeNote } from '../../src/core/note'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null
let errors: string[] = []

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  // Made-up people: one name, and two people who share another name (GOAL edge case: ask who, never pick).
  const person = (file: string, d: Record<string, unknown>) => writeFile(join(vault, 'Người', `${file}.md`), serializeNote(null, d, ''))
  await person('Quách Thị Diệu', { ho_ten: 'Quách Thị Diệu', gioi_tinh: 'nữ', ngay_sinh: '1984-05-06' })
  await person('Mạc Văn Khải', { ho_ten: 'Mạc Văn Khải', gioi_tinh: 'nam', ngay_sinh: '1971' })
  await person('Mạc Văn Khải (1999)', { ho_ten: 'Mạc Văn Khải', gioi_tinh: 'nam', ngay_sinh: '1999-01-02' })
  errors = []
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  expect(errors).toEqual([])
  await rm(root, { recursive: true, force: true })
})

const YEAR = () => join(vault, 'Roster', 'Lịch phục vụ', '2027.md')
const log = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [] as string[])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const C1 = cellKey('b1', '2027-01-03', 'l1:t1:*'), C2 = cellKey('b1', '2027-01-10', 'l1:t2:*'), C3 = cellKey('b1', '2027-01-17', 'l1:t1:*')

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('pageerror', e => errors.push(e.message))
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-02-10'))
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
const cell = (win: Page, key: string) => win.locator(`[data-cell="${key}"]`)
const box = (win: Page) => win.locator('dialog.roster-box')
/** Opens a cell with the mouse, puts `text` in its first field and presses Enter. */
async function typeIn(win: Page, key: string, text: string) {
  await cell(win, key).click()
  await box(win).getByRole('combobox').first().fill(text)
  await box(win).getByRole('combobox').first().press('Enter')
  await expect(box(win)).toHaveCount(0)
}

test('check 5: a name from Người, a strange name, a long sentence and <b>x</b>, by mouse and by keyboard, kept after a restart', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  let win = await open()
  await expect(cell(win, C1)).toBeVisible()
  // Mouse: suggestions come from Người (never forced): the box offers the name, the pastor types it.
  await cell(win, C1).click()
  await expect(box(win).getByRole('heading', { name: 'Hướng dẫn chương trình' })).toBeVisible()
  await expect(box(win).locator('datalist option[value="Quách Thị Diệu"]')).toHaveCount(1)
  await box(win).getByRole('combobox', { name: 'Tên' }).fill('Quách Thị Diệu')
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  // Keyboard: focus the cell, type: the box opens with that letter, Enter saves.
  await cell(win, C3).focus()
  await win.keyboard.type('Zơ-ri Lạ Ông')
  await expect(box(win).getByRole('combobox', { name: 'Tên' })).toHaveValue('Zơ-ri Lạ Ông')
  await win.keyboard.press('Enter')
  const long = 'Mời ban hát của Hội Thánh bạn đến hát, cảm ơn: "Đức Chúa Trời là tình yêu thương" | *sao* và dấu phẩy'
  await typeIn(win, cellKey('b1', '2027-01-24', 'l1:t1:*'), long)
  await typeIn(win, cellKey('b1', '2027-01-31', 'l1:t1:*'), '<b>x</b>')
  const shown = async () => Promise.all([C1, C3, cellKey('b1', '2027-01-24', 'l1:t1:*'), cellKey('b1', '2027-01-31', 'l1:t1:*')].map(k => cell(win, k).locator('.roster-slot').first().innerText()))
  const want = ['Quách Thị Diệu', 'Zơ-ri Lạ Ông', long, '<b>x</b>']
  await expect.poll(shown).toEqual(want)
  await expect(win.locator('.roster-table b')).toHaveCount(0) // shown as text, no code runs
  await expect(cell(win, C1).getByRole('img', { name: 'Ô khoá' })).toHaveCount(1)
  const file = await readFile(YEAR(), 'utf8')
  expect(file).toContain('**&lt;b>x&lt;/b>**')
  expect(file).toContain('\\| \\*sao\\* và dấu phẩy')
  expect(await log()).toContain('Sửa lịch phục vụ 03/01/2027: Chúa nhật · Hướng dẫn chương trình')
  await win.screenshot({ path: 'evidence/T-411/check5.png' })
  await app!.close(); app = null
  win = await open()
  await expect.poll(shown).toEqual(want)
})

test('two people in Người share the typed name: the box asks who and never picks', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  const win = await open()
  await cell(win, C1).click()
  await box(win).getByRole('combobox').first().fill('Mạc Văn Khải')
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  const who = box(win).getByRole('radiogroup')
  await expect(who).toContainText('Có 2 người tên “Mạc Văn Khải” trong Người. Đây là ai?')
  await expect(who.getByRole('radio', { name: 'Mạc Văn Khải (sinh 1971)' })).not.toBeChecked()
  await expect(who.getByRole('radio', { name: 'Mạc Văn Khải (sinh 1999)' })).not.toBeChecked()
  await expect(box(win).getByRole('button', { name: 'Lưu' })).toBeDisabled()
  await win.screenshot({ path: 'evidence/T-411/hai-nguoi-trung-ten.png' })
  expect(await readFile(YEAR(), 'utf8')).not.toContain('Khải')
  await who.getByRole('radio', { name: 'Mạc Văn Khải (sinh 1999)' }).check()
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  await expect(cell(win, C1)).toContainText('Mạc Văn Khải')
})

test('check 6: Để trống shows –, a day off keeps its names and Nhóm lại brings them back, five undos step by step', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  const win = await open()
  // What each seat shows: '' for an empty seat, '–' for empty on purpose, else the name (without the screen-reader words).
  const slots = (k: string) => cell(win, k).locator('.roster-slot').evaluateAll(els => els.map(e =>
    e.classList.contains('empty') ? '' : e.classList.contains('purpose') ? '–' : e.firstChild?.textContent ?? ''))
  const row = (d: string) => win.locator(`.roster-table tr[data-day="${d}"]`).first()
  // 1, 2: two names in one cell, one after the other.
  await typeIn(win, C1, 'Lò Văn Sáng')
  await typeIn(win, C1, 'Hà Thị Mơ')
  // 3: Để trống on Dâng hiến (two seats): one –, read as empty on purpose.
  await cell(win, C2).click()
  await box(win).getByRole('button', { name: 'Để trống' }).click()
  await expect.poll(() => slots(C2)).toEqual(['–'])
  expect(await readFile(YEAR(), 'utf8')).toMatch(/\| 10\/01 \| [^|]*\| - \|/)
  // 4: day off on 03/01 (it has a name): the row shows the reason, the name stays in the file.
  await row('2027-01-03').getByRole('button', { name: /03\/01/ }).click()
  await box(win).getByRole('textbox', { name: 'Lý do nghỉ' }).fill('Mưa bão')
  await box(win).getByRole('button', { name: 'Nghỉ ngày này' }).click()
  await expect(row('2027-01-03')).toContainText('Nghỉ: Mưa bão')
  await expect(cell(win, C1)).toHaveCount(0)
  expect(await readFile(YEAR(), 'utf8')).toMatch(/03\/01 \(nghỉ: Mưa bão\) \| \*\*Hà Thị Mơ\*\*/)
  await win.screenshot({ path: 'evidence/T-411/check6-nghi.png' })
  // 5: Nhóm lại: the name is back.
  await row('2027-01-03').getByRole('button', { name: /03\/01/ }).click()
  await box(win).getByRole('button', { name: 'Nhóm lại' }).click()
  await expect.poll(() => slots(C1)).toEqual(['Hà Thị Mơ'])
  const l = await log()
  expect(l).toContain('Nghỉ 03/01/2027: Chúa nhật')
  expect(l).toContain('Nhóm lại 03/01/2027: Chúa nhật')
  // Five undos, each a save: Hoàn tác and Ctrl+Z.
  const undo = win.getByRole('button', { name: 'Hoàn tác' })
  await undo.click()
  await expect(row('2027-01-03')).toContainText('Nghỉ: Mưa bão')
  await win.locator('body').press('Control+z')
  await expect.poll(() => slots(C1)).toEqual(['Hà Thị Mơ'])
  await undo.click()
  await expect.poll(() => slots(C2)).toEqual(['', ''])
  await win.locator('body').press('Control+z')
  await expect.poll(() => slots(C1)).toEqual(['Lò Văn Sáng'])
  await undo.click()
  await expect.poll(() => slots(C1)).toEqual([''])
  await expect(undo).toBeDisabled()
  const file = await readFile(YEAR(), 'utf8')
  expect(file).not.toMatch(/Sáng|Mơ|nghỉ|\| - \|/)
  await win.screenshot({ path: 'evidence/T-411/check6-hoan-tac.png' })
})

test('check 13: names changed outside (app open, app closed) show and are locked; a broken front part is named and never written', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: { cells: { [C1]: [{ text: 'Lan', locked: true }], [C3]: [{ text: 'Bảo', locked: true }] } } })
  let win = await open()
  await expect(cell(win, C1)).toContainText('Lan')
  // App open: not bold, changed in a text editor; shown within 2 seconds, locked.
  await writeFile(YEAR(), (await readFile(YEAR(), 'utf8')).replace('**Lan**', 'Hạnh'))
  await expect(cell(win, C1)).toContainText('Hạnh', { timeout: 2000 })
  await expect(cell(win, C1).getByRole('img', { name: 'Ô khoá' })).toHaveCount(1)
  await app!.close(); app = null
  // App closed: another name, not bold.
  await writeFile(YEAR(), (await readFile(YEAR(), 'utf8')).replace('**Bảo**', 'Phúc'))
  win = await open()
  await expect(cell(win, C3)).toContainText('Phúc')
  await expect(cell(win, C3).getByRole('img', { name: 'Ô khoá' })).toHaveCount(1)
  // Broken front part: the alert names the file, nothing is a button, the file is never written.
  const broken = '---\nloai: [lich\n---\n| Ngày |\n'
  await writeFile(YEAR(), broken)
  await expect(win.getByRole('alert')).toContainText('Đầu tệp 2027.md (phần giữa hai dòng ---) bị lỗi nên ứng dụng chỉ đọc, không ghi.')
  await expect(win.locator('.roster-cell')).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Hoàn tác' })).toHaveCount(0)
  await win.locator('body').press('Control+z')
  await win.waitForTimeout(500)
  expect(await readFile(YEAR(), 'utf8')).toBe(broken)
  await win.screenshot({ path: 'evidence/T-411/check13-hong.png' })
})

test('check 13: the same cell edited in both places asks, Giữ chữ mới keeps the outside text, the other answer writes over', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  const win = await open()
  const outside = async (text: string) => {
    const now = await readFile(YEAR(), 'utf8')
    await writeFile(YEAR(), now.replace(/\| 03\/01 \| ([^|]*)\|/, `| 03/01 | ${text} |`))
    await expect(cell(win, C1)).toContainText(text, { timeout: 2000 })
  }
  await cell(win, C1).click()
  await outside('Ngoài Một')
  await box(win).getByRole('combobox').first().fill('Trong Một')
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Ô này vừa được sửa bên ngoài ứng dụng thành "Ngoài Một". Giữ chữ bạn vừa gõ hay giữ chữ mới?')
  await win.screenshot({ path: 'evidence/T-411/check13-trung.png' })
  await expect(ask.getByRole('button', { name: 'Giữ chữ mới' })).toBeFocused()
  await ask.getByRole('button', { name: 'Giữ chữ mới' }).click()
  expect(await readFile(YEAR(), 'utf8')).toContain('| 03/01 | Ngoài Một |')
  // Again, and this time keep the typed text.
  await cell(win, C1).click()
  await outside('Ngoài Hai')
  await box(win).getByRole('combobox').first().fill('Trong Hai')
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  await ask.getByRole('button', { name: 'Giữ chữ vừa gõ' }).click()
  await expect(cell(win, C1)).toContainText('Trong Hai')
  expect(await readFile(YEAR(), 'utf8')).toContain('**Trong Hai**')
  // Another cell changed outside does not stop a save of this one, and is kept.
  await writeFile(YEAR(), (await readFile(YEAR(), 'utf8')).replace(/\| 17\/01 \| ([^|]*)\|/, '| 17/01 | Ngoài Ba |'))
  await expect(cell(win, C3)).toContainText('Ngoài Ba', { timeout: 2000 })
  await typeIn(win, C1, 'Trong Ba')
  const file = await readFile(YEAR(), 'utf8')
  expect(file).toContain('**Trong Ba**')
  expect(file).toContain('Ngoài Ba')
})

test('a year file that is not the app\'s is named, shown read only and never written', async () => {
  await writeRoster(vault, setupData(CHECK3))
  const foreign = '---\ntieu_de: ghi chép riêng\n---\nGhi chép của Mục sư.\n'
  await mkdir(join(vault, 'Roster', 'Lịch phục vụ'), { recursive: true })
  await writeFile(YEAR(), foreign)
  const win = await open()
  await expect(win.getByRole('alert').first()).toContainText('Tệp 2027.md trong thư mục Lịch phục vụ không do ứng dụng tạo')
  await expect(win.locator('.roster-table').first()).toBeVisible()
  await expect(win.locator('.roster-cell')).toHaveCount(0)
  expect(await readFile(YEAR(), 'utf8')).toBe(foreign)
})

// T-428 finding 1 (cases S1 to S5 of evidence/T-428/probe4): a setup whose ids were damaged by hand is not drawn; only its
// alert shows, with no page error.
const SUN = { kieu: 'tuan', thu: [0], cach: 1 }
type Data = { phien: { buoi: { le: { id?: string }[]; tiet_muc: Record<string, unknown>[] }[] }[] }
const DAMAGED: [string, (d: Data) => void][] = [
  ['S1 two items with the same id', d => { d.phien[0].buoi[0].tiet_muc[1].id = d.phien[0].buoi[0].tiet_muc[0].id }],
  ['S2 two sittings with the same id', d => { const le = d.phien[0].buoi[0].le; le[1].id = le[0].id }],
  ['S3 an item whose le is a number', d => { d.phien[0].buoi[0].tiet_muc[0].le = 5 }],
  ['S4 two items with no id', d => { for (const t of d.phien[0].buoi[0].tiet_muc) delete t.id }],
  ['S5 two parts with the same id', d => { d.phien[0].buoi[0].tiet_muc[0].phan = [{ id: 'p1', ten: 'Nam', so_nguoi: 1 }, { id: 'p1', ten: 'Nữ', so_nguoi: 1 }] }],
]
for (const [name, change] of DAMAGED) test(`${name}: only the alert, no roster drawn, no page error`, async () => {
  const data = setupData([{ ten: 'Chúa nhật', ngay: SUN, le: [{ ten: 'Lễ 1' }, { ten: 'Lễ 2' }], tiet_muc: [{ ten: 'Đàn' }, { ten: 'Chia sẻ' }] }])
  await writeRoster(vault, data, { 2027: {} })
  const d = structuredClone(data) as unknown as Data
  change(d)
  await writeFile(join(vault, 'Roster', 'Lịch phục vụ', 'Cách đặt lịch.md'), serializeNote(null, d as never, ''))
  const win = await open()
  await expect(win.getByRole('alert')).toContainText('Đầu tệp Cách đặt lịch.md (phần giữa hai dòng ---) bị lỗi')
  await win.waitForTimeout(1000)
  await expect(win.locator('.roster-sheet')).toHaveCount(0)
  await expect(win.locator('.roster-cell')).toHaveCount(0)
})

test('T-437: the setup breaks while a cell box is open: the box keeps the typed name and says why, one alert, Lưu works once the setup is good', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  const win = await open()
  const SETUP = join(vault, 'Roster', 'Lịch phục vụ', 'Cách đặt lịch.md')
  const good = await readFile(SETUP, 'utf8')
  await cell(win, C1).click()
  await box(win).getByRole('combobox').first().fill('Quách Thị Diệu')
  await writeFile(SETUP, '---\nloai: [lich\n---\n')
  await expect(box(win).getByRole('alert')).toContainText('Chưa lưu được: tệp Cách đặt lịch.md đang lỗi hoặc không còn.')
  await expect(box(win).getByRole('combobox').first()).toHaveValue('Quách Thị Diệu')
  await expect(box(win).getByRole('button', { name: 'Lưu' })).toBeDisabled()
  const alerts = await win.getByRole('alert').allInnerTexts()
  expect(alerts.length).toBe(new Set(alerts).size) // no sentence twice (T-435 finding 10)
  await win.screenshot({ path: 'evidence/T-437/setup-broken-box-open.png' })
  await writeFile(SETUP, good)
  await expect(box(win).getByRole('alert')).toHaveCount(0)
  await box(win).getByRole('button', { name: 'Lưu' }).click()
  await expect(box(win)).toHaveCount(0)
  await expect.poll(async () => (await readFile(YEAR(), 'utf8')).includes('| 03/01 | **Quách Thị Diệu** |')).toBe(true)
})

test('T-437: a [[link]] typed in Obsidian stays a link when another cell of its row is edited; Lưu with nothing changed makes no undo step', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  let win = await open()
  await typeIn(win, C3, 'Lò Văn Sáng')
  await app!.close(); app = null
  const before = await readFile(YEAR(), 'utf8')
  const row = /^\| 03\/01 \|.*$/m.exec(before)![0]
  const hand = '| 03/01 | [[Quách Thị Diệu\\|Diệu]] |' + row.split('|').slice(3).join('|')
  await writeFile(YEAR(), before.replace(row, hand))
  win = await open()
  const other = cellKey('b1', '2027-01-03', 'l1:t2:*')
  await typeIn(win, other, 'Mạc Lạ')
  const after = await readFile(YEAR(), 'utf8')
  expect(after).toMatch(/^\| 03\/01 \| \[\[Quách Thị Diệu\\\|Diệu\]\] \| \*\*Mạc Lạ\*\*/m)
  const undo = win.getByRole('button', { name: 'Hoàn tác' })
  await undo.click()
  await expect.poll(() => readFile(YEAR(), 'utf8')).toBe(before.replace(row, hand))
  await expect(undo).toBeDisabled()
  // Lưu with nothing changed: no write, no undo step.
  await cell(win, C3).click()
  await box(win).getByRole('combobox').first().press('Enter')
  await expect(box(win)).toHaveCount(0)
  await win.waitForTimeout(500)
  await expect(undo).toBeDisabled()
})
