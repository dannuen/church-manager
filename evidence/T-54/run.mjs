import { _electron } from '@playwright/test'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
const EV = resolve('evidence/T-54'), log = []
const say = (m) => { console.log(m); log.push(m) }
const root = mkdtempSync(join(tmpdir(), 'cm-t54-'))
const hub = join(root, 'Hub'), ud = join(root, 'ud')
mkdirSync(join(hub, '_app'), { recursive: true }); mkdirSync(ud)
execSync(`npx tsx scripts/fake-church.ts "${hub}" --people 50`, { stdio: 'pipe' })
const pkgName = readdirSync(hub).find((n) => n.startsWith('Hội Thánh')), pkg = join(hub, pkgName)
say('hub: ' + readdirSync(hub).join(', ') + ' | pkg: ' + readdirSync(pkg).join(', '))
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
let { app, win } = await launch()
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 800))
const startText = await win.locator('body').innerText()
say('start text: ' + startText.replace(/\n+/g, ' | ')); say('start has vault: ' + /vault/i.test(startText))
await shot(win, '01-start-desktop')
await openChurch(win)
say('church has vault: ' + /vault/i.test(await win.locator('body').innerText()))
await shot(win, '02-church-desktop')
// A: edit mode, no change
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await leaveBtn(win).click()
say('A no change: dialog=' + await q(win).count() + ' startscreen=' + await onStart(win))
await openChurch(win)
// B: change, question, mouse Ở lại
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
const t0 = await tiles(win)
await dropOne(win)
await leaveBtn(win).click()
say('B question: ' + (await q(win).innerText()).replace(/\n+/g, ' | ') + ' | focus=' + await foc(win))
await shot(win, '03-question-desktop')
await win.getByRole('button', { name: 'Ở lại' }).click()
say('(c) mouse Ở lại: dialog=' + await q(win).count() + ' tiles=' + await tiles(win) + ' (was ' + t0 + ') Xong=' + await win.getByRole('button', { name: 'Xong' }).count() + ' focus=' + await foc(win))
// (a) Escape outside
await leaveBtn(win).click()
await win.getByRole('button', { name: 'Ở lại' }).waitFor()
await win.evaluate(() => document.activeElement.blur())
await win.keyboard.press('Escape')
say('(a) Escape with focus on body: dialog=' + await q(win).count())
await win.keyboard.press('Tab')
say('(a2) after Tab focus=' + await foc(win))
await win.keyboard.press('Escape')
say('(a2) Escape after Tab: dialog=' + await q(win).count())
await shot(win, '04-question-open-after-escape-outside')
await leaveBtn(win).click()
say('(b) reopened question: dialog=' + await q(win).count())
// (b) Hoàn tác behind question
await win.getByRole('button', { name: 'Hoàn tác' }).click()
say('(b) Hoàn tác behind question: dialog=' + await q(win).count() + ' tiles=' + await tiles(win))
await shot(win, '05-after-undo-question-stays')
if (await q(win).count()) {
  await win.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  say('(b) leave after undo: startscreen=' + await onStart(win)); await openChurch(win)
}
// (b2) Xong behind question
if (await win.getByRole('button', { name: 'Xong' }).count() === 0) await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await dropOne(win)
await leaveBtn(win).click()
await win.getByRole('button', { name: 'Xong' }).click()
say('(b2) Xong behind question: dialog=' + await q(win).count() + ' tiles=' + await tiles(win) + ' Sửa bố cục btn=' + await win.getByRole('button', { name: 'Sửa bố cục' }).count())
await shot(win, '06-after-xong-question-stays')
say('hub/_app after Xong: ' + readdirSync(join(hub, '_app')).join(','))
if (await q(win).count()) {
  await win.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  say('(b2) leave after Xong: startscreen=' + await onStart(win)); await openChurch(win)
  say('(b2) reopen tiles=' + await tiles(win) + ' (Xong layout should be ' + (t0 - 1) + ')')
}
// (d) Xong then leave at once
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await dropOne(win)
await win.getByRole('button', { name: 'Xong' }).click()
const t1 = await tiles(win)
await leaveBtn(win).click()
say('(d) Xong then leave: dialog=' + await q(win).count() + ' startscreen=' + await onStart(win))
await openChurch(win)
say('(d) reopen tiles=' + await tiles(win) + ' expected ' + t1)
// keyboard path
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await dropOne(win)
const tk = await tiles(win)
await leaveBtn(win).focus(); await win.keyboard.press('Enter')
say('K Enter opens: ' + await q(win).count() + ' focus=' + await foc(win))
await shot(win, '07-question-keyboard')
await win.keyboard.press('Escape')
say('K Escape: dialog=' + await q(win).count() + ' tiles=' + await tiles(win) + ' (was ' + tk + ') focus=' + await foc(win))
await leaveBtn(win).click()
await win.keyboard.press('Tab'); await win.keyboard.press('Enter')
say('K Tab+Enter leave: startscreen=' + await onStart(win))
say('errors so far: ' + JSON.stringify(win._errs))
// phone width
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(100, 100); w.setSize(420, 800) })
await win.waitForTimeout(500)
say('width=' + await win.evaluate(() => innerWidth) + ' hscroll start=' + await win.evaluate(() => document.documentElement.scrollWidth > innerWidth))
await shot(win, '08-start-420')
await openChurch(win)
say('hscroll church=' + await win.evaluate(() => document.documentElement.scrollWidth > innerWidth))
await shot(win, '09-church-420')
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await dropOne(win)
await leaveBtn(win).click()
await shot(win, '10-question-420')
say('420 question box=' + JSON.stringify(await q(win).boundingBox()) + ' hscroll=' + await win.evaluate(() => document.documentElement.scrollWidth > innerWidth))
await win.getByRole('button', { name: 'Bỏ và rời đi' }).click()
await app.close()
// not-a-church
const hub2 = join(root, 'Hub2'); mkdirSync(join(hub2, '_app'), { recursive: true })
const bad = join(hub2, 'Hội Thánh Giả'); mkdirSync(bad)
writeFileSync(join(hub2, '_app', 'churches.json'), JSON.stringify([{ id: 'x1', name: 'Giả', dir: bad, archived: false }]))
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub2, lastChurch: null }))
;({ app, win } = await launch())
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1280, 800))
await win.getByRole('button', { name: 'Giả' }).click(); await win.waitForTimeout(800)
const et = await win.locator('body').innerText()
say('not-a-church: ' + et.replace(/\n+/g, ' | ')); say('not-a-church has vault: ' + /vault/i.test(et))
await shot(win, '11-not-a-church-desktop')
await app.close()
say('Vault folder on disk: ' + existsSync(join(pkg, 'Vault')))
writeFileSync(join(EV, 'run-log.txt'), log.join('\n'))
rmSync(root, { recursive: true, force: true }); say('temp removed: ' + !existsSync(root))
