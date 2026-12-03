// node cook/harness/shoot2.mjs rNN -> cook/stills/rNN/P01.png ... (D2 shots; vite on :5199 from cook/harness)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const out = `cook/stills/${process.argv[2]}`
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const base = 'http://127.0.0.1:5199/cook/harness/'
const go = async u => { await p.goto(base + u); await p.waitForTimeout(900) }
const snap = n => p.screenshot({ path: `${out}/${n}.png` })
await go('?page=people&brokenlist'); await snap('P01-people')
await p.getByRole('button', { name: 'Thêm người' }).click(); await p.mouse.move(5, 890); await p.waitForTimeout(300); await snap('P04-add')
await go('?person=' + encodeURIComponent('Trịnh Thu Hà')); await snap('P02-person')
await p.mouse.move(800, 600); await p.mouse.wheel(0, 700); await p.waitForTimeout(300); await snap('P02b-person-lower')
await go('?person=' + encodeURIComponent('Trịnh Thu Hà')); await p.getByRole('button', { name: 'Sửa', exact: true }).click(); await p.waitForTimeout(300); await snap('P05-edit')
await go('?person=' + encodeURIComponent('Trương Văn Bảo') + '&brokenperson'); await snap('P06-broken')
await go('?page=lists'); await snap('P03-lists')
await go(''); await snap('S01-dash')
await p.setViewportSize({ width: 1024, height: 700 }); await go('?page=people'); await snap('P07-people-small')
await b.close(); console.log('ok', out)
