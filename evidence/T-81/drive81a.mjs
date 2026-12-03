// Tester T-81 part A: nav, filters, timing, search, screenshots. Run from the scratch copy of commit 62606df.
import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm81')
const EV = 'F:/Church Manager App/evidence/T-81'
const ud = join(process.env.TEMP, 'cm81-ud'); await mkdir(ud, { recursive: true })
const pkg = join(T, 'Hội Thánh Ân Điển'), vault = join(pkg, 'Vault')
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: T, lastChurch: id }))
const say = (...a) => console.log(...a)
const app = await _electron.launch({ args: [join(process.env.TEMP, 'cm81src', 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
const errs = []; win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) }); win.on('pageerror', e => errs.push('pageerror: ' + e.message))
await win.waitForSelector('.tile[data-module="people"] .big')
await win.waitForTimeout(800)
const shot = n => win.screenshot({ path: `${EV}/${n}.png` })
const step = async (name, fn) => { try { await fn() } catch (e) { say('!! STEP FAIL', name, String(e.message).split('\n')[0]) } }
say('window size', JSON.stringify(await win.evaluate(() => [innerWidth, innerHeight])))
await shot('01-dashboard-desktop')
say('title', await win.title())
say('body has Vault word:', /Vault/.test(await win.locator('body').innerText()))

// ---- Done check 1: Tab to Người
await step('nav', async () => {
  const seq = []
  await win.evaluate(() => document.activeElement && document.activeElement.blur())
  for (let i = 0; i < 25; i++) {
    await win.keyboard.press('Tab')
    const d = await win.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: (e.getAttribute('aria-label') || e.innerText || e.tagName).slice(0, 30), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, box: cs.boxShadow !== 'none' ? 'shadow' : '' } })
    seq.push(d.t + ' [' + d.outline + ' ' + d.box + ']')
    if (d.t.trim() === 'Người') break
  }
  say('TAB sequence:', JSON.stringify(seq, null, 0))
  await shot('02-focus-on-Nguoi-rail')
  await win.keyboard.press('Enter')
  await win.waitForSelector('.people-table')
  await shot('03-people-page-desktop')
  say('after Enter: heading=', await win.getByRole('heading', { level: 1 }).allInnerTexts(), 'aria-current rail=', await win.getByRole('navigation', { name: 'Các mục' }).locator('[aria-current=page]').allInnerTexts())
  await win.keyboard.press('Alt+ArrowLeft')
  await win.waitForSelector('.grid', { timeout: 3000 })
  say('Alt+Left: dashboard grid visible =', await win.locator('.grid').isVisible(), 'people-table gone=', await win.locator('.people-table').count() === 0)
  await shot('04-back-by-alt-left')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.waitForSelector('.people-table')
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await win.waitForSelector('.grid', { timeout: 3000 })
  say('Quay lai: dashboard visible =', await win.locator('.grid').isVisible())
  // all rail items focusable
  const items = await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button').allInnerTexts()
  say('rail items', JSON.stringify(items))
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài chính' }).click()
  say('Tai chinh page text:', (await win.locator('main').innerText().catch(() => '')).replace(/\n/g, ' | ').slice(0, 120))
  await win.keyboard.press('Alt+ArrowLeft'); await win.waitForSelector('.grid')
})

