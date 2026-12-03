// T-158 review probes (Reviewer). Fake data in a temp folder only. Run:
//   node scripts/e2e-temp.mjs -c evidence/T-158/playwright.config.ts
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null
const pad = (n: number) => String(n).padStart(2, '0')
const now = new Date()
const addMonths = (k: number) => { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
const termFile = (ten: string, tu: string, den: string, members: [string, string][]) =>
  `---\nten: ${ten}\ntu: "${tu}"\nden: "${den}"\nthanh_vien:\n${members.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}\n`).join('')}---\n`
const w = (name: string, text: string) => writeFile(join(vault, 'Ban Chấp sự', `${name}.md`), text)
const raw = (name: string) => readFile(join(vault, 'Ban Chấp sự', `${name}.md`), 'utf8')
const person = (name: string) => writeFile(join(vault, 'Người', `${name}.md`), `---\nho_ten: ${name}\nngay_sinh: "1970"\n---\n`)
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })
async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const bcs = async (win: Page) => { await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ban Chấp sự' }).click(); return win.locator('.page[data-page="bcs"]') }
const row = (page: ReturnType<Page['locator']>, name: string) => page.locator('.bcs-members tbody tr').filter({ hasText: name })

test('P1 Đổi vị trí: the person was removed in Obsidian while the form was open; Lưu must not demote the Thư ký', async () => {
  for (const n of ['An Một', 'Bình Hai']) await person(n)
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), [['An Một', 'Ủy viên'], ['Bình Hai', 'Thư ký']]))
  const win = await launch(); const page = await bcs(win)
  await row(page, 'An Một').getByRole('button', { name: 'Đổi vị trí' }).click()
  const f = page.getByRole('form', { name: 'Đổi vị trí' })
  await f.getByLabel('Vị trí mới').selectOption('Thư ký')
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), [['Bình Hai', 'Thư ký']])) // Obsidian: An removed
  await expect(row(page, 'An Một')).toHaveCount(0)
  await win.waitForTimeout(3000)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(1500)
  console.log('P1 file after:\n' + await raw('Kỳ A') + '\nP1 log:\n' + await logText())
  expect(parseNote(await raw('Kỳ A')).data.thanh_vien).toEqual([{ nguoi: '[[Bình Hai]]', vi_tri: 'Thư ký' }])
})

test('P2 double-click on Bỏ khỏi nhiệm kỳ never removes without the question being answered', async () => {
  const names = ['An Một', 'Bình Hai', 'Chi Ba', 'Dũng Bốn']
  for (const n of names) await person(n)
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), [['An Một', 'Thư ký'], ['Bình Hai', 'Thủ quỹ'], ['Chi Ba', 'Ủy viên'], ['Dũng Bốn', 'Ủy viên']]))
  const win = await launch(); const page = await bcs(win)
  const before = await raw('Kỳ A')
  for (const n of names) {
    await row(page, n).getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).dblclick()
    await win.waitForTimeout(800)
    expect(await raw('Kỳ A'), `after double-click on ${n}`).toBe(before)
    await page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' }).getByRole('button', { name: 'Huỷ' }).click() // Escape needs the focus inside the question; a double-click can leave it outside
    await expect(page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' })).toHaveCount(0)
  }
  // Enter held down on the row button (key repeat) must not answer the question either.
  await row(page, 'An Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).focus()
  await win.keyboard.down('Enter'); await win.keyboard.down('Enter'); await win.keyboard.down('Enter'); await win.keyboard.up('Enter')
  await win.waitForTimeout(800)
  expect(await raw('Kỳ A')).toBe(before)
})

test('P3 Bỏ after an outside edit while the question is open: only that person goes, the outside member stays', async () => {
  for (const n of ['An Một', 'Bình Hai', 'Chi Ba']) await person(n)
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), [['An Một', 'Ủy viên'], ['Bình Hai', 'Thư ký']]))
  const win = await launch(); const page = await bcs(win)
  await row(page, 'An Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), [['Chi Ba', 'Thủ quỹ'], ['An Một', 'Ủy viên'], ['Bình Hai', 'Thư ký']]))
  await expect(row(page, 'Chi Ba')).toHaveCount(1)
  await win.waitForTimeout(3000)
  await page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' }).getByRole('button', { name: 'Bỏ' }).click()
  await expect(row(page, 'An Một')).toHaveCount(0)
  expect(parseNote(await raw('Kỳ A')).data.thanh_vien).toEqual([{ nguoi: '[[Chi Ba]]', vi_tri: 'Thủ quỹ' }, { nguoi: '[[Bình Hai]]', vi_tri: 'Thư ký' }])
})

test('P4 Sửa ngày open on the current term; an outside edit makes another term current; two Lưu must not write into the other term', async () => {
  await w('Kỳ A', termFile('Kỳ A', addMonths(-5), addMonths(10), []))
  await w('Kỳ B', termFile('Kỳ B', addMonths(10), addMonths(20), []))
  const win = await launch(); const page = await bcs(win)
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ A')
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  const f = page.getByRole('form', { name: 'Sửa ngày' })
  await f.getByLabel('Đến tháng').fill(addMonths(11))
  await w('Kỳ B', termFile('Kỳ B', addMonths(-1), addMonths(20), [])) // Obsidian: B now started (overlap, later tu wins)
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ B')
  await win.waitForTimeout(3000)
  const bBefore = await raw('Kỳ B')
  console.log('P4 form still open: ' + await f.count())
  if (await f.count()) {
    await f.getByRole('button', { name: 'Lưu' }).click()
    await win.waitForTimeout(1500)
    console.log('P4 alert after first Lưu: ' + (await f.getByRole('alert').allTextContents()).join(' | '))
    if (await f.count()) { await f.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1500) }
  }
  console.log('P4 Kỳ B after:\n' + await raw('Kỳ B') + '\nP4 log:\n' + await logText())
  expect(await raw('Kỳ B')).toBe(bBefore)
})
