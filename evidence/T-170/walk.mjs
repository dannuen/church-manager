// T-170 throwaway: QUICKSTART Plan 5 deacon mark steps 1-4. args: project, root(temp)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [proj, root] = process.argv.slice(2)
const { _electron } = createRequire(join(proj, 'package.json'))('@playwright/test')
const hub = join(root, 'Hub'), ud = join(root, 'userData')
const c = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0]
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: c.id }))
const term = join(c.dir, 'Vault', 'Ban Chấp sự', 'Nhiệm kỳ 2025-2027.md'), nfc = s => s.normalize('NFC')
const names = f => [...readFileSync(f, 'utf8').matchAll(/\[\[(.+?)\]\]/g)].map(m => nfc(m[1]))
const cur = names(term)
const old = ['2021-2023', '2023-2025'].flatMap(y => names(join(c.dir, 'Vault', 'Ban Chấp sự', `Nhiệm kỳ ${y}.md`)))
const former = [...new Set(old)].filter(n => !cur.includes(n))
const shot = n => win.screenshot({ path: join(proj, 'evidence/T-170/shots', n + '.png') })
const app = await _electron.launch({ args: [join(proj, 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow(); const errs = []
win.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); win.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
win.on('request', r => /^https?:/.test(r.url()) && errs.push('NET ' + r.url()))
await app.evaluate(({ BrowserWindow }) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(1600, 1000) })
await win.locator('.grid').waitFor()
const wait = (ms = 900) => win.waitForTimeout(ms)
const rail = async n => { await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click(); await wait() }
const page = win.locator('.page'), top = () => page.evaluate(e => Math.round(e.scrollTop))
const state = async () => `scrollTop=${await top()} filter=${JSON.stringify(await win.locator('.people-filters button[aria-pressed="true"]').allInnerTexts())} rows=${await win.locator('.people-table tbody tr').count()}`
const all = async () => { await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click(); await wait() }
const row = n => win.locator('.people-table').getByRole('button', { name: n, exact: true }).first()
const style = l => l.evaluate(e => { const s = getComputedStyle(e); return `${s.color} ${s.textDecorationLine} deacon=${e.classList.contains('deacon')} title=${JSON.stringify(e.title)}` })
const scan = cur => win.evaluate(cur => {
  const els = [...document.querySelectorAll('.person-name')], is = e => cur.includes(e.textContent.trim().normalize('NFC'))
  return { marked: els.filter(e => e.classList.contains('deacon')).length, wrong: els.filter(e => e.classList.contains('deacon') && !is(e)).length, missed: els.filter(e => is(e) && !e.classList.contains('deacon')).length }
}, cur)
const person = async () => `top=${await top()} deacon=${JSON.stringify(await win.locator('.person-deacon').allInnerTexts())} former=${JSON.stringify(await win.locator('.person-deacon-former').allInnerTexts())}`

console.log('== step 1'); await rail('Người'); await all()
console.log(await state(), JSON.stringify(await scan(cur)))
for (const [l, n] of [['deacon', cur[1]], ['former', former[0]]]) {
  const b = row(n); await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await win.mouse.move(5, 500); await wait()
  const rest = await style(b); await b.hover(); await wait()
  console.log(l, n, '| rest', rest, '| hover', await style(b)); await shot('1-hover-' + l)
}
await page.evaluate(e => e.scrollTo(0, 0))

console.log('== step 2'); await win.mouse.move(800, 600); await win.mouse.wheel(0, 12000); await wait()
let n
for (let i = 0; i < 100 && !n; i++) {
  n = await win.evaluate(() => [...document.querySelectorAll('.people-table .person-name.deacon')].find(x => { const r = x.getBoundingClientRect(); return r.top > 250 && r.bottom < innerHeight - 20 })?.textContent.trim())
  if (!n) { await win.mouse.wheel(0, 500); await wait(200) }
}
await wait(); console.log('list', await state(), n); await shot('2a-list')
await row(n).click(); await wait(1200); console.log('opened', n, await person()); await shot('2b-person')

console.log('== step 3'); await win.getByRole('button', { name: 'Quay lại' }).first().click(); await wait(1500)
console.log('back', await state()); await shot('3a-back')
await all(); console.log('after Tất cả', await state()); await shot('3b-all')

console.log('== step 2 former / neither')
const neither = (await win.locator('.people-table .person-name').allInnerTexts()).map(x => nfc(x.trim())).find(p => !cur.includes(p) && !old.includes(p))
for (const [l, p] of [['former', former[0]], ['neither', neither]]) {
  await rail('Người'); await all(); await row(p).click(); await wait(1200); console.log(l, p, await person()); await shot('2-' + l)
}

console.log('== step 4 (edit term file on disk, app stays open on People)')
await rail('Người'); await all()
const out = cur[1], inn = neither
const mark = async l => { for (const p of [out, inn]) { await row(p).evaluate(e => e.scrollIntoView({ block: 'center' })); console.log(l, p, await style(row(p))) } console.log(l, 'scan', JSON.stringify(await scan(names(term)))) }
await mark('before')
const edit = async (from, to) => { writeFileSync(term, readFileSync(term, 'utf8').replace(`[[${from}]]`, `[[${to}]]`)); await wait(3000) }
// swap = take one deacon out and add another in one save; row stays in view so the change is on screen
await row(out).evaluate(e => e.scrollIntoView({ block: 'center' })); await shot('4a-before')
await edit(readFileSync(term, 'utf8').includes(`[[${out}]]`) ? out : out.normalize('NFD'), inn); await shot('4b-after')
await mark('after swap')
await rail('Người'); await win.waitForTimeout(100)
for (const [l, p] of [['removed', out], ['added', inn]]) { await rail('Người'); await all(); await row(p).click(); await wait(1200); console.log(l, p, await person()); await shot('4-' + l) }
console.log('console/page errors/network:', errs.length ? errs.join('\n') : 'none')
await app.close()
