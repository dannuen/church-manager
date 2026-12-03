// T-127 throwaway probe: real window, 1,000-person fake church in a temp folder. Fake data only.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../../scripts/fake-church'
import { parseNote } from '../../../src/core/note'

const MAIN = process.env.CM_MAIN!
const SH = join(__dirname, 'shots')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null, errs: string[] = []
const obs = (k: string, v: unknown) => console.log('OBS', k, JSON.stringify(v))
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t127-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  errs = []
})
test.afterEach(async () => { obs('errs', errs); await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

async function launch(w = 1280, h = 900): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(`${m.type()}: ${m.text()}`) })
  win.on('pageerror', e => errs.push('pageerror: ' + e.message))
  await win.setViewportSize({ width: w, height: h }).catch(() => {})
  return win
}
const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' })
const row = (win: Page, name: string) => win.locator('.chiphai-table tbody tr').filter({ has: win.getByRole('button', { name, exact: true }) })
async function openList(win: Page) { await rail(win).click(); await expect(win.getByRole('heading', { name: 'Chi phái', exact: true })).toBeVisible() }
async function openCp(win: Page, name: string) { await row(win, name).getByRole('button', { name, exact: true }).click(); await expect(win.locator('.chiphai-title')).toHaveText(name); return win.locator('.page[data-page="chiphai"]') }
const shot = (win: Page, n: string) => win.screenshot({ path: join(SH, n + '.png') })
const logText = async () => { let s = ''; for (const f of (await readdir(join(vault, '_log')).catch(() => [] as string[])).sort()) s += await readFile(join(vault, '_log', f), 'utf8'); return s }
const P = (name: string, st = 'Tín hữu', birth = '1980') => `---\nho_ten: ${name}\nngay_sinh: "${birth}"\ntrang_thai:\n  - ten: ${st}\n    tu: "2010"\n---\n`
const lineDiff = (a: string, b: string) => { const A = a.split('\n'), B = b.split('\n'); return { removed: A.filter(l => !B.includes(l)), added: B.filter(l => !A.includes(l)) } }
const strip = (s: unknown) => String(s).replace(/^\[\[|\]\]$/g, '')

// my own count from the files
async function expected() {
  const dir = join(vault, 'Gia đình'); const out: Record<string, { fams: number; people: Set<string> }> = {}
  for (const f of (await readdir(dir)).filter(x => x.endsWith('.md'))) {
    const d: any = parseNote(await readFile(join(dir, f), 'utf8')).data
    const cur = (d.thanh_vien ?? []).filter((m: any) => !m.den)
    if (!cur.length) continue
    const cp = (d.chi_phai ?? []).filter((c: any) => !c.den).map((c: any) => strip(c.ten))
    for (const c of cp.slice(-1)) { (out[c] ??= { fams: 0, people: new Set() }).fams++; for (const m of cur) out[c].people.add(strip(m.nguoi)) }
  }
  return out
}

