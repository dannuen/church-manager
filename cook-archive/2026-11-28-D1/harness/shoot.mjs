// node cook/harness/shoot.mjs rNN  -> cook/stills/rNN/S01.png ...
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const round = process.argv[2]
const out = `cook/stills/${round}`
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const base = 'http://127.0.0.1:5199/cook/harness/'
const shot = async (url, name) => { await p.goto(base + url); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${name}.png` }) }

await shot('', 'S01')
await p.getByRole('button', { name: 'Sửa bố cục' }).click()
await p.waitForTimeout(300)
await p.hover('.tile[data-module="money"]')
await p.waitForTimeout(250)
await p.screenshot({ path: `${out}/S02.png` })
await p.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
await p.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
await p.waitForTimeout(300)
await p.screenshot({ path: `${out}/S06-ask.png` })
await shot('?screen=start', 'S03')
await shot('?broken', 'S04-broken')
await shot('?hero', 'S08-hero-wide')
await p.setViewportSize({ width: 1024, height: 700 })
await shot('', 'S05-small')
await b.close()
console.log('ok', out)
