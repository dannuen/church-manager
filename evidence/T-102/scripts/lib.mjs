import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { execSync } from 'node:child_process'
export const HUB = join(process.env.TEMP, 'cm102'), UD = join(process.env.TEMP, 'cm102-ud')
export const PKG = join(HUB, 'Hội Thánh Ân Điển'), VAULT = join(PKG, 'Vault'), PEOPLE = join(VAULT, 'Người')
export const EV = 'F:/Church Manager App/evidence/T-102'
export const MAIN = 'F:/Church Manager App/out/main/index.js'
export const sh = c => execSync(c, { cwd: PKG, encoding: 'utf8' })
export const git = c => sh(`git -c user.name=t -c user.email=t@t ${c}`)
export async function setup() {
  await mkdir(UD, { recursive: true })
  const id = JSON.parse(await readFile(join(VAULT, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(UD, 'settings.json'), JSON.stringify({ hubDir: HUB, lastChurch: id }))
  return id
}
export async function launch() {
  const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${UD}`] })
  const win = await app.firstWindow(); const errs = []
  win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) }); win.on('pageerror', e => errs.push('pageerror: ' + e.message))
  await win.waitForSelector('.tile[data-module="people"] .big'); await win.waitForTimeout(800)
  return { app, win, errs }
}
export const rail = win => win.getByRole('navigation', { name: 'Các mục' })
