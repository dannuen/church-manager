// Screenshots for README.md, on a fake church in a temp folder (never real church data).
// Run after npm run build: npx tsx scripts/readme-shots.ts  (CM_MAIN=<build>\main\index.js for a build outside out/).
// Writes docs/screenshots/*.png.
import { _electron as electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from './fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const OUT = resolve('docs/screenshots')
process.env.CM_E2E_SCALE ??= '1'
process.env.CM_E2E_OFFSCREEN ??= '1'

async function main(): Promise<void> {
const root = await mkdtemp(join(tmpdir(), 'cm-shots-'))
const hub = join(root, 'Hub'), userData = join(root, 'userData')
await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(OUT, { recursive: true })
const pkg = await makeFakeChurch(hub, { people: 300, name: 'Bình An' })
const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Bình An', dir: pkg, archived: false }]))
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))

const app = await electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
try {
  const win = await app.firstWindow()
  await app.evaluate(({ BrowserWindow }) => { const bw = BrowserWindow.getAllWindows()[0]; bw.unmaximize(); bw.setContentSize(1600, 1000) })
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  const go = (name: string) => rail.getByRole('button', { name, exact: true }).click()
  const see = (sel: string) => win.locator(sel).first().waitFor()
  const shot = async (file: string) => { await win.waitForTimeout(800); await win.screenshot({ path: join(OUT, `${file}.png`) }); console.log(file) }

  await see('.grid'); await shot('trang-chu')
  await go('Người'); await see('.people-table'); await shot('tin-huu')
  await win.locator('.people-table .person-name').first().click(); await see('.page[data-page="person"]'); await shot('mot-nguoi')
  await go('Gia đình'); await see('.family-name'); await win.locator('.family-name').first().click(); await see('.page[data-page="family"]'); await shot('gia-dinh')
  await go('Chi phái'); await see('.chiphai-name'); await win.locator('.chiphai-name').first().click(); await see('.page[data-page="chiphai"]'); await shot('chi-phai')
  await go('Ban ngành'); await see('.ministry-name')
  await win.locator('.page[data-page="ministries"]').getByRole('button', { name: 'Thiếu niên', exact: true }).click(); await see('.ministry-members'); await shot('ban-nganh')
  await go('Ban Chấp sự'); await see('.bcs-members'); await shot('ban-chap-su')
  await go('Thăm viếng'); await see('.care-visits tbody tr'); await shot('tham-vieng')
  await go('Tài chính'); await see('.page[data-page="money"] .money-chart svg'); await shot('tai-chinh')
  await win.getByRole('button', { name: 'Báo cáo năm' }).click(); await see('.page[data-page="money-report"] .money-chart svg'); await shot('bao-cao-nam')
  await go('Tài liệu'); await see('.doc-card'); await win.getByRole('button', { name: 'Dạng bảng' }).click(); await see('.docs-table'); await shot('tai-lieu')
  await win.getByRole('button', { name: 'Dạng thẻ' }).click()
  await win.locator('.docs-bar').getByRole('button', { name: 'Biên bản' }).click(); await see('.bb-pdf iframe'); await shot('bien-ban')
  await go('Lịch sử Hội Thánh'); await see('article')
  await win.getByText('Lịch sử Hội Thánh đến 2025').evaluate((e: HTMLElement) => { e.style.scrollMarginTop = '180px'; e.scrollIntoView({ block: 'start' }) }) // the article, not the film
  await shot('lich-su')
  await go('Ảnh & Video'); await see('.photo-cover img')
  await win.getByRole('button', { name: '2025', exact: true }).click(); await see('.photo-cover img'); await shot('anh-video')
  await win.getByRole('button', { name: '2026', exact: true }).click(); await win.getByRole('button', { name: /^Lễ Phục Sinh 2026/ }).click(); await see('.photo-tile img'); await shot('album')
  await go('Danh sách'); await shot('danh-sach')
} finally {
  await app.close().catch(() => {})
  await rm(root, { recursive: true, force: true })
}
}

main().catch(e => { console.error(e); process.exit(1) })
