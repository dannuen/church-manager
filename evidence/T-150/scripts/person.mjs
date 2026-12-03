// Person page section, safe saves, and the reviewer's two optional findings
import { start, rd, logText, wr } from './lib.mjs'
const { app, win, nav, shot, size } = await start('person')
await size(1440, 900)
const say = (k, v) => console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v))
const Y = new Date().getFullYear()
const P = (n, birth, status = 'Tín hữu', extra = '') => wr('Người', n, `---\nho_ten: ${n}\nngay_sinh: "${birth}"\ntrang_thai:\n  - ten: ${status}\n    tu: "2015"\n${extra}---\nGhi chú chung của ${n}.\n`)
P('Ngô Thị Mười Bốn', `${Y - 14}-01-01`, 'Tín hữu', 'khoa_la: giữ lại # chú thích\n')
P('Ngô Văn Không Tuổi', '?')
P('Ngô Văn Đã Mất', `${Y - 30}-01-01`, 'Về với Chúa')
P('Ngô Văn Tương Lai', `${Y - 30}-01-01`)
P('Ngô Văn Ban Hỏng', `${Y - 14}-01-01`, 'Tín hữu', 'ban_nganh:\n  - ten: "[[Thiếu niên]]"\n    tu: "2024"\n')
await win.waitForTimeout(3000)
const person = win.locator('.page[data-page="person"]'), sec = person.getByRole('region', { name: 'Ban ngành' })
const mp = win.locator('.page[data-page="ministry"]'), al = mp.getByRole('region', { name: 'Không còn trong độ tuổi' })
const banOf = n => { const t = rd('Người', n); const i = t.indexOf('ban_nganh'); return i < 0 ? '(no ban_nganh)' : t.slice(i).split('\n---')[0] }
const settle = () => win.waitForTimeout(900)
const openP = async n => { await nav('Người'); const box = win.locator('.page[data-page="people"] input').first(); await box.fill(n); await win.locator('.people-table').getByRole('button', { name: n, exact: true }).click(); await sec.waitFor() }
const openM = async n => { await nav('Ban ngành'); await win.locator('.page[data-page="ministries"]').getByRole('button', { name: n, exact: true }).click(); await win.locator('.ministry-title').waitFor() }

await openP('Ngô Thị Mười Bốn'); say('14', await sec.innerText()); await shot('15-person-suggestion')
await sec.getByRole('button', { name: 'Thêm vào ban' }).dblclick(); await settle()
say('14 after', await sec.innerText()); say('file', rd('Người', 'Ngô Thị Mười Bốn')); say('log', logText().split('\n').filter(l => l.includes('Mười Bốn')))
await shot('16-person-added')
await sec.getByRole('button', { name: 'Thiếu niên' }).click(); say('name opens', await win.locator('.ministry-title').innerText())
await nav('Trang chủ'); 
await openP('Ngô Văn Không Tuổi'); say('unknown age', await sec.innerText())
await openM('Ban Âm nhạc'); await mp.getByRole('button', { name: 'Thêm người' }).click(); await win.getByRole('form', { name: 'Thêm người' }).getByLabel('Người').fill('Ngô Văn Đã Mất'); await win.getByRole('form', { name: 'Thêm người' }).getByRole('button', { name: 'Lưu' }).click(); await settle(); say('ended added to functional', banOf('Ngô Văn Đã Mất')); await mp.locator('.ministry-members').getByRole('button', { name: 'Ngô Văn Đã Mất' }).click(); await sec.waitFor(); say('ended status', await sec.innerText())
// functional only member still gets a suggestion
await openM('Ban Âm nhạc'); await mp.getByRole('button', { name: 'Thêm người' }).click(); const f = win.getByRole('form', { name: 'Thêm người' })
await f.getByLabel('Người').fill('Ngô Văn Không Tuổi'.normalize('NFD')); await f.getByLabel('Vai trò').selectOption('Trưởng ban'); await f.getByLabel('Người').press('Enter'); await settle()
say('NFD add, form left', await f.count()); say('ban', banOf('Ngô Văn Không Tuổi'))

// FINDING 1: future start date then Chuyển
await openM('Thiếu niên'); await mp.getByRole('button', { name: 'Thêm người' }).click()
await f.getByLabel('Người').fill('Ngô Văn Tương Lai'); await f.getByLabel('Từ ngày').fill(`${Y + 1}-06`); await f.getByRole('button', { name: 'Lưu' }).click(); await settle()
say('F1 add form left', await f.count()); say('F1 before', banOf('Ngô Văn Tương Lai')); say('F1 alert', await al.innerText()); await shot('17-future-member-in-alert')
await al.locator('li', { hasText: 'Ngô Văn Tương Lai' }).getByRole('button', { name: 'Chuyển' }).click(); await settle()
say('F1 after', banOf('Ngô Văn Tương Lai')); say('F1 error', await win.getByRole('alert').allInnerTexts())
await openP('Ngô Văn Tương Lai'); say('F1 person', await sec.innerText()); await shot('18-future-member-after-move')

