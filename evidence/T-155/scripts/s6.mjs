import { launch, log, bcsDir, vaultOf } from './h.mjs'
import { execFileSync } from 'node:child_process'
const status = c => execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain'], { cwd: vaultOf(c) + '/..' }).toString().trim()
const open = async (c, tag, size) => { const h = await launch(c, tag, { size }); const o = h.win.getByRole('button', { name: 'Ân Điển' }); if (await o.count()) await o.click(); await h.win.locator('.grid').waitFor(); await h.win.waitForTimeout(600); return h }
// open + browse + close writes nothing
let h = await open('old', 'old', [1280, 800])
log('old layout bcs tiles', await h.win.locator('.tile[data-module="bcs"]').count())
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(300); log((await h.text()).slice(0, 200))
await h.win.getByRole('button', { name: 'Nhiệm kỳ mới', exact: true }).click(); await h.win.keyboard.press('Escape')
await h.win.getByRole('button', { name: 'Các đời Chấp sự' }).click(); await h.win.waitForTimeout(300); log((await h.text()).slice(0, 100))
await h.app.close(); log('git status after open/browse/close:', JSON.stringify(status('old')))
// QUICKSTART step 1: add tile to a saved layout
h = await open('old', 'old', [1280, 800])
const w = h.win
await w.getByRole('button', { name: 'Sửa bố cục' }).click(); await w.waitForTimeout(300); await h.shot('30-edit-layout')
log('edit buttons', (await w.locator('.tile[data-module="money"] button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') || b.innerText))))
await h.app.close()
// tile and page at several window sizes
for (const s of [[1024, 640], [1280, 720], [1366, 700], [1920, 1040]]) {
  h = await open('fake', 'size', s)
  const m = await h.win.locator('.tile[data-module="bcs"]').evaluate(t => ({ tile: `${t.scrollWidth}x${t.scrollHeight} in ${t.clientWidth}x${t.clientHeight}`, btnH: [...t.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().height)), clipped: [...t.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowY)).map(e => `${e.className} ${e.scrollHeight}/${e.clientHeight}`) }))
  log(s, JSON.stringify(m)); await h.shot(`31-tile-${s[0]}x${s[1]}`)
  await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(300)
  log('page hscroll', await h.win.locator('.page').evaluate(p => `${p.scrollWidth}/${p.clientWidth}`)); await h.shot(`32-page-${s[0]}x${s[1]}`)
  await h.app.close()
}
