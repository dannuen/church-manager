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

console.log('== step 1')
await rail('Người'); await all()
console.log('People Tất cả', await state(), JSON.stringify(await scan()))
const D = cur[0]
for (const [l, n] of [['deacon', D], ['former', former[0]]]) {
  const b = win.locator('.people-table').getByRole('button', { name: n, exact: true }).first()
  await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait()
  const rest = await style(b); await b.hover(); await wait()
  console.log(l, n, '| rest', rest, '| hover', await style(b), '| title', JSON.stringify(await b.getAttribute('title'))); await shot('01-hover-' + l)
}

for (const [w, h] of [[1600, 1000], [1280, 720]]) for (const [pos, wheel] of [['mid', 12000], ['deep', 52000]]) {
  const t = `${w}-${pos}`; await size(w, h)
  console.log(`\n== steps 2-3 ${t}`)
  await rail('Người'); await all(); await page.evaluate(e => e.scrollTo(0, 0))
  const n = await scrollToDeacon(wheel), y = await top(), at = await where(n)
  console.log(' before', await state(), `"${n}" y=${at}`); await shot(`02-${t}-a-list`)
  await win.locator('.people-table').getByRole('button', { name: n, exact: true }).click(); await wait(1200)
  const line = await win.locator('.person-deacon').boundingBox()
  console.log(` opened scrollTop=${await top()} line=${JSON.stringify(await win.locator('.person-deacon').allInnerTexts())} lineY=${line && Math.round(line.y)} former=${JSON.stringify(await win.locator('.person-deacon-former').allInnerTexts())}`); await shot(`02-${t}-b-person`)
  await win.getByRole('button', { name: 'Quay lại' }).first().click(); await wait(1500)
  console.log(' step3 back', await state(), `(scrollTop was ${y}) "${n}" y=${await where(n)}`); await shot(`03-${t}-a-back`)
  await all(); console.log(' step3 Tất cả again', await state(), `"${n}" y=${await where(n)}`); await shot(`03-${t}-b-all-again`)
  // step 4 straight on from step 3, no reset
  console.log(`== step 4 ${t}`)
  await rail('Người'); console.log(' after rail Người', await state()); await shot(`04-${t}-a-rail`)
  const n4 = await scrollToDeacon(3000), y4 = await top(), a4 = await where(n4)
  console.log(' before', await state(), `"${n4}" y=${a4}`); await shot(`04-${t}-b-before`)
  await win.locator('.people-table').getByRole('button', { name: n4, exact: true }).click(); await wait(1200)
  await win.getByRole('button', { name: 'Quay lại' }).first().click(); await wait(1500)
  console.log(' back', await state(), `(was ${y4}) "${n4}" y=${await where(n4)} (was ${a4})`); await shot(`04-${t}-c-back`)
}

console.log('\n== step 2 former / never')
await size(1600, 1000)
const people = readdirSync(join(V, 'Người')).map(f => nfc(f.slice(0, -3)))
for (const [l, n] of [['former', former[0]], ['never', people.find(p => !cur.includes(p) && !former.includes(p))]]) {
  await rail('Người'); await all(); await win.locator('.people-table').getByRole('button', { name: n, exact: true }).first().click(); await wait(1200)
  console.log(l, n, 'top', await top(), 'current', await win.locator('.person-deacon').allInnerTexts(), 'former', await win.locator('.person-deacon-former').allInnerTexts()); await shot('02-person-' + l)
}

console.log('\n== step 1 other places')
const place = async (l, f) => { console.log(l, JSON.stringify(await scan())); await shot(f) }
await rail('Gia đình'); await place('Gia đình list', '01-families')
const fams = readdirSync(join(V, 'Gia đình')).map(f => nfc(f.slice(0, -3)))
// open families until one shows a "Chưa tin Chúa" line naming a current deacon, else any with a deacon member
const withD = fams.filter(f => { const t = nfc(readFileSync(join(V, 'Gia đình', f + '.md'), 'utf8')); return cur.some(n => t.includes(`[[${n}]]`)) })
await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(withD[0]); await wait()
await win.locator('.families-table').getByRole('button', { name: withD[0], exact: true }).first().click(); await wait()
await place('family page ' + withD[0], '01-family')
console.log('Chưa tin Chúa text on page:', (await page.innerText()).split('\n').filter(x => x.includes('Chưa tin Chúa')))
await rail('Chi phái'); await win.locator('.chiphai-table tbody button').first().click(); await wait()
await win.locator('.page[data-page="chiphai"]').getByRole('button', { name: 'Theo người' }).click(); await wait(); await place('Chi phái Theo người', '01-chiphai')
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button').first().click(); await wait(); await place('dashboard', '01-dashboard')
console.log('rail:', await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button').allInnerTexts())
await rail('Ban Chấp sự'); await place('Ban Chấp sự page', '01-bcs')
console.log('\nconsole/page errors/network:', errs.length ? errs.join('\n') : 'none')
await app.close()
