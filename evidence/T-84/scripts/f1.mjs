import { setup, launch, openPerson, VAULT } from './lib.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
await setup()
const cnt = () => (readFileSync(join(VAULT, '_log', '2026-11.md'), 'utf8').match(/Sửa người Sửa Ngoài/g) || []).length
const { app, win, errs } = await launch()
const btn = (n) => win.getByRole('button', { name: n, exact: true })
await openPerson(win, 'Sửa Ngoài', 'sua ngoai')
for (let i = 0; i < 2; i++) {
  const b = cnt()
  await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('Lần thử ' + Date.now()); await btn('Lưu').dblclick(); await win.waitForTimeout(1200)
  console.log('dblclick Lưu: log lines added', cnt() - b, '| alerts', JSON.stringify(await win.getByRole('alert').allInnerTexts()), '| form open', await win.getByLabel('Địa chỉ', { exact: true }).count())
}
console.log('errs', JSON.stringify(errs)); await app.close()
