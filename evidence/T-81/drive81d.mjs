import { _electron } from '@playwright/test'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm81'), ud = join(process.env.TEMP, 'cm81-ud'); const PEOPLE = join(T, 'Hội Thánh Ân Điển', 'Vault', 'Người')
const EV = 'F:/Church Manager App/evidence/T-81'
const f = 'Bùi Hữu Cường.md'; const o = await readFile(join(PEOPLE, f), 'utf8')
await writeFile(join(PEOPLE, f), o.replace(/^ngay_sinh:/m, 'dien_thoai:\n  - nhan: Nhà\n    so: 0901 234 567\n  - nhan: Di động\n    so: "0912 345 678"\nngay_sinh:'))
const app = await _electron.launch({ args: [join(process.env.TEMP, 'cm81src', 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow(); const errs = []; win.on('console', m => { if (['error','warning'].includes(m.type())) errs.push(m.text()) }); win.on('pageerror', e => errs.push(e.message))
await win.waitForSelector('.tile[data-module="people"] .big'); await win.waitForTimeout(800)
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click(); await win.waitForSelector('.people-table')
await win.getByRole('button', { name: 'Tất cả', exact: true }).click()
console.log('after restart: Lê Thị Mai rows', await win.locator('.people-table tbody tr', { hasText: 'Lê Thị Mai' }).count(), 'header', await win.locator('main').innerText().then(t => (t.match(/\d+ người/) || [])[0]))
const q = win.locator('input[type=search], input[placeholder*="Tìm"]').first()
await q.fill('0901'); await win.waitForTimeout(300); console.log('search 0901 rows', await win.locator('.people-table tbody tr').count(), JSON.stringify(await win.locator('.people-table tbody tr').allInnerTexts()))
await win.screenshot({ path: `${EV}/40-phone-column.png` })
await q.fill('')
// keyboard: tab through the toolbar, report focus ring
const seq = []
await q.focus()
for (let i = 0; i < 8; i++) { await win.keyboard.press('Tab'); seq.push(await win.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 20) + ' ring=' + c.outlineStyle + '/' + c.outlineWidth + (c.boxShadow !== 'none' ? '+shadow' : '') })) }
console.log('tab order after search:', JSON.stringify(seq))
// Enter on filter via keyboard
await win.getByRole('button', { name: 'Ngoài', exact: true }).focus(); await win.keyboard.press('Enter'); await win.waitForTimeout(200); console.log('Enter on Ngoài: header', (await win.locator('main').innerText().then(t => (t.match(/\d+ người/) || [])[0])))
await win.screenshot({ path: `${EV}/41-focus-filter.png` })
// Thêm người by keyboard: Enter submits? Escape closes?
await win.getByRole('button', { name: 'Thêm người', exact: true }).focus(); await win.keyboard.press('Enter'); await win.waitForTimeout(200)
console.log('form open via Enter; focused field:', await win.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.id || document.activeElement.tagName))
await win.screenshot({ path: `${EV}/43-form-opened-by-keyboard.png` })
await win.keyboard.press('Escape'); await win.waitForTimeout(300); console.log('Escape closes form:', await win.getByLabel('Họ tên', { exact: true }).count() === 0)
if (await win.getByLabel('Họ tên', { exact: true }).count()) { await win.getByRole('button', { name: 'Huỷ', exact: true }).click(); await win.waitForTimeout(300) }
console.log('Thêm người button back after Huỷ:', await win.getByRole('button', { name: 'Thêm người', exact: true }).count())
await win.getByRole('button', { name: 'Thêm người', exact: true }).click(); await win.getByLabel('Họ tên', { exact: true }).fill('Nguyễn Văn Enter'); await win.keyboard.press('Enter'); await win.waitForTimeout(800)
console.log('Enter in name field saves:', (await readdir(PEOPLE)).includes('Nguyễn Văn Enter.md'))
// very long name
await win.getByRole('button', { name: 'Thêm người', exact: true }).click(); const long = 'Nguyễn ' + 'Trương '.repeat(60) + 'Dài'; await win.getByLabel('Họ tên', { exact: true }).fill(long); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(900)
console.log('long name(%d chars): alert', long.length, JSON.stringify((await win.getByRole('alert').allInnerTexts()).join('|')), 'file made', (await readdir(PEOPLE)).some(x => x.startsWith('Nguyễn Trương Trương')))
await win.screenshot({ path: `${EV}/42-long-name.png` })
console.log('errors', JSON.stringify(errs))
await app.close(); await writeFile(join(PEOPLE, f), o)