test('1 list counts vs own count of files; page views; sort every column both ways; screenshots', async () => {
  const exp = await expected()
  const win = await launch(); await openList(win)
  obs('list rows', await win.locator('.chiphai-table tbody tr').allInnerTexts())
  obs('list headers', await win.locator('.chiphai-table thead th').allInnerTexts())
  const mism: unknown[] = []
  for (let i = 1; i <= 8; i++) {
    const n = `Chi phái ${i}`, r = row(win, n)
    const f = await r.locator('td.count-families').innerText(), p = await r.locator('td.count-people').innerText(), l = await r.locator('td.leader').innerText()
    obs(n, { ui: [l, f, p], mine: [exp[n]?.fams, exp[n]?.people.size] })
    if (String(exp[n]?.fams) !== f || String(exp[n]?.people.size) !== p) mism.push(n)
  }
  obs('count mismatches', mism)
  await shot(win, '01-list-desktop')
  await win.setViewportSize({ width: 480, height: 900 }); await shot(win, '01-list-narrow')
  obs('list narrow scroll', await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth]))
  await win.setViewportSize({ width: 1280, height: 900 })
  const page = await openCp(win, 'Chi phái 1')
  await shot(win, '02-cp1-by-family')
  obs('cp1 by-family li', [await page.locator('li.chiphai-family').count(), exp['Chi phái 1'].fams])
  obs('cp1 first family li', (await page.locator('li.chiphai-family').first().innerText()))
  await page.getByRole('button', { name: 'Theo người' }).click()
  const table = page.locator('.chiphai-people')
  obs('cp1 people rows', [await table.locator('tbody tr').count(), exp['Chi phái 1'].people.size])
  await shot(win, '03-cp1-by-person')
  const cols = ['Họ tên', 'Tuổi', 'Sinh nhật', 'Lớp', 'Trạng thái']
  for (let c = 0; c < cols.length; c++) {
    const vals = async () => table.locator('tbody tr').evaluateAll((trs, i) => trs.map(t => (t.querySelectorAll('td')[i as number] as HTMLElement).innerText.trim()), c)
    const btn = table.getByRole('button', { name: cols[c], exact: true })
    await btn.click(); const a = await vals(); const as1 = await table.locator('th').nth(c).getAttribute('aria-sort')
    await btn.click(); const d = await vals(); const as2 = await table.locator('th').nth(c).getAttribute('aria-sort')
    await shot(win, `04-sort-${c}-${cols[c].replace(/\W/g, '_')}-desc`)
    const sameSet = JSON.stringify([...a].sort()) === JSON.stringify([...d].sort())
    obs(`sort ${cols[c]}`, { asc: a.slice(0, 5), desc: d.slice(0, 5), ariaSort: [as1, as2], ascTail: a.slice(-3), descTail: d.slice(-3), sameSet, n: a.length })
  }
  const hn = async () => table.locator('tbody tr td:first-child').allInnerTexts()
  await table.getByRole('button', { name: 'Họ tên', exact: true }).click()
  const cur = await hn(); const asc = [...cur].sort((x, y) => x.localeCompare(y, 'vi')); const desc = [...asc].reverse()
  obs('Họ tên order is asc or desc by vi', [JSON.stringify(cur) === JSON.stringify(asc), JSON.stringify(cur) === JSON.stringify(desc)])
  const ages = async () => (await table.locator('tbody tr').evaluateAll(trs => trs.map(t => (t.querySelectorAll('td')[1] as HTMLElement).innerText.trim())))
  await table.getByRole('button', { name: 'Tuổi', exact: true }).click(); const a1 = await ages()
  const nums = a1.filter(x => /^\d+$/.test(x)).map(Number)
  obs('Tuổi order', { head: a1.slice(0, 4), tail: a1.slice(-4), numericMonotone: nums.every((v, i) => i === 0 || nums[i - 1] <= v) || nums.every((v, i) => i === 0 || nums[i - 1] >= v) })
})

