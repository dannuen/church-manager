// T-122 Tester probes (throwaway). Drives the real Electron window on a 1,000-person fake church in a temp folder.
// Run: CM_MAIN=<built out/main/index.js> npx playwright test --config evidence/T-122/playwright.config.ts   (SPEC=probe.spec.ts)
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const SHOTS = resolve('evidence/T-122/shots')
let root: string, hub: string, userData: string, vault: string, pkg: string, cid: string, app: ElectronApplication | null = null
const obs = (k: string, v: unknown) => console.log(`OBS ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
const errs: string[] = []

const P = (name: string, status: string, birth: string) => `---\nho_ten: ${name}\nngay_sinh: ${birth}\ntrang_thai:\n  - ten: ${status}\n    tu: "2010"\n---\n`
const FAMFILE = (name: string) => join(vault, 'Gia đình', `${name}.md`)
const LE = `---\nten: Gia đình Lê Văn Cha\nmau_the: "xanh" # ghi chú tay\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[Lê Thị Con]]"\n    vai: Con\n    tu: "2016"\n  - nguoi: "[[Lê Văn Khách]]"\n    vai: Con\n    tu: "2018"\nso_dien_thoai: 0907\n# dòng chú thích riêng\n---\nGhi chú cũ.\n`
const LA = `---\nten: Gia đình Lạ\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái Lạ]]"\n    tu: "2020"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Con\n---\n`

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t122-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(SHOTS, { recursive: true })
  pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  cid = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: cid, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: cid }))
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha', 'Tín hữu', '1975-01-01'))
  await writeFile(join(vault, 'Người', 'Lê Thị Con.md'), P('Lê Thị Con', 'Thân hữu', '2016-01-01'))
  await writeFile(join(vault, 'Người', 'Lê Văn Khách.md'), P('Lê Văn Khách', 'Khách', '2018-01-01'))
  await writeFile(join(vault, 'Người', 'Lê Văn Mới.md'), P('Lê Văn Mới', 'Tín hữu', '1990'))
  await writeFile(FAMFILE('Gia đình Lê Văn Cha'), LE)
  await writeFile(FAMFILE('Gia đình Lạ'), LA)
  await mkdir(join(vault, 'Tài liệu'), { recursive: true })
  await writeFile(join(vault, 'Tài liệu', 'Ghi chép.md'), 'Thăm [[Gia đình Lê Văn Cha]] và [[Chi phái 1]] tuần sau.\n')
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

