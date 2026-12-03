// node cook/harness/shoot-p5.mjs rNN [widths] -> Ban ngành and Ban Chấp sự stills (forms open) and p5-align-<w>.json
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const round = process.argv[2]
const out = `cook/stills/${round}`
mkdirSync(out, { recursive: true })
const WIDTHS = (process.argv[3] ?? '1280,1920,2560,3072,3840').split(',').map(Number)
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const base = 'http://127.0.0.1:5199/cook/harness/'
const measure = name => [...document.querySelectorAll('form')].flatMap((f, i) => [...f.querySelectorAll('label')].map(el => {
  const s = el.querySelector('span')?.getBoundingClientRect(), x = el.querySelector('input:not([type=checkbox]),select,textarea')?.getBoundingClientRect(), r = el.getBoundingClientRect()
  const inp = el.querySelector('input:not([type=checkbox])')
  // a placeholder is cut when its text is wider than the box's content width
  let cut = false
  if (inp?.placeholder) { const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(inp); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cut = c.measureText(inp.placeholder).width > inp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }
  return { shot: name, form: f.getAttribute('aria-label') ?? `form${i}`, text: el.querySelector('span')?.textContent?.trim(), x: Math.round(r.left), capY: Math.round(s?.top ?? 0), boxY: Math.round(x?.top ?? 0), boxH: Math.round(x?.height ?? 0), cut }
}))
for (const w of WIDTHS) {
  const p = await b.newPage({ viewport: { width: w, height: Math.max(Math.round(w * 0.5625) - 80, 1300) } })
  const all = []
  const shot = async (url, name, click) => {
    await p.goto(base + url); await p.waitForTimeout(900)
    if (click) { await p.getByRole('button', { name: click, exact: true }).first().click(); await p.waitForTimeout(400) }
    await p.screenshot({ path: `${out}/${name}-${w}.png` })
    all.push(...await p.evaluate(measure, name))
  }
  await shot('?page=ministries', 'ban', null)
  await shot('?page=ministries', 'ban-add', 'Thêm ban')
  await shot('?page=ministries&noban', 'ban-empty', null)
  await shot('?page=bcs', 'bcs', null)
  await shot('?page=bcs', 'bcs-add', 'Thêm Chấp sự')
  await shot('?page=bcs', 'bcs-new', 'Nhiệm kỳ mới')
  await shot('?page=bcs&nobcs', 'bcs-empty', null)
  writeFileSync(`${out}/p5-align-${w}.json`, JSON.stringify(all, null, 1))
  await p.close()
}
await b.close()
console.log('ok', out)
