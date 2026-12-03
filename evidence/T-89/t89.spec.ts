// T-89 Reviewer probes in the real window for 0eaf339 (T-88). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-89/playwright.config.ts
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
  root = await mkdtemp(join(tmpdir(), 'cm-t89-'))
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
const retryBtn = (win: Page) => win.getByRole('button', { name: 'Thử lại' })

// ---------- boxes, in the real form ----------
test('W1: a person file that holds .inf: change only Zalo, and the phone, the comment and the flow list stay as written', async () => {
  const before = '---\nho_ten: Vô Cùng # tên\ndiem: .inf\ndien_thoai: 0901234567\nemail: [a@b.c]\nzalo: "0909"\n---\nThân bài.\n'
  await person('Vô Cùng.md', before)
  const win = await launch()
  await openPerson(win, 'Vô Cùng', 'vo cung')
  await edit(win)
  await win.getByLabel('Zalo').fill('0911')
  await save(win); await saved(win)
  const text = await raw('Vô Cùng.md')
  console.log('W1 file after:\n' + text)
  expect(text).toBe(before.replace('"0909"', '"0911"'))
})

test('W2: change only the number of a phone that has no label: its other key stays', async () => {
  const before = '---\nho_ten: Không Nhãn\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - nhan: B\n    so: "2"\n---\n'
  await person('Không Nhãn.md', before)
  const win = await launch()
  await openPerson(win, 'Không Nhãn', 'khong nhan')
  await edit(win)
  const box = win.getByLabel('Điện thoại')
  console.log('W2 box shows:', JSON.stringify(await box.inputValue()))
  await box.fill((await box.inputValue()).replace('0901 111 111', '0901 111 112'))
  await save(win); await saved(win)
  const text = await raw('Không Nhãn.md')
  console.log('W2 file after:\n' + text)
  expect.soft(text, 'the new number is saved').toContain('0901 111 112')
  expect.soft(text, 'the other key of that phone is kept').toContain('số của mẹ')
})

test('W3: change only the date of a custom date that has no name: it stays a date and keeps its other key', async () => {
  const before = '---\nho_ten: Ngày Trơn\nngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n---\n'
  await person('Ngày Trơn.md', before)
  const win = await launch()
  await openPerson(win, 'Ngày Trơn', 'ngay tron')
  await edit(win)
  const box = win.getByLabel('Ngày đáng nhớ khác')
  console.log('W3 box shows:', JSON.stringify(await box.inputValue()))
  await box.fill('2010-05-21')
  await save(win); await saved(win)
  const text = await raw('Ngày Trơn.md')
  console.log('W3 file after:\n' + text)
  expect.soft(text, 'still a date').toContain('ngay: 2010-05-21')
  expect.soft(text, 'the other key is kept').toContain('lap_lai: true')
})

// ---------- Thử lại stays until the links are fixed ----------
async function linksNotFixed(win: Page) {
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await expect(win.getByRole('alert')).toContainText('vẫn dùng tên cũ')
  await expect(retryBtn(win)).toHaveCount(1)
}
const BROKEN = '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n'
const REPAIRED = '---\nho_ten: Hỏng Liên Kết\n---\nGặp [[Lê Thị Mai]] tuần trước.\n'
const link = async () => (await raw('Hỏng Liên Kết.md')).split('\n')[3]

