import { start } from './lib.mjs'
const { app, win, nav, shot, size } = await start('recon')
await win.waitForTimeout(1500); await shot('00-dashboard')
console.log('size', await win.evaluate(() => [innerWidth, innerHeight]))
await size(1440, 900)
await nav('Ban ngành'); await win.locator('.ministry-name').first().waitFor(); await shot('01-ministries-list')
console.log(await win.locator('.page[data-page="ministries"]').innerText())
const names = await win.locator('.page[data-page="ministries"] .ministry-name').allInnerTexts()
for (const [i, n] of names.entries()) {
  await nav('Ban ngành'); await win.locator('.page[data-page="ministries"]').getByRole('button', { name: n, exact: true }).click()
  await win.locator('.ministry-title').waitFor()
  const p = win.locator('.page[data-page="ministry"]')
  const al = p.getByRole('region', { name: 'Không còn trong độ tuổi' })
  console.log(n, '|', await p.locator('.ministry-kind').innerText(), '|', await p.locator('.ministry-count').innerText(), '|', (await al.count()) ? (await al.innerText()).replace(/\n/g, ' / ') : 'no alert')
  await win.screenshot({ path: `F:/Church Manager App/evidence/T-150/shots/02-ministry-${i}.png` })
}
await app.close()