test('2 Đổi Trưởng: person+date, old under Các Trưởng trước; same person again; earlier date; restart; picker with broken note', async () => {
  await writeFile(join(vault, 'Người', 'Hỏng Thử.md'), '---\nho_ten: "Hỏng Thử\n---\n')
  await writeFile(join(vault, 'Người', 'Mới Ắ Thử.md'), P('Mới Ắ Thử'))
  const f = join(vault, 'Chi phái', 'Chi phái 2.md'), t0 = await readFile(f, 'utf8'); obs('cp2 file before', t0)
  const win = await launch(); await openList(win); const page = await openCp(win, 'Chi phái 2')
  obs('leader line', await page.locator('.chiphai-leader').innerText())
  const open = async () => { await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click(); return page.getByRole('form', { name: 'Đổi Trưởng Chi phái' }) }
  let form = await open(); await shot(win, '05-leader-form')
  const alertT = async () => (await form.getByRole('alert').allTextContents()).join(' | ')
  const opts = await win.locator('#chiphai-people option').evaluateAll(os => os.map(o => (o as HTMLOptionElement).value))
  obs('picker options', { n: opts.length, hasBroken: opts.includes('Hỏng Thử'), hasMoi: opts.includes('Mới Ắ Thử') })
  await form.getByLabel('Trưởng mới').fill('Hỏng Thử'); await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(400)
  obs('pick broken-note person', { alert: await alertT(), same: (await readFile(f, 'utf8')) === t0 })
  await shot(win, '06-leader-broken-person-refused')
  const cur = parseNote(t0).data as any; obs('current start', String(cur.truong?.slice(-1)[0]?.tu ?? ''))
  await form.getByLabel('Trưởng mới').fill('Mới Ắ Thử'); await form.getByLabel('Từ ngày').fill('1990')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(400)
  obs('date earlier than start', { alert: await alertT(), same: (await readFile(f, 'utf8')) === t0 })
  await shot(win, '07-leader-date-earlier-refused')
  const curName = strip(cur.truong.slice(-1)[0].nguoi)
  await form.getByLabel('Trưởng mới').fill(curName); await form.getByLabel('Từ ngày').fill('2026-12')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(500)
  obs('same person as current Trưởng', { alert: await alertT().catch(() => ''), same: (await readFile(f, 'utf8')) === t0, log: (await logText()).split('\n').filter(l => /Trưởng/.test(l)) })
  await shot(win, '08-leader-same-person')
  if (!(await form.count())) form = await open()
  await form.getByLabel('Trưởng mới').fill('Mới Ắ Thử'); await form.getByLabel('Từ ngày').fill('2026-12-01')
  await form.getByRole('button', { name: 'Lưu' }).dblclick(); await win.waitForTimeout(800)
  const t1 = await readFile(f, 'utf8'); obs('file after change', t1); obs('diff', lineDiff(t0, t1))
  obs('leader line after', await page.locator('.chiphai-leader').innerText())
  obs('past region', await page.getByRole('region', { name: 'Các Trưởng trước' }).innerText())
  obs('log Trưởng lines', (await logText()).split('\n').filter(l => /Trưởng/.test(l)))
  await shot(win, '09-leader-changed')
  form = await open(); await form.getByLabel('Trưởng mới').fill(curName); await form.getByLabel('Từ ngày').fill('2026-11')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(400)
  obs('date earlier than the new start', { alert: await alertT().catch(() => ''), unchanged: (await readFile(f, 'utf8')) === t1 })
  await form.getByLabel('Trưởng mới').fill(curName); await form.getByLabel('Từ ngày').fill('2026-12-02')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(500)
  obs('back to old person, later date', await readFile(f, 'utf8'))
  obs('past region 2', await page.getByRole('region', { name: 'Các Trưởng trước' }).innerText())
  await app!.close(); const w2 = await launch(); await openList(w2)
  obs('after restart list row', await row(w2, 'Chi phái 2').innerText())
  const p2 = await openCp(w2, 'Chi phái 2'); obs('after restart past', await p2.getByRole('region', { name: 'Các Trưởng trước' }).innerText())
})

test('3 T-130 hand-written single link truong, with a comment', async () => {
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha')); await writeFile(join(vault, 'Người', 'Lê Văn Mới.md'), P('Lê Văn Mới'))
  const f = join(vault, 'Chi phái', 'Chi phái Tay.md')
  await writeFile(f, '---\nten: Chi phái Tay\ntruong: "[[Lê Văn Cha]]"   # viết tay\nmau: xanh\n---\nGhi chú tay.\n')
  const t0 = await readFile(f, 'utf8')
  const win = await launch(); await openList(win); obs('row', await row(win, 'Chi phái Tay').innerText())
  const page = await openCp(win, 'Chi phái Tay'); obs('leader', await page.locator('.chiphai-leader').innerText()); await shot(win, '10-hand-written-leader')
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await form.getByLabel('Trưởng mới').fill('Lê Văn Mới'); await form.getByLabel('Từ ngày').fill('2026-11')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(600)
  const t1 = await readFile(f, 'utf8'); obs('after', t1); obs('diff', lineDiff(t0, t1))
  obs('leader', await page.locator('.chiphai-leader').innerText()); obs('past', await page.getByRole('region', { name: 'Các Trưởng trước' }).innerText())
  await shot(win, '11-hand-written-after')
})

