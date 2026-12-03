import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm99d'), pkg = join(T, 'Hội Thánh Ân Điển'), vault = join(pkg, 'Vault')
const ud = join(process.env.TEMP, 'cm99d-ud'); await mkdir(ud, { recursive: true })
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: T, lastChurch: id }))
const app = await _electron.launch({ args: ['out/main/index.js', `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
await win.waitForSelector('.tile[data-module="people"] .big')
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
const B = n => win.getByRole('button', { name: n, exact: true })
await B('Đổi tên Tín hữu').click()
const rb = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' }); await rb.fill('Tín hữu chính thức')
const t0 = Date.now(); await rb.press('Enter')
await win.waitForTimeout(500); await win.screenshot({ path: 'F:/Church Manager App/evidence/T-99/lists-rename-saving-run2.png' })
console.log('saving text:', JSON.stringify(await win.getByText('Đang lưu').allInnerTexts()))
await B('Đổi tên Tín hữu chính thức').waitFor({ timeout: 300000 })
console.log('rename took ms', Date.now() - t0)
await win.waitForTimeout(500); await win.screenshot({ path: 'F:/Church Manager App/evidence/T-99/lists-rename-done-run2.png' })
await app.close()
