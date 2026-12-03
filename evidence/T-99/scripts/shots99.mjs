import { setup, launch, openPerson, VAULT, EV } from './lib.mjs'
import { execSync } from 'node:child_process'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
await setup()
const { app, win, errs } = await launch()
const nav = win.getByRole('navigation', { name: 'Các mục' })
const btn = n => win.getByRole('button', { name: n, exact: true })
const size = async (w, h) => { await app.evaluate(({ BrowserWindow }, [w, h]) => { const x = BrowserWindow.getAllWindows()[0]; x.setMinimumSize(300, 400); x.setSize(w, h) }, [w, h]); await win.waitForTimeout(600) }
async function shoot(name) {
  for (const [tag, w, h] of [['desktop', 1267, 740], ['phone420', 420, 800]]) {
    await size(w, h); await win.screenshot({ path: `${EV}/${name}-${tag}.png`, fullPage: true })
    console.log(name, tag, 'innerWidth', await win.evaluate(() => innerWidth), 'scrollWidth', await win.evaluate(() => document.documentElement.scrollWidth))
  }
  await size(1267, 740)
}
await shoot('s1-dashboard')
await nav.getByRole('button', { name: 'Người' }).click(); await win.waitForTimeout(500); await shoot('s2-people')
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong'); await shoot('s3-person')
await btn('Sửa').click(); await win.waitForTimeout(300); await shoot('s4-person-edit')
// keyboard: Tab order and focus ring in the form
await win.getByLabel('Họ tên', { exact: true }).focus()
const seq = []
for (let i = 0; i < 6; i++) { await win.keyboard.press('Tab'); seq.push(await win.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || e.tagName).slice(0, 25) + ' | outline ' + cs.outlineStyle + ' ' + cs.outlineWidth + ' shadow ' + (cs.boxShadow !== 'none') })) }
console.log('Tab sequence in form:', JSON.stringify(seq, null, 1))
await win.getByLabel('Zalo', { exact: true }).fill('KEY1'); await win.keyboard.press('Escape'); await win.waitForTimeout(300)
console.log('Escape with typed text asks:', await win.getByText('Bỏ chữ chưa lưu?').count(), '| value kept', await win.getByLabel('Zalo', { exact: true }).inputValue())
await win.screenshot({ path: `${EV}/s5-leave-question-desktop.png` })
await win.keyboard.press('Escape'); await win.waitForTimeout(200)
await btn('Huỷ').click(); await win.waitForTimeout(200); console.log('Huỷ with typed text asks:', await win.getByText('Bỏ chữ chưa lưu?').count() + await win.getByText('Bỏ chữ đã gõ').count())
if (await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).count()) await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
await win.waitForTimeout(300)
// Enter on keyboard-focused Sửa
await btn('Sửa').focus(); await win.keyboard.press('Enter'); await win.waitForTimeout(300); console.log('Enter on Sửa opens form:', await win.getByLabel('Họ tên', { exact: true }).count())
await win.keyboard.press('Escape'); await win.waitForTimeout(300)
console.log('Escape with nothing typed closes form:', await win.getByLabel('Họ tên', { exact: true }).count() === 0)
// reload mid-flow
await win.reload(); await win.waitForTimeout(1500); console.log('after reload heading list:', JSON.stringify((await win.locator('h1,h2').allInnerTexts()).slice(0, 3)))
await nav.getByRole('button', { name: 'Danh sách' }).click(); await win.waitForTimeout(600); await shoot('s6-lists')
console.log('errs', JSON.stringify(errs)); await app.close()
// restart: data survives
const r = await launch(); await openPerson(r.win, 'Tay Một', 'tay mot'); console.log('after restart, Tay Một page has "Một nhỏ":', (await r.win.locator('main').innerText()).includes('Một nhỏ'), '| 99 Hai Bà Trưng:', (await r.win.locator('main').innerText()).includes('99 Hai Bà Trưng'))
await r.win.screenshot({ path: `${EV}/s7-after-restart-desktop.png` })
console.log('errs2', JSON.stringify(r.errs)); await r.app.close()
console.log('git status after open/close:', JSON.stringify(sh('git status --short')))
