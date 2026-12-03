// T-102 check 7: people tile vs files, outside edit follows the tile (real window, real clock)
import { setup, launch, rail, EV, sh, git, PEOPLE } from './lib.mjs'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const say = console.log
await setup()
const INSIDE = new Set(['Tân tín hữu', 'Tín hữu'])
const now = new Date()
const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7)); mon.setHours(0, 0, 0, 0)
const days = new Set(); for (let i = 0; i < 7; i++) { const x = new Date(mon); x.setDate(mon.getDate() + i); days.add(String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')) }
say('today', now.toDateString(), '| week days (MM-DD):', [...days].join(' '))
async function expected() {
  let inside = 0, than = 0; const bd = []
  for (const f of await readdir(PEOPLE)) {
    const t = await readFile(join(PEOPLE, f), 'utf8'); const fm = t.split('---')[1] || ''
    const names = [...fm.matchAll(/^\s+- ten: (.*)$/gm)].map(m => m[1].trim()); const cur = names[names.length - 1]
    if (INSIDE.has(cur)) inside++
    if (cur === 'Thân hữu') than++
    const nb = ((fm.match(/^ngay_sinh: "?([^"\n]*)"?\s*$/m) || [])[1] || '')
    const m = nb.match(/^(?:\d{4}-)?(\d\d)-(\d\d)$/)
    if (INSIDE.has(cur) && m && days.has(m[1] + '-' + m[2])) bd.push(f.replace(/\.md$/, ''))
  }
  return { inside, than, bd: bd.sort() }
}
const { app, win, errs } = await launch()
const tile = win.locator('.tile[data-module="people"]')
const shot = n => win.screenshot({ path: `${EV}/${n}.png` })
const tileNames = async () => (await tile.locator('button, a').allInnerTexts()).map(s => s.trim()).filter(s => s && s !== 'Xem tất cả').sort()
say('TILE TEXT:', (await tile.innerText()).replace(/\n+/g, ' | '))
const e0 = await expected()
say('EXPECTED from files: inside', e0.inside, 'thân hữu', e0.than, 'birthdays', e0.bd.length, JSON.stringify(e0.bd))
say('TILE names (buttons):', JSON.stringify(await tileNames()))
await shot('30-tile-initial')
// pick Inside people: one to set to today, one currently listed (if any) to move out
const all = (await readdir(PEOPLE)).filter(f => !e0.bd.includes(f.replace(/\.md$/, '')))
let target = null
for (const f of all) { const t = await readFile(join(PEOPLE, f), 'utf8'); const fm = t.split('---')[1] || ''; const names = [...fm.matchAll(/^\s+- ten: (.*)$/gm)].map(m => m[1].trim()); if (INSIDE.has(names[names.length - 1]) && /^ngay_sinh: /m.test(fm)) { target = f; break } }
const fT = join(PEOPLE, target); const orig = await readFile(fT, 'utf8')
const pad = n => String(n).padStart(2, '0'); const today = `1980-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
say('outside edit: set ngay_sinh of', target, 'to', today)
await writeFile(fT, orig.replace(/^ngay_sinh: .*$/m, `ngay_sinh: ${today}`))
const t0 = Date.now(); let seen = null
for (let i = 0; i < 40; i++) { await win.waitForTimeout(250); const n = await tileNames(); if (n.some(x => x.includes(target.replace(/\.md$/, '')))) { seen = Date.now() - t0; break } }
say('tile followed after ms:', seen)
say('TILE names now:', JSON.stringify(await tileNames()))
await shot('31-tile-after-outside-birthday-today')
const e1 = await expected(); say('EXPECTED now: birthdays', e1.bd.length, '| tile count', (await tileNames()).length, '| match:', JSON.stringify(e1.bd) === JSON.stringify(await tileNames()))
// move the person out of the week again
await writeFile(fT, orig.replace(/^ngay_sinh: .*$/m, 'ngay_sinh: 1980-06-15'))
await win.waitForTimeout(2500)
say('after moving out of week:', JSON.stringify(await tileNames()), '| still listed:', (await tileNames()).some(x => x.includes(target.replace(/\.md$/, ''))))
// restore
await writeFile(fT, orig); await win.waitForTimeout(2000)
say('restored; names:', JSON.stringify(await tileNames()), '| git status:', JSON.stringify(sh('git status --short')))
// click a name on the tile
const nm = (await tileNames())[0]
if (nm) { await tile.getByRole('button', { name: nm, exact: true }).click(); await win.waitForTimeout(500); say('clicked', nm, '-> h:', JSON.stringify(await win.getByRole('heading').allInnerTexts())); await shot('32-tile-name-opens-person'); await win.keyboard.press('Alt+ArrowLeft'); await win.waitForSelector('.grid') }
// Xem tất cả
await tile.getByRole('button', { name: 'Xem tất cả' }).click(); await win.waitForSelector('.people-table'); say('Xem tất cả -> People page rows', await win.locator('.people-table tbody tr').count())
// phone width
await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].setSize(420, 800) })
await win.waitForTimeout(600)
say('width', JSON.stringify(await win.evaluate(() => [innerWidth, document.documentElement.scrollWidth])))
await shot('40-people-420')
await win.getByRole('button', { name: 'Thêm người', exact: true }).click(); await win.waitForTimeout(300); await shot('41-add-form-420')
say('add form scrollW/innerW', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth])))
await win.getByRole('button', { name: 'Huỷ' }).click(); await win.waitForTimeout(300)
await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(500).catch(() => {})
await win.waitForSelector('.grid', { timeout: 3000 }).catch(() => say('no grid after back'))
await shot('42-dashboard-420')
say('dashboard scrollW/innerW', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth])))
say('errs', JSON.stringify(errs))
await app.close()
