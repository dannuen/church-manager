// T-100: time the Lists-page rename of Tín hữu on a 1,000-person fake church in the real window (like T-99's script).
// Usage: node evidence/T-100/window-rename-time.mjs [label]. Needs `npm run build`. Fake data in os.tmpdir() only.
import { _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
const root = await mkdtemp(join(tmpdir(), 'cm-t100-win-'))
const hub = join(root, 'Hub'), ud = join(root, 'ud')
await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(ud)
execSync(`npx tsx scripts/fake-church.ts "${hub}"`, { stdio: 'ignore' })
const { readdirSync } = await import('node:fs')
const pkg = join(hub, readdirSync(hub).find(n => n.startsWith('Hội')))
const vault = join(pkg, 'Vault')
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'X', dir: pkg, archived: false }]))
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${ud}`] })
app.process().stdout.on('data', d => process.stdout.write(String(d).split('\n').filter(l => l.includes('DEBUG-t100')).map(l => l + '\n').join('')))
const win = await app.firstWindow()
await win.waitForSelector('.tile[data-module="people"] .big')
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
const B = n => win.getByRole('button', { name: n, exact: true })
await B('Đổi tên Tín hữu').click()
const rb = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' }); await rb.fill('Tín hữu chính thức')
const t0 = Date.now(); await rb.press('Enter')
await B('Đổi tên Tín hữu chính thức').waitFor({ timeout: 300000 })
console.log(`${process.argv[2] ?? ''} rename took ms ${Date.now() - t0}`)
await app.close()
await rm(root, { recursive: true, force: true })
