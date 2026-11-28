import { _electron } from '@playwright/test'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
const EV = resolve('evidence/T-58'), log = []
const say = (m) => { console.log(m); log.push(m) }
const root = mkdtempSync(join(tmpdir(), 'cm-t58-'))
const hub = join(root, 'Hub'), ud = join(root, 'ud')
mkdirSync(join(hub, '_app'), { recursive: true }); mkdirSync(ud)
execSync(`npx tsx scripts/fake-church.ts "${hub}" --people 50`, { stdio: 'pipe' })
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
async function launch() {
  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${ud}`] })
  const win = await app.firstWindow(); const errs = []
  win.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) })
  win.on('pageerror', (e) => errs.push('pageerror ' + e)); win._errs = errs
  return { app, win }
}
const shot = (win, n) => win.screenshot({ path: join(EV, n + '.png') })
const q = (win) => win.getByRole('alertdialog')
const foc = (win) => win.evaluate(() => (document.activeElement?.textContent || document.activeElement?.tagName || '').slice(0, 30))
const onStart = async (win) => (await win.getByRole('button', { name: /Chọn thư mục Hub/ }).count()) > 0
const openChurch = async (win) => { await win.getByRole('button', { name: /Ân Điển/ }).first().click(); await win.locator('.band').waitFor() }
const tiles = (win) => win.locator('.tile').count()
const dropOne = (win) => win.getByRole('button', { name: /^Bỏ ô / }).first().click()
const leaveBtn = (win) => win.getByRole('button', { name: 'Đổi Hội Thánh' })
const edit = (win) => win.getByRole('button', { name: 'Sửa bố cục' }).click()
const btn = (win, n) => win.getByRole('button', { name: n, exact: true })
const st = async (win, l) => say(l + ': question=' + await q(win).count() + ' tiles=' + await tiles(win) + ' editing=' + (await btn(win, 'Xong').count() > 0) + ' focus=' + await foc(win))
let { app, win } = await launch()
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 800))
await openChurch(win)
say('layouts dir before: ' + existsSync(join(hub, '_app', 'layouts')))
const t0 = await tiles(win)
// 1 no change
await edit(win); await leaveBtn(win).click(); say('1 no change leaves at once: start=' + await onStart(win)); await openChurch(win)
// 2 two changes, one undo -> question stays
await edit(win); await dropOne(win); await dropOne(win); await leaveBtn(win).click()
await st(win, '2 asked after 2 drops (tiles ' + t0 + ' -> ' + (t0 - 2) + ')')
await btn(win, 'Hoàn tác').click(); await st(win, '2 after 1 undo (expect question stays, tiles ' + (t0 - 1) + ')')
await shot(win, '01-one-of-two-undos-question-stays')
say('2 question text: ' + (await q(win).innerText()).replace(/\n+/g, ' | '))
await btn(win, 'Hoàn tác').click(); await st(win, '2 after 2nd undo (expect question gone, tiles ' + t0 + ')')
await shot(win, '02-second-undo-question-closed')
await leaveBtn(win).click(); say('2 leave after full undo: start=' + await onStart(win)); await openChurch(win)
// 3a Mac dinh with question open, saved == default
await edit(win); await dropOne(win); await leaveBtn(win).click(); await st(win, '3a asked')
await btn(win, 'Mặc định').click(); await st(win, '3a after Mặc định (saved is default => expect question gone, tiles ' + t0 + ')')
await shot(win, '03-mac-dinh-saved-default')
if (await q(win).count()) await win.keyboard.press('Escape')
await btn(win, 'Xong').click()
// 3b custom saved, Mac dinh differs -> stays
await edit(win); await dropOne(win); await btn(win, 'Xong').click()
const tc = await tiles(win); say('3b saved custom tiles=' + tc)
await edit(win); await dropOne(win); await leaveBtn(win).click(); await st(win, '3b asked (tiles ' + (tc - 1) + ')')
await btn(win, 'Mặc định').click(); await st(win, '3b after Mặc định (default != saved => expect question stays, tiles ' + t0 + ')')
await shot(win, '04-mac-dinh-differs-question-stays')
await btn(win, 'Hoàn tác').click(); await st(win, '3b after Hoàn tác back to saved (expect question gone, tiles ' + tc + ')')
// 4 Mac dinh then ask then leave
await btn(win, 'Mặc định').click(); await leaveBtn(win).click(); await st(win, '4 asked after Mặc định')
await btn(win, 'Bỏ và rời đi').click(); say('4 leave: start=' + await onStart(win)); await openChurch(win); say('4 reopen tiles=' + await tiles(win) + ' expect saved ' + tc)
// 5 Xong with question open
await edit(win); await dropOne(win); await leaveBtn(win).click(); await btn(win, 'Xong').click(); await st(win, '5 Xong with question open (expect gone, not editing)')
const t5 = await tiles(win); await leaveBtn(win).click(); say('5 leave after Xong: start=' + await onStart(win)); await openChurch(win); say('5 reopen tiles=' + await tiles(win) + ' expect ' + t5)
// 6 keyboard focus ring
await edit(win); await dropOne(win)
await leaveBtn(win).focus(); await win.keyboard.press('Enter')
await st(win, '6 keyboard Enter opens')
const ring = await win.evaluate(() => { const b = document.activeElement; const c = getComputedStyle(b); return { text: b.textContent, focusVisible: b.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, offset: c.outlineOffset, bg: c.backgroundColor, color: c.color } })
say('6 focus ring on Ở lại (opened by keyboard): ' + JSON.stringify(ring))
await shot(win, '05-keyboard-focus-ring-o-lai')
await q(win).screenshot({ path: join(EV, '06-question-closeup.png') })
await win.keyboard.press('Tab'); say('6 Tab -> ' + await foc(win))
const ringB = await win.evaluate(() => { const b = document.activeElement; const c = getComputedStyle(b); return { text: b.textContent, focusVisible: b.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor } })
say('6 ring on Bỏ và rời đi: ' + JSON.stringify(ringB))
await win.keyboard.press('Shift+Tab'); say('6 Shift+Tab -> ' + await foc(win))
await win.keyboard.press('Escape'); await st(win, '6 Escape')
await leaveBtn(win).click()
const ring2 = await win.evaluate(() => { const b = document.activeElement; const c = getComputedStyle(b); return { text: b.textContent, focusVisible: b.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor } })
say('6b focus on Ở lại when opened by MOUSE click: ' + JSON.stringify(ring2))
await shot(win, '07-mouse-opened-focus')
await win.keyboard.press('Escape')
// 7 Escape focus outside
await leaveBtn(win).click(); await win.evaluate(() => document.activeElement.blur()); await win.keyboard.press('Escape'); await st(win, '7 Escape with focus on body (expect gone, edit kept)')
// 8 dblclick leave
await leaveBtn(win).click(); await win.getByRole('button', { name: 'Bỏ và rời đi' }).dblclick(); await win.waitForTimeout(300)
say('8 dblclick leave: start=' + await onStart(win) + ' errs=' + JSON.stringify(win._errs)); await openChurch(win)
// 9 reload mid-question
await edit(win); await dropOne(win); await leaveBtn(win).click(); await win.reload(); await win.waitForTimeout(1000)
say('9 after reload: start=' + await onStart(win) + ' church=' + (await win.locator('.band').count()) + ' question=' + await q(win).count())
// phone width
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(100, 100); w.setSize(420, 800) })
await win.waitForTimeout(500)
if (await onStart(win)) await openChurch(win)
if (await btn(win, 'Xong').count() === 0) await edit(win)
await dropOne(win); await leaveBtn(win).click()
say('phone width=' + await win.evaluate(() => innerWidth) + ' hscroll=' + await win.evaluate(() => document.documentElement.scrollWidth > innerWidth) + ' q=' + JSON.stringify(await q(win).boundingBox()))
await shot(win, '08-question-phone')
say('Hub _app: ' + readdirSync(join(hub, '_app')).join(','))
say('vault word on screen: ' + /vault/i.test(await win.locator('body').innerText()))
say('console/page errors: ' + JSON.stringify(win._errs))
await win.getByRole('button', { name: 'Bỏ và rời đi' }).click()
await app.close()
writeFileSync(join(EV, 'run-log.txt'), log.join('\n'))
rmSync(root, { recursive: true, force: true }); say('temp removed: ' + !existsSync(root))
