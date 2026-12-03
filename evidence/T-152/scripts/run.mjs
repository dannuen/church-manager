// T-152: checks 3 and 4, T-150 F1/F2, focus and Escape, through the real window
import { start, rd, wr, logText } from './lib.mjs'
const { app, win, nav, shot, size } = await start('run')
await size(1440, 900)
const say = (k, v) => console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v))
let fails = 0
const ok = (k, c, v = '') => { if (!c) fails++; console.log(c ? 'OK  ' : 'FAIL', k, v === '' ? '' : ':: ' + (typeof v === 'string' ? v : JSON.stringify(v))) }
const Y = new Date().getFullYear(), M = `${Y}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
const settle = (t = 1500) => win.waitForTimeout(t)
const P = (n, birth, extra = '') => wr('Người', n, `---\nho_ten: ${n}\nngay_sinh: "${birth}"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n${extra}---\nGhi chú của ${n}.\n`)
const ban = (t, tu) => `ban_nganh:\n  - ten: "[[${t}]]"\n    tu: "${tu}"\n`
const banOf = n => { const t = rd('Người', n), i = t.indexOf('ban_nganh'); return i < 0 ? '' : t.slice(i).split('\n---')[0] }
const lines = () => logText().split('\n').filter(l => l.trim()).length
const mp = win.locator('.page[data-page="ministry"]'), al = mp.getByRole('region', { name: 'Không còn trong độ tuổi' })
const list = win.locator('.page[data-page="ministries"]')
const person = win.locator('.page[data-page="person"]'), sec = person.getByRole('region', { name: 'Ban ngành' })
const openM = async n => { await nav('Ban ngành'); await list.getByRole('button', { name: n, exact: true }).click(); await mp.locator('.ministry-title').waitFor() }
const openP = async n => { await nav('Người'); await win.locator('.page[data-page="people"] input').first().fill(n); await win.locator('.people-table').getByRole('button', { name: n, exact: true }).click(); await sec.waitFor() }
const active = () => win.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return { text: 'BODY' }; const s = getComputedStyle(a), b = a.getBoundingClientRect()
  return { text: a.innerText.trim(), tag: a.tagName, move: a.dataset.move ?? '', li: a.closest('li')?.innerText.split(' · ')[0] ?? '', ring: s.outlineStyle + ' ' + s.outlineWidth, inView: b.top >= 0 && b.bottom <= innerHeight } })
const focusIs = async (k, text, extra = () => true) => { await settle(); const a = await active(); ok(k, a.text === text && extra(a), a) }
const addForm = win.getByRole('form', { name: 'Thêm người' })
async function add(n, from = '') {
  await mp.getByRole('button', { name: 'Thêm người' }).click()
  await addForm.getByLabel('Người').fill(n); await addForm.getByLabel('Từ ngày').fill(from)
  await addForm.getByLabel('Từ ngày').press('Enter'); await settle()
}

P('Lê Thị Mười Tám', `${Y - 18}-01-01`)
P('Lê Văn Hai Mươi', `${Y - 20}-01-01`)
P('Lê Văn Không Tuổi', '?')
P('Lê Thị Gợi Ý', `${Y - 14}-01-01`)
P('Lê Văn Tương Lai', `${Y - 20}-01-01`)
P('Lê Văn Năm Sau', `${Y - 22}-01-01`)
await settle(3000)

console.log('=== Check 4: person page')
await openP('Lê Thị Gợi Ý'); let t = await sec.innerText()
ok('suggestion shown', t.includes('Gợi ý: Thiếu niên') && await sec.getByRole('button', { name: 'Thêm vào ban' }).count() === 1, t); await shot('01-person-suggestion')
let n0 = lines(); await sec.getByRole('button', { name: 'Thêm vào ban' }).click(); await settle(); t = await sec.innerText()
ok('after Thêm vào ban: membership+role, no suggestion', t.includes('Thiếu niên') && t.includes('Ban viên') && !t.includes('Gợi ý'), t); ok('file+1 log', banOf('Lê Thị Gợi Ý').includes('Thiếu niên') && lines() - n0 === 1, banOf('Lê Thị Gợi Ý')); await shot('02-person-added')
await openP('Lê Văn Không Tuổi'); t = await sec.innerText(); ok('unknown age: no suggestion', !t.includes('Gợi ý'), t)
await openM('Ban Âm nhạc'); await mp.getByRole('button', { name: 'Thêm người' }).click(); await addForm.getByLabel('Người').fill('Lê Thị Gợi Ý'); await addForm.getByLabel('Vai trò').selectOption('Trưởng ban'); await addForm.getByRole('button', { name: 'Lưu' }).click(); await settle()
await openP('Lê Thị Gợi Ý'); t = await sec.innerText(); ok('two memberships with roles', t.includes('Ban Âm nhạc') && t.includes('Trưởng ban') && t.includes('Thiếu niên'), t); await shot('03-person-two-memberships')

console.log('=== Check 3: alert and Chuyển')
await openM('Thiếu niên'); ok('no alert before', await al.count() === 0)
await add('Lê Thị Mười Tám'); await focusIs('focus after Thêm người Lưu (Enter)', 'Thêm người', a => a.ring.startsWith('solid') || a.ring.startsWith('auto'))
await add('Lê Văn Không Tuổi'); t = await al.innerText()
ok('alert "1 người..." lists 18, not unknown', t.includes('1 người không còn trong độ tuổi') && t.includes('Lê Thị Mười Tám') && !t.includes('Không Tuổi'), t); await shot('04-alert-18')
await al.getByRole('button', { name: 'Chuyển', exact: true }).focus(); n0 = lines(); await win.keyboard.press('Enter'); await settle()
ok('alert gone', await al.count() === 0); ok('moved to Thanh niên', banOf('Lê Thị Mười Tám').includes('Thanh niên') && banOf('Lê Thị Mười Tám').includes('den'), banOf('Lê Thị Mười Tám')); ok('one log line', lines() - n0 === 1, logText().trim().split('\n').at(-1)); await shot('05-after-move')
await focusIs('focus after Chuyển (alert now empty)', 'Thêm người', a => a.ring.startsWith('solid') || a.ring.startsWith('auto'))

console.log('=== focus: Thêm người Escape / Huỷ / button Lưu')
await mp.getByRole('button', { name: 'Thêm người' }).focus(); await win.keyboard.press('Enter'); await win.keyboard.press('Escape'); await focusIs('Escape on Thêm người', 'Thêm người', a => a.ring.startsWith('solid') || a.ring.startsWith('auto'))
await win.keyboard.press('Enter'); await addForm.getByRole('button', { name: 'Huỷ' }).focus(); await win.keyboard.press('Enter'); await focusIs('Huỷ on Thêm người', 'Thêm người')

console.log('=== F1 one target')
await openM('Thiếu niên'); await add('Lê Văn Tương Lai', `${Y + 1}-06`)
let before = rd('Người', 'Lê Văn Tương Lai'); n0 = lines()
await al.getByRole('button', { name: 'Chuyển', exact: true }).focus(); await win.keyboard.press('Enter'); await settle()
let alerts = await win.getByRole('alert').allInnerTexts()
ok('F1 refused with EARLY_END', alerts.join().includes('sớm hơn ngày bắt đầu') && alerts.join().includes(`${Y + 1}-06`), alerts); ok('F1 file unchanged, no log', rd('Người', 'Lê Văn Tương Lai') === before && lines() === n0, banOf('Lê Văn Tương Lai')); await shot('06-f1-one-target')
say('focus after refusal', await active())

console.log('=== two targets: choice, Escape, move, F1')
wr('Ban ngành', 'Ban Sinh viên', '---\nten: Ban Sinh viên\nloai: tuoi\ntuoi_tu: 18\ntuoi_den: 25\n---\n'); await settle(3000)
await add('Lê Văn Hai Mươi')
const li = n => al.locator('li', { hasText: n })
const openChoice = async n => { await li(n).getByRole('button', { name: 'Chuyển', exact: true }).focus(); await win.keyboard.press('Enter'); await settle(500) }
await openChoice('Lê Văn Hai Mươi'); const btns = await li('Lê Văn Hai Mươi').getByRole('button').allInnerTexts()
ok('asks which', btns.some(b => b === 'Chuyển sang Thanh niên') && btns.some(b => b === 'Chuyển sang Ban Sinh viên'), btns)
let a = await active(); ok('choice opens focused on first', a.text.startsWith('Chuyển sang') && a.li === 'Lê Văn Hai Mươi', a); await shot('07-choice')
before = rd('Người', 'Lê Văn Hai Mươi'); n0 = lines()
for (const [k, tabs] of [['first', 0], ['second', 1], ['Huỷ', 2]]) {
  if (!(await li('Lê Văn Hai Mươi').getByRole('button', { name: 'Huỷ' }).count())) await openChoice('Lê Văn Hai Mươi')
  for (let i = 0; i < tabs; i++) await win.keyboard.press('Tab')
  say('on', (await active()).text); await win.keyboard.press('Escape'); await settle(500); a = await active()
  ok(`Escape on choice (${k} button) closes, focus on that person's Chuyển`, a.text === 'Chuyển' && a.li === 'Lê Văn Hai Mươi' && !(await li('Lê Văn Hai Mươi').getByRole('button', { name: 'Huỷ' }).count()), a)
}
ok('Escape wrote nothing', rd('Người', 'Lê Văn Hai Mươi') === before && lines() === n0)
await openChoice('Lê Văn Hai Mươi'); await li('Lê Văn Hai Mươi').getByRole('button', { name: 'Huỷ' }).press('Enter'); await settle(500); a = await active(); ok('Huỷ returns focus', a.text === 'Chuyển' && a.li === 'Lê Văn Hai Mươi', a)
await openChoice('Lê Văn Tương Lai'); before = rd('Người', 'Lê Văn Tương Lai'); n0 = lines()
await li('Lê Văn Tương Lai').getByRole('button', { name: 'Chuyển sang Ban Sinh viên' }).press('Enter'); await settle()
t = await al.innerText(); ok('F1 two targets refused inside alert', t.includes('sớm hơn ngày bắt đầu'), t); ok('F1 two targets unchanged', rd('Người', 'Lê Văn Tương Lai') === before && lines() === n0); await shot('08-f1-two-targets')
await win.keyboard.press('Escape'); await settle(500); t = await al.innerText(); ok('Escape clears refusal', !t.includes('sớm hơn'), t)
await openChoice('Lê Văn Hai Mươi'); n0 = lines(); await li('Lê Văn Hai Mươi').getByRole('button', { name: 'Chuyển sang Ban Sinh viên' }).press('Enter'); await settle()
ok('chosen target written, 1 log', banOf('Lê Văn Hai Mươi').includes('Ban Sinh viên') && lines() - n0 === 1, banOf('Lê Văn Hai Mươi'))
a = await active(); ok('focus after Chuyển goes to next Chuyển', a.text === 'Chuyển' && a.li === 'Lê Văn Tương Lai' && /solid|auto/.test(a.ring), a); await shot('09-focus-next-chuyen')

