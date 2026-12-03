import { setup, launch, openPerson, PEOPLE, VAULT, PKG, HUB, EV } from './lib.mjs'
import { readFile, readdir, stat } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join, dirname } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t ${c}`) } catch (e) { return '' } }
const id = await setup(); git('add -A'); git('commit -qm e5')
const { app, win, errs } = await launch()
const btn = (n) => win.getByRole('button', { name: n, exact: true })
const alerts = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
async function listDir(d) { return (await readdir(d)).sort() }
const before = { vault: await listDir(VAULT), pkg: await listDir(PKG), hub: await listDir(HUB), priv: await listDir(join(HUB, 'private', id)), people: (await listDir(PEOPLE)).length }
await openPerson(win, 'Sửa Ngoài', 'sua ngoai')
await win.getByLabel('Ghi chú riêng').fill('riêng thử ../x')
await btn('Lưu ghi chú riêng').click(); await win.waitForTimeout(500)
for (const bad of ['../x', '..\\x', 'a/../../x', 'C:\\x', '  ', 'x/..']) {
  await btn('Sửa').click(); await win.getByLabel('Họ tên', { exact: true }).fill(bad); await btn('Lưu').click(); await win.waitForTimeout(600)
  console.log(`[../x] name ${JSON.stringify(bad)} -> alerts`, await alerts(), '| still in form', await win.getByLabel('Họ tên', { exact: true }).count())
  await btn('Huỷ').click(); await win.waitForTimeout(300); if (await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).count()) await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).click(); await win.waitForTimeout(300)
}
console.log('git status after bad renames:', JSON.stringify(sh('git status --short')))
const after = { vault: await listDir(VAULT), pkg: await listDir(PKG), hub: await listDir(HUB), priv: await listDir(join(HUB, 'private', id)), people: (await listDir(PEOPLE)).length }
console.log('dirs unchanged:', JSON.stringify(before) === JSON.stringify(after))
const ex = async p => stat(p).then(() => true, () => false)
console.log('stray x files:', await ex(join(PKG, 'x.md')), await ex(join(PKG, '..', 'x.md')), await ex(join(HUB, 'x.md')), await ex(join(VAULT, 'x.md')), await ex(join(HUB, 'private', 'x.md')), await ex(join(HUB, 'private', id, 'x.md')))
// double click Lưu, Escape
await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('Đôi Lần 1'); await btn('Lưu').dblclick(); await win.waitForTimeout(900)
console.log('[dblclick] log lines for Sửa Ngoài:', (sh('cat _log/2026-11.md').match(/Sửa người Sửa Ngoài/g) || []).length, '| alerts', await alerts())
await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('gõ rồi Escape'); await win.keyboard.press('Escape'); await win.waitForTimeout(300)
console.log('[Escape in Sửa with typed text] ask:', await win.getByText('Bỏ chữ chưa lưu?').count(), '| form still open:', await win.getByLabel('Địa chỉ', { exact: true }).count())
// Vault word & layout, desktop
const texts = {}
await win.screenshot({ path: `${EV}/40-person-edit-escape.png` })
if (await win.getByText('Bỏ chữ chưa lưu?').count()) await win.getByRole('button', { name: 'Ở lại' }).click()
else await btn('Huỷ').click()
await win.waitForTimeout(300)
texts.person = await win.locator('body').innerText()
// phone width
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(300, 400); w.setSize(420, 800) })
await win.waitForTimeout(600)
console.log('inner width', await win.evaluate(() => innerWidth), 'scrollWidth', await win.evaluate(() => document.documentElement.scrollWidth))
await win.screenshot({ path: `${EV}/41-person-phone-420.png`, fullPage: true })
await btn('Sửa').click(); await win.waitForTimeout(400)
await win.screenshot({ path: `${EV}/42-person-edit-phone-420.png`, fullPage: true })
console.log('edit form scrollWidth', await win.evaluate(() => document.documentElement.scrollWidth), 'main scrollWidth', await win.evaluate(() => { const m = document.querySelector('main'); return m ? m.scrollWidth + '/' + m.clientWidth : 'n/a' }))
await btn('Huỷ').click(); await win.waitForTimeout(300); if (await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).count()) await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).click(); await win.waitForTimeout(300)
await win.getByRole('button', { name: 'Đổi trạng thái' }).click(); await win.waitForTimeout(300); await win.screenshot({ path: `${EV}/43-status-form-phone-420.png`, fullPage: true })
await win.getByRole('form', { name: 'Đổi trạng thái' }).getByRole('button', { name: 'Huỷ' }).click().catch(() => {})
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setSize(1267, 740) }); await win.waitForTimeout(500)
for (const [k, v] of Object.entries(texts)) console.log(`word Vault on ${k}:`, /vault/i.test(v))
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách', exact: true }).click(); await win.waitForTimeout(500)
console.log('word Vault on Danh sách:', /vault/i.test(await win.locator('body').innerText()))
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ', exact: true }).click(); await win.waitForTimeout(500)
console.log('word Vault on dashboard:', /vault/i.test(await win.locator('body').innerText()))
console.log('errs', JSON.stringify(errs)); await app.close()