test('4 Thêm Chi phái, link-only + Tạo ghi chú on the 1,000 church, long and odd names', async () => {
  const fam = (await readdir(join(vault, 'Gia đình')))[0]
  const win = await launch(); await openList(win)
  const nRows0 = await win.locator('.chiphai-table tbody tr').count()
  const log0 = await logText(), files0 = (await readdir(join(vault, 'Chi phái'))).length
  await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  const form = win.getByRole('form', { name: 'Thêm Chi phái' }); await shot(win, '12-add-form')
  const al = async () => (await form.getByRole('alert').allTextContents()).join(' | ')
  for (const bad of ['', '   ', 'Chi phái 1', 'chi phái 1', '.', 'A/B', 'A\\B', 'CON', 'a'.repeat(300)]) {
    await form.getByLabel('Tên Chi phái').fill(bad); await form.getByRole('button', { name: 'Lưu' }).click({ timeout: 2000 }).catch(() => obs('Lưu not clickable for', bad.slice(0, 10))); await win.waitForTimeout(250)
    obs(`add "${bad.slice(0, 20)}"(${bad.length})`, { alert: await al().catch(() => 'n/a'), files: (await readdir(join(vault, 'Chi phái'))).length, formOpen: await form.count() })
    if (!(await form.count())) { await win.getByRole('button', { name: 'Thêm Chi phái' }).click() }
  }
  obs('after refusals', { files0, files: (await readdir(join(vault, 'Chi phái'))).length, logSame: (await logText()) === log0 })
  await shot(win, '13-add-refused')
  if (!(await win.getByRole('form', { name: 'Thêm Chi phái' }).count())) await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  await form.getByLabel('Tên Chi phái').fill('Chi phái Ắ Đường Lê Lợi')
  await form.getByRole('button', { name: 'Lưu' }).dblclick().catch(() => {}); await win.waitForTimeout(700)
  obs('after dblclick add', { files: (await readdir(join(vault, 'Chi phái'))).filter(x => /Ắ/.test(x)), rows: await win.locator('.chiphai-table tbody tr').count(), nRows0, log: (await logText()).split('\n').filter(l => /Thêm Chi phái/.test(l)) })
  await shot(win, '14-add-done')
  const ft = await readFile(join(vault, 'Gia đình', fam), 'utf8')
  await writeFile(join(vault, 'Gia đình', fam), ft.replace(/\[\[Chi phái \d\]\]/, '[[Chi phái Chỉ Link]]')); await win.waitForTimeout(3500)
  obs('list has link-only row', await row(win, 'Chi phái Chỉ Link').innerText().catch(() => 'MISSING'))
  await shot(win, '15-link-only-row')
  const page = await openCp(win, 'Chi phái Chỉ Link'); obs('page text', await page.innerText()); await shot(win, '16-link-only-page')
  await page.getByRole('button', { name: 'Tạo ghi chú' }).dblclick(); await win.waitForTimeout(700)
  obs('note made', await readFile(join(vault, 'Chi phái', 'Chi phái Chỉ Link.md'), 'utf8').catch(() => 'NONE'))
  obs('buttons now', await page.getByRole('button').allInnerTexts()); obs('log', (await logText()).split('\n').filter(l => /Chỉ Link/.test(l)))
  await shot(win, '17-link-only-after-note')
})