// safe save: edit outside, click at once (before the watcher)
await openM('Thiếu niên'); const row = n => mp.locator('.ministry-members tbody tr', { hasText: n })
await row('Ngô Văn Ban Hỏng').getByRole('button', { name: 'Rời ban' }).click()
const lf = win.getByRole('form', { name: 'Rời ban' })
const btn = await lf.getByRole('button', { name: 'Lưu' }).elementHandle()
const t = rd('Người', 'Ngô Văn Ban Hỏng') + 'Dòng thêm trong Obsidian.\n'
wr('Người', 'Ngô Văn Ban Hỏng', t); await btn.click(); await settle()
say('race kept outside line', rd('Người', 'Ngô Văn Ban Hỏng').includes('Dòng thêm trong Obsidian.')); say('race ui', await win.getByRole('alert').allInnerTexts()); say('race ban', banOf('Ngô Văn Ban Hỏng'))
if (await lf.count()) await lf.getByRole('button', { name: 'Huỷ' }).click()
await shot('19-after-outside-edit')

// FINDING 2: break the age ministry note this person is in
if (banOf('Ngô Văn Ban Hỏng').includes('den')) P('Ngô Văn Ban Hỏng', `${Y - 14}-01-01`, 'Tín hữu', 'ban_nganh:\n  - ten: "[[Thiếu niên]]"\n    tu: "2024"\n')
await win.waitForTimeout(2500)
await openP('Ngô Văn Ban Hỏng'); say('F2 before break', await sec.innerText())
const good = rd('Ban ngành', 'Thiếu niên'); wr('Ban ngành', 'Thiếu niên', good.replace('ten: Thiếu niên', 'ten: "Thiếu niên')); await win.waitForTimeout(3000)
say('F2 after break', await sec.innerText()); await shot('20-broken-age-ministry-suggestion')
const btns = sec.getByRole('button', { name: /^Thêm vào/ }); say('F2 buttons', await btns.allInnerTexts())
if (await btns.count()) { await btns.first().click(); await settle(); say('F2 after add', await sec.innerText()); say('F2 file', banOf('Ngô Văn Ban Hỏng')) }
wr('Ban ngành', 'Thiếu niên', good)

// broken person note: read-only, section
wr('Người', 'Ngô Văn Hỏng Ghi Chú', '---\nho_ten: "Ngô\nban_nganh:\n  - ten: "[[Thiếu niên]]"\n---\n'); await win.waitForTimeout(2500)
await nav('Người'); await win.locator('.page[data-page="people"] input').first().fill('Hỏng Ghi'); await settle()
await win.getByRole('button', { name: 'Ngô Văn Hỏng Ghi Chú' }).first().click().catch(e => say('broken person', 'not listed')); await settle()
say('broken person page', (await win.locator('main, .page').last().innerText()).slice(0, 300)); say('add buttons', await win.getByRole('button', { name: /^Thêm vào/ }).count())

// reload mid-form
await openM('Thanh niên'); await mp.getByRole('button', { name: 'Thêm người' }).click(); await win.reload(); await win.waitForTimeout(2000); await shot('21-after-reload')
say('after reload', (await win.locator('body').innerText()).slice(0, 200))

// keyboard: tab to Thêm ban and open, tab order in form
await nav('Ban ngành'); await win.locator('.ministry-name').first().waitFor()
await win.getByRole('button', { name: 'Thêm ban' }).focus(); await win.keyboard.press('Enter')
const order = []
for (let i = 0; i < 6; i++) { order.push(await win.evaluate(() => { const a = document.activeElement; return (a.closest('label')?.querySelector('span')?.innerText || a.innerText) + ' outline=' + getComputedStyle(a).outlineStyle + '/' + getComputedStyle(a).outlineWidth })); await win.keyboard.press('Tab') }
say('tab order', order); await win.keyboard.press('Shift+Tab'); await shot('22-keyboard-focus')

// sizes
await nav('Trang chủ')
for (const [w, h] of [[1280, 720], [900, 640], [390, 800]]) {
  await size(w, h); await settle()
  for (const [tag, go] of [['list', () => nav('Ban ngành')], ['ministry', () => openM('Thanh niên')], ['person', () => openP('Ngô Thị Mười Bốn')]]) {
    await go(); await settle()
    const o = await win.evaluate(() => ({ iw: innerWidth, over: [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)).map(e => e.className).slice(0, 4), doc: document.documentElement.scrollWidth }))
    say(`${w} ${tag}`, o); await win.screenshot({ path: `F:/Church Manager App/evidence/T-150/shots/23-${w}-${tag}.png` })
  }
}
await app.close()
