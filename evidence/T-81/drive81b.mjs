// Tester T-81 part B: tile check against files, outside-edit follow, Thêm người, same-name, forbidden names. Commit 62606df build.
import { _electron } from '@playwright/test'
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm81')
const EV = 'F:/Church Manager App/evidence/T-81'
const ud = join(process.env.TEMP, 'cm81-ud')
const pkg = join(T, 'Hội Thánh Ân Điển'), vault = join(pkg, 'Vault'), PEOPLE = join(vault, 'Người')
const say = (...a) => console.log(...a)
const sha = s => createHash('sha1').update(s).digest('hex').slice(0, 10)
const snapDir = async () => { const m = new Map(); for (const f of await readdir(PEOPLE, { recursive: true })) { try { const s = await stat(join(PEOPLE, f)); if (s.isFile()) m.set(f, sha(await readFile(join(PEOPLE, f)))) } catch {} } return m }
const topFiles = async () => (await readdir(vault)).sort().join(',')
const logLines = async () => { const fs = await readdir(join(vault, '_log')).catch(() => []); let o = []; for (const f of fs) o.push(...(await readFile(join(vault, '_log', f), 'utf8')).split('\n').filter(l => l.startsWith('- '))); return o }
const app = await _electron.launch({ args: [join(process.env.TEMP, 'cm81src', 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow()
const errs = []; win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()) }); win.on('pageerror', e => errs.push('pageerror: ' + e.message))
await win.waitForSelector('.tile[data-module="people"] .big'); await win.waitForTimeout(800)
const shot = n => win.screenshot({ path: `${EV}/${n}.png` })
const step = async (name, fn) => { try { await fn() } catch (e) { say('!! STEP FAIL', name, String(e.message).split('\n')[0]) } }
const tile = win.locator('.tile[data-module="people"]')
const tileText = async () => (await tile.innerText()).replace(/\n+/g, ' | ')

// ---- expected from files (independent)
const status = t => { const m = [...t.matchAll(/^\s+- ten: (.*)$/gm)]; return m.length ? m[0][1].trim() : '' } // first entry only; check current below
const INSIDE = new Set(['Tân tín hữu', 'Tín hữu'])
const monday = d => { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(0, 0, 0, 0); return x }
async function expected(now) {
  const mon = monday(now); const days = new Set(); for (let i = 0; i < 7; i++) { const x = new Date(mon); x.setDate(mon.getDate() + i); days.add(String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')) }
  let inside = 0, than = 0; const bd = []
  for (const f of await readdir(PEOPLE)) {
    const t = await readFile(join(PEOPLE, f), 'utf8'); const fm = t.split('---')[1] || ''
    const names = [...fm.matchAll(/^\s+- ten: (.*)$/gm)].map(m => m[1].trim()); const ended = [...fm.matchAll(/^\s+ket: /gm)].length
    // current status = the entry without "den"/"ket": approximate by last entry
    const cur = names[names.length - 1]
    if (INSIDE.has(cur)) inside++
    if (cur === 'Thân hữu') than++
    const ho = (fm.match(/^ho_ten: (.*)$/m) || [])[1]
    const nb = ((fm.match(/^ngay_sinh: "?([^"\n]*)"?$/m) || [])[1] || '')
    const m = nb.match(/^\d{4}-(\d\d)-(\d\d)$/)
    if (m && INSIDE.has(cur) && days.has(m[1] + '-' + m[2])) bd.push(ho.replace(/^"|"$/g, ''))
  }
  return { inside, than, bd: bd.sort() }
}
await step('tile0', async () => {
  const e = await expected(new Date())
  say('TILE0 screen:', await tileText())
  say('TILE0 expected from files: inside', e.inside, 'thân hữu', e.than, 'birthdays', JSON.stringify(e.bd))
  const shown = await tile.locator('a, button').allInnerTexts()
  say('TILE0 links in tile:', JSON.stringify(shown))
  await shot('20-tile-initial')
})

// ---- tile follows an outside edit: set one fake Inside person's ngay_sinh to today; and a Thân hữu / Khách
const today = new Date(); const ymd = (y) => `${y}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
const files = await readdir(PEOPLE)
const pick = async pred => { for (const f of files) { const t = await readFile(join(PEOPLE, f), 'utf8'); if (pred(t)) return f } }
const insideFile = await pick(t => /ten: Tín hữu\s+tu:/.test(t) && /ngay_sinh: "?(19|20)\d\d"?$/m.test(t))
const thanFile = await pick(t => /ten: Thân hữu/.test(t) && /ngay_sinh: "?(19|20)\d\d"?$/m.test(t))
say('picked inside', insideFile, 'thân hữu', thanFile)
const origInside = await readFile(join(PEOPLE, insideFile), 'utf8'), origThan = await readFile(join(PEOPLE, thanFile), 'utf8')
const setBirth = (t, v) => t.replace(/^ngay_sinh: .*$/m, `ngay_sinh: ${v}`)
await step('edit1', async () => {
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, ymd(1985)))
  await writeFile(join(PEOPLE, thanFile), setBirth(origThan, ymd(1990)))
  await win.waitForTimeout(2500)
  const e = await expected(new Date())
  const t = await tileText(); say('TILE after outside edit (Inside person + Thân hữu born today):', t)
  say('  expected birthdays', JSON.stringify(e.bd), 'inside', e.inside)
  say('  inside person shown:', t.includes(insideFile.replace('.md', '').replace(/ \(\d+\)$/, '')), '| thân hữu NOT shown:', !t.includes(thanFile.replace('.md', '')))
  await shot('21-tile-after-outside-edit-today')
})
// birthday on Monday of this week and following Monday (not in week)
await step('edge', async () => {
  const mon = monday(new Date()); const nextMon = new Date(mon); nextMon.setDate(mon.getDate() + 7); const prevSun = new Date(mon); prevSun.setDate(mon.getDate() - 1)
  const f = d => `${d.getFullYear() - 30}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, f(prevSun))); await win.waitForTimeout(2200)
  say('Sunday BEFORE this week (not expected in tile):', (await tileText()).includes(insideFile.replace('.md', '')) ? 'SHOWN (wrong)' : 'not shown (ok)')
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, f(nextMon))); await win.waitForTimeout(2200)
  say('Monday AFTER this week:', (await tileText()).includes(insideFile.replace('.md', '')) ? 'SHOWN (wrong)' : 'not shown (ok)')
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, f(mon))); await win.waitForTimeout(2200)
  say('Monday of this week:', (await tileText()).includes(insideFile.replace('.md', '')) ? 'shown (ok)' : 'NOT shown (wrong)')
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, '"?"')); await win.waitForTimeout(2200)
  say('ngay_sinh ?: tile text ok, no crash; shown?', (await tileText()).includes(insideFile.replace('.md', '')))
  await writeFile(join(PEOPLE, insideFile), setBirth(origInside, '2000-02-29')); await win.waitForTimeout(2200)
  say('born 29 Feb 2000 viewed on', today.toDateString(), ': shown?', (await tileText()).includes(insideFile.replace('.md', '')), '(not expected: this week is not 28 Feb)')
  await writeFile(join(PEOPLE, insideFile), origInside); await writeFile(join(PEOPLE, thanFile), origThan); await win.waitForTimeout(2200)
  say('restored; tile:', await tileText())
})
await step('tilelink', async () => {
  const link = tile.locator('a, button').filter({ hasText: /^(?!Xem tất cả)/ }).first()
  const nm = (await link.innerText()).trim()
  await link.click(); await win.waitForTimeout(700)
  say('clicked tile name', nm, '-> page h text:', (await win.locator('main').innerText()).split('\n').slice(0, 5).join(' | '))
  await shot('22-tile-name-opens-person')
  await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(500)
  await tile.getByRole('button', { name: 'Xem tất cả' }).or(tile.getByRole('link', { name: 'Xem tất cả' })).first().click(); await win.waitForSelector('.people-table')
  say('Xem tất cả opens People page: ok')
})

