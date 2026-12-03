import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm76b'), pkg = join(T, 'Hội Thánh Ân Điển'), vault = join(pkg, 'Vault')
const EV = 'F:/Church Manager App/evidence/T-76'
const ud = join(process.env.TEMP, 'cm76b-ud'); await mkdir(ud, { recursive: true })
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: T, lastChurch: id }))
const git = a => execSync('git ' + a, { cwd: vault, encoding: 'utf8' }).trim()
const rd = f => readFile(join(vault, 'Danh sách', f + '.md'), 'utf8')
const logs = async () => { const fs = await readdir(join(vault, '_log')).catch(() => []); let o = []; for (const f of fs) o.push(...(await readFile(join(vault, '_log', f), 'utf8')).split('\n').filter(l => l.startsWith('- '))); return o }
const say = (...a) => console.log(...a)
const app = await _electron.launch({ args: ['out/main/index.js', `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
const errs = []; win.on('console', m => { if (['error','warning'].includes(m.type())) errs.push(m.type()+': '+m.text()) }); win.on('pageerror', e => errs.push('pageerror: '+e.message))
await win.waitForSelector('.tile[data-module="people"] .big')
const count0 = await win.locator('.tile[data-module="people"] .big').innerText(); say('people tile before', count0)
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
await win.waitForTimeout(500); await win.screenshot({ path: EV + '/01-lists-desktop.png', fullPage: true })
const B = (n) => win.getByRole('button', { name: n, exact: true })
const alert = async () => (await win.getByRole('alert').allInnerTexts()).join(' | ')
// ---- add / rename / hide / show in each list
const snap = async n => { await win.waitForTimeout(400); await win.screenshot({ path: `${EV}/${n}.png` }) }
const waitBtn = (n, to = 25000) => B(n).waitFor({ timeout: to })
const stat = async () => { const s = git('status --short'); return s ? s.split('\n') : [] }
let L0 = (await logs()).length
await B('Đổi tên Khách').click()
const rb = win.getByRole('textbox', { name: 'Tên mới cho Khách' })
await rb.fill('   '); await rb.press('Enter'); await win.waitForTimeout(300); say('C empty alert:', await alert())
await rb.fill('Thân hữu'); await rb.press('Enter'); await win.waitForTimeout(300); say('C taken alert:', await alert()); await snap('06-taken-name')
say('C git status:', JSON.stringify(await stat()), 'new log lines', (await logs()).length - L0)
await rb.press('Escape'); await win.waitForTimeout(300); say('C after Escape box visible:', await rb.isVisible().catch(() => false), 'Khách still listed', await B('Đổi tên Khách').isVisible())
say('D Khách Ẩn disabled:', await B('Ẩn Khách').isDisabled())
await B('Ẩn Liên hệ').click(); await waitBtn('Hiện Liên hệ')
say('D Ngoài: after hiding Liên hệ, Ẩn Thân hữu disabled:', await B('Ẩn Thân hữu').isDisabled()); await snap('08-last-status-disabled')
await B('Hiện Liên hệ').click(); await waitBtn('Ẩn Liên hệ')
const order = async () => (await readFile(join(vault, 'Danh sách', 'Trạng thái.md'), 'utf8')).split('\n').slice(1, 14).map(s => s.trim()).filter(Boolean).join(',')
say('E before:', await order())
await B('Xuống Tân tín hữu').click(); await win.waitForTimeout(900); say('E after Xuống:', await order())
await B('Lên Tân tín hữu').click(); await win.waitForTimeout(900); say('E after Lên:', await order())
say('E first Lên disabled:', await B('Lên Tân tín hữu').isDisabled(), '| last Xuống (Tín hữu) disabled:', await B('Xuống Tín hữu').isDisabled(), '| Khách Lên/Xuống disabled:', await B('Lên Khách').isDisabled(), await B('Xuống Khách').isDisabled())
say('E log:', JSON.stringify((await logs()).slice(L0)), 'git status:', JSON.stringify(await stat()))
// keyboard: Enter / Escape / focus ring
await B('Đổi tên Mục sư').count()
await B('Đổi tên Tín hữu').focus(); await win.keyboard.press('Enter'); const r2 = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' })
say('K rename box focused after Enter on button:', await r2.evaluate(e => e === document.activeElement), 'outline of box:', await r2.evaluate(e => getComputedStyle(e).outlineStyle + '/' + getComputedStyle(e).boxShadow.slice(0, 30)))
await win.keyboard.press('Escape'); say('K Escape closes:', !(await r2.isVisible().catch(() => false)))
// case-variant rename (observation)
await B('Đổi tên Khách').click(); const r3 = win.getByRole('textbox', { name: 'Tên mới cho Khách' }); await r3.fill('thân hữu'); await r3.press('Enter'); await win.waitForTimeout(1500)
say('X case-variant rename "thân hữu" next to "Thân hữu": alert=', await alert(), 'renamed=', await B('Đổi tên thân hữu').isVisible().catch(() => false))
await app.close(); process.exit(0)
