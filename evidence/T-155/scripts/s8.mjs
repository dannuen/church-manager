import { launch, log } from './h.mjs'
const h = await launch('fake', 'listener-check', { size: [1280, 800] })
await h.win.evaluate(() => console.log('listener check: capture works')); await h.win.waitForTimeout(500); await h.app.close()