test('T1 (note_changed): Thử lại right after the repaired note was changed again outside: the sentence and Thử lại stay, and the next Thử lại fixes the link', async () => {
  await person('Hỏng Liên Kết.md', BROKEN)
  const win = await launch()
  await linksNotFixed(win)
  await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  await win.waitForTimeout(2500) // the watcher reads the repaired note
  // Changed again outside; Thử lại is pressed before the watcher has read it.
  await writeFile(file('Hỏng Liên Kết.md'), REPAIRED + 'Thêm một dòng ở ngoài.\n')
  await retryBtn(win).click()
  await win.waitForTimeout(400)
  console.log('T1 after Thử lại on a note changed outside: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  if ((await link()).includes('[[Lê Thị Mai]]')) {
    await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
    await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
    await win.waitForTimeout(2500)
    if (await retryBtn(win).count()) { await retryBtn(win).click(); await win.waitForTimeout(1500) }
  } else console.log('T1 note: the watcher was faster than the click, so this run did not reach note_changed')
  console.log('T1 in the end: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  expect.soft(await link()).toContain('[[Lê Thị Mai Anh]]')
  expect.soft(await raw('Hỏng Liên Kết.md'), 'the outside edit is kept').toContain('Thêm một dòng ở ngoài.')
  await expect.soft(retryBtn(win)).toHaveCount(0)
})

test('T2 (note_locked; the page is left and opened again; another field is saved): the sentence and Thử lại stay until the link is fixed', async () => {
  await person('Hỏng Liên Kết.md', BROKEN)
  const win = await launch()
  await linksNotFixed(win)
  await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  await chmod(file('Hỏng Liên Kết.md'), 0o444)
  await win.waitForTimeout(2500)
  for (let i = 1; i <= 2; i++) {
    await retryBtn(win).click(); await win.waitForTimeout(1200)
    console.log(`T2 Thử lại ${i} with the note held: alerts:`, JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count())
    await expect.soft(win.getByRole('alert')).toContainText('vẫn dùng tên cũ', { timeout: 1000 })
    await expect.soft(retryBtn(win)).toHaveCount(1, { timeout: 1000 })
  }
  await win.getByRole('button', { name: 'Quay lại' }).first().click()
  await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai')
  console.log('T2 after leaving and opening the person again: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count())
  await expect.soft(retryBtn(win)).toHaveCount(1, { timeout: 1000 })
  // Sửa and Lưu of another field while the link is still dead must not remove the sentence either.
  await edit(win)
  await win.getByLabel('Zalo').fill('0911')
  await save(win); await win.waitForTimeout(1200)
  console.log('T2 after Sửa + Lưu of Zalo: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  expect(await link()).toContain('[[Lê Thị Mai]]')
  await expect.soft(retryBtn(win), 'Thử lại is still offered after an unrelated save').toHaveCount(1, { timeout: 1000 })
  await chmod(file('Hỏng Liên Kết.md'), 0o666)
  if (await retryBtn(win).count()) { await retryBtn(win).click(); await win.waitForTimeout(1500) }
  console.log('T2 in the end: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  expect.soft(await link()).toContain('[[Lê Thị Mai Anh]]')
})

test('T3 (not found): main has forgotten the unfinished rename, so Thử lại is answered "not found": the sentence and Thử lại stay while the link is dead', async () => {
  await person('Hỏng Liên Kết.md', BROKEN)
  const win = await launch()
  await linksNotFixed(win)
  await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  await win.waitForTimeout(2500)
  // The church is opened again behind the page: main starts a new store and no longer knows the unfinished rename.
  await win.evaluate((cid: string) => (window as any).church.openChurch(cid), id)
  await win.waitForTimeout(500)
  for (let i = 1; i <= 2; i++) {
    await retryBtn(win).click(); await win.waitForTimeout(1200)
    console.log(`T3 Thử lại ${i}, answered by a fresh store: alerts:`, JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
    expect(await link()).toContain('[[Lê Thị Mai]]')
    await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
    await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
  }
})

test('T4: a second, different rename while "links not fixed" is showing: the page does not go quiet while the first dead link is still there', async () => {
  await person('Hỏng Liên Kết.md', BROKEN)
  const win = await launch()
  await linksNotFixed(win)
  await edit(win)
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh Thư')
  await save(win)
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh Thư', exact: true })).toBeVisible()
  await win.waitForTimeout(800)
  console.log('T4 after the second rename: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the broken note says:', await link(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  expect(await link()).toContain('[[Lê Thị Mai]]') // still a dead link: there is no Lê Thị Mai.md
  await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page should still say so').toHaveCount(1, { timeout: 1000 })
})

// ---------- Escape on Thêm người ----------
test('E1: Escape on Thêm người asks before dropping typed text, in every box; with nothing typed it closes at once', async () => {
  const win = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  const add = win.getByRole('button', { name: 'Thêm người' })
  const form = win.getByRole('region', { name: 'Thêm người' })
  const ask = win.getByRole('alertdialog')
  const n0 = (await readdir(join(vault, 'Người'))).length
  // Nothing typed: closes at once.
  await add.press('Enter'); await expect(form).toHaveCount(1)
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0); await expect(ask).toHaveCount(0); await expect(add).toBeFocused()
  // Typed, then wiped: nothing to lose, closes at once.
  await add.press('Enter')
  await form.getByLabel('Họ tên').fill('abc'); await form.getByLabel('Họ tên').fill('')
  await win.keyboard.press('Escape')
  console.log('E1 typed then wiped: form open:', await form.count(), '| asked:', await ask.count())
  await expect.soft(form).toHaveCount(0)
  if (await ask.count()) await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  // Typed in each kind of box: Escape asks; Escape again and Ở lại both keep the text.
  for (const [label, text] of [['Họ tên', 'Nguyễn Văn Đang Gõ'], ['Điện thoại', 'Nhà: 0901'], ['Địa chỉ', '12 Lý Thường Kiệt']] as const) {
    await add.press('Enter')
    const box = form.getByLabel(label, { exact: true })
    await box.fill(text)
    await box.press('Escape')
    await expect.soft(ask, `${label}: asked first`).toHaveCount(1)
    await expect.soft(ask.getByRole('button', { name: 'Ở lại' }), `${label}: the safe button has the focus`).toBeFocused()
    await win.keyboard.press('Escape') // Escape in the question means stay
    await expect.soft(ask).toHaveCount(0)
    await expect.soft(box, `${label}: text kept after Escape twice`).toHaveValue(text)
    console.log(`E1 ${label}: after Escape, Escape: form open: ${await form.count()} | text: ${JSON.stringify(await box.inputValue())} | focus in the form: ${await win.evaluate(() => !!document.activeElement?.closest('.people-add'))}`)
    await win.keyboard.press('Escape')
    await ask.getByRole('button', { name: 'Ở lại' }).click()
    await expect.soft(box, `${label}: text kept after Ở lại`).toHaveValue(text)
    await win.keyboard.press('Escape')
    await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
    await expect.soft(form, `${label}: closed after Bỏ chữ đã gõ`).toHaveCount(0)
    await expect.soft(add).toBeFocused()
  }
  // Typed notes only (the last text area of the form).
  await add.press('Enter')
  const note = form.locator('textarea').last()
  await note.fill('Ghi chú đang gõ')
  await note.press('Escape')
  console.log('E1 only the last text area typed: asked:', await ask.count())
  await expect.soft(ask).toHaveCount(1)
  if (await ask.count()) await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  // After dropping, the next form is empty and Escape closes it at once.
  await add.press('Enter')
  await expect(form.getByLabel('Họ tên')).toHaveValue('')
  await win.keyboard.press('Escape')
  await expect.soft(form).toHaveCount(0); await expect.soft(ask).toHaveCount(0)
  expect((await readdir(join(vault, 'Người'))).length, 'Escape saved nothing').toBe(n0)
})
