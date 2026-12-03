import { setup, launch, openPerson, EV } from './lib.mjs'
await setup()
const { app, win, errs } = await launch()
const btn = n => win.getByRole('button', { name: n, exact: true })
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
const open = async () => (await win.getByLabel('Họ tên', { exact: true }).count()) > 0
const active = () => win.evaluate(() => { const e = document.activeElement; return e.tagName + ':' + (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || '').slice(0, 20) })
await btn('Sửa').click(); await win.waitForTimeout(300)
console.log('A click Sửa, focus on', await active(), '| Escape ->', await (async () => { await win.keyboard.press('Escape'); await win.waitForTimeout(400); return 'open=' + await open() })())
if (await open()) { await win.getByLabel('Địa chỉ', { exact: true }).focus(); await win.keyboard.press('Escape'); await win.waitForTimeout(400); console.log('B focus in Địa chỉ (nothing typed), Escape -> open=', await open()) }
if (await open()) { await btn('Huỷ').click(); await win.waitForTimeout(400); console.log('C Huỷ nothing typed -> open=', await open()) }
await btn('Sửa').click(); await win.waitForTimeout(300); await win.mouse.click(5, 300); await win.keyboard.press('Escape'); await win.waitForTimeout(400); console.log('D focus on body, Escape -> open=', await open())
await win.screenshot({ path: `${EV}/escape-nothing-typed.png` })
console.log('errs', JSON.stringify(errs)); await app.close()
