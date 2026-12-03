import { _electron } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
export const T = path.join(os.tmpdir(), 'agent-team', 'T-155', 'run2')
export const E = 'F:/Church Manager App/evidence/T-155'
export const log = (...a) => console.log(...a)
export const vaultOf = n => { const h = path.join(T, n); return path.join(h, fs.readdirSync(h).find(d => d.startsWith('H')), 'Vault') }
export const bcsDir = n => path.join(vaultOf(n), 'Ban Chấp sự')
export const logText = n => { const d = path.join(vaultOf(n), '_log'); return fs.readdirSync(d).map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('') }
export async function launch(church, tag, { size } = {}) {
  const ud = path.join(T, 'ud-' + tag)
  fs.mkdirSync(ud, { recursive: true })
  const app = await _electron.launch({ args: [path.join(T, 'build', 'main', 'index.js'), `--user-data-dir=${ud}`] })
  const win = await app.firstWindow()
  const rec = line => fs.appendFileSync(`${E}/console-network.log`, `[${tag}] ${line}\n`)
  win.on('console', m => rec(`console.${m.type()} ${m.text()}`))
  win.on('pageerror', e => rec(`PAGEERROR ${e.message}`))
  win.on('request', r => { if (!/^(file|data|blob|devtools):/.test(r.url())) rec(`request ${r.url().slice(0, 200)}`) })
  win.on('requestfailed', r => rec(`requestfailed ${r.url().slice(0, 200)}`))
  await win.waitForLoadState()
  await win.waitForTimeout(500)
  if (size) await app.evaluate(({ BrowserWindow }, s) => { const w = BrowserWindow.getAllWindows()[0]; w.unmaximize(); w.setContentSize(s[0], s[1]) }, size)
  const pick = win.getByRole('button', { name: 'Chọn thư mục Hub' })
  if (await pick.count()) {
    await app.evaluate(({ dialog }, dir) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [dir] }) }, path.join(T, church))
    await pick.click()
    await win.waitForTimeout(800)
    log('after pick hub:', (await win.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
  }
  const shot = async n => { await win.waitForTimeout(250); await win.screenshot({ path: `${E}/shots/${n}.png` }) }
  const text = async (sel = '.page') => (await win.locator(sel).first().innerText()).replace(/\n+/g, ' | ')
  const rail = name => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()
  const focused = () => win.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${a.className} "${(a.innerText || a.value || '').slice(0, 40)}"` })
  return { app, win, shot, text, rail, focused }
}
