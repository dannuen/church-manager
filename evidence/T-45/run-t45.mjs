// Throwaway Tester script (T-45). Drives the real Electron window. Not an automated test.
import { _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'

const EV = resolve('evidence/T-45')
const MAIN = resolve('out/main/index.js')
const root = await mkdtemp(join(tmpdir(), 'cm-t45-'))
const hub = join(root, 'Hub'), userData = join(root, 'userData')
await mkdir(hub, { recursive: true }); await mkdir(userData)
const R = {}   // results
const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)) }
const consoleLines = []
const apps = []

execSync(`npx tsx scripts/fake-church.ts "${hub}"`, { stdio: 'inherit' })
const pkgName = (await readdir(hub)).find(n => n.startsWith('Hội'))
const pkg = join(hub, pkgName), vault = join(pkg, 'Vault')
log('fake', { pkgName, people: (await readdir(join(vault, 'Người'))).length })

// git init the vault before any app run (Done check 6)
execSync('git init -q && git add -A && git -c user.email=t@t -c user.name=t commit -qm start', { cwd: vault })

async function launch(extra = {}) {
  const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  apps.push(app)
  const win = await app.firstWindow()
  win.on('console', m => consoleLines.push(`[console.${m.type()}] ${m.text()}`))
  win.on('pageerror', e => consoleLines.push(`[pageerror] ${e.message}`))
  app.process().stderr?.on('data', d => consoleLines.push('[main stderr] ' + d))
  await win.setViewportSize({ width: 1280, height: 760 }).catch(() => {})
  return { app, win }
}
const shot = (win, n) => win.screenshot({ path: join(EV, n + '.png') })
const text = async (win, n) => { const t = await win.evaluate(() => document.body.innerText); await writeFile(join(EV, n + '.txt'), t); return t }
const stubDialog = (app, dir) => app.evaluate(({ dialog }, d) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [d] }) }, dir)
const tiles = win => win.evaluate(() => [...document.querySelectorAll('.tile')].map(t => `${t.dataset.module}@${t.style.gridColumn}|${t.style.gridRow}`))
const tabWalk = async (win, n, max = 40) => {
  const seq = []
  await win.evaluate(() => document.activeElement?.blur())
  for (let i = 0; i < max; i++) {
    await win.keyboard.press('Tab')
    const s = await win.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const c = getComputedStyle(e)
      return { tag: e.tagName, label: e.getAttribute('aria-label') || e.innerText?.trim().slice(0, 30) || e.placeholder, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, shadow: c.boxShadow }
    })
    if (!s) break
    if (seq.length && seq[0].label === s.label && seq.length > 2) break
    seq.push(s)
  }
  await writeFile(join(EV, n + '.json'), JSON.stringify(seq, null, 1))
  return seq
}

// ---------- 1. fresh start: start screen, pick hub, open church
await rm(join(userData, 'settings.json'), { force: true })
let { app, win } = await launch()
await win.waitForSelector('.start')
log('title', await win.title())
log('startText', await text(win, '01-start-screen-no-hub-text'))
await shot(win, '01-start-screen-no-hub')
log('startTab_noHub', (await tabWalk(win, '01-tab-start-nohub')).map(s => s.label))
// hub button
await stubDialog(app, hub)
await win.getByRole('button', { name: 'Chọn thư mục Hub' }).click()
await win.getByRole('button', { name: pkgName.replace('Hội Thánh ', '') }).waitFor()
await shot(win, '02-start-screen-hub-picked')
log('startText2', await text(win, '02-start-screen-hub-picked-text'))
log('startTab_hub', (await tabWalk(win, '02-tab-start-hub')).map(s => `${s.label} | ${s.outline} | ${s.shadow}`))
const t0 = Date.now()
await win.getByRole('button', { name: pkgName.replace('Hội Thánh ', '') }).click()
await win.waitForSelector('.band')
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '')
log('openMs', Date.now() - t0)
log('band', await win.locator('.band').innerText())
log('cells', await win.locator('.cell').count())
log('peopleTile', await win.locator('.tile[data-module="people"] .big').innerText())
log('tiles0', await tiles(win))
await shot(win, '03-dashboard-1000')
log('dashText', await text(win, '03-dashboard-text'))
// network: any listening/established sockets owned by the electron process tree
try {
  const pid = app.process().pid
  const out = execSync('netstat -ano', { encoding: 'utf8' })
  const wl = execSync(`tasklist /FI "IMAGENAME eq electron.exe" /FO CSV /NH`, { encoding: 'utf8' })
  const pids = [...wl.matchAll(/"electron.exe","(\d+)"/gi)].map(m => m[1])
  const mine = out.split('\n').filter(l => pids.some(p => new RegExp(`\\s${p}\\s*$`).test(l.trim() ? l.trimEnd() : '')))
  await writeFile(join(EV, 'netstat-electron.txt'), `electron pids: ${pids}\nmain pid: ${pid}\n--- lines owned by electron pids ---\n${mine.join('\n')}\n--- full netstat ---\n${out}`)
  log('netstat', { pids, mineCount: mine.length, mine })
} catch (e) { log('netstat', 'DENIED/FAILED: ' + e.message.slice(0, 200)) }
log('tabDashboard', (await tabWalk(win, '03-tab-dashboard')).map(s => `${s.label} | ${s.outline} | ${s.shadow}`))