test('5 rename Chi phái 3 on the 1,000 church: every family file, past entries, log; taken names', async () => {
  const win = await launch(); await openList(win)
  const dir = join(vault, 'Gia đình'); const before: Record<string, string> = {}
  for (const f of await readdir(dir)) before[f] = await readFile(join(dir, f), 'utf8')
  const linking = Object.keys(before).filter(f => before[f].includes('[[Chi phái 3]]'))
  obs('families linking [[Chi phái 3]] (current or past)', linking.length)
  obs('with a past (den) Chi phái entry', Object.keys(before).filter(f => /\[\[Chi phái 3\]\]"\n\s+tu: "?\d+"?\n\s+den:/.test(before[f])).length)
  const cpFile = join(vault, 'Chi phái', 'Chi phái 3.md'); const cp0 = await readFile(cpFile, 'utf8')
  const page = await openCp(win, 'Chi phái 3')
  await page.getByRole('button', { name: 'Đổi tên' }).click(); const ren = page.getByRole('form', { name: 'Đổi tên Chi phái' }); await shot(win, '18-rename-form')
  const log0 = await logText()
  for (const t of ['Chi phái 4', '  ', 'Chi phái 3']) { await ren.getByLabel('Tên mới').fill(t); await ren.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(300); obs(`rename to "${t}"`, { alert: (await ren.getByRole('alert').allTextContents()).join('|'), cpSame: (await readFile(cpFile, 'utf8')) === cp0, logNew: (await logText()).slice(log0.length) }) }
  const t = Date.now()
  obs('form still open after same name', await ren.count())
  if (!(await ren.count())) await page.getByRole('button', { name: 'Đổi tên' }).click()
  await ren.getByLabel('Tên mới').fill('Chi phái Đông Ắ'); await ren.getByRole('button', { name: 'Lưu' }).dblclick()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Đông Ắ', { timeout: 60000 }); obs('rename ms', Date.now() - t)
  await win.waitForTimeout(1500)
  let stillOld = 0, newCount = 0; const otherChanged: string[] = []
  for (const f of await readdir(dir)) {
    const a = await readFile(join(dir, f), 'utf8'); if (a.includes('[[Chi phái 3]]')) stillOld++
    if (a.includes('[[Chi phái Đông Ắ]]')) newCount++
    if (before[f] !== a) { const d = lineDiff(before[f], a); if (!linking.includes(f) || d.removed.some(l => !l.includes('Chi phái 3')) || d.added.some(l => !l.includes('Chi phái Đông Ắ'))) otherChanged.push(f) }
  }
  obs('family files still linking old', stillOld); obs('family files linking new vs before', [newCount, linking.length]); obs('files changed beyond the link line', otherChanged.slice(0, 5))
  obs('old note exists', await readFile(cpFile, 'utf8').then(() => true).catch(() => false)); obs('new note', await readFile(join(vault, 'Chi phái', 'Chi phái Đông Ắ.md'), 'utf8'))
  const lg = (await logText()).slice(log0.length).split('\n'); obs('log lines count', lg.length); obs('log head', lg.slice(0, 5)); obs('log tail', lg.slice(-3))
  await shot(win, '19-rename-done')
  const sample = linking[0].replace(/\.md$/, ''); await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(sample); await win.locator('.families-table').getByRole('button', { name: sample, exact: true }).first().click()
  obs('family page chi phái', await win.locator('.family-chiphai').innerText()); await shot(win, '20-family-after-rename')
})

test('6 broken Chi phái note; rename with a broken-YAML family that links it', async () => {
  await writeFile(join(vault, 'Chi phái', 'Chi phái Hỏng.md'), '---\nten: "Chi phái Hỏng\ntruong: []\n---\nBody\n')
  const win = await launch(); await openList(win); obs('broken row', await row(win, 'Chi phái Hỏng').innerText())
  const page = await openCp(win, 'Chi phái Hỏng'); obs('buttons', await page.getByRole('button').allInnerTexts()); obs('alerts', await page.getByRole('alert').allInnerTexts()); await shot(win, '21-broken-chiphai')
  await writeFile(join(vault, 'Chi phái', 'Chi phái Hỏng.md'), '---\nten: Chi phái Hỏng\ntruong: []\n---\nSửa tay.\n'); await win.waitForTimeout(3500)
  obs('after hand fix, buttons', await page.getByRole('button').allInnerTexts()); obs('body', await page.locator('.chiphai-body').innerText().catch(() => 'n/a')); await shot(win, '22-broken-fixed')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Hỏng Lạ.md'), '---\nten: "Gia đình Hỏng Lạ\nchi_phai:\n  - ten: "[[Chi phái 5]]"\n---\n')
  await win.waitForTimeout(2500)
  const cpFile = join(vault, 'Chi phái', 'Chi phái 5.md'); const cp0 = await readFile(cpFile, 'utf8'); const log0 = await logText()
  await rail(win).click(); const p5 = await openCp(win, 'Chi phái 5')
  await p5.getByRole('button', { name: 'Đổi tên' }).click(); const ren = p5.getByRole('form', { name: 'Đổi tên Chi phái' })
  await ren.getByLabel('Tên mới').fill('Chi phái Năm Mới'); await ren.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(6000)
  obs('rename with broken linking note: title', await win.locator('.chiphai-title').innerText().catch(() => 'n/a'))
  obs('alerts', await win.getByRole('alert').allInnerTexts()); obs('cp5 same', (await readFile(cpFile, 'utf8').catch(() => 'GONE')) === cp0)
  obs('new log lines', (await logText()).slice(log0.length).split('\n').slice(0, 8)); obs('Chi phái folder has Năm Mới', (await readdir(join(vault, 'Chi phái'))).filter(f => /Năm/.test(f)))
  obs('broken family file untouched', await readFile(join(vault, 'Gia đình', 'Gia đình Hỏng Lạ.md'), 'utf8'))
  await shot(win, '23-rename-with-broken-linker')
})

test('7 Obsidian-style edit while page open; open Sửa form then external edit then Lưu', async () => {
  const f = join(vault, 'Chi phái', 'Chi phái 4.md'); const t0 = await readFile(f, 'utf8'); obs('cp4', t0)
  const win = await launch(); await openList(win); const page = await openCp(win, 'Chi phái 4'); const lead0 = await page.locator('.chiphai-leader').innerText()
  await writeFile(join(vault, 'Người', 'Ngoài Ắ.md'), P('Ngoài Ắ'))
  await writeFile(f, t0 + '\nDòng thêm từ Obsidian.\n')
  const t = Date.now(); await expect(page.locator('.chiphai-body')).toContainText('Dòng thêm từ Obsidian', { timeout: 15000 }); obs('body update ms', Date.now() - t)
  const t1 = await readFile(f, 'utf8'); await writeFile(f, t1.replace(/\[\[[^\]]+\]\]/, '[[Ngoài Ắ]]'))
  const t2 = Date.now(); await expect(page.locator('.chiphai-leader')).toContainText('Ngoài Ắ', { timeout: 15000 }).catch(() => obs('leader did not update in 15 s', lead0)); obs('leader update ms', Date.now() - t2)
  await shot(win, '24-obsidian-edit-live')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click(); await page.getByLabel('Ghi chú chung').fill('Từ ứng dụng')
  const t3 = await readFile(f, 'utf8'); await writeFile(f, t3 + 'THÊM NGOÀI 2\n'); await win.waitForTimeout(3500)
  obs('textarea value after outside edit', await page.getByLabel('Ghi chú chung').inputValue().catch(() => 'n/a'))
  await page.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(800)
  obs('alerts', await page.getByRole('alert').allInnerTexts()); const t4 = await readFile(f, 'utf8'); obs('file keeps outside edit', t4.includes('THÊM NGOÀI 2')); obs('file has app text', t4.includes('Từ ứng dụng')); await shot(win, '25-obsidian-conflict')
  await rm(f); await win.waitForTimeout(3500); obs('after delete outside', { title: await win.locator('.chiphai-title').innerText().catch(() => 'n/a'), buttons: await page.getByRole('button').allInnerTexts().catch(() => []), text: (await page.innerText().catch(() => '')).slice(0, 300) }); await shot(win, '26-note-deleted-outside')
})

test('8 Tab order and visible focus: list and page', async () => {
  const win = await launch(); await openList(win)
  const desc = () => win.evaluate(() => { const e = document.activeElement as HTMLElement; if (!e) return null; const s = getComputedStyle(e); return { tag: e.tagName, text: (e.getAttribute('aria-label') || e.innerText || e.id || '').slice(0, 40), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor, shadow: s.boxShadow === 'none' ? '' : s.boxShadow.slice(0, 40) } })
  await win.locator('body').click({ position: { x: 5, y: 5 } }); const seq: unknown[] = []
  for (let i = 0; i < 28; i++) { await win.keyboard.press('Tab'); seq.push(await desc()) }
  obs('list tab sequence', seq); await shot(win, '27-list-focus')
  const page = await openCp(win, 'Chi phái 1'); await page.getByRole('button', { name: 'Theo người' }).click()
  await win.locator('body').click({ position: { x: 5, y: 5 } }); const seq2: unknown[] = []
  for (let i = 0; i < 30; i++) { await win.keyboard.press('Tab'); seq2.push(await desc()) }
  obs('page tab sequence', seq2); await shot(win, '28-page-focus')
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).focus(); await win.keyboard.press('Enter'); obs('after Enter on button focus', await desc())
  await win.keyboard.press('Escape'); await win.waitForTimeout(200); obs('form open after Escape', await page.getByRole('form', { name: 'Đổi Trưởng Chi phái' }).count()); obs('focus after Escape', await desc())
  await page.getByRole('button', { name: 'Tuổi', exact: true }).focus(); await win.keyboard.press('Enter'); obs('aria-sort Tuổi after Enter', await page.locator('.chiphai-people th').nth(1).getAttribute('aria-sort'))
  await win.keyboard.press('Space'); obs('aria-sort Tuổi after Space', await page.locator('.chiphai-people th').nth(1).getAttribute('aria-sort'))
})