// ---- Done check 2: filters + timing + search
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
await win.waitForSelector('.people-table')
const rows = () => win.locator('.people-table tbody tr').count()
const hdr = async () => (await win.locator('main').innerText()).split('\n').filter(l => /\d/.test(l) && /người|Có|hiển|Hiển/i.test(l)).slice(0, 2).join(' / ')
say('default view rows', await rows(), '| header', await hdr())
say('table header cells', JSON.stringify(await win.locator('.people-table thead th').allInnerTexts()))
say('active filter at start:', JSON.stringify(await win.locator('[aria-pressed=true], [aria-checked=true], .on, .active').allInnerTexts()))
await shot('05-people-trong-default')
// install input->double-rAF timer
await win.evaluate(() => {
  window.__m = []
  const h = e => { const t0 = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => { window.__m.push(performance.now() - t0) })) }
  document.addEventListener('click', h, true)
})
const FILTERS = ['Ngoài', 'Đang đến', 'Đã kết thúc', 'Tất cả', 'Trong', 'Tất cả', 'Ngoài', 'Trong', 'Tất cả', 'Đã kết thúc', 'Trong']
const results = []
for (const f of FILTERS) {
  const b = win.getByRole('button', { name: f, exact: true })
  await win.evaluate(() => { window.__m.length = 0 })
  const tw0 = Date.now()
  await b.click()
  await win.waitForTimeout(300)
  const m = await win.evaluate(() => window.__m.slice())
  results.push([f, await rows(), m.map(x => +x.toFixed(1))])
  say(`FILTER ${f}: rows=${await rows()} click->2nd-rAF ms=${JSON.stringify(m.map(x => +x.toFixed(1)))}`)
}
say('max filter ms', Math.max(...results.map(r => r[2][0] ?? 0)))
// Per filter screenshots
for (const [f, n] of [['Ngoài', '06-filter-ngoai'], ['Đang đến', '07-filter-dang-den'], ['Đã kết thúc', '08-filter-da-ket-thuc'], ['Tất cả', '09-filter-tat-ca']]) { await win.getByRole('button', { name: f, exact: true }).click(); await win.waitForTimeout(250); await shot(n); say('header after', f, ':', await hdr()) }
// search
await win.getByRole('button', { name: 'Tất cả', exact: true }).click()
const q = win.getByRole('searchbox').or(win.locator('input[type=search], input[placeholder*="Tìm"], input[aria-label*="Tìm"]')).first()
await win.evaluate(() => { window.__m.length = 0 })
await q.click()
await win.keyboard.type('nguyen van', { delay: 30 })
await win.waitForTimeout(500)
say('SEARCH "nguyen van" rows=', await rows(), '| header', await hdr())
const names = await win.locator('.people-table tbody tr td:first-child').allInnerTexts()
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
const bad = names.filter(n => !(norm(n).includes('nguyen') && norm(n).includes('van')))
say('first 6 names', JSON.stringify(names.slice(0, 6)), 'non-matching rows (name only; phone/nick may match):', bad.length, JSON.stringify(bad.slice(0, 5)))
await shot('10-search-nguyen-van')
// Independent count from the files
import { readdir } from 'node:fs/promises'
let cnt = 0; const nick = []
for (const f of await readdir(join(vault, 'Người'))) { const t = await readFile(join(vault, 'Người', f), 'utf8'); const n = (t.match(/^ho_ten: (.*)$/m) || [])[1] || ''; const x = norm(n); if (x.includes('nguyen') && x.includes('van')) cnt++ }
say('files with ho_ten containing nguyen AND van:', cnt)
// time the search typing result: one more keystroke
await win.evaluate(() => { window.__m.length = 0; document.addEventListener('input', e => { const t0 = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => window.__m.push(performance.now() - t0))) }, true) })
await win.keyboard.press('Backspace'); await win.waitForTimeout(300)
say('search backspace ms (input->2nd rAF):', JSON.stringify((await win.evaluate(() => window.__m)).map(x => +x.toFixed(1))), 'rows', await rows())
await q.fill('')
await win.waitForTimeout(300)
say('cleared search rows (Tất cả)', await rows())
// accent and caps search
for (const s of ['NGUYỄN VĂN', 'nguyễn văn', 'Nguyen', 'zzzzqq']) { await q.fill(s); await win.waitForTimeout(300); say(`search "${s}" rows`, await rows()) }
await q.fill('zzzzqq'); await win.waitForTimeout(300); await shot('11-search-no-result')
say('empty-result text:', (await win.locator('main').innerText()).split('\n').slice(-6).join(' | '))
await q.fill('')
// phone width
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(200, 200); w.setSize(420, 860) })
await win.waitForTimeout(600)
say('phone size', JSON.stringify(await win.evaluate(() => [innerWidth, innerHeight, document.documentElement.scrollWidth])))
await shot('12-people-phone-420')
await win.keyboard.press('Alt+ArrowLeft'); await win.waitForSelector('.grid'); await win.waitForTimeout(400)
await shot('13-dashboard-phone-420')
say('phone dashboard scrollWidth/innerWidth', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible').slice(0, 5).map(e => e.className + ':' + e.tagName)])))
say('console/page errors:', JSON.stringify(errs))
await app.close()