// ---------- 2. edit mode
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await shot(win, '04-edit-mode')
log('editTab', (await tabWalk(win, '04-tab-edit', 70)).length)
log('resize3x1MoneyDisabled', await win.getByRole('button', { name: 'Cỡ 3×1 cho ô Tài chính' }).isDisabled())
log('disabledCount', await win.locator('.controls button:disabled').count())
const before = await tiles(win)
// move: first tile that can move right
await win.getByRole('button', { name: /Chuyển ô Người sang phải/ }).click().catch(e => log('moveErr', e.message.slice(0, 100)))
log('afterMove', await tiles(win))
await win.getByRole('button', { name: 'Cỡ 2×1 cho ô Người' }).click().catch(e => log('resizeErr', e.message.slice(0, 100)))
log('afterResize', await tiles(win))
await shot(win, '05-edit-after-move-resize')
await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
log('afterRemove', await tiles(win))
await win.getByRole('button', { name: 'Thêm ô' }).click()
await shot(win, '06-edit-add-menu')
await win.getByRole('group', { name: 'Chọn ô để thêm' }).getByRole('button').first().click()
log('afterAdd', await tiles(win))
await win.getByRole('button', { name: 'Hoàn tác' }).click()
log('afterUndo', await tiles(win))
await win.getByRole('button', { name: 'Mặc định' }).click()
log('afterDefault', await tiles(win))
await shot(win, '07-edit-after-default')
// make a distinct layout then Xong
await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
await win.getByRole('button', { name: /Chuyển ô Người sang phải/ }).click().catch(() => {})
await win.getByRole('button', { name: 'Xong' }).click()
const saved = await tiles(win); log('savedLayout', saved)
await shot(win, '08-dashboard-after-xong')
await app.close()

// restart
;({ app, win } = await launch())
await win.waitForSelector('.band')
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '')
const re = await tiles(win)
log('restartLayout', re); log('layoutSameAfterRestart', JSON.stringify(re) === JSON.stringify(saved))
log('restartBand', await win.locator('.band').innerText())
await shot(win, '09-dashboard-after-restart')

// ---------- 3. outside edits
const people = join(vault, 'Người')
const first = (await readdir(people))[0]
const newName = 'Nguyễn Thị Thử Mới'
const t1 = Date.now()
await copyFile(join(people, first), join(people, newName + '.md'))
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() === '1001', null, { timeout: 5000 }).catch(() => {})
log('1001ms', Date.now() - t1)
log('peopleAfterCopy', await win.locator('.tile[data-module="people"] .big').innerText())
await shot(win, '10-people-1001')
await new Promise(r => setTimeout(r, 1500))
const logDir = join(vault, '_log')
const logFiles = await readdir(logDir).catch(() => [])
log('logFiles', logFiles)
const logText = logFiles.length ? await readFile(join(logDir, logFiles.sort().at(-1)), 'utf8') : ''
await writeFile(join(EV, '10-log-file.txt'), logText)
log('logHasLine', logText.includes('Sửa ngoài ứng dụng: [[' ) && logText.includes(newName))
// burst of 200
const t2 = Date.now()
for (let i = 0; i < 200; i++) await copyFile(join(people, first), join(people, `Burst ${i} Đặng.md`))
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() === '1201', null, { timeout: 8000 }).catch(() => {})
log('burstMs', Date.now() - t2)
log('peopleAfterBurst', await win.locator('.tile[data-module="people"] .big').innerText())
// delete one outside
await rm(join(people, newName + '.md'))
await new Promise(r => setTimeout(r, 2500))
log('peopleAfterDelete', await win.locator('.tile[data-module="people"] .big').innerText())
const lt = await readFile(join(logDir, (await readdir(logDir)).sort().at(-1)), 'utf8')
await writeFile(join(EV, '11-log-after-burst.txt'), lt)
log('logLines', lt.split('\n').length)
await app.close()
// restart keeps count
;({ app, win } = await launch())
await win.waitForSelector('.band')
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '')
log('peopleAfterRestart', await win.locator('.tile[data-module="people"] .big').innerText())
await app.close()
// git status after (only _log expected dirty because of outside-edit log lines; app itself must not churn)
log('gitStatus', execSync('git status --short', { cwd: vault, encoding: 'utf8' }))