test('9 Lớp and Tuổi sort with blanks, both ways', async () => {
  const win = await launch(); await openList(win); const page = await openCp(win, 'Chi phái 1'); await page.getByRole('button', { name: 'Theo người' }).click()
  const table = page.locator('.chiphai-people')
  const pairs = async () => table.locator('tbody tr').evaluateAll(trs => trs.map(t => { const c = t.querySelectorAll('td'); return (c[1] as HTMLElement).innerText.trim() + '|' + (c[3] as HTMLElement).innerText.trim() }))
  const squash = (a: string[]) => a.filter((x, i) => i === 0 || x !== a[i - 1])
  await table.getByRole('button', { name: 'Lớp', exact: true }).click(); obs('Lớp 1st click', { aria: await table.locator('th').nth(3).getAttribute('aria-sort'), seq: squash((await pairs()).map(x => x.split('|')[1])) })
  await table.getByRole('button', { name: 'Lớp', exact: true }).click(); obs('Lớp 2nd click', { aria: await table.locator('th').nth(3).getAttribute('aria-sort'), seq: squash((await pairs()).map(x => x.split('|')[1])) })
  await table.getByRole('button', { name: 'Tuổi', exact: true }).click(); const a = await pairs(); obs('Tuổi asc: blank-age count and position', { firstBlank: a.findIndex(x => x.startsWith('|')), n: a.length, blanks: a.filter(x => x.startsWith('|')).length })
  await table.getByRole('button', { name: 'Tuổi', exact: true }).click(); const d = await pairs(); obs('Tuổi desc: blank-age position', { firstBlank: d.findIndex(x => x.startsWith('|')), blanks: d.filter(x => x.startsWith('|')).length })
  await shot(win, '29-lop-sort')
})

