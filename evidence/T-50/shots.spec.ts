// T-50 evidence (not app code): the band at 420 px and 1280 px with keyboard focus on Đổi Hội Thánh. Fake data in os.tmpdir() only.
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

test('band screenshots', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t50-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const name = 'Tin Lành Nguyễn Tri Phương Quận Mười'
  const pkg = await makeFakeChurch(hub, { people: 5, name })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name, dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  try {
    const win = await app.firstWindow()
    await expect(win.locator('.band')).toContainText('Hội Thánh')
    // Tab from the top of the page until the button has focus
    let n = 0
    while (!(await win.getByRole('button', { name: 'Đổi Hội Thánh' }).evaluate(e => e === document.activeElement)) && n++ < 20) await win.keyboard.press('Tab')
    console.log('Tab presses to reach Đổi Hội Thánh:', n + 1)
    for (const w of [1280, 420]) {
      await win.setViewportSize({ width: w, height: 720 })
      await win.screenshot({ path: `evidence/T-50/band-${w}.png` })
    }
    await win.keyboard.press('Enter')
    await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
    await win.screenshot({ path: 'evidence/T-50/start-after.png' })
  } finally {
    await app.close().catch(() => {})
    await rm(root, { recursive: true, force: true }).catch(() => {})
  }
})