// ---------- 4. window sizes (fresh church: reset the dashboard to the default)
await rm(join(hub, '_app', 'layouts'), { recursive: true, force: true })
;({ app, win } = await launch())
await win.waitForSelector('.band')
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '')
for (const [w, h] of [[1280, 800], [1024, 700], [800, 600], [600, 800], [420, 760], [320, 600]]) {
  await app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.setMinimumSize(0, 0); b.setContentSize(w, h) }, [w, h])
  await new Promise(r => setTimeout(r, 400))
  const m = await win.evaluate(() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, hscroll: document.documentElement.scrollWidth > innerWidth }))
  log(`size_${w}x${h}`, m)
  await shot(win, `12-size-${w}x${h}`)
}
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setContentSize(1280, 800))
// ---------- 5. damaged layout.json in Hub, then bad vault default
await app.close()
const idFile = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
await writeFile(join(hub, '_app', 'layouts', idFile + '.json'), '{broken json')
;({ app, win } = await launch())
await win.waitForSelector('.band')
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '')
log('hubLayoutBroken_tiles', await tiles(win))
log('hubLayoutBroken_alert', await win.getByRole('alert').count())
await shot(win, '13-hub-layout-damaged')
await app.close()
await writeFile(join(hub, '_app', 'layouts', idFile + '.json'), JSON.stringify({ tiles: [{ module: 'people', col: 0, row: 0, w: 9, h: 9 }] }))
;({ app, win } = await launch())
await win.waitForSelector('.band')
log('hubLayoutBadValues_tiles', await tiles(win))
await app.close()
await rm(join(hub, '_app', 'layouts'), { recursive: true, force: true })
await writeFile(join(vault, '_app', 'layout.json'), 'not json at all')
;({ app, win } = await launch())
await win.waitForSelector('.band')
log('vaultLayoutBroken_tiles', await tiles(win))
log('vaultLayoutBroken_alert', await win.getByRole('alert').count())
await shot(win, '14-vault-layout-damaged')
await app.close()

// ---------- 6. error sentences on the start screen
// 6a non-church folder listed in hub
const notChurch = join(root, 'NotAChurch'); await mkdir(notChurch)
const list = JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
const orig = JSON.stringify(list)
list.push({ id: 'zzz-1', name: 'Thư mục thường', dir: notChurch, archived: false })
await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify(list))
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
;({ app, win } = await launch())
await win.getByRole('button', { name: 'Thư mục thường' }).click()
await win.getByRole('alert').waitFor()
log('alert_notChurch', await win.getByRole('alert').innerText())
await shot(win, '15-error-not-a-church')
// 6b blank name, OneDrive path, existing name
log('createBtnDisabledBlank', await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).isDisabled())
await win.getByLabel('Tên Hội Thánh mới').fill('   ')
log('createBtnDisabledSpaces', await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).isDisabled())
const od = join(root, 'OneDrive - test'); await mkdir(od)
await stubDialog(app, od)
await win.getByLabel('Tên Hội Thánh mới').fill('Thử OD')
await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).click()
await win.getByRole('alert').waitFor()
log('alert_onedrive', await win.getByRole('alert').innerText())
await shot(win, '16-error-onedrive')
const parent = join(root, 'Mới'); await mkdir(parent); await stubDialog(app, parent)
await win.getByLabel('Tên Hội Thánh mới').fill('bad/name')
await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).click()
await win.getByRole('alert').first().waitFor()
log('alert_badname', await win.getByRole('alert').innerText())
// long Vietnamese name
await win.getByLabel('Tên Hội Thánh mới').fill('Đặng Trần Thị Ngọc Ánh ' + 'Rất Dài '.repeat(20))
await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).click()
await win.waitForSelector('.band', { timeout: 8000 }).catch(() => {})
log('longName_band', await win.locator('.band').innerText().catch(() => 'no band'))
await shot(win, '17-long-name')
log('longName_hscroll', await win.evaluate(() => document.documentElement.scrollWidth > innerWidth))
log('emptyChurchPeople', await win.locator('.tile[data-module="people"] .big').innerText().catch(() => 'n/a'))
log('emptyFolders', (await readdir(parent)).map(n => n.slice(0, 30)))
const created = join(parent, (await readdir(parent))[0])
log('emptyChurchTree', { top: await readdir(created), vault: await readdir(join(created, 'Vault')), churchJson: await readFile(join(created, 'Vault', '_app', 'church.json'), 'utf8').catch(() => 'MISSING') })
// existing name: create same again
await app.close()
// 6c broken hub list
await writeFile(join(hub, '_app', 'churches.json'), '{x')
;({ app, win } = await launch())
await win.getByRole('alert').waitFor()
log('alert_badlist', await win.getByRole('alert').innerText())
await shot(win, '18-error-bad-list')
log('badlist_retryBtn', await win.getByRole('button', { name: 'Thử lại' }).count())
await win.getByRole('button', { name: 'Thử lại' }).click()
await new Promise(r => setTimeout(r, 500))
log('badlist_after_retry_alert', await win.getByRole('alert').count())
// reload mid-flow
await win.reload(); await win.waitForSelector('.start')
log('reload_ok', true)
await app.close()
// 6d empty hub (no churches)
const hub2 = join(root, 'EmptyHub'); await mkdir(hub2)
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub2, lastChurch: null }))
;({ app, win } = await launch())
await win.waitForSelector('.start')
log('emptyHubText', await text(win, '19-empty-hub-text'))
await shot(win, '19-empty-hub')
await app.close()
await writeFile(join(EV, 'console-log.txt'), consoleLines.join('\n'))
await writeFile(join(EV, 'results.json'), JSON.stringify(R, null, 1))
for (const a of apps) await a.close().catch(() => {})
await rm(root, { recursive: true, force: true })
console.log('DONE')