test('10 refused rename: case-only change, and a name taken just now by a file made outside', async () => {
  const win = await launch(); await openList(win)
  const f6 = join(vault, 'Chi phái', 'Chi phái 6.md'); const t0 = await readFile(f6, 'utf8'); const log0 = await logText()
  let page = await openCp(win, 'Chi phái 6')
  await page.getByRole('button', { name: 'Đổi tên' }).click(); let ren = page.getByRole('form', { name: 'Đổi tên Chi phái' })
  await ren.getByLabel('Tên mới').fill('CHI PHÁI 6'); await ren.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1500)
  obs('case-only rename', { title: await win.locator('.chiphai-title').innerText().catch(() => 'n/a'), alerts: await win.getByRole('alert').allInnerTexts(), files: (await readdir(join(vault, 'Chi phái'))).filter(x => /6/.test(x)), ten: /ten: (.*)/.exec(await readFile(join(vault, 'Chi phái', (await readdir(join(vault, 'Chi phái'))).find(x => /6/.test(x))!), 'utf8'))?.[1], newLog: (await logText()).slice(log0.length) })
  await shot(win, '30-case-only-rename')
  // race: a file made outside right before Lưu
  await rail(win).click().catch(() => {}); await openList(win)
  const nm = (await readdir(join(vault, 'Chi phái'))).find(x => /6/.test(x))!.replace(/\.md$/, ''); page = await openCp(win, nm)
  const fcur = join(vault, 'Chi phái', nm + '.md'), c0 = await readFile(fcur, 'utf8'), l1 = await logText()
  await page.getByRole('button', { name: 'Đổi tên' }).click(); ren = page.getByRole('form', { name: 'Đổi tên Chi phái' })
  await ren.getByLabel('Tên mới').fill('Chi phái Va Chạm')
  await writeFile(join(vault, 'Chi phái', 'Chi phái Va Chạm.md'), '---\nten: Chi phái Va Chạm\ntruong: []\n---\nTừ ngoài.\n')
  await ren.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1500)
  obs('race rename', { alerts: await win.getByRole('alert').allInnerTexts(), curSame: (await readFile(fcur, 'utf8').catch(() => 'GONE')) === c0, outsideKept: (await readFile(join(vault, 'Chi phái', 'Chi phái Va Chạm.md'), 'utf8')).includes('Từ ngoài'), newLog: (await logText()).slice(l1.length) })
  await shot(win, '31-race-rename')
})

