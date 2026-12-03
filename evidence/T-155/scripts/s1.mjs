import { launch, log } from './h.mjs'
const { app, win, shot, text } = await launch('fake', 'main', { size: [1280, 800] })
await shot('00-first-open')
log((await win.locator('body').innerText()).slice(0, 1500))
await app.close()
