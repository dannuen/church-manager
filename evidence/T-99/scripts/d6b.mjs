import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
await setup()
const U = join(PEOPLE, 'Bùi Hữu Cường.md')
const { app, win, errs } = await launch()
const btn = (n) => win.getByRole('button', { name: n, exact: true })
const ask = () => win.getByText('Bỏ chữ chưa lưu?').count()
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('CHƯA LƯU 123')
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tuần này', exact: true }).click(); await win.waitForTimeout(300); console.log('[6d] rail click ask:', await ask())
await win.keyboard.press('Escape'); await win.waitForTimeout(200); console.log('[6d] after Escape value:', await win.getByLabel('Địa chỉ', { exact: true }).inputValue())
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người', exact: true }).click(); await win.waitForTimeout(300); console.log('[6d] rail Người ask:', await ask())
await win.keyboard.press('Escape'); await win.waitForTimeout(200)
// private note typed unsaved
await btn('Huỷ').click().catch(() => {}); await win.waitForTimeout(300); console.log('[6d] Huỷ asked?', await ask())
if (await ask()) await win.getByRole('button', { name: 'Bỏ và rời đi' }).click().catch(() => {})
await win.waitForTimeout(300)
await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(300)
console.log('[6d] state after Huỷ/Alt+Left: ask', await ask(), 'Địa chỉ field present', await win.getByLabel('Địa chỉ', { exact: true }).count())
if (await ask()) { await win.getByRole('button', { name: 'Bỏ và rời đi' }).click(); await win.waitForTimeout(500) }
console.log('[6d] now on:', JSON.stringify(await win.locator('main').innerText().then(t => t.slice(0, 60))), '| disk has CHƯA LƯU:', (await readFile(U, 'utf8')).includes('CHƯA LƯU'))
// private note typed, unsaved
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
await win.getByLabel('Ghi chú riêng').fill('chưa lưu riêng'); await win.getByRole('button', { name: 'Quay lại' }).click(); await win.waitForTimeout(300)
console.log('[6d] private unsaved + Quay lại ask:', await ask()); await win.getByRole('button', { name: 'Ở lại' }).click(); console.log('private kept:', await win.getByLabel('Ghi chú riêng').inputValue())
await win.keyboard.press('Alt+ArrowLeft'); await win.getByRole('button', { name: 'Bỏ và rời đi' }).click(); await win.waitForTimeout(300)
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong'); await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(400)
console.log('[6d] nothing typed, Alt+Left asks?', await ask(), '| on:', JSON.stringify(await win.locator('main').innerText().then(t => t.slice(0, 40))))
console.log('errs', JSON.stringify(errs)); await app.close()
