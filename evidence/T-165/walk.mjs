// T-165 throwaway walkthrough (fake church only). args: project, root(temp)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const [proj, root] = process.argv.slice(2)
const { _electron } = createRequire(join(proj, 'package.json'))('@playwright/test')
const hub = join(root, 'Hub'), ud = join(root, 'userData'); mkdirSync(ud, { recursive: true })
const c = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0]
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: c.id }))
const V = join(c.dir, 'Vault'), shots = join(proj, 'evidence/T-165/shots')
const nfc = s => s.normalize('NFC')
const names = f => [...readFileSync(join(V, 'Ban Chấp sự', f), 'utf8').matchAll(/\[\[(.+?)\]\]/g)].map(m => nfc(m[1]))
const cur = names('Nhiệm kỳ 2025-2027.md')
const former = [...new Set([...names('Nhiệm kỳ 2021-2023.md'), ...names('Nhiệm kỳ 2023-2025.md')])].filter(n => !cur.includes(n))
const everDeacon = new Set([...cur, ...former])
const people = readdirSync(join(V, 'Người')).map(f => nfc(f.slice(0, -3)))
const never = people.find(n => !everDeacon.has(n))
console.log('current', cur.length, '| former', former.length)
const fams = readdirSync(join(V, 'Gia đình')).map(f => ({ f: nfc(f.slice(0, -3)), t: nfc(readFileSync(join(V, 'Gia đình', f), 'utf8')) }))
const F = fams.find(x => cur.some(n => x.t.includes(`[[${n}]]`)) && x.t.includes('[[Chi phái') && !/^ket_thuc|^den:/m.test(x.t))
const D = cur.find(n => F.t.includes(`[[${n}]]`)), CP = F.t.match(/\[\[(Chi phái [^\]]+)\]\]/)[1]
console.log('deacon', D, '| family', F.f, '|', CP)

