// throwaway driver: real Electron window + real native dialog (no stubs). usage: node drive.mjs <scenario>
import { _electron } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
const T = 'C:/Users/danng/AppData/Local/Temp/t129', EV = 'F:/Church Manager App/evidence/T-129'
const MAIN = `${T}/wt/out/main/index.js`
const hub = `${T}/church`, userData = `${T}/userData`
const pkg = `${hub}/Hội Thánh Ân Điển`
mkdirSync(`${userData}`, { recursive: true })
const id = JSON.parse(readFileSync(`${pkg}/Vault/_app/church.json`, 'utf8')).id
writeFileSync(`${userData}/settings.json`, JSON.stringify({ hubDir: hub, lastChurch: id }))
const dlg = (a, arg = '') => { try { return execFileSync('powershell', ['-NoProfile', '-File', `${EV}/dlg.ps1`, a, arg], { encoding: 'utf8' }).trim() } catch (e) { return 'ERR ' + (e.stdout || e.message) } }
const log = []; const say = s => { console.log(s); log.push(s) }
const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
const win = await app.firstWindow()
const errs = []; win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) }); win.on('pageerror', e => errs.push('pageerror: ' + e.message))
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
await win.locator('.people-table').waitFor()
const first = win.locator('.people-table tbody tr button').first()
const name = await first.innerText(); say('person: ' + name)
await first.click()
await win.getByRole('button', { name: 'Sửa' }).first().click()
const box = win.getByLabel('Ảnh (tệp trong thư mục ảnh)'), pick = win.getByRole('button', { name: 'Chọn ảnh…' })
say('box before: ' + JSON.stringify(await box.inputValue()))
await win.screenshot({ path: `${EV}/01-edit-form-before.png` })
const sc = await import(`./scen-${process.argv[2]}.mjs`)
await sc.run({ app, win, box, pick, dlg, say, EV, errs, name })
writeFileSync(`${EV}/log-${process.argv[2]}.txt`, log.join('\n') + '\nCONSOLE/PAGE ERRORS: ' + JSON.stringify(errs, null, 1) + '\n')
await app.close().catch(() => {})
