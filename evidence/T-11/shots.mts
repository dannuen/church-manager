// Throwaway evidence script (T-11): 1,000-person fake church in a temp folder, screenshots of the window.
import { _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const out = resolve('evidence/T-11')
const root = await mkdtemp(join(tmpdir(), 'cm-shots-'))
const hub = join(root, 'Hub'), ud = join(root, 'ud')
await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(ud)
const pkg = await makeFakeChurch(hub, { people: 1000 })
const info = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8'))
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: info.id, name: info.name, dir: pkg, archived: false }]))
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
await win.waitForSelector('button')
await win.screenshot({ path: join(out, '1-start.png') })
await win.getByRole('button', { name: info.name }).click()
await win.locator('.big').getByText('1000').waitFor()
await win.screenshot({ path: join(out, '2-dashboard-1000.png') })
await writeFile(join(pkg, 'Vault', 'Người', 'Đỗ Thị Mới.md'), '---\nho_ten: Đỗ Thị Mới\n---\n')
const t0 = Date.now()
await win.locator('.big').getByText('1001').waitFor({ timeout: 2000 })
console.log(`tile 1000 -> 1001 in ${Date.now() - t0} ms`)
await win.screenshot({ path: join(out, '3-dashboard-1001.png') })
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await win.screenshot({ path: join(out, '4-edit-mode.png') })
await app.close()
const log = await readFile(join(pkg, 'Vault', '_log', `${new Date().toISOString().slice(0, 7)}.md`), 'utf8')
console.log('log:', log.trim())
await rm(root, { recursive: true, force: true })
