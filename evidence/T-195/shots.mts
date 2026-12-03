// Throwaway (T-195): rail and Thăm tuần này tile in a 1280 × 680 and a 1280 × 736 window, fake church in %TEMP%.
// Run: npx tsx evidence/T-195/shots.mts (after npm run build).
import { _electron } from '@playwright/test'
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const root = join(tmpdir(), 'agent-team', 'T-195')
await rm(root, { recursive: true, force: true })
const hub = join(root, 'Hub'), userData = join(root, 'userData')
await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
const pkg = await makeFakeChurch(hub, { people: 200, name: 'Tam Dân' })
const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
const win = await app.firstWindow()
await win.locator('.tile[data-module="care-week"] li').first().waitFor()
for (const [w, h] of [[1280, 680], [1280, 736]]) {
  await app.evaluate(({ BrowserWindow }, s) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(s[0], s[1]) }, [w, h])
  await win.waitForTimeout(600)
  const m = await win.evaluate(() => {
    const rail = document.querySelector('.rail')!, last = [...rail.querySelectorAll('.rail-item')].at(-1)!
    const t = document.querySelector('.tile[data-module="care-week"]')!
    const band = [...t.querySelectorAll('.hero-art')].find(e => getComputedStyle(e).display !== 'none')!.getBoundingClientRect()
    return { win: [innerWidth, innerHeight], rail: [rail.scrollHeight, rail.clientHeight], last: [last.getAttribute('aria-label'), Math.round(last.getBoundingClientRect().bottom)],
      progressGap: Math.round(t.querySelector('.care-week-count')!.getBoundingClientRect().top - band.bottom) }
  })
  console.log(JSON.stringify(m))
  await win.screenshot({ path: resolve(`evidence/T-195/dashboard-${w}x${h}.png`) })
  const t = (await win.locator('.tile[data-module="care-week"]').boundingBox())!
  await win.screenshot({ path: resolve(`evidence/T-195/care-tile-progress-${w}x${h}.png`), clip: { x: t.x, y: t.y, width: t.width, height: 140 } })
}
await app.close()
await rm(root, { recursive: true, force: true })
