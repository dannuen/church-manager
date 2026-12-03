import { setup, launch, openPerson, VAULT, PEOPLE } from './lib.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
await setup()
const { app, win, errs } = await launch()
const btn = (n) => win.getByRole('button', { name: n, exact: true })
const logc = (re) => (readFileSync(join(VAULT, '_log', '2026-11.md'), 'utf8').match(re) || []).length
const al = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
const tl = async () => JSON.stringify(await win.locator('.timeline li').allInnerTexts())
await openPerson(win, 'Bùi Kim Mai', 'bui kim mai')
let b = logc(/Tin Chúa/g)
await btn('Tin Chúa').click(); await win.getByLabel('Ngày tin Chúa').fill('2026-11-21')
await win.getByRole('form', { name: 'Tin Chúa' }).getByRole('button', { name: 'Lưu', exact: true }).dblclick(); await win.waitForTimeout(1200)
console.log('[Tin Chúa dblclick] log +', logc(/Tin Chúa/g) - b, '| alerts', await al(), '| timeline', await tl())
console.log(readFileSync(join(PEOPLE, 'Bùi Kim Mai.md'), 'utf8'))
b = logc(/Đổi trạng thái/g)
await btn('Đổi trạng thái').click(); const sf = win.getByRole('form', { name: 'Đổi trạng thái' })
await sf.getByLabel('Trạng thái mới').selectOption('Nghỉ nhóm'); await sf.getByLabel('Từ ngày').fill('2026-11')
await sf.getByRole('button', { name: 'Lưu', exact: true }).dblclick(); await win.waitForTimeout(1200)
console.log('[Đổi trạng thái dblclick] log +', logc(/Đổi trạng thái/g) - b, '| alerts', await al(), '| timeline', await tl())
b = logc(/Thêm mốc/g)
await btn('Thêm mốc').click(); const mf = win.getByRole('form', { name: 'Thêm mốc' })
await mf.getByLabel('Loại mốc').first().fill('Báp-têm'); await mf.getByLabel('Ngày').first().fill('2026-11-22')
await mf.getByRole('button', { name: 'Lưu', exact: true }).dblclick(); await win.waitForTimeout(1200)
console.log('[Thêm mốc dblclick] log +', logc(/Thêm mốc/g) - b, '| alerts', await al(), '| timeline', await tl())
console.log(readFileSync(join(PEOPLE, 'Bùi Kim Mai.md'), 'utf8'))
b = logc(/Sửa người Bùi Kim Mai/g)
for (let i = 0; i < 3; i++) { await btn('Sửa').click(); await win.getByLabel('Zalo', { exact: true }).fill('09000' + i); await btn('Lưu').dblclick(); await win.waitForTimeout(1200); console.log('[Sửa dblclick', i, '] log +', logc(/Sửa người Bùi Kim Mai/g) - b, '| alerts', await al()); b = logc(/Sửa người Bùi Kim Mai/g) }
console.log('errs', JSON.stringify(errs)); await app.close()
