// Throwaway Tester script part 2 (T-45).
import { _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync, spawn } from 'node:child_process'
import electronPath from 'electron'

const EV = resolve('evidence/T-45')
const MAIN = resolve('out/main/index.js')
const root = await mkdtemp(join(tmpdir(), 'cm-t45b-'))
const hub = join(root, 'Hub'), userData = join(root, 'userData')
await mkdir(hub, { recursive: true }); await mkdir(userData)
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v)) }
const consoleLines = []
execSync(`npx tsx scripts/fake-church.ts "${hub}"`, { stdio: 'pipe' })
const pkgName = (await readdir(hub)).find(n => n.startsWith('Hội'))
const pkg = join(hub, pkgName), vault = join(pkg, 'Vault')
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
const git = c => execSync(`git -c core.autocrlf=false -c user.email=t@t -c user.name=t ${c}`, { cwd: vault, encoding: 'utf8' })
git('init -q'); git('add -A'); git('commit -qm start')

// ---- A. No-flag launch (what npm start does) + port check
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
const pl = () => [...execSync('tasklist /FI "IMAGENAME eq electron.exe" /FO CSV /NH', { encoding: 'utf8' }).matchAll(/"electron.exe","(\d+)"/gi)].map(m => m[1])
const preexisting = pl()
const child = spawn(electronPath, [MAIN, `--user-data-dir=${userData}`], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 6000))
let net = ''
try {
  const pids = pl().filter(p => !preexisting.includes(p))
  const out = execSync('netstat -ano', { encoding: 'utf8' })
  const mine = out.split('\n').filter(l => pids.some(p => l.trimEnd().endsWith(' ' + p)))
  net = `electron pids (no Playwright flags): ${pids}\nsockets owned by them: ${mine.length}\n${mine.join('\n')}\n`
  log('A_noFlag_sockets', { pids, count: mine.length, lines: mine.map(s => s.trim()) })
} catch (e) { log('A_netstat', 'FAILED ' + e.message.slice(0, 150)) }
await writeFile(join(EV, 'netstat-no-flags.txt'), net)
execSync('taskkill /F /T /PID ' + child.pid, { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 1500))
log('A_gitStatus_after_open_close_noflag', JSON.stringify(git('status --short')))

// ---- B. Playwright run
async function launch() {
  const app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('console', m => consoleLines.push(`[console.${m.type()}] ${m.text()}`))
  win.on('pageerror', e => consoleLines.push(`[pageerror] ${e.message}`))
  return { app, win }
}
const shot = (win, n) => win.screenshot({ path: join(EV, n + '.png') })
const tiles = win => win.evaluate(() => [...document.querySelectorAll('.tile')].map(t => `${t.dataset.module}@${t.style.gridColumn}|${t.style.gridRow}`))
const ready = async win => { await win.waitForSelector('.band'); await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() !== '…') }
const size = (app, w, h) => app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.setMinimumSize(1, 1); b.setContentSize(w, h) }, [w, h])