// ---- Thêm người
const add = async (name, o = {}) => {
  await win.getByRole('button', { name: 'Thêm người', exact: true }).click()
  const dlg = win.locator('form, [role=dialog]').filter({ has: win.getByLabel('Họ tên') }).first()
  await win.getByLabel('Họ tên', { exact: true }).fill(name)
  if (o.sex) await win.getByLabel('Giới tính').selectOption(o.sex)
  if (o.birth) await win.getByLabel('Ngày sinh').fill(o.birth)
  if (o.tag) await win.getByLabel('Chữ ngắn để phân biệt').fill(o.tag)
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await win.waitForTimeout(900)
  const alerts = (await win.getByRole('alert').allInnerTexts()).join(' | ')
  return alerts
}
const closeIfOpen = async () => { const h = win.getByRole('button', { name: 'Huỷ', exact: true }); if (await h.count()) await h.click(); await win.waitForTimeout(200) }
await step('add', async () => {
  await win.getByRole('button', { name: 'Tất cả', exact: true }).click()
  const L0 = (await logLines()).length
  say('--- add 1: Lê Thị Mai, nữ, 1990')
  const s0 = await snapDir()
  say('alerts:', JSON.stringify(await add('Lê Thị Mai', { sex: 'nữ', birth: '1990' })))
  await shot('30-after-add-1')
  const t1 = await readFile(join(PEOPLE, 'Lê Thị Mai.md'), 'utf8'); say('FILE Lê Thị Mai.md:\n' + t1)
  const h1 = sha(t1)
  say('new files:', JSON.stringify([...(await snapDir())].filter(([k]) => !s0.has(k)).map(([k]) => k)), 'log +', (await logLines()).slice(L0))
  say('--- add 2: same name+birth')
  say('alerts:', JSON.stringify(await add('Lê Thị Mai', { sex: 'nữ', birth: '1990' })))
  say('files:', (await readdir(PEOPLE)).filter(f => f.startsWith('Lê Thị Mai')).join(' ; '), '| first file unchanged:', sha(await readFile(join(PEOPLE, 'Lê Thị Mai.md'))) === h1)
  say('--- add 3: same name+birth again (expects ask for tag)')
  const a3 = await add('Lê Thị Mai', { sex: 'nữ', birth: '1990' }); say('alerts:', JSON.stringify(a3))
  await shot('31-ask-for-tag')
  say('visible tag box:', await win.getByLabel('Chữ ngắn để phân biệt').count(), '| files now:', (await readdir(PEOPLE)).filter(f => f.startsWith('Lê Thị Mai')).join(' ; '))
  // try empty tag then Lưu
  await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(500)
  say('empty tag Lưu alerts:', JSON.stringify((await win.getByRole('alert').allInnerTexts()).join(' | ')))
  await win.getByLabel('Chữ ngắn để phân biệt').fill('Q7'); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(900)
  say('after tag Q7 files:', (await readdir(PEOPLE)).filter(f => f.startsWith('Lê Thị Mai')).join(' ; '))
  say('first file still unchanged:', sha(await readFile(join(PEOPLE, 'Lê Thị Mai.md'))) === h1)
  say('--- add same name with no birth, no year known (twice)')
  say('A alerts:', JSON.stringify(await add('Trần Văn Không Năm')))
  say('B alerts:', JSON.stringify(await add('Trần Văn Không Năm')))
  await shot('32-same-name-no-year')
  say('files:', (await readdir(PEOPLE)).filter(f => f.startsWith('Trần Văn Không Năm')).join(' ; '))
  await closeIfOpen()
  say('--- double click Lưu on a new name')
  await win.getByRole('button', { name: 'Thêm người', exact: true }).click()
  await win.getByLabel('Họ tên', { exact: true }).fill('Phạm Đúp Click')
  await win.getByRole('button', { name: 'Lưu', exact: true }).dblclick(); await win.waitForTimeout(1200)
  say('files:', (await readdir(PEOPLE)).filter(f => f.startsWith('Phạm Đúp Click')).join(' ; '), '| alerts:', JSON.stringify((await win.getByRole('alert').allInnerTexts()).join(' | ')))
  await closeIfOpen()
  say('--- new person visible under Đang đến?')
  await win.getByRole('button', { name: 'Đang đến', exact: true }).click(); await win.waitForTimeout(300)
  say('rows with Lê Thị Mai under Đang đến:', await win.locator('.people-table tbody tr', { hasText: 'Lê Thị Mai' }).count())
  await shot('33-dang-den-with-new')
})
await step('forbidden', async () => {
  const before = await snapDir(), top0 = await topFiles(), L0 = (await logLines()).length
  const rootList = async () => (await readdir(pkg, { recursive: true })).length
  const r0 = await rootList()
  for (const nm of ['../Lê Thị Mai', 'Lê/Thị Mai', 'Lê\\Thị Mai', 'a:b', 'a?b', 'a*b', 'a<b>', 'a"b', 'a|b', '', '   ', '.', '..', 'CON', 'Lê Thị Mai.', ' Lê Văn Trim ']) {
    await closeIfOpen()
    const al = await add(nm)
    say(`FORBIDDEN "${nm}" ->`, JSON.stringify(al), '| form still open:', await win.getByLabel('Họ tên', { exact: true }).count())
    if (nm === '../Lê Thị Mai') await shot('34-forbidden-slash')
    if (nm === '') await shot('35-empty-name')
    await closeIfOpen()
  }
  // tag with slash
  await win.getByRole('button', { name: 'Thêm người', exact: true }).click(); await win.getByLabel('Họ tên', { exact: true }).fill('Lê Thị Mai'); await win.getByLabel('Ngày sinh').fill('1990'); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(700)
  if (await win.getByLabel('Chữ ngắn để phân biệt').count()) { await win.getByLabel('Chữ ngắn để phân biệt').fill('x/y'); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(600); say('tag with / ->', JSON.stringify((await win.getByRole('alert').allInnerTexts()).join(' | '))) }
  await closeIfOpen()
  const after = await snapDir()
  const added = [...after.keys()].filter(k => !before.has(k)), changed = [...before].filter(([k, v]) => after.get(k) !== v)
  say('FORBIDDEN summary: new files', JSON.stringify(added), 'changed files', JSON.stringify(changed), 'vault top-level before/after same:', top0 === await topFiles(), 'any file made outside Người (count diff):', (await rootList()) - r0, 'log +', (await logLines()).slice(L0))
})
say('console/page errors:', JSON.stringify(errs))
await app.close()
