// T-168 throwaway: QUICKSTART Plan 5 deacon mark steps 1-4. args: project, root(temp)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const [proj, root] = process.argv.slice(2)
const { _electron } = createRequire(join(proj, 'package.json'))('@playwright/test')
const hub = join(root, 'Hub'), ud = join(root, 'userData')
const c = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0]
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: c.id }))
const V = join(c.dir, 'Vault'), shots = join(proj, 'evidence/T-168/shots'), nfc = s => s.normalize('NFC')
const names = f => [...readFileSync(join(V, 'Ban Chấp sự', f), 'utf8').matchAll(/\[\[(.+?)\]\]/g)].map(m => nfc(m[1]))
const cur = names('Nhiệm kỳ 2025-2027.md')
const former = [...new Set([...names('Nhiệm kỳ 2021-2023.md'), ...names('Nhiệm kỳ 2023-2025.md')])].filter(n => !cur.includes(n))
const app = await _electron.launch({ args: [join(proj, 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow(); const errs = []
win.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); win.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
win.on('request', r => /^https?:/.test(r.url()) && errs.push('NET ' + r.url()))
const size = (w, h) => app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(w, h) }, [w, h])
await size(1600, 1000); await win.locator('.grid').waitFor()
const wait = (ms = 900) => win.waitForTimeout(ms)
const rail = async n => { await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click(); await wait() }
const shot = n => win.screenshot({ path: join(shots, n + '.png') })
const page = win.locator('.page'), top = () => page.evaluate(e => Math.round(e.scrollTop))
const filt = () => win.locator('.people-filters button[aria-pressed="true"]').allInnerTexts()
const rows = () => win.locator('.people-table tbody tr').count()
const all = async () => { await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click(); await wait() }
const state = async () => `scrollTop=${await top()} filter=${JSON.stringify(await filt())} rows=${await rows()}`
const style = l => l.evaluate(e => { const s = getComputedStyle(e); return `${s.color} ${s.textDecorationLine}` })
const where = n => win.evaluate(n => { const e = [...document.querySelectorAll('.people-table tbody button')].find(x => x.textContent.trim() === n); return e ? Math.round(e.getBoundingClientRect().top) : null }, n)
// current deacon already on screen after wheel scrolling
const onScreen = () => win.evaluate(() => [...document.querySelectorAll('.people-table .person-name.deacon')].find(x => { const r = x.getBoundingClientRect(); return r.top > 250 && r.bottom < innerHeight - 20 })?.textContent.trim())
async function scrollToDeacon(minWheel) {
  await win.mouse.move(800, 600); await win.mouse.wheel(0, minWheel); await wait(400)
  for (let i = 0; i < 200; i++) { const n = await onScreen(); if (n) { await win.mouse.move(5, 500); await wait(); return n } await win.mouse.move(800, 600); await win.mouse.wheel(0, 500); await wait(150) }
}
const scan = () => win.evaluate(cur => {
  const els = [...document.querySelectorAll('.person-name')], is = e => cur.includes(e.textContent.trim().normalize('NFC'))
  return { marked: els.filter(e => e.classList.contains('deacon')).length, wrong: els.filter(e => e.classList.contains('deacon') && !is(e)).length, missed: els.filter(e => is(e) && !e.classList.contains('deacon')).length, titles: [...new Set(els.filter(e => e.classList.contains('deacon')).map(e => e.title))] }
}, cur)

const trip = async t => {
  const n = await scrollToDeacon(3000), y = await top(), a = await where(n)
  console.log(' before', await state(), `"${n}" y=${a}`); await shot(`05-${t}-a-before`)
  await win.locator('.people-table').getByRole('button', { name: n, exact: true }).click(); await wait(1200)
  await win.getByRole('button', { name: 'Quay lại' }).first().click(); await wait(1500)
  console.log(' back', await state(), `(was ${y}) "${n}" y=${await where(n)} (was ${a})`); await shot(`05-${t}-b-back`)
}
for (const [w, h] of [[1600, 1000], [1280, 720]]) {
  await size(w, h)
  console.log(`== ${w}: from another page, rail Người`); await rail('Gia đình'); await rail('Người'); console.log(' arrived', await state()); await page.evaluate(e => e.scrollTo(0, 0)); await trip(`${w}-fresh`)
  console.log(`== ${w}: after Tất cả, leave to Trang chủ, back to Người`); await all(); await rail('Trang chủ'); await rail('Người'); console.log(' arrived', await state())
  console.log(`== ${w}: after Tất cả, rail Người, click Trong`); await all(); await rail('Người'); console.log(' arrived', await state())
  await win.locator('.people-filters').getByRole('button', { name: 'Trong', exact: true }).click(); await wait(); await page.evaluate(e => e.scrollTo(0, 0)); await trip(`${w}-clickTrong`)
}
console.log('errors:', errs.length ? errs.join('\n') : 'none')
await app.close()