let { app, win } = await launch(); await ready(win)
log('B_git_after_open_playwright', JSON.stringify(git('status --short')))
// full Tab cycle: dashboard
async function tabAll(label, n) {
  await win.evaluate(() => document.activeElement?.blur())
  const enabled = await win.evaluate(() => [...document.querySelectorAll('button:not(:disabled), input, a[href]')].map(b => b.getAttribute('aria-label') || b.innerText.trim() || b.placeholder))
  const seen = []
  for (let i = 0; i < enabled.length + 2; i++) {
    await win.keyboard.press('Tab')
    seen.push(await win.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return (e.getAttribute('aria-label') || e.innerText?.trim() || e.placeholder) + ' || ' + c.outlineStyle + ' ' + c.outlineWidth })).catch?.(() => {})
  }
  const labels = seen.map(s => s.split(' || ')[0])
  const missed = enabled.filter(e => !labels.includes(e))
  const noFocusRing = seen.filter(s => s.endsWith('none 0px'))
  log(label, { enabledCount: enabled.length, missed, noFocusRing })
  await writeFile(join(EV, n + '.json'), JSON.stringify({ enabled, seen }, null, 1))
}
await tabAll('B_tab_dashboard', '20-tab-dashboard-full')
// edit mode: valid move/resize
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await tabAll('B_tab_edit', '21-tab-edit-full')
await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
log('B_after_remove', await tiles(win))
await win.getByRole('button', { name: 'Cỡ 2×1 cho ô Người' }).click()
log('B_after_resize_people_2x1', await tiles(win))
await win.getByRole('button', { name: 'Chuyển ô Người sang phải' }).isDisabled().then(v => log('B_move_right_disabled_when_blocked', v))
await win.getByRole('button', { name: 'Chuyển ô Người xuống dưới' }).isDisabled().then(v => log('B_move_down_disabled_money_there', v))
await win.getByRole('button', { name: 'Cỡ 3×1 cho ô Người' }).isDisabled().then(v => log('B_3x1_disabled_covers_roster', v))
await shot(win, '22-edit-resized-people-2x1')
await win.getByRole('button', { name: 'Hoàn tác' }).click(); await win.getByRole('button', { name: 'Hoàn tác' }).click()
log('B_after_2_undos', await tiles(win))
log('B_undo_disabled_when_empty', await win.getByRole('button', { name: 'Hoàn tác' }).isDisabled())
// add when all present: disabled?
log('B_add_disabled_all_present', await win.getByRole('button', { name: 'Thêm ô' }).isDisabled())
// Escape in the add menu
await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
await win.getByRole('button', { name: 'Thêm ô' }).click()
await win.keyboard.press('Escape')
log('B_add_menu_open_after_Escape', await win.getByRole('group', { name: 'Chọn ô để thêm' }).count())
await win.getByRole('button', { name: 'Hoàn tác' }).click()
// double click Xong
await win.getByRole('button', { name: 'Xong' }).dblclick().catch(e => log('B_xong_dbl', e.message.slice(0, 80)))
// reload mid-edit
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click()
await win.reload()
await ready(win).catch(e => log('B_reload_midedit', 'NOT ready ' + e.message.slice(0, 80)))
log('B_reload_midedit_tiles', await tiles(win))
log('B_reload_midedit_start_screen?', await win.locator('.start').count())
await shot(win, '23-after-reload-mid-edit')
// event count for burst
await win.evaluate(() => { window.__n = 0; window.church.onVaultChange(() => { window.__n++ }) })
const people = join(vault, 'Người'); const first = (await readdir(people))[0]
for (let i = 0; i < 200; i++) await copyFile(join(people, first), join(people, `Burst ${i}.md`))
await win.waitForFunction(() => document.querySelector('.tile[data-module="people"] .big')?.textContent?.trim() === '1200', null, { timeout: 8000 }).catch(() => {})
await new Promise(r => setTimeout(r, 2500))
log('B_burst_events', await win.evaluate(() => window.__n))
log('B_burst_people', await win.locator('.tile[data-module="people"] .big').innerText())
// broken yaml file added outside
await writeFile(join(people, 'Hỏng YAML.md'), '---\nho_ten: [oops\n  : :\n---\nbody\n')
await new Promise(r => setTimeout(r, 2500))
log('B_people_with_broken_yaml', await win.locator('.tile[data-module="people"] .big').innerText())
const brokenAfter = await readFile(join(people, 'Hỏng YAML.md'), 'utf8')
log('B_broken_yaml_unchanged', brokenAfter === '---\nho_ten: [oops\n  : :\n---\nbody\n')
// non-md file and subfolder
await writeFile(join(people, 'ghi-chu.txt'), 'x'); await mkdir(join(people, 'sub')).catch(() => {})
await new Promise(r => setTimeout(r, 2000))
log('B_people_after_txt', await win.locator('.tile[data-module="people"] .big').innerText())
await app.close()
await rm(join(people, 'ghi-chu.txt'), { force: true })