const app = await _electron.launch({ args: [join(proj, 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow(); const errs = []
win.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); win.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
win.on('request', r => /^https?:/.test(r.url()) && errs.push('NET ' + r.url()))
const size = w => app.evaluate(({ BrowserWindow }, w) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(w, 1000) }, w)
await size(1600); await win.locator('.grid').waitFor()
const wait = (ms = 600) => win.waitForTimeout(ms)
const rail = async n => { await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click(); await wait() }
const shot = n => win.screenshot({ path: join(shots, n + '.png') })
const back = async () => { await win.getByRole('button', { name: 'Quay lại' }).first().click(); await wait(1200) }
const page = win.locator('.page')
const top = () => page.evaluate(e => Math.round(e.scrollTop))
const all = () => win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
const cls = l => l.evaluate(e => e.classList.contains('deacon'))
const color = l => l.evaluate(e => { const s = getComputedStyle(e); return `${s.color} ${s.textDecorationLine}` })
const btn = (scope, n) => win.locator(scope).getByRole('button', { name: n, exact: true }).first()
const scan = scope => win.evaluate(({ scope, cur }) => {
  const els = [...document.querySelectorAll(`${scope} .person-name`)]
  const isCur = e => cur.includes(e.textContent.trim().normalize('NFC'))
  const w = document.createTreeWalker(document.querySelector(scope), NodeFilter.SHOW_TEXT); let plain = []
  for (let n; (n = w.nextNode());) if (!n.parentElement.closest('.person-name.deacon') && !n.parentElement.closest('option'))
    for (const name of cur) { const t = n.textContent.normalize('NFC'); const i = t.indexOf(name); if (i >= 0 && !/^ \(/.test(t.slice(i + name.length))) plain.push(t.slice(0, 80)) }
  return { marked: els.filter(e => e.classList.contains('deacon')).length, wrong: els.filter(e => e.classList.contains('deacon') && !isCur(e)).length, missed: els.filter(e => isCur(e) && !e.classList.contains('deacon')).length, plainText: plain.length, ex: plain.slice(0, 3) }
}, { scope, cur })
const pageLines = async label => console.log(label, 'current-line:', await win.locator('.person-deacon').allInnerTexts(), 'former-line:', await win.locator('.person-deacon-former').allInnerTexts())

console.log('\n== check 8 / People table')
await rail('Người'); await all(); await wait()
console.log(JSON.stringify(await scan('.people-table')))
await btn('.people-table', D).evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait(); await shot('01-people-marked')
console.log('title:', await btn('.people-table', D).getAttribute('title'), '| former marked:', await cls(btn('.people-table', former[0])))
await btn('.people-table', D).click(); await wait(1000); await pageLines('current'); await shot('02-person-current')
await rail('Người'); await all(); await btn('.people-table', former[0]).click(); await wait(1000); await pageLines('former'); await shot('03-person-former')
await rail('Người'); await all(); await btn('.people-table', never).click(); await wait(1000); await pageLines('never'); await shot('04-person-plain')
console.log('\n== check 8 / family member table')
await rail('Gia đình'); await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(F.f); await btn('.families-table', F.f).click(); await wait(1000)
console.log(JSON.stringify(await scan('.family-members')), 'D marked:', await cls(btn('.family-members', D))); await win.mouse.move(5, 500); await shot('05-family-members')
console.log('\n== check 8 / Chi phái Theo người')
await rail('Chi phái'); await btn('.chiphai-table', CP).click(); await wait(); await win.locator('.page[data-page="chiphai"]').getByRole('button', { name: 'Theo người' }).click(); await wait(1000)
console.log(JSON.stringify(await scan('.chiphai-people')), 'D marked:', await cls(btn('.chiphai-people', D)))
await btn('.chiphai-people', D).evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait(); await shot('06-chiphai-people')

console.log('\n== finding 1 / families list')
await rail('Gia đình')
console.log(JSON.stringify(await scan('.families-table')), 'rows', await win.locator('.families-table tbody tr').count())
await btn('.families-table', D).evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait(); await shot('07-families-list')

console.log('\n== finding 3 / hover')
await rail('Người'); await all(); await wait()
const plainName = never
for (const [label, n, f] of [['deacon', D, '08-hover-deacon'], ['non-deacon', plainName, '09-hover-nondeacon']]) {
  const b = btn('.people-table', n); await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait()
  const rest = await color(b); await b.hover(); await wait(); console.log(label, 'rest:', rest, '| hover:', await color(b)); await shot(f)
}

// finding 2 + Quay lại: wheel down, click a name already on screen, check top; go back, check same spot.
const visible = scope => win.evaluate(scope => {
  const list = [...document.querySelectorAll(`${scope} tbody button`)].filter(x => { const r = x.getBoundingClientRect(); return r.top > innerHeight / 3 && r.bottom < innerHeight - 40 })
  return list[0]?.textContent.trim()
}, scope)
const where = (scope, n) => win.evaluate(({ scope, n }) => { const e = [...document.querySelectorAll(`${scope} tbody button`)].find(x => x.textContent.trim() === n); return e ? Math.round(e.getBoundingClientRect().top) : null }, { scope, n })
async function trip(label, scope, wheel, file, how = 'button') {
  await win.mouse.move(800, 600); await win.mouse.wheel(0, wheel); await wait(1000)
  const y = await top(), n = await visible(scope), at = await where(scope, n)
  await shot(file + '-a-before')
  if (how === 'keys') { await btn(scope, n).focus(); await win.keyboard.press('Enter') } else await btn(scope, n).click()
  await wait(1200)
  const opened = await top(), h = await win.locator('.page h3').first().boundingBox()
  const line = await win.locator('.person-deacon, .person-deacon-former').first().boundingBox().catch(() => null)
  console.log(`[${label}] list scrollTop=${y} clicked "${n}" at y=${at} -> opened scrollTop=${opened} heading y=${h && Math.round(h.y)}`, line ? `deaconLine y=${Math.round(line.y)}` : '')
  await shot(file + '-b-opened')
  if (how === 'keys') await win.keyboard.press('Alt+ArrowLeft'), await wait(1200); else await back()
  console.log(`   Quay lại(${how}) -> scrollTop=${await top()} "${n}" now at y=${await where(scope, n)} (was ${at})`, scope === '.people-table' ? 'filter on: ' + JSON.stringify(await win.locator('.people-filters button[aria-pressed="true"], .people-filters button.on, .people-filters button.active').allInnerTexts()) + ` rows=${await win.locator('.people-table tbody tr').count()}` : `rows=${await win.locator(`${scope} tbody tr`).count()}`)
  await shot(file + '-c-back')
}
for (const w of [1600, 1280]) {
  await size(w); console.log(`\n== finding 2 + Quay lại, width ${w}`)
  await rail('Người'); await trip('People default filter, mid', '.people-table', 4000, `10-${w}-default`)
  await rail('Người'); await all(); await wait(); await trip('People Tất cả, mid', '.people-table', 12000, `11-${w}-all`)
  await rail('Người'); await all(); await wait(); await trip('People Tất cả, bottom', '.people-table', 200000, `12-${w}-allbottom`)
  await rail('Gia đình'); await trip('Families list, mid', '.families-table', 5000, `13-${w}-families`)
}
await size(1600)
await rail('Người'); await trip('People default, keyboard Enter / Alt+Left', '.people-table', 4000, '14-keys', 'keys')
// a deacon low in the list, as QUICKSTART steps 1-2
await rail('Người'); await all(); await wait()
const lowD = await win.evaluate(() => [...document.querySelectorAll('.people-table .person-name.deacon')].at(-1).textContent.trim())
await btn('.people-table', lowD).evaluate(e => e.scrollIntoView({ block: 'center' })); await wait()
const y0 = await top(), a0 = await where('.people-table', lowD); await shot('15-qs-a-before')
await btn('.people-table', lowD).click(); await wait(1200)
console.log(`\n[QUICKSTART 1-2] deacon "${lowD}" list scrollTop=${y0} y=${a0} -> opened scrollTop=${await top()} line y=${(await win.locator('.person-deacon').boundingBox())?.y}`)
await shot('15-qs-b-opened'); await back()
console.log(`   Quay lại -> scrollTop=${await top()} "${lowD}" now at y=${await where('.people-table', lowD)} (was ${a0}) rows=${await win.locator('.people-table tbody tr').count()}`)
await shot('15-qs-c-back')
console.log('\nconsole/page errors/network:', errs.length ? errs.join('\n') : 'none')
await app.close()
