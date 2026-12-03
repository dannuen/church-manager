// T-86 Reviewer probes in the real window for ad33400 (T-85) and 395a4de (T-87). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-86/playwright.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const nfd = (s: string) => s.normalize('NFD')

const file = (name: string) => join(vault, 'Người', name)
const person = (name: string, text: string) => writeFile(file(name), text)
const raw = (name: string) => readFile(file(name), 'utf8')
const data = async (name: string) => parseNote(await raw(name)).data
const exists = (p: string) => stat(p).then(() => true, () => false)
const priv = (name: string) => readFile(join(hub, 'private', id, 'Người', name), 'utf8').catch(() => '(no file)')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t86-'))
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
  for (const f of await readdir(join(vault, 'Người')).catch(() => [] as string[])) await chmod(file(f), 0o666).catch(() => {})
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, name: string, search: string, row = name) { // row: the name in the table (the file name)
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
const retryBtn = (win: Page) => win.getByRole('button', { name: 'Thử lại' })

// ---------- phone, email and custom-date boxes ----------
const LONG = '9'.repeat(300)
const HARD = [
  '---', 'ho_ten: Hộp Khó', 'dien_thoai:',
  '  - nhan: "Nhà: \\"cũ\\""', '    so: 0901234567', '    ghi: giữ nguyên # chú thích',
  "  - nhan: 'Cơ quan'", '    so: "028 3823 4567"',
  '  - so: +84901234567',
  '  - nhan: Dài', `    so: "${LONG}"`,
  '  - nhan: Nhiều dòng', '    so: |', '      0901 111 111', '      0902 222 222',
  `  - nhan: ${nfd('Điện thoại bàn')}`, '    so: 0283 111',
  '  - 0903 333 333',
  '  - so: 0o17', '    la: {x: 1}',
  'email:', '  - "a:b@example.com"', `  - ${nfd('ánh')}@example.com`, '  - 12345',
  'ngay_rieng:', '  - ten: "Lễ: kỷ niệm"', '    ngay: 2010-05-20', '  - ten: Năm', '    ngay: 2010', "    ghi_chu: 'có \"nháy\"'", "  - ten: 'Ngày \"cưới\"'", '    ngay: 05-06',
  'zalo: cũ', 'trang_thai:', '  - ten: Tín hữu', '    tu: "2015"', '---', ''
].join('\n')
const block = (text: string) => text.slice(text.indexOf('dien_thoai:'), text.indexOf('zalo:'))

test('B1: change one other field (Zalo): the phone, email and date boxes keep every byte', async () => {
  await person('Hộp Khó.md', HARD)
  const win = await launch()
  await openPerson(win, 'Hộp Khó', 'hop kho')
  await edit(win)
  console.log('B1 phone box shows:\n' + await win.getByLabel('Điện thoại').inputValue())
  console.log('B1 email box shows:\n' + await win.getByLabel('Email').inputValue())
  console.log('B1 date box shows:\n' + await win.getByLabel('Ngày đáng nhớ khác').inputValue())
  console.log('B1 "kept as in the file" notes:', (await win.locator('.person-form small').allInnerTexts()).map(s => s.replace(LONG, '9…(300)')))
  await win.getByLabel('Zalo').fill('moi.zalo')
  await save(win); await saved(win)
  const after = await raw('Hộp Khó.md')
  expect(after).toContain('zalo: moi.zalo')
  expect(block(after)).toBe(block(HARD))
  expect(after.replace('zalo: moi.zalo', 'zalo: cũ')).toBe(HARD)
})

test('B2: add one line to each box: every old item is still there, as the file had it and in the same order', async () => {
  await person('Hộp Khó.md', HARD)
  const before = parseNote(HARD).data as Record<string, unknown[]>
  const win = await launch()
  await openPerson(win, 'Hộp Khó', 'hop kho')
  await edit(win)
  for (const [label, line] of [['Điện thoại', 'Di động: 0987 654 321'], ['Email', 'moi@example.com'], ['Ngày đáng nhớ khác', 'Ngày cưới: 2015-06-01']]) {
    const box = win.getByLabel(label)
    await box.fill((await box.inputValue()) + '\n' + line)
  }
  await save(win); await saved(win)
  const text = await raw('Hộp Khó.md')
  console.log('B2 file after:\n' + text.replace(LONG, '9…(300)'))
  const after = parseNote(text).data as Record<string, unknown[]>
  for (const k of ['dien_thoai', 'email', 'ngay_rieng']) {
    const has = (x: unknown) => after[k].some(y => JSON.stringify(y) === JSON.stringify(x))
    for (const x of before[k]) expect.soft(has(x), `${k}: old item ${JSON.stringify(x).replace(LONG, '9…')} is still there`).toBe(true)
    expect.soft(after[k].filter(y => before[k].some(x => JSON.stringify(y) === JSON.stringify(x))).map(x => JSON.stringify(x)), `${k}: old items keep their order`).toEqual(before[k].map(x => JSON.stringify(x)))
    expect.soft(after[k].length, `${k}: one item more`).toBe(before[k].length + 1)
  }
  // Byte level: every old line of the three lists is still in the file.
  for (const line of block(HARD).split('\n').filter(Boolean)) expect.soft(text.includes(line + '\n'), `line kept: ${line.replace(LONG, '9…')}`).toBe(true)
})

test('B3: changing only the label of a phone the file holds as a number keeps the number (its leading 0) and its other key', async () => {
  await person('Số Bốn.md', '---\nho_ten: Số Bốn\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: số của mẹ\n---\n')
  const win = await launch()
  await openPerson(win, 'Số Bốn', 'so bon')
  await edit(win)
  const box = win.getByLabel('Điện thoại')
  console.log('B3 box shows:', JSON.stringify(await box.inputValue()))
  await box.fill((await box.inputValue()).replace('Nhà', 'Di động'))
  await save(win); await saved(win)
  const text = await raw('Số Bốn.md')
  console.log('B3 file after:\n' + text)
  expect.soft(text, 'the number keeps its leading 0').toContain('0901234567')
  expect.soft(text, 'the other key of that phone is kept').toContain('số của mẹ')
})

test('B4: a phone that is one number, not a list (dien_thoai: 0901234567), keeps its leading 0 when a line is added', async () => {
  await person('Số Năm.md', '---\nho_ten: Số Năm\ndien_thoai: 0901234567\nemail: 0123@example.com\n---\n')
  const win = await launch()
  await openPerson(win, 'Số Năm', 'so nam')
  await edit(win)
  console.log('B4 note under the phone box:', await win.locator('.person-form small').allInnerTexts())
  await win.getByLabel('Điện thoại').fill('Di động: 0987 654 321')
  await save(win); await saved(win)
  const text = await raw('Số Năm.md')
  console.log('B4 file after:\n' + text)
  expect(text).toContain('0901234567')
})

// ---------- the pending rename ----------
test('R1: a part-way rename keeps its sentence and Thử lại after leaving and re-opening the page; typed private text is never lost', async () => {
  await chmod(file('Đỗ Văn Liên.md'), 0o444) // another program holds a note that links to Mai
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  const T = 'Chữ riêng đang gõ, chưa lưu'
  await win.getByLabel('Ghi chú riêng').fill(T)
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  console.log('R1 sentence:', await alerts(win))
  await expect(retryBtn(win)).toHaveCount(1)
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  expect(await exists(file('Lê Thị Mai.md'))).toBe(true)
  // Thử lại while the note is still held: the same sentence, nothing lost.
  await retryBtn(win).click(); await win.waitForTimeout(800)
  await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  // Leaving asks first, because of the typed private text.
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.getByRole('alertdialog')).toBeVisible()
  await win.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  console.log('R1 Hub private file under the old file name:', JSON.stringify(await priv('Lê Thị Mai.md')))
  await win.getByRole('button', { name: 'Huỷ', exact: true }).click()
  await win.getByRole('button', { name: 'Quay lại' }).click()
  console.log('R1 asked on leaving with nothing unsaved:', await win.getByRole('alertdialog').count())
  // Re-open the person: the sentence and Thử lại are still there.
  await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai', 'Lê Thị Mai')
  console.log('R1 after re-opening:', await alerts(win), '| Thử lại:', await retryBtn(win).count())
  await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  await expect(retryBtn(win)).toHaveCount(1)
  const T2 = T + ' thêm một câu nữa'
  await win.getByLabel('Ghi chú riêng').fill(T2)
  await chmod(file('Đỗ Văn Liên.md'), 0o666) // the other program is closed
  await retryBtn(win).click()
  await expect.poll(() => exists(file('Lê Thị Mai Anh.md'))).toBe(true)
  await win.waitForTimeout(800)
  console.log('R1 after Thử lại: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| private box:', JSON.stringify(await win.getByLabel('Ghi chú riêng').inputValue()))
  expect(await exists(file('Lê Thị Mai.md'))).toBe(false)
  expect(await raw('Đỗ Văn Liên.md')).toContain('[[Lê Thị Mai Anh]]')
  expect(await raw('Đỗ Văn Liên.md')).not.toContain('[[Lê Thị Mai]]')
  await expect(win.getByRole('alert')).toHaveCount(0)
  await expect(retryBtn(win)).toHaveCount(0)
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T2)
  console.log('R1 Hub private files:', await readdir(join(hub, 'private', id, 'Người')), '| new one holds:', JSON.stringify(await priv('Lê Thị Mai Anh.md')))
  expect(await priv('Lê Thị Mai Anh.md')).toBe(T)
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  expect(await priv('Lê Thị Mai Anh.md')).toBe(T2)
})

