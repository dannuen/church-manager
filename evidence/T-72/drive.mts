import { _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
const E = resolve('evidence/T-72'), log: string[] = []
const root = await mkdtemp(join(tmpdir(), 'cm-t72-'))
const hub = join(root, 'Hub'), ud = join(root, 'ud')
await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(ud)
const pkg = await makeFakeChurch(hub, { people: 100, name: 'Tam Dân' })
const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${ud}`] })
const w = await app.firstWindow()
w.on('console', m => log.push(`console.${m.type()}: ${m.text()}`)); w.on('pageerror', e => log.push('pageerror: ' + e.message))
const say = (s: string) => { log.push('# ' + s); console.log(s) }
const shot = (n: string) => w.screenshot({ path: join(E, n + '.png') })
const rail = w.getByRole('navigation', { name: 'Các mục' })
await w.waitForSelector('.grid'); await shot('01-dashboard')
say('rail items: ' + JSON.stringify(await rail.getByRole('button').allInnerTexts()))
say('rail aria: ' + JSON.stringify(await rail.getByRole('button').evaluateAll(e => e.map(x => x.getAttribute('aria-label')))))
// Tab through rail
await w.evaluate(() => (document.activeElement as HTMLElement)?.blur())
const n = await rail.getByRole('button').count()
for (let i = 0; i < n; i++) { await w.keyboard.press('Tab'); const el = rail.getByRole('button').nth(i)
  say(`tab ${i}: focused=${await el.evaluate(e => e === document.activeElement)} outline=${await el.evaluate(e => { const s = getComputedStyle(e); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor })}`)
  await shot(`02-tab-${i}`) }
// Enter opens focused item
await w.keyboard.press('Enter'); await shot('03-enter-on-last-focused'); say('after Enter on last: ' + (await w.locator('main, .page').first().innerText().catch(()=>'?')).slice(0,80))
await w.keyboard.press('Alt+ArrowLeft')
// Người
await rail.getByRole('button', { name: 'Người' }).click(); await shot('04-nguoi-page')
say('heading: ' + await w.getByRole('heading').allInnerTexts() + ' | body: ' + (await w.locator('body').innerText()).replace(/\n+/g,' / ').slice(0,300))
say('Nguoi aria-current: ' + await rail.getByRole('button', { name: 'Người' }).getAttribute('aria-current'))
await w.keyboard.press('Alt+ArrowLeft'); say('grid visible after Alt+Left: ' + await w.locator('.grid').isVisible()); await shot('05-back-altleft')
await rail.getByRole('button', { name: 'Người' }).click(); await w.getByRole('button', { name: 'Quay lại' }).click()
say('grid visible after Quay lai: ' + await w.locator('.grid').isVisible())
// Alt+Left on dashboard (no history)
await w.keyboard.press('Alt+ArrowLeft'); say('Alt+Left on dashboard: grid ' + await w.locator('.grid').isVisible())
// every rail item
for (let i = 0; i < n; i++) { const b = rail.getByRole('button').nth(i); const nm = await b.getAttribute('aria-label'); await b.click(); await w.waitForTimeout(100)
  say(`rail ${nm}: ` + (await w.locator('body').innerText()).replace(/\n+/g,' / ').slice(0,160)); await shot('06-rail-' + i) }
await rail.getByRole('button', { name: 'Trang chủ' }).click()
// layout edit kept
await w.getByRole('button', { name: 'Sửa bố cục' }).click(); await w.getByRole('button', { name: 'Bỏ ô Tài chính' }).click(); await shot('07-editing')
const before = await w.locator('.tile').count()
await rail.getByRole('button', { name: 'Người' }).click(); await w.getByRole('button', { name: 'Quay lại' }).click(); await shot('08-edit-kept')
say(`tiles before ${before} after ${await w.locator('.tile').count()}, Xong visible ${await w.getByRole('button', { name: 'Xong' }).isVisible()}`)
// double-click rail, rapid back
await rail.getByRole('button', { name: 'Người' }).dblclick(); await w.keyboard.press('Alt+ArrowLeft'); say('after dblclick+1 back, grid visible: ' + await w.locator('.grid').isVisible() + ' (history may need 2 backs)')
await w.keyboard.press('Alt+ArrowLeft'); say('after 2nd back grid: ' + await w.locator('.grid').isVisible())
await w.getByRole('button', { name: 'Hoàn tác' }).click().catch(()=>{}); await w.getByRole('button', { name: 'Xong' }).click(); await w.waitForTimeout(300)
// phone width
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(420, 800)); await w.waitForTimeout(400)
await shot('09-phone-dashboard'); await rail.getByRole('button', { name: 'Người' }).click(); await shot('10-phone-nguoi')
say('phone hscroll: ' + await w.evaluate(() => document.documentElement.scrollWidth > innerWidth))
const all = await w.locator('body').innerText(); say('Vault word on screen: ' + /vault/i.test(all))
await app.close(); await rm(root, { recursive: true, force: true })
await writeFile(join(E, 'console-and-steps.log'), log.join('\n'))
