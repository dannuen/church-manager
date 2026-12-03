import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm99b'), pkg = join(T, 'Hội Thánh Ân Điển'), vault = join(pkg, 'Vault')
const EV = 'F:/Church Manager App/evidence/T-99'
const ud = join(process.env.TEMP, 'cm99b-ud'); await mkdir(ud, { recursive: true })
const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
await writeFile(join(ud, 'settings.json'), JSON.stringify({ hubDir: T, lastChurch: id }))
const git = a => execSync('git ' + a, { cwd: vault, encoding: 'utf8' }).trim()
const rd = f => readFile(join(vault, 'Danh sách', f + '.md'), 'utf8')
const logs = async () => { const fs = await readdir(join(vault, '_log')).catch(() => []); let o = []; for (const f of fs) o.push(...(await readFile(join(vault, '_log', f), 'utf8')).split('\n').filter(l => l.startsWith('- '))); return o }
const say = (...a) => console.log(...a)
const app = await _electron.launch({ args: ['out/main/index.js', `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
const errs = []; win.on('console', m => { if (['error','warning'].includes(m.type())) errs.push(m.type()+': '+m.text()) }); win.on('pageerror', e => errs.push('pageerror: '+e.message))
await win.waitForSelector('.tile[data-module="people"] .big')
const count0 = await win.locator('.tile[data-module="people"] .big').innerText(); say('people tile before', count0)
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
await win.waitForTimeout(500); await win.screenshot({ path: EV + '/01-lists-desktop.png', fullPage: true })
const B = (n) => win.getByRole('button', { name: n, exact: true })
const alert = async () => (await win.getByRole('alert').allInnerTexts()).join(' | ')
// ---- add / rename / hide / show in each list
const snap = async n => { await win.waitForTimeout(400); await win.screenshot({ path: `${EV}/${n}.png` }) }
const step = async (name, fn) => { try { await fn() } catch (e) { say('!! STEP FAIL', name, String(e.message).split('\n')[0]) } }
const stat = async () => { const s = git('status --short'); return s ? s.split('\n').map(l => l.trim()) : [] }
const waitBtn = (n, to = 25000) => B(n).waitFor({ timeout: to })
const PEOPLE = join(vault, 'Người')
const readPeople = async () => { const m = new Map(); for (const f of await readdir(PEOPLE)) m.set(f, await readFile(join(PEOPLE, f), 'utf8')); return m }
const commit = m => { git('add -A'); try { git('-c user.email=t@t -c user.name=t commit -qm ' + m) } catch {} }
let L0 = (await logs()).length

const A = [['Trạng thái','Thêm trạng thái vào nhóm Trong','Mới A','Mới A2'],['Chức vụ','Thêm chức vụ','Mới B','Mới B2'],['Vai trò gia đình','Thêm vai trò gia đình','Mới C','Mới C2'],['Loại thăm','Thêm loại thăm','Mới D','Mới D2']]
for (const [file, box, n1, n2] of []) await step('A ' + file, async () => {
  const l0 = (await logs()).length
  const tb = win.getByRole('textbox', { name: box, exact: true }); await tb.fill(n1); await tb.press('Enter')
  await waitBtn('Đổi tên ' + n1)
  await B('Đổi tên ' + n1).click(); const rb = win.getByRole('textbox', { name: 'Tên mới cho ' + n1 }); await rb.fill(n2); await rb.press('Enter')
  await waitBtn('Đổi tên ' + n2)
  await B('Ẩn ' + n2).click(); await waitBtn('Hiện ' + n2)
  const hiddenOk = /an:[\s\S]*Mới/.test(await rd(file))
  await B('Hiện ' + n2).click(); await waitBtn('Ẩn ' + n2)
  const t = await rd(file)
  say(`A ${file}: added+renamed in file=${t.includes(n2) && !t.includes(n1)} hidden-in-an=${hiddenOk} shown-again an-empty=${/an: \[\]/.test(t)} loglines+${(await logs()).length - l0} (expect 4)`)
})
say('A git status:', JSON.stringify(await stat()))
await snap('02-after-A-adds')
say('A log:', JSON.stringify((await logs()).slice(L0)))
commit('A'); L0 = (await logs()).length

const peopleBefore = await readPeople()
await step('B', async () => { return;
  await B('Đổi tên Tín hữu').click()
  const rb = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' }); await rb.fill('Tín hữu chính thức')
  await snap('03-rename-box-open')
  const t0 = Date.now(); await rb.press('Enter')
  await win.waitForTimeout(100); await win.screenshot({ path: `${EV}/04-rename-saving.png` })
  await waitBtn('Đổi tên Tín hữu chính thức'); say('B rename took ms', Date.now() - t0)
  await snap('05-rename-done')
  const after = await readPeople()
  const exp = [...peopleBefore].filter(([, t]) => t.includes('ten: Tín hữu\n')).map(([f]) => f)
  const ch = [...after].filter(([f, t]) => t !== peopleBefore.get(f)).map(([f]) => f)
  say('B people files expected changed', exp.length, 'changed', ch.length, 'same set', JSON.stringify([...exp].sort()) === JSON.stringify([...ch].sort()), 'file count', peopleBefore.size, after.size)
  let lineOnly = true; for (const f of ch) if (peopleBefore.get(f).replace('ten: Tín hữu\n', 'ten: Tín hữu chính thức\n') !== after.get(f)) lineOnly = false
  say('B changed files differ only in the status line:', lineOnly)
  const s = await stat(); say('B git status total', s.length, 'non-people changed:', JSON.stringify(s.filter(l => !l.includes('Người/'))))
  say('B git diff --stat last line:', git('diff --stat').split('\n').pop())
  say('B new log lines:', JSON.stringify((await logs()).slice(L0)))
  const nav = win.getByRole('navigation', { name: 'Các mục' })
  await nav.getByRole('button', { name: 'Trang chủ' }).click(); await win.waitForSelector('.tile[data-module="people"] .big')
  say('B tile count after:', await win.locator('.tile[data-module="people"] .big').innerText(), 'before', count0)
  await nav.getByRole('button', { name: 'Danh sách' }).click(); await B('Đổi tên Tín hữu chính thức').waitFor()
  say('B Trạng thái.md:', JSON.stringify(await rd('Trạng thái')))
})
commit('B'); L0 = (await logs()).length

await step('C', async () => {
  await B('Đổi tên Khách').click()
  const rb = win.getByRole('textbox', { name: 'Tên mới cho Khách' }); await rb.fill('   '); await rb.press('Enter'); await win.waitForTimeout(300)
  say('C empty alert:', await alert()); await snap('06-empty-name')
  await rb.fill('Thân hữu'); await rb.press('Enter'); await win.waitForTimeout(300)
  say('C taken alert:', await alert()); await snap('07-taken-name')
  await rb.fill(' thân hữu '); await rb.press('Enter'); await win.waitForTimeout(300); say('C taken lowercase+spaces alert:', await alert())
  say('C git status:', JSON.stringify(await stat()), 'new log lines', (await logs()).length - L0)
  await rb.press('Escape'); await win.waitForTimeout(300)
  say('C after Escape box visible:', await rb.isVisible().catch(() => false))
})
await step('D', async () => {
  say('D Khách Ẩn disabled:', await B('Ẩn Khách').isDisabled())
  await B('Ẩn Liên hệ').click(); await waitBtn('Hiện Liên hệ')
  say('D after hiding Liên hệ, Ẩn Thân hữu disabled:', await B('Ẩn Thân hữu').isDisabled())
  await snap('08-last-status-disabled')
  await B('Hiện Liên hệ').click(); await waitBtn('Ẩn Liên hệ')
})
await step('E', async () => {
  const order = async () => (await rd('Trạng thái')).split('\n').slice(1, 14).map(s => s.trim()).filter(Boolean).join(',')
  say('E before:', await order())
  await B('Xuống Tân tín hữu').click(); await win.waitForTimeout(900); say('E after Xuống Tân tín hữu:', await order())
  await B('Lên Tân tín hữu').click(); await win.waitForTimeout(900); say('E after Lên Tân tín hữu:', await order())
  say('E Lên of first disabled:', await B('Lên Tân tín hữu').isDisabled(), '| Xuống of last in Trong disabled:', await B('Xuống Tín hữu chính thức').isDisabled())
  say('E new log lines:', JSON.stringify((await logs()).slice(L0)))
})
commit('E'); L0 = (await logs()).length

await step('F', async () => {
  const f = join(vault, 'Danh sách', 'Chức vụ.md'); const orig = await readFile(f, 'utf8')
  await B('Đổi tên Truyền đạo').click(); const rb = win.getByRole('textbox', { name: 'Tên mới cho Truyền đạo' }); await rb.fill('Truyền đạo viên')
  await writeFile(f, orig.replace('  - Trưởng lão', '  - Trưởng lão\n  - Ngoài App'))
  await rb.press('Enter'); await win.waitForTimeout(250)
  say('F1 immediate alert:', await alert()); const c1 = await rd('Chức vụ'); say('F1 outside edit kept:', c1.includes('Ngoài App'), '| renamed in file?', c1.includes('Truyền đạo viên'))
  await snap('09-outside-edit-refused')
  await win.getByRole('alert').getByRole('button', { name: 'Thử lại' }).click(); await waitBtn('Đổi tên Truyền đạo viên')
  const c2 = await rd('Chức vụ'); say('F1 retry ok, both kept:', c2.includes('Ngoài App') && c2.includes('Truyền đạo viên'))
  const o2 = await rd('Chức vụ'); await B('Đổi tên Trưởng lão').click(); const rb2 = win.getByRole('textbox', { name: 'Tên mới cho Trưởng lão' }); await rb2.fill('Trưởng lão X')
  await writeFile(f, o2.replace('  - Ngoài App', '  - Ngoài App 2'))
  await win.waitForTimeout(2000)
  say('F2 screen shows outside item:', await B('Đổi tên Ngoài App 2').isVisible().catch(() => false), '| rename box still open:', await rb2.isVisible().catch(() => false))
  if (await rb2.isVisible().catch(() => false)) { await rb2.press('Enter'); await win.waitForTimeout(1500) }
  const t2 = await rd('Chức vụ'); say('F2 after long wait: outside kept', t2.includes('Ngoài App 2'), '| renamed', t2.includes('Trưởng lão X'), '| alert:', await alert())
  const g = await rd('Chức vụ'); await writeFile(f, g.replace('  - Ngoài App 2', '  - Ngoài App 2\n  - 2020'))
  await win.waitForTimeout(1500)
  say('G number item shown on screen:', await B('Đổi tên 2020').isVisible().catch(() => false))
  await B('Đổi tên Ngoài App 2').click(); const rb3 = win.getByRole('textbox', { name: 'Tên mới cho Ngoài App 2' }); await rb3.fill('Ngoài App 3'); await rb3.press('Enter'); await waitBtn('Đổi tên Ngoài App 3')
  const t3 = await rd('Chức vụ'); say('G file after rename:', JSON.stringify(t3)); say('G 2020 kept:', /- ["']?2020["']?\n/.test(t3))
})
await step('H', async () => {
  const tb = win.getByRole('textbox', { name: 'Thêm loại thăm', exact: true })
  await tb.fill('Rất dài '.repeat(40).trim()); await tb.press('Enter'); await win.waitForTimeout(800); say('H long item added:', (await rd('Loại thăm')).includes('Rất dài'))
  await tb.fill('Đôi lần')
  const addBtn = win.locator('section').filter({ has: tb }).getByRole('button', { name: 'Thêm', exact: true }).last()
  await addBtn.dblclick().catch(e => say('H dblclick err', e.message.split('\n')[0])); await win.waitForTimeout(1000)
  say('H double-click add -> occurrences of "Đôi lần":', ((await rd('Loại thăm')).match(/Đôi lần/g) || []).length)
  await tb.fill('Đôi lần'); await tb.press('Enter'); await win.waitForTimeout(500); say('H duplicate add alert:', await alert())
  await tb.fill(''); await tb.press('Enter'); await win.waitForTimeout(300); say('H blank add alert:', await alert())
  await snap('10-long-item')
})
await step('I', async () => {
  await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setMinimumSize(300, 300); w.setSize(390, 800) })
  await win.waitForTimeout(600); await snap('11-lists-phone')
  say('I overflow at phone width (scrollWidth, innerWidth):', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])))
  await win.reload(); await win.waitForTimeout(1500)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click().catch(() => {})
  say('I after reload, rename persists:', await B('Đổi tên Tín hữu chính thức').isVisible().catch(() => false))
})
say('console errors/warnings:', JSON.stringify(errs))
say('final git status', JSON.stringify(await stat()))
await app.close(); process.exit(0)
