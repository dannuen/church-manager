// Throwaway tester driver (T-152). usage: CM_S=<temp dir holding out/ and Hub/> node <script>
import { _electron } from '@playwright/test'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
export const S = process.env.CM_S, E = 'F:/Church Manager App/evidence/T-152'
export const hub = join(S, 'Hub'), userData = join(S, 'userData')
const church = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0]
export const vault = join(church.dir, 'Vault')
mkdirSync(userData, { recursive: true })
writeFileSync(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: church.id }))
export const rd = (f, n) => readFileSync(join(vault, f, n + '.md'), 'utf8')
export const wr = (f, n, t) => writeFileSync(join(vault, f, n + '.md'), t)
export const logText = () => { try { return readdirSync(join(vault, '_log')).map(f => readFileSync(join(vault, '_log', f), 'utf8')).join('') } catch { return '' } }
export async function start(tag) {
  const app = await _electron.launch({ args: [join(S, 'out', 'main', 'index.js'), `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const rec = s => appendFileSync(join(E, `console-network-${tag}.log`), s + '\n')
  rec('--- start')
  win.on('console', m => rec(`console.${m.type()}: ${m.text()}`))
  win.on('pageerror', e => rec('PAGEERROR: ' + e.message))
  win.context().on('request', r => { if (!/^(file|devtools|data):/.test(r.url())) rec('NET: ' + r.url()) })
  win.setDefaultTimeout(8000)
  const nav = n => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click()
  const shot = n => win.screenshot({ path: join(E, 'shots', n + '.png'), fullPage: true })
  const size = (w, h) => app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setFullScreen(false); b.setContentSize(w, h) }, [w, h])
  return { app, win, nav, shot, size }
}