console.log('=== F1 year only')
await add('Lê Văn Năm Sau', `${Y + 1}`); before = rd('Người', 'Lê Văn Năm Sau'); n0 = lines()
await openChoice('Lê Văn Năm Sau'); await li('Lê Văn Năm Sau').getByRole('button', { name: 'Chuyển sang Thanh niên' }).press('Enter'); await settle()
ok('F1 year-only refused, unchanged', (await al.innerText()).includes('sớm hơn') && rd('Người', 'Lê Văn Năm Sau') === before && lines() === n0, banOf('Lê Văn Năm Sau'))

console.log('=== focus: Thêm ban')
await nav('Ban ngành'); const addBan = list.getByRole('button', { name: 'Thêm ban' }), bf = win.getByRole('form', { name: 'Thêm ban' })
const ringed = x => /solid|auto/.test(x.ring)
await addBan.focus(); await win.keyboard.press('Enter'); await win.keyboard.press('Escape'); await focusIs('Escape on Thêm ban', 'Thêm ban', ringed)
await win.keyboard.press('Enter'); await bf.getByLabel('Tên ban').fill('Ban Thử Lưu'); await bf.getByLabel('Loại ban').selectOption('chuc_nang'); await bf.getByLabel('Tên ban').press('Enter'); await focusIs('Lưu (Enter) on Thêm ban', 'Thêm ban', ringed); await shot('10-focus-them-ban')
await addBan.click(); await bf.getByLabel('Loại ban').selectOption('chuc_nang'); await bf.getByLabel('Tên ban').fill('Ban Thử Chuột'); await bf.getByRole('button', { name: 'Lưu' }).click(); await focusIs('Lưu (click) on Thêm ban', 'Thêm ban')
await addBan.press('Enter'); await bf.getByRole('button', { name: 'Huỷ' }).press('Enter'); await focusIs('Huỷ on Thêm ban', 'Thêm ban', ringed)

