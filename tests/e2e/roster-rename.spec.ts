// A person's new name follows into the roster (T-462; GOAL US4, check 9): asked with the counts before anything is written. A fake
// church in a temp folder with made-up names (CONSTITUTION 13); a folder of the test stands in for the Recycle Bin.
// Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, chmod } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { setupData, writeRoster } from '../roster-fake'
import { cellKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const OLD = 'Hồ Văn Mẫu', NEW = 'Hồ Văn Mẫu Mới'
let root: string, userData: string, vault: string, bin: string, app: ElectronApplication | null = null
let errors: string[] = []
const k = (d: string, t: string) => cellKey('b1', d, `l1:${t}:*`)
const one = (text: string) => [{ text, locked: true }]

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData'); bin = join(root, 'bin')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(bin)
  const pkg = await makeFakeChurch(hub, { people: 6, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  errors = []
  await writeFile(join(vault, 'Người', `${OLD}.md`), `---\nho_ten: ${OLD}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n`)
  const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Đàn' }, { ten: 'Dâng hiến', so_nguoi: 2 }] }], '2026-01-01') as any
  data.danh_sach = [{ id: 'd1', ten: 'Đàn', nguoi: [{ nguoi: `[[${OLD}]]`, ten: OLD }] }]
  data.phien[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  await writeRoster(vault, data, {
    2026: { cells: { [k('2026-12-27', 't1')]: one(OLD) } },
    2027: { cells: { [k('2027-01-03', 't1')]: one(OLD), [k('2027-03-21', 't1')]: one(OLD), [k('2027-03-21', 't2')]: [...one('Ai Đó'), ...one(OLD)], [k('2027-03-28', 't2')]: one(`${OLD} nhỏ`) } } })
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  expect(errors).toEqual([])
  await rm(root, { recursive: true, force: true })
})

const files = () => Promise.all([['Roster', 'Lịch phục vụ', 'Cách đặt lịch.md'], ['Roster', 'Lịch phục vụ', '2026.md'], ['Roster', 'Lịch phục vụ', '2027.md'], ['Người', `${OLD}.md`]].map(f => readFile(join(vault, ...f), 'utf8')))
const log = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [] as string[])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()

/** The app open on the person's Sửa, the new name typed. */
async function rename(to = NEW): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('pageerror', e => errors.push(e.message))
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-03-17'))
  await app.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    shell.trashItem = (async (p: string) => { fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  }, bin)
  // The roster page read first: after the rename it must show the new name without a restart.
  await rail(win, 'Lịch phục vụ')
  await expect(win.locator(`[data-cell="${k('2027-03-21', 't1')}"]`)).toContainText(OLD)
  await rail(win, 'Người')
  await win.getByRole('button', { name: OLD, exact: true }).click()
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill(to)
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  return win
}
const shot = async (win: Page, name: string) => {
  for (const w of [1280, 3840]) {
    await app!.evaluate(({ BrowserWindow }, z) => { const b = BrowserWindow.getAllWindows()[0]; b.webContents.setZoomFactor(b.getContentSize()[0] / z) }, w)
    await win.waitForTimeout(200)
    const png = await app!.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'))
    await mkdir('evidence/T-462', { recursive: true })
    await writeFile(`evidence/T-462/${name}-${w}.png`, Buffer.from(png, 'base64'))
  }
  await app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1))
}

