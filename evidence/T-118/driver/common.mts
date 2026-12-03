import { pathToFileURL } from 'node:url'
import { _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const WT = process.env.WT!
// @ts-ignore
const { makeFakeChurch } = await import(pathToFileURL(WT + '/scripts/fake-church.ts').href)
export const EV = 'F:/Church Manager App/evidence/T-118'
export async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'cm-t118-run-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  const vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  return { root, hub, userData, vault }
}
export async function launch(userData: string, opts: { width?: number; height?: number } = {}) {
  const app = await _electron.launch({ args: [WT + '/out/main/index.js', `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const log: string[] = []
  win.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(`[${m.type()}] ${m.text()}`) })
  win.on('pageerror', e => log.push(`[pageerror] ${e.message}`))
  win.on('requestfailed', r => log.push(`[requestfailed] ${r.url()}`))
  if (opts.width) await app.evaluate(({ BrowserWindow }, o) => BrowserWindow.getAllWindows()[0].setSize(o.w, o.h), { w: opts.width, h: opts.height ?? 800 })
  return { app, win, log }
}
export async function openFamilies(win: Page) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('heading', { name: 'Gia đình', exact: true }).waitFor()
}
export const shot = (win: Page, name: string) => win.screenshot({ path: `${EV}/${name}.png` })
export const R: string[] = []
export const rec = (s: string) => { console.log(s); R.push(s) }
export { readdir, readFile, writeFile, join }
