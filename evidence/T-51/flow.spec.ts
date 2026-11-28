// T-51 Tester script (throwaway). Fake data in os.tmpdir() only; own userData folder.
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { makeFakeChurch } from '../../scripts/fake-church'

const E = 'evidence/T-51/'
const log: string[] = []
const say = (s: string) => { console.log(s); log.push(s) }
async function snap(dir: string, base = dir, out: Record<string, string> = {}) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name)
    if (d.isDirectory()) await snap(p, base, out)
    else if (!p.includes('.git')) out[p.slice(base.length)] = createHash('sha1').update(await readFile(p)).digest('hex')
  }
  return out
}
const diff = (a: Record<string, string>, b: Record<string, string>) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k])

test('flow', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t51-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData'), parent2 = join(root, 'Noi Moi')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(parent2)
  const pkg1 = await makeFakeChurch(hub, { people: 100, name: 'Ân Điển' })
  const id1 = JSON.parse(await readFile(join(pkg1, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id: id1, name: 'Ân Điển', dir: pkg1, archived: false }]))
  const git = (cwd: string, c: string) => execSync('git ' + c, { cwd, encoding: 'utf8' })
  git(join(pkg1, 'Vault'), 'init -q'); git(join(pkg1, 'Vault'), 'add -A'); git(join(pkg1, 'Vault'), '-c user.name=t -c user.email=t@t commit -qm start')
  const before1 = await snap(pkg1)

  const launch = () => _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  const stub = (app: any, dir: string) => app.evaluate(({ dialog }: any, d: string) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [d] })) as any }, dir)
  const errs: string[] = []
  const watch = (win: any) => { win.on('console', (m: any) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) }); win.on('pageerror', (e: any) => errs.push('pageerror: ' + e.message)) }
  const raw = async (win: any, where: string) => {
    const t = await win.locator('body').innerText()
    say(`raw-error-text ${where}: ${/ENOENT|EACCES|Error:|undefined|\[object|TypeError/.test(t) ? 'FOUND' : 'none'}`)
  }

  let app = await launch(); let win = await app.firstWindow(); watch(win)
  await win.setViewportSize({ width: 1280, height: 720 })
  await expect(win.getByRole('button', { name: 'Chọn thư mục Hub' })).toBeVisible()
  await win.screenshot({ path: E + '01-first-start-1280.png' })
  await stub(app, hub)
  await win.getByRole('button', { name: 'Chọn thư mục Hub' }).click()
  await win.getByRole('button', { name: 'Ân Điển' }).click()
  await expect(win.locator('.band')).toContainText('Hội Thánh Ân Điển')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('100')
  say('US1: church 1 opened, band shows name, people tile 100, cells=' + await win.locator('.cell').count())
  await win.screenshot({ path: E + '02-church1-open-1280.png' })
  await app.close()

  app = await launch(); win = await app.firstWindow(); watch(win)
  await win.setViewportSize({ width: 1280, height: 720 })
  await expect(win.locator('.band')).toContainText('Hội Thánh Ân Điển')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('100')
  say('restart: church 1 opened straight away, people 100')
  await win.screenshot({ path: E + '03-restart-straight-open-1280.png' })

  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  await expect(win.locator('.band')).toHaveCount(0)
  say('Đổi Hội Thánh (mouse): start screen; list: ' + (await win.locator('ul.list li').allInnerTexts()).join('|'))
  await win.screenshot({ path: E + '04-start-after-leave-1280.png' })
  await raw(win, 'start screen')

  await stub(app, parent2)
  await win.getByLabel('Tên Hội Thánh mới').fill('Thử Nghiệm Hai')
  await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).dblclick()
  await expect(win.locator('.band')).toContainText('Hội Thánh Thử Nghiệm Hai')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('0')
  say('church 2 made+opened, people 0; parent2: ' + (await readdir(parent2)).join('|'))
  say('church 2 package: ' + (await readdir(join(parent2, 'Hội Thánh Thử Nghiệm Hai'))).join('|'))
  const list = JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
  say('hub list: ' + list.map((c: any) => c.name).join('|') + ' count=' + list.length)
  await win.screenshot({ path: E + '05-church2-open-1280.png' })
  await raw(win, 'church 2')
  const pkg2 = join(parent2, 'Hội Thánh Thử Nghiệm Hai')
  git(join(pkg2, 'Vault'), 'init -q'); git(join(pkg2, 'Vault'), 'add -A'); git(join(pkg2, 'Vault'), '-c user.name=t -c user.email=t@t commit -qm start')
  const before2 = await snap(pkg2)

  let n = 0
  while (!(await win.getByRole('button', { name: 'Đổi Hội Thánh' }).evaluate((e: any) => e === document.activeElement)) && n++ < 30) await win.keyboard.press('Tab')
  say('Tab presses to reach button: ' + (n + 1))
  say('focus style: ' + await win.getByRole('button', { name: 'Đổi Hội Thánh' }).evaluate((e: any) => { const s = getComputedStyle(e); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor + ' | shadow ' + s.boxShadow }))
  await win.screenshot({ path: E + '06-focus-ring-1280.png' })
  await win.keyboard.press('Enter')
  await expect(win.getByRole('button', { name: 'Tạo Hội Thánh mới' })).toBeVisible()
  say('keyboard Enter: start screen; list: ' + (await win.locator('ul.list li').allInnerTexts()).join('|'))
  await win.screenshot({ path: E + '07-start-two-churches-1280.png' })
  await win.getByRole('button', { name: 'Ân Điển' }).click()
  await expect(win.locator('.band')).toContainText('Hội Thánh Ân Điển')
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('100')
  say('switched back to church 1: people 100')
  await win.screenshot({ path: E + '08-back-church1-1280.png' })
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).focus(); await win.keyboard.press('Space')
  await win.getByRole('button', { name: 'Thử Nghiệm Hai' }).click()
  await expect(win.locator('.tile[data-module="people"] .big')).toHaveText('0')
  say('Space key works; church 2 reopened from list: people 0')

  await win.setViewportSize({ width: 420, height: 800 })
  await win.screenshot({ path: E + '09-church2-420.png' })
  say('420px church view: ' + JSON.stringify(await win.evaluate(() => {
    const r = (document.querySelector('.leave') as HTMLElement).getBoundingClientRect()
    return { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, btnWxH: [Math.round(r.width), Math.round(r.height)], btnRight: Math.round(r.right) }
  })))
  await win.getByRole('button', { name: 'Đổi Hội Thánh' }).click()
  await win.screenshot({ path: E + '10-start-420.png' })
  say('420px start screen: ' + JSON.stringify(await win.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }))))
  say('start-screen controls:\n' + (await win.evaluate(() => [...document.querySelectorAll('button,input')].map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return `${e.tagName} "${(e.textContent || (e as any).placeholder || '').trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)} color ${s.color} bg ${s.backgroundColor}` }))).join('\n'))
  await win.setViewportSize({ width: 1280, height: 720 })
  await win.getByRole('button', { name: 'Ân Điển' }).click()
  await expect(win.locator('.band')).toBeVisible()
  say(await win.evaluate(() => { const b = document.querySelector('.leave') as HTMLElement; const s = getComputedStyle(b), bd = getComputedStyle(document.querySelector('.band')!); const r = b.getBoundingClientRect(); return `leave btn ${Math.round(r.width)}x${Math.round(r.height)} color ${s.color} bg ${s.backgroundColor} font ${s.fontSize}; band bg ${bd.backgroundColor} color ${bd.color}` }))
  await app.close()

  app = await launch(); win = await app.firstWindow(); watch(win)
  await expect(win.locator('.band')).toContainText('Hội Thánh Ân Điển')
  say('after restart: last church (1) opened straight away')
  await app.close()

  const after1 = await snap(pkg1), after2 = await snap(pkg2)
  say('church1 changed files: ' + JSON.stringify(diff(before1, after1)))
  say('church2 changed files: ' + JSON.stringify(diff(before2, after2)))
  say('git status church1:\n' + git(join(pkg1, 'Vault'), 'status --short'))
  say('git status church2:\n' + git(join(pkg2, 'Vault'), 'status --short'))
  say('settings.json: ' + await readFile(join(userData, 'settings.json'), 'utf8'))
  say('console/page errors:\n' + (errs.join('\n') || '(none)'))
  await writeFile(E + 'flow-log.txt', log.join('\n'))
  await rm(root, { recursive: true, force: true })
})