// ---- C. sizes (no viewport emulation)
;({ app, win } = await launch()); await ready(win)
for (const [w, h] of [[1280, 800], [1024, 700], [800, 600], [600, 800], [420, 760], [320, 600]]) {
  await size(app, w, h); await new Promise(r => setTimeout(r, 400))
  const m = await win.evaluate(() => {
    const bad = [...document.querySelectorAll('.tile')].filter(t => t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1).map(t => t.dataset.module)
    const g = document.querySelector('.grid'); const bandH = document.querySelector('.band h1')
    return { iw: innerWidth, ih: innerHeight, hscroll: document.documentElement.scrollWidth > innerWidth, clippedTiles: bad, gridClipped: g.scrollHeight > g.clientHeight + 1 || g.scrollWidth > g.clientWidth + 1, bandClipped: bandH.scrollWidth > bandH.clientWidth + 1, tileW: Math.round(document.querySelector('.tile').getBoundingClientRect().width) }
  })
  log(`C_size_${w}x${h}`, m)
  await shot(win, `24-size-${w}x${h}`)
}
// edit mode at small sizes
await win.getByRole('button', { name: 'Sửa bố cục' }).click()
for (const [w, h] of [[1280, 800], [800, 600], [420, 760]]) {
  await size(app, w, h); await new Promise(r => setTimeout(r, 400))
  const m = await win.evaluate(() => ({ clippedTiles: [...document.querySelectorAll('.tile')].filter(t => t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1).map(t => t.dataset.module + ' ' + t.scrollHeight + '>' + t.clientHeight), unreachable: [...document.querySelectorAll('.controls button:not(:disabled)')].filter(b => { const r = b.getBoundingClientRect(), p = b.closest('.tile').getBoundingClientRect(); return r.bottom > p.bottom + 1 || r.right > p.right + 1 }).length }))
  log(`C_edit_${w}x${h}`, m)
  await shot(win, `25-edit-size-${w}x${h}`)
}
await size(app, 1280, 800)
await win.getByRole('button', { name: 'Xong' }).click()
await app.close()

// ---- D. Hub layout damaged: file untouched?
const lay = join(hub, '_app', 'layouts', id + '.json')
await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
await writeFile(lay, '{broken json')
;({ app, win } = await launch()); await ready(win)
log('D_alert_shown', await win.getByRole('alert').count())
log('D_file_untouched_after_open', (await readFile(lay, 'utf8')) === '{broken json')
await win.getByRole('button', { name: 'Sửa bố cục' }).click(); await win.getByRole('button', { name: 'Bỏ ô Tài chính' }).click(); await win.getByRole('button', { name: 'Xong' }).click()
log('D_after_xong_file', (await readFile(lay, 'utf8')).slice(0, 60))
await app.close()

// ---- E. existing name
const parent = join(root, 'P'); await mkdir(parent)
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
;({ app, win } = await launch())
await app.evaluate(({ dialog }, d) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [d] }) }, parent)
await win.getByLabel('Tên Hội Thánh mới').fill('Dup'); await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).click(); await ready(win)
await app.close()
await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
;({ app, win } = await launch())
await app.evaluate(({ dialog }, d) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [d] }) }, parent)
await win.getByLabel('Tên Hội Thánh mới').fill('Dup'); await win.getByRole('button', { name: 'Tạo Hội Thánh mới' }).click()
await win.getByRole('alert').waitFor()
log('E_alert_exists', await win.getByRole('alert').innerText())
await shot(win, '26-error-exists')
await app.close()

await writeFile(join(EV, 'console-log-b.txt'), consoleLines.join('\n'))
await writeFile(join(EV, 'results-b.json'), JSON.stringify(R, null, 1))
await rm(root, { recursive: true, force: true })
console.log('DONE')
