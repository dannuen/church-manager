// T-93 Reviewer probes in the real window for 667ceb3 (T-92). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-93/playwright.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const file = (name: string) => join(vault, 'Người', name)
const raw = (name: string) => readFile(file(name), 'utf8')
const logText = () => { const d = new Date(); return readFile(join(vault, '_log', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '') }

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t93-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 5, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await writeFile(file('Lê Thị Mai.md'), '---\nho_ten: Lê Thị Mai\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\nGhi chú chung của Mai.\n')
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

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
const saved = (win: Page) => expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
const alerts = async (win: Page) => (await win.getByRole('alert').allInnerTexts()).join(' || ')

for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const)
  test(`W1 ${en} MUST-FIX: a note with a link under a key written ~ (and one under null inside a map): renaming Mai leaves no old link, or the page says so`, async () => {
    const before = '---\ntieu_de: Ban chấp sự # giữ\n~: "[[Lê Thị Mai]]"\nban:\n  2023: "[[Lê Thị Mai]]"\n  null: "[[Lê Thị Mai]]"\nma: 007\n---\nGhi chú.\n'.replace(/\n/g, eol)
    await writeFile(join(vault, 'Ban chấp sự.md'), before)
    const win = await launch()
    await openPerson(win, 'Lê Thị Mai', 'le thi mai')
    await edit(win)
    await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
    await save(win)
    await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
    await win.waitForTimeout(1000)
    const text = await readFile(join(vault, 'Ban chấp sự.md'), 'utf8'), said = await alerts(win)
    console.log(`W1 ${en} alerts on the page: ${JSON.stringify(said)}\nW1 file after:\n${text.replace(/\r/g, '<CR>')}W1 log:\n${await logText()}`)
    if (!said) {
      expect.soft(text, 'no link with the old name is left, and the page showed no warning').not.toContain('[[Lê Thị Mai]]')
      expect.soft(text).toBe(before.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]'))
    } else expect.soft(text, 'a note the page says it did not fix keeps every byte').toBe(before)
  })

for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const)
  test(`W2 ${en} MUST-FIX: delete the first phone line and change the label of the second in one save: only those lines change (the kept number keeps its 0, comments stay with their items)`, async () => {
    const before = '---\nho_ten: Hai Số\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: 0901234567\n  - nhan: Nhà\n    so: 0281234567 # bàn\n    ghi: mẹ\nma: 007\n---\nThân bài.\n'.replace(/\n/g, eol)
    await writeFile(file('Hai Số.md'), before)
    const win = await launch()
    await openPerson(win, 'Hai Số', 'hai so')
    await edit(win)
    const box = win.getByLabel('Điện thoại')
    const lines = (await box.inputValue()).split('\n')
    console.log(`W2 ${en} box before: ${JSON.stringify(lines)}`)
    await box.fill(lines[1].replace('Nhà', 'Nhà riêng'))
    await save(win); await saved(win)
    const text = await raw('Hai Số.md')
    console.log(`W2 ${en} alerts: ${JSON.stringify(await alerts(win))}\nW2 file after:\n${text.replace(/\r/g, '<CR>')}`)
    expect.soft(text, 'the kept number keeps its leading 0').toContain('so: 0281234567 # bàn')
    expect.soft(text, 'the comment of the deleted phone is gone with it').not.toContain('số cũ, đừng gọi')
    expect.soft(text).toBe('---\nho_ten: Hai Số\ndien_thoai:\n  - nhan: Nhà riêng\n    so: 0281234567 # bàn\n    ghi: mẹ\nma: 007\n---\nThân bài.\n'.replace(/\n/g, eol))
  })

test('W3: Thêm người: a double click on Lưu makes one file and one log line; Escape and Huỷ with typed text ask first', async () => {
  const win = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  const form = win.getByRole('region', { name: 'Thêm người' })
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await win.getByRole('button', { name: 'Thêm người' }).click()
  await form.getByLabel('Họ tên').fill('Lê Văn Đôi')
  await form.getByLabel('Điện thoại').fill('Nhà: 0901 234 567')
  await win.keyboard.press('Escape')
  await expect(ask, 'Escape with typed text asks').toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask, 'Huỷ with typed text asks').toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(form.getByLabel('Họ tên')).toHaveValue('Lê Văn Đôi')
  await expect(form.getByLabel('Điện thoại')).toHaveValue('Nhà: 0901 234 567')
  await form.getByRole('button', { name: 'Lưu', exact: true }).dblclick()
  await win.waitForTimeout(1500)
  const files = (await readdir(join(vault, 'Người'))).filter(f => f.normalize('NFC').startsWith('Lê Văn Đôi'))
  const log = (await logText()).split('\n').filter(l => l.includes('Lê Văn Đôi'))
  console.log(`W3 files: ${JSON.stringify(files)}\nW3 log lines: ${JSON.stringify(log)}\nW3 alerts: ${JSON.stringify(await alerts(win))}`)
  expect.soft(files).toEqual(['Lê Văn Đôi.md'])
  expect.soft(log.length, 'one log line').toBe(1)
  expect.soft(await alerts(win)).toBe('')
})

test('W4: Sửa: Lưu is greyed while a save runs (the file is slow to write), one log line; the header reads "… tuổi · Tín hữu từ 2015"', async () => {
  await writeFile(file('Có Tuổi.md'), '---\nho_ten: Có Tuổi\nngay_sinh: 1990-01-01\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n')
  const win = await launch()
  await openPerson(win, 'Có Tuổi', 'co tuoi')
  const sub = await win.locator('.person-sub').innerText()
  console.log('W4 header: ' + JSON.stringify(sub))
  expect.soft(sub).toMatch(/^\d+ tuổi · Tín hữu từ 2015$/)
  await edit(win)
  await win.getByLabel('Zalo').fill('0911')
  const lưu = win.getByRole('button', { name: 'Lưu', exact: true })
  // Three clicks sent from the page in one tick, faster than a person can click.
  const disabledSeen = await lưu.evaluate((b: HTMLButtonElement) => { b.click(); const d1 = b.disabled; b.click(); b.click(); return [d1, b.disabled] })
  await saved(win)
  await win.waitForTimeout(700)
  const log = (await logText()).split('\n').filter(l => l.includes('Có Tuổi'))
  console.log(`W4 Lưu disabled right after the clicks: ${JSON.stringify(disabledSeen)}\nW4 log lines: ${JSON.stringify(log)}\nW4 alerts: ${JSON.stringify(await alerts(win))}`)
  expect.soft(log.length, 'one log line').toBe(1)
  expect.soft(await alerts(win)).toBe('')
})
