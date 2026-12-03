// node cook/harness/shoot-head.mjs rNN [widths]: header vs page column on every page; head-<w>.json holds the edges.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const out = `cook/stills/${process.argv[2]}`
mkdirSync(out, { recursive: true })
const WIDTHS = (process.argv[3] ?? '1280,1920,2560,3072,3840').split(',').map(Number)
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const base = 'http://127.0.0.1:5199/cook/harness/'
const PAGES = [['home', ''], ['people', '?page=people'], ['person', '?person=' + encodeURIComponent('Trịnh Thu Hà')], ['families', '?page=families'],
  ['chiphai', '?page=chiphai-list'], ['ban', '?page=ministries'], ['bcs', '?page=bcs'], ['lists', '?page=lists']]
let bad = 0
for (const w of WIDTHS) {
  const p = await b.newPage({ viewport: { width: w, height: Math.round(w * 0.5625) - 80 } })
  const rows = []
  for (const [name, url] of PAGES) {
    await p.goto(base + url); await p.waitForTimeout(900)
    await p.screenshot({ path: `${out}/${name}-${w}.png` })
    rows.push(await p.evaluate(name => {
      const r = s => document.querySelector(s)?.getBoundingClientRect()
      const h = r('.band h1'), l = r('.leave'), pg = document.querySelector('.page')
      // the page column: the page box minus its padding
      let colL = null, colR = null
      if (pg) { const cs = getComputedStyle(pg), pr = pg.getBoundingClientRect(); colL = pr.left + parseFloat(cs.paddingLeft); colR = pr.left + pg.clientWidth - parseFloat(cs.paddingRight) }
      return { name, titleL: Math.round(h.left), leaveR: Math.round(l.right), colL: colL && Math.round(colL), colR: colR && Math.round(colR) }
    }, name))
  }
  const off = rows.filter(x => x.colL !== null && (Math.abs(x.titleL - x.colL) > 1 || Math.abs(x.leaveR - x.colR) > 1))
  bad += off.length
  console.log(w, off.length ? 'OFF ' + off.map(x => `${x.name} title ${x.titleL}/${x.colL} leave ${x.leaveR}/${x.colR}`).join('; ') : 'OK')
  writeFileSync(`${out}/head-${w}.json`, JSON.stringify(rows, null, 1))
  await p.close()
}
await b.close()
process.exit(bad ? 1 : 0)
