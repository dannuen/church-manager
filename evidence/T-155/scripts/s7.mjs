import { launch, log, bcsDir, vaultOf } from './h.mjs'
import { execFileSync } from 'node:child_process'
const status = c => execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain'], { cwd: vaultOf(c) + '/..' }).toString().trim()
const open = async (c, tag, size) => { const h = await launch(c, tag, { size }); const o = h.win.getByRole('button', { name: 'Ân Điển' }); if (await o.count()) await o.click(); await h.win.locator('.grid').waitFor(); await h.win.waitForTimeout(600); return h }
let h = await open('old', 'old', [1280, 800])
const w = h.win
await w.getByRole('button', { name: 'Sửa bố cục' }).click()
await w.getByRole('button', { name: 'Cỡ 1×1 cho ô Tài chính' }).click()
await w.getByRole('button', { name: /Thêm ô/ }).first().click(); await w.waitForTimeout(300); await h.shot('30-add-tile-choices')
await w.getByRole('button', { name: /Ban Chấp sự/ }).last().click(); await w.waitForTimeout(300)
const done = w.getByRole('button', { name: /^(Xong|Lưu)/ }); log('done buttons', await done.allInnerTexts()); if (await done.count()) await done.first().click(); await w.waitForTimeout(600)
log('after add', await h.text('.tile[data-module="bcs"]')); await h.shot('30b-old-layout-tile-added'); await h.app.close()
for (const s of [[1024, 640], [1366, 700]]) { h = await open('fake', 'size', s); log(s, 'Xem tất cả heights', await h.win.locator('.tile').evaluateAll(ts => ts.map(t => t.dataset.module + ':' + [...t.querySelectorAll('button')].filter(b => b.innerText.includes('Xem tất cả')).map(b => Math.round(b.getBoundingClientRect().height))))); await h.app.close() }
// keyboard from dashboard, zoom 200%, contrast
h = await open('fake', 'kbd', [1280, 800])
const seen = []
for (let i = 0; i < 30; i++) { await h.win.keyboard.press('Tab'); const f = await h.focused(); seen.push(f); const inTile = await h.win.evaluate(() => !!document.activeElement.closest('.tile[data-module="bcs"]')); if (inTile && f.includes('Xem tất cả')) break }
log('tabs to tile', seen.length, seen.at(-1))
await h.shot('33-kbd-focus-tile')
await h.win.keyboard.press('Enter'); await h.win.waitForTimeout(400); log('Enter ->', await h.win.locator('.page').getAttribute('data-page'), 'focus', await h.focused())
await h.win.locator('.bcs-term-name').nth(2).focus(); await h.shot('34-kbd-focus-term'); await h.win.keyboard.press('Enter'); await h.win.waitForTimeout(300); log('Enter term ->', await h.win.locator('.bcs-title').innerText(), 'focus', await h.focused())
await h.win.keyboard.press('Alt+ArrowLeft'); await h.win.waitForTimeout(300); log('Alt+Left ->', await h.win.locator('.bcs-title').innerText())
log('contrast', await h.win.evaluate(() => {
  const rgb = s => s.match(/[\d.]+/g).map(Number)
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
  const bg = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] === 1) return c.slice(0, 3) } return [247, 240, 230] }
  return ['.bcs-title', '.bcs-months', '.bcs-soon', '.bcs-terms .muted', '.bcs-members th', '.bcs-position', 'button.primary', '.bcs-notes .muted'].map(s => { const e = document.querySelector(s); if (!e) return s + ' none'; const a = lum(rgb(getComputedStyle(e).color).slice(0, 3)), b = lum(bg(e)); return `${s} ${((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)}` })
}))
log('headings', await h.win.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4')].map(e => e.tagName + ' ' + e.innerText)))
log('soon/missing live roles', await h.win.evaluate(() => [...document.querySelectorAll('[role=alert]')].map(e => e.innerText)))
await h.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(2)); await h.win.waitForTimeout(500)
log('zoom200 hscroll', await h.win.locator('.page').evaluate(p => `${p.scrollWidth}/${p.clientWidth}`)); await h.shot('35-zoom200-page')
await h.app.close()
