import { start, wr, rd } from './lib.mjs'
const { app, win, nav } = await start('probe')
for (const n of ['Thiếu niên', 'Thanh niên', 'Thiếu nhi', 'Trung niên']) {
  await nav('Ban ngành'); await win.locator('.page[data-page="ministries"]').getByRole('button', { name: n, exact: true }).click(); await win.locator('.ministry-title').waitFor()
  console.log(n, await win.locator('.ministry-kind').innerText(), '|', (await win.locator('.ministry-alert').allInnerTexts()).join())
}
await nav('Ban ngành'); console.log(await win.locator('.page[data-page="ministries"]').innerText())
await app.close()
