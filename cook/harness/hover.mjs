import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.goto('http://127.0.0.1:5199/cook/harness/')
await p.waitForSelector('.rail-item')
await p.hover('.rail-item:nth-child(3)')
await p.waitForTimeout(400)
await p.screenshot({ path: 'cook/stills/r17/S07-hover.png', clip: { x: 0, y: 0, width: 560, height: 420 } })
await b.close()