console.log('=== F2 broken note')
wr('Ban ngành', 'Ban Mười Mấy', '---\nten: Ban Mười Mấy\nloai: tuoi\ntuoi_tu: 10\ntuoi_den: 15\n---\n')
P('Lê Văn Ban Hỏng', `${Y - 14}-01-01`, ban('Thiếu niên', '2024')); P('Lê Văn Chưa Ban', `${Y - 14}-01-01`); await settle(3000)
await openP('Lê Văn Ban Hỏng'); t = await sec.innerText(); ok('F2 before: no suggestion', !t.includes('Gợi ý'), t)
const good = rd('Ban ngành', 'Thiếu niên'); wr('Ban ngành', 'Thiếu niên', good.replace('ten: Thiếu niên', 'ten: "Thiếu niên')); await settle(3000)
t = await sec.innerText(); ok('F2 broken: no suggestion, no button', !t.includes('Gợi ý') && await sec.getByRole('button', { name: /^Thêm vào/ }).count() === 0, t); await shot('11-f2-broken')
await openP('Lê Văn Chưa Ban'); t = await sec.innerText(); say('person with no ban while note broken', t)
wr('Ban ngành', 'Thiếu niên', good); await settle(3000)
await openP('Lê Văn Ban Hỏng'); t = await sec.innerText(); ok('F2 repaired: still no suggestion, one open entry', !t.includes('Gợi ý') && (banOf('Lê Văn Ban Hỏng').match(/ten:/g) || []).length === 1, t)
await openP('Lê Văn Chưa Ban'); t = await sec.innerText(); ok('F2 control: no-ban person gets suggestion after repair', t.includes('Gợi ý'), t)
say('FAILS', fails)
await app.close()
