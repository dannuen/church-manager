// Tester T-102: checks 1 and 2 on the real window, 1,000 people, HEAD c2c39a0
import { setup, launch, rail, EV, sh, PEOPLE } from './lib.mjs'
import { readdir } from 'node:fs/promises'
const say = console.log
await setup()
const { app, win, errs } = await launch()
const shot = n => win.screenshot({ path: `${EV}/${n}.png` })
const step = async (name, fn) => { try { await fn() } catch (e) { say('!! STEP FAIL', name, String(e.message).split('\n')[0]) } }
say('window', JSON.stringify(await win.evaluate(() => [innerWidth, innerHeight])), 'title', await win.title())
say('Vault word on dashboard:', /Vault/.test(await win.locator('body').innerText()))
await shot('01-dashboard-desktop')
// ---- check 1
await step('nav', async () => {
  const seq = []
  await win.evaluate(() => document.activeElement && document.activeElement.blur())
  for (let i = 0; i < 40; i++) {
    await win.keyboard.press('Tab')
    const d = await win.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 24), inRail: !!e.closest('nav'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow !== 'none' } })
    seq.push(`${d.t} rail=${d.inRail} [${d.outline}${d.shadow ? ' +shadow' : ''}]`)
    if (d.inRail) await shot(`02-focus-rail-${seq.length}`)
    if (seq.filter(s => s.includes('rail=true')).length >= 6) break
  }
  say('TAB sequence:'); seq.forEach(s => say('  ', s))
  await win.evaluate(() => document.activeElement && document.activeElement.blur())
  for (let i = 0; i < 12; i++) {
    await win.keyboard.press('Tab')
    const t = await win.evaluate(() => document.activeElement.innerText?.trim())
    if (t === 'Người') break
  }
  await win.keyboard.press('Enter')
  await win.waitForSelector('.people-table')
  say('after Enter on Người: h1=', JSON.stringify(await win.getByRole('heading', { level: 1 }).allInnerTexts()), 'aria-current=', JSON.stringify(await rail(win).locator('[aria-current=page]').allInnerTexts()))
  await shot('03-people-page-desktop')
  await win.keyboard.press('Alt+ArrowLeft'); await win.waitForSelector('.grid', { timeout: 3000 })
  say('Alt+Left: grid visible', await win.locator('.grid').isVisible(), 'table gone', await win.locator('.people-table').count() === 0)
  await shot('04-back-by-alt-left')
  await rail(win).getByRole('button', { name: 'Người' }).click(); await win.waitForSelector('.people-table')
  await win.getByRole('button', { name: 'Quay lại' }).click(); await win.waitForSelector('.grid', { timeout: 3000 })
  say('Quay lai: grid visible', await win.locator('.grid').isVisible())
  say('rail items', JSON.stringify(await rail(win).getByRole('button').allInnerTexts()))
  for (const n of await rail(win).getByRole('button').allInnerTexts()) {
    await rail(win).getByRole('button', { name: n, exact: true }).click(); await win.waitForTimeout(250)
    say(`  rail "${n}" ->`, (await win.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 70))
  }
  await rail(win).getByRole('button', { name: 'Trang chủ' }).click(); await win.waitForSelector('.grid')
})
// ---- check 2
await rail(win).getByRole('button', { name: 'Người' }).click(); await win.waitForSelector('.people-table')
const rows = () => win.locator('.people-table tbody tr').count()
say('default rows', await rows(), '| pressed:', JSON.stringify(await win.locator('.people-filters [aria-pressed=true]').allInnerTexts()))
say('headers', JSON.stringify(await win.locator('.people-table thead th').allInnerTexts()))
await shot('05-people-trong-default')
await win.evaluate(() => { window.__m = []; document.addEventListener('click', e => { const t0 = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => window.__m.push(performance.now() - t0))) }, true) })
for (const f of ['Ngoài', 'Đang đến', 'Đã kết thúc', 'Tất cả', 'Trong', 'Tất cả', 'Ngoài', 'Trong', 'Tất cả', 'Đã kết thúc', 'Trong', 'Đang đến']) {
  await win.evaluate(() => { window.__m.length = 0 })
  await win.locator('.people-filters').getByRole('button', { name: f, exact: true }).click(); await win.waitForTimeout(300)
  const m = await win.evaluate(() => window.__m.slice())
  say(`filter ${f}: rows=${await rows()} click-to-paint ms=${m.map(x => x.toFixed(1)).join(',')}`)
  if (['Ngoài', 'Đang đến', 'Đã kết thúc', 'Tất cả'].includes(f)) await shot(`06-filter-${f.replace(/\s/g, '_')}`)
}
await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click(); await win.waitForTimeout(200)
const sb = win.getByRole('searchbox', { name: 'Tìm người' })
await win.evaluate(() => { window.__m.length = 0; document.addEventListener('input', e => { const t0 = e.timeStamp; requestAnimationFrame(() => requestAnimationFrame(() => window.__m.push(performance.now() - t0))) }, true) })
await sb.fill('nguyen van'); await win.waitForTimeout(300)
say('search "nguyen van": rows', await rows(), 'input-to-paint ms', JSON.stringify((await win.evaluate(() => window.__m)).map(x => +x.toFixed(1))))
say('first names', JSON.stringify((await win.locator('.people-table tbody tr td:first-child').allInnerTexts()).slice(0, 12)))
await shot('07-search-nguyen-van')
const files = await readdir(PEOPLE); const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
let n = 0; for (const f of files) { const s = strip(f.replace(/\.md$/, '')); if (s.includes('nguyen') && s.includes('van')) n++ }
say('independent count of files with nguyen+van in name:', n)
await sb.fill('zzzz'); await win.waitForTimeout(200); say('zzzz rows', await rows(), '|', (await win.locator('main').innerText()).split('\n').find(l => /Không tìm thấy/.test(l)))
await sb.fill('')
say('errs', JSON.stringify(errs))
await app.close()
say('git status after:', JSON.stringify(sh('git status --short')))
