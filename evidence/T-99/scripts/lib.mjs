import { _electron } from '@playwright/test'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
export const HUB = join(process.env.TEMP, 'cm99'), UD = join(process.env.TEMP, 'cm99-ud')
export const PKG = join(HUB, 'Hội Thánh Ân Điển'), VAULT = join(PKG, 'Vault'), PEOPLE = join(VAULT, 'Người')
export const EV = 'F:/Church Manager App/evidence/T-99'
export const MAIN = 'F:/Church Manager App/out/main/index.js'
export async function setup() {
  await mkdir(UD, { recursive: true })
  const id = JSON.parse(await readFile(join(VAULT, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(HUB, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Ân Điển', dir: PKG, archived: false }]))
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
export async function openPerson(win, name, search, head) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await win.getByRole('heading', { name: head || name, exact: true }).waitFor()
}
