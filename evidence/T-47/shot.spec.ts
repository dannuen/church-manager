// Throwaway: screenshot of the warning (fake church in temp). Run: npx playwright test --config=evidence/T-47/shot.config.ts
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
test('shot', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t47-')), hub = join(root, 'Hub'), ud = join(root, 'ud')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(ud)
  const pkg = await makeFakeChurch(hub, { people: 100, name: 'Tam Dân' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${ud}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('100')
  await win.screenshot({ path: 'evidence/T-47/01-no-broken.png' })
  await writeFile(join(pkg, 'Vault', 'Người', 'Lê Văn Hỏng.md'), '---\nho_ten: [x\n---\n')
  await writeFile(join(pkg, 'Vault', 'Người', 'Trần Thị Lỗi.md'), '---\n- a\n---\n')
  await expect(win.locator('.warn')).toContainText('2 ghi chú', { timeout: 3000 })
  await win.screenshot({ path: 'evidence/T-47/02-warning-closed.png' })
  await win.locator('.warn summary').focus(); await win.keyboard.press('Enter')
  await win.screenshot({ path: 'evidence/T-47/03-warning-open-by-keyboard.png' })
  await app.close(); await rm(root, { recursive: true, force: true })
})
