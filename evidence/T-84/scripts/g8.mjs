import { setup, launch } from './lib.mjs'
await setup()
const { app, win, errs } = await launch()
console.log('dashboard open; people big =', await win.locator('.tile[data-module="people"] .big').innerText())
await win.waitForTimeout(3000)
await win.screenshot({ path: 'F:/Church Manager App/evidence/T-84/01-dashboard-desktop.png' })
await app.close(); console.log('errs', JSON.stringify(errs))
