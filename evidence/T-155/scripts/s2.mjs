import { launch, log, bcsDir, logText } from './h.mjs'
import fs from 'node:fs'
const { app, win, shot, text, rail, focused } = await launch('fake', 'main', { size: [1280, 800] })
const o = win.getByRole('button', { name: 'Ân Điển' }); if (await o.count()) await o.click()
await win.locator('.grid').waitFor()
const tile = win.locator('.tile[data-module="bcs"]')
await tile.locator('.bcs-term').waitFor()
log('TILE', await text('.tile[data-module="bcs"]'))
await shot('01-dashboard-tile-1280')
await tile.getByRole('button', { name: 'Xem tất cả' }).click()
await win.locator('.page[data-page="bcs"] .bcs-title').waitFor()
log('PAGE', await text()); await shot('02-page-current-1280')
await win.locator('.bcs-terms').scrollIntoViewIfNeeded(); await shot('03-page-bottom-terms')
await win.getByRole('button', { name: 'Nhiệm kỳ 2021-2023', exact: true }).click()
log('OLD', await text()); await shot('04-old-term-2021')
await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(300)
log('BACK title', await win.locator('.bcs-title').innerText())
// member name click
const first = win.locator('.bcs-members tbody tr').first()
const nm = await first.locator('td').first().innerText()
const btn = first.locator('td').first().locator('button, a')
log('name clickable:', await btn.count(), nm)
if (await btn.count()) { await btn.first().click(); await win.waitForTimeout(400); log('PERSON', (await text()).slice(0, 150)); await win.keyboard.press('Alt+ArrowLeft') }
await rail('Ban Chấp sự')
await win.getByRole('button', { name: 'Các đời Chấp sự' }).click()
await win.locator('.page[data-page="bcs-history"]').waitFor(); await win.waitForTimeout(300)
await shot('05-history-1280')
const rows = await win.locator('.bcs-history tbody tr').allInnerTexts()
log('HISTORY rows', rows.length, '\n' + rows.join('\n'))
// compare with files
const people = new Map()
for (const f of fs.readdirSync(bcsDir('fake'))) { const s = fs.readFileSync(`${bcsDir('fake')}/${f}`, 'utf8'); for (const m of s.matchAll(/nguoi: "\[\[(.*?)\]\]"/g)) { if (!people.has(m[1])) people.set(m[1], []); people.get(m[1]).unshift(f.replace('.md', '')) } log(f, 'members', [...s.matchAll(/nguoi:/g)].length) }
log('unique in files', people.size)
for (const [p, ts] of people) { const r = rows.filter(r => r.split('\t')[0].trim() === p); if (r.length !== 1) log('MISSING/DUP', p, r.length); else { const got = [...r[0].matchAll(/Nhiệm kỳ \d{4}-\d{4}/g)].map(m => m[0]); if (got.join() !== ts.join()) log('TERMS differ', p, got, ts) } }
// click a term and a name in history
const hb = win.locator('.bcs-history tbody tr').last().getByRole('button')
log('last row buttons', await hb.allInnerTexts())
await hb.last().click(); await win.waitForTimeout(300); log('after term click', await win.locator('.page').getAttribute('data-page'), await win.locator('.bcs-title').innerText().catch(() => '-'))
await app.close()
