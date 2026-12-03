// node cook/harness/shoot.mjs rNN -> cook/stills/rNN/{person,edit,people}-<w>.png and align-<w>.json
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const round = process.argv[2]
const out = `cook/stills/${round}`
mkdirSync(out, { recursive: true })
const WIDTHS = (process.argv[3] ?? '1280,1920,2560,3072,3840').split(',').map(Number)
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const base = 'http://127.0.0.1:5199/cook/harness/'
// Every label in the edit form: its caption and its box, left/top/width. Rows share a top; columns share a left.
const measure = () => [...document.querySelectorAll('.people-add .person-form > label, .people-add .person-form > .photo-field, .people-add .person-form > h4, .people-add .person-form > p, .people-add .person-form > fieldset, .people-add .person-form fieldset > label, .people-add .person-form fieldset > .photo-field')].map(el => {
  const r = el.getBoundingClientRect(), s = el.querySelector('span')?.getBoundingClientRect(), f = el.querySelector('input,select,textarea')?.getBoundingClientRect()
  const n = x => x && Math.round(x)
  return { tag: el.tagName, text: (el.querySelector('span,legend')?.textContent ?? el.textContent).trim().slice(0, 30), x: n(r.left), y: n(r.top), w: n(r.width), h: n(r.height), capY: n(s?.top), boxX: n(f?.left), boxY: n(f?.top), boxW: n(f?.width), boxH: n(f?.height) }
})
for (const w of WIDTHS) {
  const h = Math.round(w * 0.5625) - 80
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await p.goto(base + '?person=' + encodeURIComponent('Trịnh Thu Hà')); await p.waitForTimeout(1000)
  await p.screenshot({ path: `${out}/person-${w}.png`, fullPage: true })
  await p.setViewportSize({ width: w, height: Math.max(h, 1500) })
  await p.getByRole('button', { name: 'Sửa', exact: true }).click(); await p.waitForTimeout(400)
  await p.evaluate(() => { const pg = document.querySelector('.page'), f = document.querySelector('.people-add'); pg.scrollTop += f.getBoundingClientRect().top - pg.getBoundingClientRect().top - 40 }); await p.waitForTimeout(200)
  await p.screenshot({ path: `${out}/edit-${w}.png`, fullPage: true })
  writeFileSync(`${out}/align-${w}.json`, JSON.stringify(await p.evaluate(measure), null, 1))
  await p.setViewportSize({ width: w, height: h })
  await p.goto(base + '?page=people'); await p.waitForTimeout(800)
  await p.screenshot({ path: `${out}/people-${w}.png`, fullPage: true })
  await p.close()
}
await b.close()
console.log('ok', out)