test('R2: after a part-way rename and a restart of the app, the pastor can still finish the rename from the page', async () => {
  await chmod(file('Đỗ Văn Liên.md'), 0o444)
  let win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  await app!.close(); app = null
  await chmod(file('Đỗ Văn Liên.md'), 0o666)
  win = await launch()
  await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai', 'Lê Thị Mai')
  console.log('R2 after restart: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  await edit(win)
  await save(win) // the name box already holds the new name
  await win.waitForTimeout(2000)
  console.log('R2 after Sửa + Lưu: files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')), '| Liên says:', (await raw('Đỗ Văn Liên.md')).split('\n')[2])
  expect(await exists(file('Lê Thị Mai Anh.md')), 'the file has the new name').toBe(true)
})

test('R3: Thử lại after "links not fixed", while the repaired note is still held: the page still says what is left and still offers Thử lại', async () => {
  await person('Hỏng Liên Kết.md', '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await expect(win.getByRole('alert')).toContainText('vẫn dùng tên cũ')
  await expect(retryBtn(win)).toHaveCount(1)
  // The pastor repairs the note in another program, which still holds it.
  await writeFile(file('Hỏng Liên Kết.md'), '---\nho_ten: Hỏng Liên Kết\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  await chmod(file('Hỏng Liên Kết.md'), 0o444)
  await win.waitForTimeout(2500) // the watcher reads the repaired note
  await retryBtn(win).click()
  await win.waitForTimeout(1500)
  console.log('R3 after Thử lại with the note held: alerts:', JSON.stringify(await alerts(win)), '| Thử lại buttons:', await retryBtn(win).count(), '| the note says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3])
  expect(await raw('Hỏng Liên Kết.md')).toContain('[[Lê Thị Mai]]') // the link is still dead
  await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
  await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
  await chmod(file('Hỏng Liên Kết.md'), 0o666)
  if (await retryBtn(win).count()) {
    await retryBtn(win).click(); await win.waitForTimeout(1500)
    console.log('R3 after the note is free and Thử lại again: the note says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3], '| alerts:', JSON.stringify(await alerts(win)))
  } else console.log('R3 no Thử lại button is left on the page; the note still says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3])
})

// ---------- T-87: names ----------
const BAD = ['.', '..', 'CON', 'con.txt', 'LPT1', 'Lê Thị Mai.', 'a:b', 'a/b', 'a\\b', 'a*b', 'x'.repeat(121), '']

test('N3: the person page refuses the same names on a name edit, says why, and saves nothing', async () => {
  const before = await raw('Lê Thị Mai.md')
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  for (const name of BAD) {
    await win.getByLabel('Họ tên').fill(name)
    await save(win)
    await expect(win.getByRole('alert'), JSON.stringify(name)).toHaveCount(1)
    console.log(`N3 ${JSON.stringify(name.length > 30 ? `x × ${name.length}` : name)} -> ${await alerts(win)}`)
    expect(await raw('Lê Thị Mai.md'), JSON.stringify(name)).toBe(before)
  }
  expect((await readdir(join(vault, 'Người'))).filter(f => !/^(Lê Thị Mai|Đỗ Văn Liên)\.md$/.test(f)).length).toBe(5) // only the 5 fake people besides
  // A name typed in NFD: saved, and the file name is NFC.
  await win.getByLabel('Họ tên').fill(nfd('Lê Thị Mai Ánh'))
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Ánh', exact: true })).toBeVisible()
  await expect.poll(() => exists(file('Lê Thị Mai Ánh.md'))).toBe(true)
  await saved(win)
  const files = await readdir(join(vault, 'Người'))
  console.log('N3 NFD name -> file is NFC:', files.includes('Lê Thị Mai Ánh.md'), '| ho_ten is NFC:', (await data('Lê Thị Mai Ánh.md')).ho_ten === 'Lê Thị Mai Ánh', '| Liên:', (await raw('Đỗ Văn Liên.md')).split('\n')[2])
  expect(files).toContain('Lê Thị Mai Ánh.md')
  expect(await raw('Đỗ Văn Liên.md')).toContain('[[Lê Thị Mai Ánh]]')
})

test('N4: Thêm người: empty and space names, an NFD name, 120 and 121 letters; Escape and focus', async () => {
  const win = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  const add = win.getByRole('button', { name: 'Thêm người' })
  const form = win.getByRole('region', { name: 'Thêm người' })
  const count = async () => (await readdir(join(vault, 'Người'))).length
  const n0 = await count()
  await add.click()
  for (const name of ['', '   ', '. ', ' CON ', 'ế'.repeat(121)]) {
    await form.getByLabel('Họ tên').fill(name)
    await form.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(form.getByRole('alert'), JSON.stringify(name)).toHaveCount(1)
    console.log(`N4 ${JSON.stringify(name.length > 30 ? `ế × ${name.length}` : name)} -> ${await form.getByRole('alert').innerText()}`)
    expect(await count(), JSON.stringify(name)).toBe(n0)
  }
  await form.getByLabel('Họ tên').fill(nfd('Trần Thị Ánh Nguyệt'))
  await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(form).toHaveCount(0)
  console.log('N4 NFD name -> file is NFC:', (await readdir(join(vault, 'Người'))).includes('Trần Thị Ánh Nguyệt.md'), '| focus after save is on:', await win.evaluate(() => (document.activeElement as HTMLElement)?.innerText))
  expect(await readdir(join(vault, 'Người'))).toContain('Trần Thị Ánh Nguyệt.md')
  await expect(add).toBeFocused()
  await add.press('Enter')
  await expect(form.getByLabel('Họ tên')).toBeFocused()
  await form.getByLabel('Họ tên').fill('ế'.repeat(120))
  await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(form).toHaveCount(0)
  expect(await readdir(join(vault, 'Người'))).toContain('ế'.repeat(120) + '.md')
  // Escape with typed text in the form.
  await add.press('Enter')
  await form.getByLabel('Họ tên').fill('Nguyễn Văn Đang Gõ')
  await form.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt, một địa chỉ dài vừa gõ xong')
  const n1 = await count()
  await win.keyboard.press('Escape')
  await win.waitForTimeout(300)
  console.log('N4 Escape with typed text: form open:', await form.count(), '| asked first:', await win.getByRole('alertdialog').count(), '| focus on:', await win.evaluate(() => (document.activeElement as HTMLElement)?.innerText))
  expect(await count()).toBe(n1) // nothing saved by Escape
  if (!(await form.count())) {
    await expect(add).toBeFocused()
    await add.press('Enter')
    console.log('N4 the name box after opening again:', JSON.stringify(await form.getByLabel('Họ tên').inputValue()))
  }
})
