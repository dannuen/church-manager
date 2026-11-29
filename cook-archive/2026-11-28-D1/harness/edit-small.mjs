// node cook/harness/edit-small.mjs out.png -> edit mode at 1024x700
import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1024, height: 700 } })
await p.goto('http://127.0.0.1:5199/cook/harness/'); await p.waitForTimeout(900)
await p.getByRole('button', { name: 'Sửa bố cục' }).click(); await p.waitForTimeout(300)
await p.screenshot({ path: process.argv[2] }); await b.close()
