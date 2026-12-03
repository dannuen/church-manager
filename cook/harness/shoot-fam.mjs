// node cook/harness/shoot-fam.mjs rNN -> families, family, Chi phái stills (forms open) and fam-align-<w>.json
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const round = process.argv[2]
const out = `cook/stills/${round}`
mkdirSync(out, { recursive: true })
const WIDTHS = (process.argv[3] ?? '1280,1920,2560,3072,3840').split(',').map(Number)
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const base = 'http://127.0.0.1:5199/cook/harness/'
// Every field in every open form: caption top, box top/left/height. The checker groups them per form.
const measure = name => [...document.querySelectorAll('form')].flatMap((f, i) => [...f.querySelectorAll('label')].map(el => {
  const s = el.querySelector('span')?.getBoundingClientRect(), x = el.querySelector('input,select,textarea')?.getBoundingClientRect(), r = el.getBoundingClientRect()
  return { shot: name, form: f.getAttribute('aria-label') ?? f.closest('[aria-label]')?.getAttribute('aria-label') ?? `form${i}`, text: el.querySelector('span')?.textContent?.trim(), x: Math.round(r.left), capY: Math.round(s?.top ?? 0), boxY: Math.round(x?.top ?? 0), boxH: Math.round(x?.height ?? 0), capRight: Math.round(s?.right ?? 0), boxLeft: Math.round(x?.left ?? 0) }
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
  await shot('?page=families&nofam', 'fam-empty-open', 'Lập gia đình mới')
  await shot('?page=families', 'fam-list', null)
  await shot('?page=families', 'fam-list-open', 'Lập gia đình mới')
  const fam = '?family=' + encodeURIComponent('Gia đình Nguyễn Văn An')
  await shot(fam, 'family', null)
  await shot(fam, 'family-edit', 'Sửa')
  await shot(fam, 'family-add', 'Thêm thành viên')
  await shot('?page=chiphai-list', 'cp-list-open', 'Thêm Chi phái')
  const cp = '?chiphai=' + encodeURIComponent('Chi phái 1')
  await shot(cp, 'cp', null)
  await shot(cp, 'cp-leader', 'Đổi Trưởng Chi phái')
  await shot(cp, 'cp-notes', 'Sửa ghi chú')
  writeFileSync(`${out}/fam-align-${w}.json`, JSON.stringify(all, null, 1))
  await p.close()
}
await b.close()
console.log('ok', out)