const logText = async () => { let s = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += `--${f}\n` + await readFile(join(vault, '_log', f), 'utf8'); return s }
const rd = (n: string) => readFile(FAMFILE(n), 'utf8')
async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const w = await app.firstWindow()
  w.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text()}`) })
  w.on('pageerror', e => errs.push(`pageerror: ${e.message}`))
  return w
}
const rail = (w: Page, n: string) => w.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click()
async function openFamily(w: Page, name = 'Gia đình Lê Văn Cha') {
  await rail(w, 'Gia đình')
  await w.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await w.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(w.getByRole('heading', { name, exact: true })).toBeVisible()
  return w.locator('.page[data-page="family"]')
}
async function openCp(w: Page, name: string) {
  await rail(w, 'Chi phái')
  await w.locator('.chiphai-table tbody tr').getByRole('button', { name, exact: true }).click()
  await expect(w.locator('.chiphai-title')).toHaveText(name)
  return w.locator('.page[data-page="chiphai"]')
}
const lineDiff = (a: string, b: string) => { const A = a.split('\n'), B = b.split('\n'); return { removed: A.filter(l => !B.includes(l)), added: B.filter(l => !A.includes(l)) } }
const alertText = async (loc: ReturnType<Page['locator']>) => (await loc.getByRole('alert').allTextContents()).join(' | ')

test('1 page look, table columns, Chưa tin Chúa, desktop and phone width', async () => {
  const w = await start(); await w.setViewportSize({ width: 1280, height: 860 })
  const page = await openFamily(w)
  obs('chiphai', await page.locator('.family-chiphai').textContent())
  obs('ths', await page.locator('.family-members thead th').allTextContents())
  obs('rows', await page.locator('.family-members tbody tr').allTextContents())
  obs('unbelievers', await page.locator('.family-unbelievers').textContent())
  await w.screenshot({ path: join(SHOTS, '01-family-desktop.png') })
  await w.setViewportSize({ width: 420, height: 860 })
  await w.screenshot({ path: join(SHOTS, '01-family-narrow.png') })
  const sw = await w.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  obs('narrow scrollWidth/innerWidth', sw)
  // Chi phái with no note
  await w.setViewportSize({ width: 1280, height: 860 })
  await w.getByRole('button', { name: 'Xem tất cả gia đình' }).click()
  await w.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('Gia đình Lạ')
  await w.locator('.families-table').getByRole('button', { name: 'Gia đình Lạ', exact: true }).click()
  obs('Lạ chiphai', await w.locator('.family-chiphai').textContent())
  await w.screenshot({ path: join(SHOTS, '02-family-chiphai-no-note.png') })
  await rail(w, 'Chi phái')
  const row = w.locator('.chiphai-table tbody tr', { hasText: 'Chi phái Lạ' })
  obs('Chi phái list row for Chi phái Lạ', await row.allTextContents())
  await w.screenshot({ path: join(SHOTS, '03-chiphai-list.png') })
  obs('errs', errs)
})

test('2 Thêm thành viên: refusal, odd dates, double click', async () => {
  const w = await start(); const page = await openFamily(w)
  const open = async () => { await page.getByRole('button', { name: 'Thêm thành viên' }).click(); return page.getByRole('form', { name: 'Thêm thành viên' }) }
  let f = await open()
  // not a person
  await f.getByLabel('Người').fill('Không Có Ai'); await f.getByRole('button', { name: 'Lưu' }).click()
  obs('add unknown person', await alertText(f))
  await f.getByLabel('Người').fill('Lê Văn Cha'); await f.getByRole('button', { name: 'Lưu' }).click()
  obs('add current member', await alertText(f))
  await f.getByLabel('Người').fill('lê văn cha'); await f.getByRole('button', { name: 'Lưu' }).click()
  obs('add current member lowercase', await alertText(f))
  await w.screenshot({ path: join(SHOTS, '04-add-refused.png') })
  const text0 = await rd('Gia đình Lê Văn Cha'); const log0 = await logText()
  for (const d of ['0000', '  2026  ', '2099', '2099-01-01', '1800', '2026-1', '2026-12-31', '2026-12-04', '١٢٣٤', '2026/12']) {
    await f.getByLabel('Người').fill('Lê Văn Mới'); await f.getByLabel('Từ ngày').fill(d)
    await f.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(350)
    const t = await rd('Gia đình Lê Văn Cha')
    const saved = t !== text0
    obs(`add date "${d}"`, { alert: await alertText(f).catch(() => ''), saved, formStillOpen: await f.count(), diff: saved ? lineDiff(text0, t) : null })
    if (saved) { await w.screenshot({ path: join(SHOTS, `05-add-date-${d.replace(/\W/g, '_')}.png`) }); await writeFile(FAMFILE('Gia đình Lê Văn Cha'), text0); await w.waitForTimeout(1500); await page.getByRole('button', { name: 'Thêm thành viên' }).click(); f = page.getByRole('form', { name: 'Thêm thành viên' }) }
  }
  obs('log changed by refused', (await logText()) === log0)
  obs('errs', errs)
})

test('3 Thêm thành viên: double click and Enter twice', async () => {
  const w = await start(); const page = await openFamily(w)
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const f = page.getByRole('form', { name: 'Thêm thành viên' })
  await f.getByLabel('Người').fill('Lê Văn Mới'); await f.getByLabel('Vai trò').selectOption('Cháu')
  await f.getByRole('button', { name: 'Lưu' }).dblclick(); await w.waitForTimeout(800)
  const t = await rd('Gia đình Lê Văn Cha')
  obs('Lê Văn Mới entries after dblclick', (t.match(/Lê Văn Mới/g) ?? []).length)
  obs('log Thêm lines', ((await logText()).match(/Thêm thành viên \[\[Lê Văn Mới\]\]/g) ?? []).length)
  obs('file', t)
  // leave: double click
  await page.getByRole('button', { name: 'Rời gia đình: Lê Văn Mới' }).click()
  const l = page.getByRole('form', { name: 'Rời gia đình' })
  await l.getByLabel('Đến ngày').fill('2026-12')
  await l.getByRole('button', { name: 'Lưu' }).dblclick(); await w.waitForTimeout(800)
  const t2 = await rd('Gia đình Lê Văn Cha')
  obs('Lê Văn Mới den count', (t2.match(/den: "?2026-12/g) ?? []).length)
  obs('log rời lines', ((await logText()).match(/\[\[Lê Văn Mới\]\] rời/g) ?? []).length)
  obs('errs', errs)
})

test('4 Rời gia đình: odd dates, blank, future; row moves; Đổi Chi phái keeps old; unknown fields stay', async () => {
  const w = await start(); const page = await openFamily(w)
  const text0 = await rd('Gia đình Lê Văn Cha')
  const leaveBtn = (n: string) => page.getByRole('button', { name: `Rời gia đình: ${n}` })
  await leaveBtn('Lê Thị Con').click()
  let l = page.getByRole('form', { name: 'Rời gia đình' })
  for (const d of ['abc', '2026-13', '2015', '0000', '99999', '2026-02-30']) {
    await l.getByLabel('Đến ngày').fill(d); await l.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(350)
    const t = await rd('Gia đình Lê Văn Cha')
    obs(`leave date "${d}"`, { alert: await alertText(l).catch(() => ''), saved: t !== text0, diff: t !== text0 ? lineDiff(text0, t) : null })
    if (t !== text0) { await writeFile(FAMFILE('Gia đình Lê Văn Cha'), text0); await w.waitForTimeout(600); break }
  }
  await w.screenshot({ path: join(SHOTS, '06-leave-form.png') })
  if (await l.count()) await l.getByRole('button', { name: 'Huỷ' }).click()
  // reset file state via reload of app state: reopen page
  await rail(w, 'Gia đình'); const p2 = await openFamily(w)
  // future date
  await p2.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  l = p2.getByRole('form', { name: 'Rời gia đình' })
  await l.getByLabel('Đến ngày').fill('2099-01'); await l.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(500)
  const t = await rd('Gia đình Lê Văn Cha')
  obs('leave future 2099-01', { alert: await alertText(l).catch(() => ''), diff: lineDiff(text0, t), rowsNow: await p2.locator('.family-members tbody tr').allTextContents(), pastText: await p2.getByRole('region', { name: 'Thành viên cũ' }).textContent().catch(() => null) })
  await w.screenshot({ path: join(SHOTS, '07-leave-future.png') })
})

test('5 normal flow with unknown fields: add, leave, move Chi phái, edit; every other line unchanged; past entries kept', async () => {
  const w = await start(); const page = await openFamily(w)
  let prev = await rd('Gia đình Lê Văn Cha')
  const step = async (label: string) => { await w.waitForTimeout(600); const t = await rd('Gia đình Lê Văn Cha'); obs(`after ${label}`, lineDiff(prev, t)); const keep = ['mau_the: "xanh" # ghi chú tay', 'so_dien_thoai: 0907', '# dòng chú thích riêng']; obs(`unknown/comment lines kept after ${label}`, keep.map(k => t.includes(k))); obs(`key order after ${label}`, t.split('\n').filter(l => /^[a-z_]+:/.test(l)).map(l => l.split(':')[0])); prev = t }
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  let f = page.getByRole('form', { name: 'Thêm thành viên' })
  await f.getByLabel('Người').fill('Lê Văn Mới'); await f.getByLabel('Vai trò').selectOption({ index: 1 }); await f.getByRole('button', { name: 'Lưu' }).click(); await step('add')
  await page.getByRole('button', { name: 'Rời gia đình: Lê Văn Mới' }).click()
  const l = page.getByRole('form', { name: 'Rời gia đình' }); await l.getByRole('button', { name: 'Lưu' }).click(); await step('leave')
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const m = page.getByRole('form', { name: 'Đổi Chi phái' }); obs('move options', await m.getByLabel('Chi phái mới').locator('option').allTextContents())
  await m.getByLabel('Chi phái mới').selectOption('Chi phái 2'); await m.getByLabel('Từ ngày').fill('2023-04'); await m.getByRole('button', { name: 'Lưu' }).click(); await step('move 2023-04')
  await w.screenshot({ path: join(SHOTS, '08-after-move.png') })
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  await m.getByLabel('Chi phái mới').selectOption('Chi phái 3'); await m.getByLabel('Từ ngày').fill('2022'); await m.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(400)
  obs('move to date before current start 2022', { alert: await alertText(m), unchanged: (await rd('Gia đình Lê Văn Cha')) === prev })
  await m.getByRole('button', { name: 'Huỷ' }).click()
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const e = page.getByRole('region', { name: 'Sửa gia đình' }); await e.getByLabel('Địa chỉ').fill('9 Đường Ñ Ơ'); await e.getByLabel('Ghi chú chung').fill('Ghi chú mới ắ ề.'); await e.getByRole('button', { name: 'Lưu' }).click(); await step('edit')
  await w.screenshot({ path: join(SHOTS, '09-after-edit.png') })
  obs('log', await logText())
  obs('final file', prev)
  obs('errs', errs)
})

test('6 rename family: refusals, then rename; links and log; then Chi phái rename then family rename (finding 4) x3', async () => {
  const w = await start(); const page = await openFamily(w)
  const text0 = await rd('Gia đình Lê Văn Cha')
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const r = page.getByRole('form', { name: 'Đổi tên gia đình' })
  for (const n of ['', '   ', 'chi phái 2', 'Lê Văn Mới', 'Gia đình Lạ', 'GIA ĐÌNH LẠ', 'Gia đình A:B', 'Chức vụ', 'Lê Văn Cha']) {
    await r.getByLabel('Tên mới').fill(n); await r.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(250)
    obs(`rename to "${n}"`, { alert: await alertText(r), unchanged: (await rd('Gia đình Lê Văn Cha').catch(() => 'GONE')) === text0 })
  }
  await w.screenshot({ path: join(SHOTS, '10-rename-refused.png') })
  // same name: no change
  await r.getByLabel('Tên mới').fill('Gia đình Lê Văn Cha'); await r.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(400)
  obs('rename same name form open', await r.count()); obs('rename same name', { unchanged: (await rd('Gia đình Lê Văn Cha').catch(() => 'GONE')) === text0, log: await logText() })
  if (!(await r.count())) await page.getByRole('button', { name: 'Đổi tên' }).click()
  await r.getByLabel('Tên mới').fill('Gia đình Lê Mới Ẩ'); await r.getByRole('button', { name: 'Lưu' }).click()
  await expect(w.getByRole('heading', { name: 'Gia đình Lê Mới Ẩ', exact: true })).toBeVisible()
  await w.waitForTimeout(500)
  obs('Ghi chép', await readFile(join(vault, 'Tài liệu', 'Ghi chép.md'), 'utf8'))
  const t = await rd('Gia đình Lê Mới Ẩ'); obs('renamed file diff', lineDiff(text0, t))
  obs('old file exists', await stat(FAMFILE('Gia đình Lê Văn Cha')).then(() => true, () => false))
  obs('log', await logText())
  await w.screenshot({ path: join(SHOTS, '11-renamed.png') })
  obs('errs', errs)
})

test('7 finding-4 repeat: Chi phái rename then family rename, 4 rounds', async () => {
  const w = await start()
  for (let i = 1; i <= 4; i++) {
    const cpOld = i === 1 ? 'Chi phái 1' : `Chi phái R${i - 1}`
    const cp = await openCp(w, cpOld)
    await cp.getByRole('button', { name: 'Đổi tên' }).click()
    const rf = cp.getByRole('form', { name: 'Đổi tên Chi phái' })
    await rf.getByLabel('Tên mới').fill(`Chi phái R${i}`); await rf.getByRole('button', { name: 'Lưu' }).click()
    await expect(w.locator('.chiphai-title')).toHaveText(`Chi phái R${i}`, { timeout: 60000 })
    const cpAlert = await w.locator('.page[data-page="chiphai"] [role="alert"]').allTextContents()
    const famOld = i === 1 ? 'Gia đình Lê Văn Cha' : `Gia đình Q${i - 1}`
    const page = await openFamily(w, famOld)
    await page.getByRole('button', { name: 'Đổi tên' }).click()
    const r = page.getByRole('form', { name: 'Đổi tên gia đình' })
    await r.getByLabel('Tên mới').fill(`Gia đình Q${i}`); await r.getByRole('button', { name: 'Lưu' }).click()
    await w.waitForTimeout(2500)
    obs(`round ${i}`, { cpAlert, famAlert: await w.locator('.page[data-page="family"] [role="alert"]').allTextContents(), heading: await w.locator('h3.family-title').textContent() })
    if (i === 4) await w.screenshot({ path: join(SHOTS, '12-rename-rounds.png') })
  }
  obs('log', (await logText()).split('\n').filter(l => /Đổi tên/.test(l)))
  obs('errs', errs)
})

test('8 private note: only in Hub, search finds nothing, log has no text; survives rename', async () => {
  const w = await start(); const page = await openFamily(w)
  const secret = 'Bí mật Quỳnh ZZ-9931 ắ'
  await page.getByLabel('Ghi chú riêng').fill(secret); await page.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(page.getByText('Đã lưu.')).toBeVisible()
  await w.screenshot({ path: join(SHOTS, '13-private-saved.png') })
  const all = async (dir: string) => { const hits: string[] = []; for (const f of await readdir(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = join(f.parentPath, f.name); const s = await readFile(p, 'utf8').catch(() => ''); if (s.includes('ZZ-9931')) hits.push(p) } return hits }
  obs('hits in church package', await all(pkg)); obs('hits in whole Hub', await all(hub))
  const logs = await logText(); obs('log mentions secret', logs.includes('ZZ-9931')); obs('log', logs)
  // reload + restart
  await app!.close(); app = null
  const w2 = await start(); const p2 = await openFamily(w2)
  obs('private text after restart', await p2.getByLabel('Ghi chú riêng').inputValue())
  // rename then check
  await p2.getByRole('button', { name: 'Đổi tên' }).click()
  const r = p2.getByRole('form', { name: 'Đổi tên gia đình' }); await r.getByLabel('Tên mới').fill('Gia đình Bí Mật Đổi'); await r.getByRole('button', { name: 'Lưu' }).click()
  await expect(w2.getByRole('heading', { name: 'Gia đình Bí Mật Đổi', exact: true })).toBeVisible()
  obs('hits after rename in package', await all(pkg)); obs('hub private files', (await readdir(join(hub, 'private', cid, 'Gia đình'))))
  obs('private after rename', await w2.locator('.page[data-page="family"]').getByLabel('Ghi chú riêng').inputValue())
  // empty save
  await w2.locator('.page[data-page="family"]').getByLabel('Ghi chú riêng').fill('')
  await w2.getByRole('button', { name: 'Lưu ghi chú riêng' }).click(); await w2.waitForTimeout(500)
  obs('hub private files after empty save', await readdir(join(hub, 'private', cid, 'Gia đình')))
  obs('errs', errs)
})

test('9 Lists: rename Vai trò gia đình item; family files', async () => {
  const w = await start()
  await rail(w, 'Danh sách')
  await w.getByRole('button', { name: 'Đổi tên Con', exact: true }).click()
  await w.getByRole('textbox', { name: 'Tên mới cho Con' }).fill('Con ruột Ắ')
  await w.getByRole('textbox', { name: 'Tên mới cho Con' }).press('Enter')
  await expect(w.getByRole('button', { name: 'Đổi tên Con ruột Ắ', exact: true })).toBeVisible({ timeout: 60000 })
  await w.waitForTimeout(1000)
  const t = await rd('Gia đình Lê Văn Cha'); obs('LE diff', lineDiff(LE, t))
  let remaining = 0, changed = 0
  for (const f of await readdir(join(vault, 'Gia đình'))) { const s = await readFile(join(vault, 'Gia đình', f), 'utf8'); if (/vai: Con$/m.test(s)) remaining++; if (s.includes('Con ruột Ắ')) changed++ }
  obs('files still with vai: Con', remaining); obs('files with new role', changed)
  obs('log lines', (await logText()).split('\n').filter(l => /vai trò/.test(l)))
  await w.screenshot({ path: join(SHOTS, '14-lists-renamed.png') })
  obs('errs', errs)
})

test('10 broken YAML family is read-only; Obsidian-style edit while page open', async () => {
  await writeFile(FAMFILE('Gia đình Hỏng'), `---\nten: Gia đình Hỏng\nthanh_vien: [unclosed\n  - bad: : :\n---\nThân\n`)
  const w = await start()
  await rail(w, 'Gia đình')
  obs('families page has Ghi chú có lỗi', await w.getByText('Ghi chú có lỗi').allTextContents())
  await w.screenshot({ path: join(SHOTS, '15-families-with-broken.png') })
  await w.getByRole('button', { name: 'Gia đình Hỏng', exact: true }).click()
  await w.waitForTimeout(400)
  const page = w.locator('.page[data-page="family"]')
  obs('broken page text', await page.textContent())
  obs('broken page buttons', await page.getByRole('button').allTextContents())
  await w.screenshot({ path: join(SHOTS, '16-broken-family.png') })
  const before = await rd('Gia đình Hỏng'); await w.waitForTimeout(300); obs('broken file untouched', before === await rd('Gia đình Hỏng'))
})

test('11 Obsidian-style edit while page open', async () => {
  const w = await start(); const page = await openFamily(w)
  // open leave form for the child, then edit the file externally, then save
  await page.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  const ext = (await rd('Gia đình Lê Văn Cha')).replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: Sửa bên Obsidian')
  await new Promise(r => setTimeout(r, 1200)); await writeFile(FAMFILE('Gia đình Lê Văn Cha'), ext)
  await w.waitForTimeout(2500)
  obs('address shown after external edit', await page.locator('.family-address').textContent())
  const l = page.getByRole('form', { name: 'Rời gia đình' })
  obs('leave form still open', await l.count())
  if (await l.count()) { await l.getByLabel('Đến ngày').fill('2026-11'); await l.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(800) }
  const t = await rd('Gia đình Lê Văn Cha')
  obs('after save: address kept', t.includes('Sửa bên Obsidian')); obs('after save: den written', /den: "?2026-11/.test(t))
  obs('alert', await alertText(page))
  await w.screenshot({ path: join(SHOTS, '17-obsidian-edit.png') })
  // second: edit file externally and immediately press save without waiting
  const ext2 = (await rd('Gia đình Lê Văn Cha')).replace('Sửa bên Obsidian', 'Sửa lần hai')
  await writeFile(FAMFILE('Gia đình Lê Văn Cha'), ext2)
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const f = page.getByRole('form', { name: 'Thêm thành viên' }); await f.getByLabel('Người').fill('Lê Văn Mới'); await f.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(800)
  const t2 = await rd('Gia đình Lê Văn Cha')
  obs('quick edit: external address kept', t2.includes('Sửa lần hai')); obs('quick edit: member added', t2.includes('Lê Văn Mới')); obs('alert2', await alertText(page))
  obs('errs', errs)
})

test('12 more: re-add a former member, same Chi phái, no chi_phai, keyboard, double-click rename, new note made outside, long text', async () => {
  await writeFile(FAMFILE('Gia đình Trơn'), `---\nten: Gia đình Trơn\ndia_chi: ""\nthanh_vien:\n  - nguoi: "[[Lê Văn Mới]]"\n    vai: Chủ hộ\n---\n`)
  const w = await start(); let page = await openFamily(w)
  obs('Khách shows in unbelievers', await page.locator('.family-unbelievers').textContent())
  await w.screenshot({ path: join(SHOTS, '18-unbelievers-two.png') })
  // leave then re-add same person
  await page.getByRole('button', { name: 'Rời gia đình: Lê Thị Con' }).click()
  await page.getByRole('form', { name: 'Rời gia đình' }).getByLabel('Đến ngày').fill('2024-05'); await page.getByRole('form', { name: 'Rời gia đình' }).getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(500)
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  let f = page.getByRole('form', { name: 'Thêm thành viên' }); await f.getByLabel('Người').fill('Lê Thị Con'); await f.getByLabel('Từ ngày').fill('2025'); await f.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(500)
  obs('re-add: alert', await alertText(page)); obs('re-add: rows', await page.locator('.family-members tbody tr').allTextContents()); obs('re-add: past', await page.getByRole('region', { name: 'Thành viên cũ' }).textContent())
  obs('re-add file', (await rd('Gia đình Lê Văn Cha')).split('\n').filter(l => /Con|2024|2025/.test(l)))
  await w.screenshot({ path: join(SHOTS, '19-readd.png') })
  // move to the same Chi phái
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const m = page.getByRole('form', { name: 'Đổi Chi phái' })
  obs('move options include current?', (await m.getByLabel('Chi phái mới').locator('option').allTextContents()).includes('Chi phái 1'))
  await m.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(300)
  obs('move with nothing chosen', await alertText(m).catch(() => ''))
  if (await m.count()) await m.getByRole('button', { name: 'Huỷ' }).click()
  // keyboard: Tab through the page; Escape closes forms
  await page.getByRole('button', { name: 'Thêm thành viên' }).focus(); await w.keyboard.press('Enter')
  obs('add form focus on open', await w.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName))
  await w.screenshot({ path: join(SHOTS, '20-add-form-focus.png') })
  await w.keyboard.press('Escape'); obs('Escape closes add form', await page.getByRole('form', { name: 'Thêm thành viên' }).count() === 0)
  const order: string[] = []; await page.getByRole('button', { name: 'Thêm thành viên' }).focus()
  for (let i = 0; i < 9; i++) { order.push(await w.evaluate(() => { const a = document.activeElement as HTMLElement; return (a?.getAttribute('aria-label') || a?.textContent || a?.tagName || '').trim().slice(0, 30) })); await w.keyboard.press('Tab') }
  obs('tab order', order)
  // long address / notes
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const e = page.getByRole('region', { name: 'Sửa gia đình' }); await e.getByLabel('Địa chỉ').fill('Số 1 '.repeat(120)); await e.getByLabel('Ghi chú chung').fill('Rất dài. '.repeat(400)); await e.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(600)
  await w.setViewportSize({ width: 420, height: 860 }); await w.screenshot({ path: join(SHOTS, '21-long-text-narrow.png'), fullPage: true })
  obs('long text scrollWidth', await w.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])); await w.setViewportSize({ width: 1280, height: 860 })
  // double-click rename
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const r = page.getByRole('form', { name: 'Đổi tên gia đình' }); await r.getByLabel('Tên mới').fill('Gia đình Hai Lần'); await r.getByRole('button', { name: 'Lưu' }).dblclick(); await w.waitForTimeout(2000)
  obs('dblclick rename: files', (await readdir(join(vault, 'Gia đình'))).filter(n => /Lê Văn Cha|Hai Lần/.test(n)))
  obs('dblclick rename: alert', await w.locator('[role="alert"]').allTextContents()); obs('dblclick rename: heading', await w.locator('h3.family-title').textContent())
  obs('dblclick rename: log', (await logText()).split('\n').filter(l => /Hai Lần/.test(l)))
  // a note created outside right before the rename
  await writeFile(join(vault, 'Tài liệu', 'Gia đình Ngoài Mới.md'), 'tạo bên Obsidian\n')
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const r2 = page.getByRole('form', { name: 'Đổi tên gia đình' }); await r2.getByLabel('Tên mới').fill('Gia đình Ngoài Mới'); await r2.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(2000)
  obs('rename onto a name just created outside', { alert: await w.locator('[role="alert"]').allTextContents(), heading: await w.locator('h3.family-title').textContent(), files: (await readdir(join(vault, 'Gia đình'))).filter(n => /Ngoài|Hai Lần/.test(n)), tailieu: (await readdir(join(vault, 'Tài liệu'))) })
  // family without chi_phai
  await rail(w, 'Gia đình'); page = await openFamily(w, 'Gia đình Trơn')
  obs('no chi_phai line', await page.locator('.family-chiphai').textContent()); await w.screenshot({ path: join(SHOTS, '22-no-chiphai.png') })
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click(); const m2 = page.getByRole('form', { name: 'Đổi Chi phái' })
  await m2.getByLabel('Chi phái mới').selectOption('Chi phái 2'); await m2.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(500)
  obs('Trơn after move', await rd('Gia đình Trơn')); obs('errs', errs)
})

test('13 finding-4 stress: Chi phái rename then immediate family rename, no waits, 6 rounds, family stays open', async () => {
  const w = await start()
  for (let i = 1; i <= 6; i++) {
    const cp = await openCp(w, i === 1 ? 'Chi phái 2' : `Chi phái S${i - 1}`)
    await cp.getByRole('button', { name: 'Đổi tên' }).click(); const rf = cp.getByRole('form', { name: 'Đổi tên Chi phái' })
    await rf.getByLabel('Tên mới').fill(`Chi phái S${i}`); await rf.getByRole('button', { name: 'Lưu' }).click()
    await expect(w.locator('.chiphai-title')).toHaveText(`Chi phái S${i}`, { timeout: 60000 })
    const fam = await openFamily(w, i === 1 ? 'Gia đình Lê Văn Cha' : `Gia đình P${i - 1}`)
    await fam.getByRole('button', { name: 'Đổi tên' }).click(); const r = fam.getByRole('form', { name: 'Đổi tên gia đình' })
    await r.getByLabel('Tên mới').fill(`Gia đình P${i}`); await r.getByRole('button', { name: 'Lưu' }).click()
    await expect(w.getByRole('heading', { name: `Gia đình P${i}`, exact: true }).or(r.getByRole('alert'))).toBeVisible({ timeout: 30000 })
    obs(`stress round ${i}`, { alerts: await w.locator('[role="alert"]').allTextContents(), heading: await w.locator('h3.family-title').textContent() })
  }
  obs('errs', errs)
})

test('14 name made outside: refused after wait?', async () => {
  const w = await start(); const page = await openFamily(w)
  for (const [i, wait] of [300, 1500, 4000].entries()) {
    const nm = `Gia đình Ngoài ${i}`
    await writeFile(join(vault, 'Tài liệu', `${nm}.md`), 'tạo bên Obsidian\n')
    await w.waitForTimeout(wait)
    if (!(await page.getByRole('form', { name: 'Đổi tên gia đình' }).count())) await page.getByRole('button', { name: 'Đổi tên' }).click()
    const r = page.getByRole('form', { name: 'Đổi tên gia đình' }); await r.getByLabel('Tên mới').fill(nm); await r.getByRole('button', { name: 'Lưu' }).click(); await w.waitForTimeout(1500)
    obs(`outside note, wait ${wait}ms`, { alert: await alertText(r).catch(() => ''), renamed: await readdir(join(vault, 'Gia đình')).then(a => a.includes(`${nm}.md`)) })
  }
})