test('check 9: the question says the counts; Chưa lưu writes nothing and keeps the form; Lưu và đổi tên changes lists, suggestions, every cell and the tile', async () => {
  const before = await files()
  const win = await rename()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Đổi tên trong lịch phục vụ?')
  await expect(ask).toContainText(`"${OLD}" sẽ thành "${NEW}" trong danh sách người phục vụ và 4 ô lịch (năm 2026: 1 ô, năm 2027: 3 ô), cả ngày đã qua và sắp tới.`)
  await expect(ask.getByRole('button', { name: 'Chưa lưu' })).toBeFocused()
  await shot(win, 'hoi')
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(win.getByLabel('Họ tên')).toHaveValue(NEW)
  await expect(win.getByRole('button', { name: 'Lưu', exact: true })).toBeFocused()
  expect(await files()).toEqual(before)
  expect(await readdir(bin)).toEqual([])
  expect(await log()).not.toContain(OLD)

  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await ask.getByRole('button', { name: 'Lưu và đổi tên' }).click()
  await expect(win.getByRole('heading', { name: NEW, exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  const [setup, y27] = await Promise.all(['Cách đặt lịch.md', '2027.md'].map(f => readFile(join(vault, 'Roster', 'Lịch phục vụ', f), 'utf8')))
  expect(setup).toContain(`[[${NEW}]]`)
  expect(y27).toBe(before[2].replaceAll(`**${OLD}**`, `**${NEW}**`)) // `<tên> nhỏ` is another text: it stays
  expect(existsSync(join(vault, 'Người', `${NEW}.md`))).toBe(true)
  expect(await readdir(bin)).toHaveLength(3)
  expect((await log()).match(/đổi tên trong lịch phục vụ/g)).toHaveLength(1)

  // The roster page and the suggestions, without a restart.
  await rail(win, 'Lịch phục vụ')
  const cell = win.locator(`[data-cell="${k('2027-03-21', 't1')}"]`)
  await expect(cell).toContainText(NEW)
  await expect(cell.getByLabel('Ô khoá')).toHaveCount(1)
  await win.screenshot({ path: 'evidence/T-462/lich-sau.png' })
  await win.locator(`[data-cell="${k('2027-03-28', 't1')}"]`).click()
  const box = win.locator('dialog.roster-box')
  await expect(box.locator(`datalist option[value="${NEW}"]`)).toHaveCount(1)
  await expect(box.locator(`datalist option[value="${OLD}"]`)).toHaveCount(0)
  await win.keyboard.press('Escape')
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await expect(win.locator('.roster-person')).toContainText(NEW)
  await rail(win, 'Trang chủ')
  await expect(win.locator('.tile[data-module="roster-week"]')).toContainText(NEW)
})

test('check 9: two people with the old name: their cells stay and the question says how many; the list entry follows', async () => {
  await writeFile(join(vault, 'Người', 'Lý Văn Trùng.md'), `---\nho_ten: Lý Văn Trùng\nten_goi: ${OLD}\n---\n`)
  const before = await files()
  const win = await rename()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText(`"${OLD}" sẽ thành "${NEW}" trong danh sách người phục vụ.`)
  await expect(ask).toContainText(`4 ô lịch (năm 2026: 1 ô, năm 2027: 3 ô) ghi "${OLD}" được giữ nguyên, vì Lý Văn Trùng cũng mang tên này. Nếu cần, hãy tự sửa các ô đó.`)
  await shot(win, 'hoi-trung-ten')
  await ask.getByRole('button', { name: 'Lưu và đổi tên' }).click()
  await expect(win.getByRole('heading', { name: NEW, exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  expect(await readFile(join(vault, 'Roster', 'Lịch phục vụ', '2027.md'), 'utf8')).toBe(before[2])
  expect(await readFile(join(vault, 'Roster', 'Lịch phục vụ', 'Cách đặt lịch.md'), 'utf8')).toContain(`ten: ${NEW}`)
})

test('a save that stops half way says what is left, also after leaving the page, and Thử lại finishes it', async () => {
  const held = join(vault, 'Roster', 'Lịch phục vụ', '2027.md')
  await chmod(held, 0o444) // stands for a program holding the file
  const win = await rename()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Lưu và đổi tên' }).click()
  const alert = win.getByRole('alert').filter({ hasText: 'Đã lưu một phần. Một chương trình khác đang mở 2027' })
  await expect(alert).toHaveCount(1)
  await expect(alert).toContainText('hồ sơ vẫn mang tên cũ')
  await win.screenshot({ path: 'evidence/T-462/dang-do.png' })
  expect(await readFile(join(vault, 'Roster', 'Lịch phục vụ', '2026.md'), 'utf8')).toContain(`**${NEW}**`)
  await rail(win, 'Người')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await win.getByRole('button', { name: OLD, exact: true }).click()
  await expect(alert).toHaveCount(1)
  await chmod(held, 0o666)
  await win.getByRole('button', { name: 'Thử lại' }).click()
  await expect(win.getByRole('heading', { name: NEW, exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Thử lại' })).toHaveCount(0)
  expect(await readFile(held, 'utf8')).not.toContain(`**${OLD}**`)
  expect(await readFile(join(vault, 'Roster', 'Lịch phục vụ', 'Cách đặt lịch.md'), 'utf8')).toContain(`ten: ${NEW}`)
  expect(existsSync(join(vault, 'Người', `${NEW}.md`))).toBe(true)
  expect((await log()).match(/đổi tên trong lịch phục vụ/g)).toHaveLength(1)
})
