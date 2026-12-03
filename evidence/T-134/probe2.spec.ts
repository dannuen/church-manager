// Tester probe for T-134 (throwaway). Needs CM_MAIN. Fake data only, temp folder.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN!
const SHOTS = join(__dirname, 'shots')
const CHANGED = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t134-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const w = (f: string, n: string, t: string) => writeFile(join(vault, f, `${n}.md`), t)
  const P = (name: string, extra = '', body = '') => `---\nho_ten: ${name}\nngay_sinh: "1980"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n${extra}---\n${body}`
  await w('Người', 'Tô Văn Một', P('Tô Văn Một'))
  await w('Người', 'Tô Văn Ba', P('Tô Văn Ba'))
  await w('Người', 'Lê Thị Mai', P('Lê Thị Mai', 'dia_chi: 1 Đường Cũ\n', 'Ghi chú chung của Mai.\n'))
  await w('Chi phái', 'Chi phái Tô', `---\nten: Chi phái Tô\ntruong:\n  - nguoi: "[[Tô Văn Một]]"\n    tu: "2018"\n---\nNhóm họp tối thứ Sáu.\n`)
  await w('Gia đình', 'Gia đình Tô Văn Một', `---\nten: Gia đình Tô Văn Một\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái Tô]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Tô Văn Một]]"\n    vai: Chủ hộ\n    tu: "2018"\n---\nGhi chú gia đình cũ.\n`)
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

const nav = async (label: string, head: string): Promise<Page> => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.setViewportSize({ width: 1200, height: 900 }).catch(() => {})
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: label }).click()
  await expect(win.getByRole('heading', { name: head, exact: true })).toBeVisible()
  return win
}
const shot = async (win: Page, name: string) => {
  await win.screenshot({ path: join(SHOTS, `${name}.png`) })
  await writeFile(join(SHOTS, `${name}.txt`), await win.locator('body').innerText())
}
const cpFile = () => join(vault, 'Chi phái', 'Chi phái Tô.md')
const faFile = () => join(vault, 'Gia đình', 'Gia đình Tô Văn Một.md')
const maiFile = () => join(vault, 'Người', 'Lê Thị Mai.md')
const append = async (f: string, s: string) => writeFile(f, (await readFile(f, 'utf8')) + s)
const sub = async (f: string, a: string, b: string) => writeFile(f, (await readFile(f, 'utf8')).replace(a, b))
const logText = async () => { let s = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8'); return s }
test.beforeAll(async () => { await mkdir(SHOTS, { recursive: true }) })

async function openCp(win: Page) {
  await win.locator('.chiphai-table tbody tr').filter({ has: win.getByRole('button', { name: 'Chi phái Tô', exact: true }) }).getByRole('button', { name: 'Chi phái Tô', exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tô')
  return win.locator('.page[data-page="chiphai"]')
}
async function openFam(win: Page) {
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('Gia đình Tô Văn Một')
  await win.locator('.families-table').getByRole('button', { name: 'Gia đình Tô Văn Một', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Tô Văn Một', exact: true })).toBeVisible()
  return win.locator('.page[data-page="family"]')
}
async function openMai(win: Page) {
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('le thi mai')
  await win.locator('.people-table').getByRole('button', { name: 'Lê Thị Mai', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai', exact: true })).toBeVisible()
}

test('PERSON warning visible to the pastor? (viewport check)', async () => {
  const win = await nav('Người', 'Người'); await openMai(win)
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const form = win.getByRole('region', { name: 'Sửa thông tin' })
  await form.getByLabel('Ghi chú chung').fill('Mai: chữ gõ trong app.')
  await append(maiFile(), 'Mai dòng ngoài Obsidian.\n')
  await expect(win.locator('.person-body')).toContainText('Mai dòng ngoài Obsidian.')
  await win.waitForTimeout(3000)
  const btn = form.getByRole('button', { name: 'Lưu' })
  await btn.scrollIntoViewIfNeeded()
  await btn.click()
  const alert = win.locator('section.person > [role=alert]')
  await expect(alert).toHaveText(CHANGED)
  const rect = (l: any) => l.evaluate((el: Element) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight } })
  console.log('ALERT RECT', JSON.stringify(await rect(alert)), 'BODY RECT', JSON.stringify(await rect(win.locator('.person-body'))), 'FORM RECT', JSON.stringify(await rect(form)))
  console.log('active element:', await win.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.textContent ?? '').slice(0, 20)))
  await shot(win, 'person-vp-1-after-press')
  await win.evaluate(() => document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0 }))
  await win.waitForTimeout(300)
  await shot(win, 'person-vp-2-scrolled-top')
})