test('11 Obsidian edit of the current Trưởng while the page is open; edit right before Lưu', async () => {
  const f = join(vault, 'Chi phái', 'Chi phái 4.md'); const t0 = await readFile(f, 'utf8')
  await writeFile(join(vault, 'Người', 'Ngoài Ắ.md'), P('Ngoài Ắ'))
  const win = await launch(); await openList(win); const page = await openCp(win, 'Chi phái 4')
  const idx = t0.lastIndexOf('[['); await writeFile(f, t0.slice(0, idx) + '[[Ngoài Ắ]]' + t0.slice(idx).replace(/^\[\[[^\]]+\]\]/, ''))
  const t = Date.now(); await expect(page.locator('.chiphai-leader')).toContainText('Ngoài Ắ', { timeout: 15000 }); obs('leader update ms', Date.now() - t)
  obs('list row too', await (async () => { await win.getByRole('button', { name: 'Xem tất cả Chi phái' }).click(); return row(win, 'Chi phái 4').innerText() })())
  await shot(win, '32-obsidian-leader-live')
  const p2 = await openCp(win, 'Chi phái 4')
  await p2.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click(); const form = p2.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await form.getByLabel('Trưởng mới').fill('Mới Ắ'); await writeFile(join(vault, 'Người', 'Mới Ắ.md'), P('Mới Ắ')); await win.waitForTimeout(3000)
  await form.getByLabel('Trưởng mới').fill('Mới Ắ'); await form.getByLabel('Từ ngày').fill('2026-12')
  const cur = await readFile(f, 'utf8'); await writeFile(f, cur + 'SỬA NGAY TRƯỚC KHI LƯU\n')
  await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1000)
  const after = await readFile(f, 'utf8')
  obs('edit right before Lưu', { alerts: await win.getByRole('alert').allInnerTexts(), outsideKept: after.includes('SỬA NGAY'), changedLeader: after.includes('[[Mới Ắ]]') })
  await shot(win, '33-stale-leader-save')
})
