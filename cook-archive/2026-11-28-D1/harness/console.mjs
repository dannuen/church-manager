import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage()
p.on('console', m => console.log('console', m.type(), m.text()))
p.on('pageerror', e => console.log('pageerror', e.message))
await p.goto('http://127.0.0.1:5199/cook/harness/'); await p.waitForTimeout(2000)
console.log((await p.content()).slice(0, 400)); await b.close()
