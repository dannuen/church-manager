// QUICKSTART plan 5 steps on the 1,000-person fake church
import { start, rd, logText, wr } from './lib.mjs'
const { app, win, nav, shot, size } = await start('main')
await size(1440, 900)
const say = (k, v) => console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v))
const page = win.locator('.page[data-page="ministries"]'), mp = win.locator('.page[data-page="ministry"]')
const alerts = async () => (await win.getByRole('alert').allInnerTexts()).join(' | ')
const openM = async n => { await nav('Ban ngành'); await page.getByRole('button', { name: n, exact: true }).click(); await win.locator('.ministry-title').waitFor() }
const lines = () => logText().trim().split('\n').length
const settle = () => win.waitForTimeout(900)
const banOf = n => { const t = rd('Người', n); return t.slice(t.indexOf('ban_nganh')).split('\n---')[0] }
const row = n => mp.locator('.ministry-members tbody tr').filter({ hasText: n })

// step 2
await nav('Ban ngành'); await page.getByRole('button', { name: 'Thêm ban' }).click()
const add = win.getByRole('form', { name: 'Thêm ban' })
say('focus after Thêm ban', await win.evaluate(() => document.activeElement.closest('label')?.innerText))
await add.getByRole('button', { name: 'Lưu' }).click(); say('blank name', await alerts())
await add.getByLabel('Tên ban').fill('Ban Sinh viên'); await add.getByLabel('Từ tuổi').fill('25'); await add.getByLabel('Đến tuổi').fill('18'); await add.getByLabel('Đến tuổi').press('Enter')
say('range 25-18', await alerts()); await shot('03-add-ban-bad-range')
for (const [a, b] of [['', ''], ['abc', '5'], ['1.5', '9'], ['-1', '9'], ['10', '151']]) { await add.getByLabel('Từ tuổi').fill(a); await add.getByLabel('Đến tuổi').fill(b); await add.getByRole('button', { name: 'Lưu' }).click(); say(`range ${a}-${b}`, (await alerts()).slice(0, 40)) }
await add.getByLabel('Từ tuổi').fill('18'); await add.getByLabel('Đến tuổi').fill('25'); await add.getByRole('button', { name: 'Lưu' }).dblclick(); await settle()
say('after add', await page.locator('tbody tr', { hasText: 'Ban Sinh viên' }).allInnerTexts()); say('file', rd('Ban ngành', 'Ban Sinh viên'))
say('focus after save', await win.evaluate(() => document.activeElement.innerText))
for (const n of ['thiếu niên', 'Thiếu niên'.normalize('NFD'), 'a/b', 'CON', 'A: B', 'Chi phái 1', 'x'.repeat(300)]) {
  await page.getByRole('button', { name: 'Thêm ban' }).click(); await add.getByLabel('Loại ban').selectOption('chuc_nang'); await add.getByLabel('Tên ban').fill(n); await add.getByRole('button', { name: 'Lưu' }).click(); await settle()
  say('name ' + n.slice(0, 20), (await add.count()) ? await alerts() : 'CREATED'); if (await add.count()) await add.getByLabel('Tên ban').press('Escape')
}
say('form closed by Escape', await add.count())
const long = 'Ban Truyền giáo và Chăm sóc Thân hữu vùng sâu vùng xa Đắk Lắk Gia Lai Kon Tum 2026'
await page.getByRole('button', { name: 'Thêm ban' }).click(); await add.getByLabel('Loại ban').selectOption('chuc_nang'); say('age boxes when Chức năng', await add.getByLabel('Từ tuổi').count()); await add.getByLabel('Tên ban').fill(long); await add.getByRole('button', { name: 'Lưu' }).click(); await settle()
say('long name', (await add.count()) ? await alerts() : 'created'); await shot('04-ministries-after-add')

// step 3-6 Thiếu niên
await openM('Thiếu niên')
say('headers', await mp.locator('thead th').allInnerTexts())
await mp.getByRole('button', { name: 'Thêm người' }).click()
const f = win.getByRole('form', { name: 'Thêm người' })
say('roles age', await f.getByLabel('Vai trò').locator('option').allInnerTexts())
await f.getByRole('button', { name: 'Lưu' }).click(); say('blank person', await alerts())
await f.getByLabel('Người').fill('Không Có Ai'); await f.getByRole('button', { name: 'Lưu' }).click(); say('unknown person', await alerts())
// pick a person not in it
const members = (await mp.locator('.ministry-members tbody tr td:first-child').allInnerTexts())
const all = await f.locator('#ministry-people option, datalist option').evaluateAll(o => o.map(x => x.value))
const options = all.length ? all : await win.locator('#ministry-people option').evaluateAll(o => o.map(x => x.value))
const who = options.find(n => !members.includes(n) && !rd('Người', n).includes('ban_nganh'))
say('who', who)
await f.getByLabel('Người').fill(who); await f.getByLabel('Vai trò').selectOption('Phó ban')
await f.getByLabel('Từ ngày').fill('2026-13'); await f.getByRole('button', { name: 'Lưu' }).click(); say('date 2026-13', await alerts())
await f.getByLabel('Từ ngày').fill(''); let n0 = lines(); await f.getByRole('button', { name: 'Lưu' }).dblclick(); await settle()
say('added row', await row(who).allInnerTexts()); say('ban', banOf(who)); say('log added lines', lines() - n0)
await shot('05-member-added')
await mp.getByRole('button', { name: 'Thêm người' }).click(); await f.getByLabel('Người').fill(who); await f.getByRole('button', { name: 'Lưu' }).click(); say('duplicate', await alerts()); await f.getByLabel('Người').press('Escape'); say('add form after Escape', await f.count())
say('focus after Escape', await win.evaluate(() => document.activeElement.innerText))
await row(who).getByRole('button', { name: 'Đổi vai trò' }).click()
const r = win.getByRole('form', { name: 'Đổi vai trò' })
say('Đổi vai trò form position', await r.evaluate(el => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight } }))
await win.screenshot({ path: 'F:/Church Manager App/evidence/T-150/shots/06-change-role-form-viewport.png' })
await r.getByRole('button', { name: 'Lưu' }).click(); say('same role', await alerts())
await r.getByLabel('Vai trò mới').selectOption('Thủ quỹ'); await r.getByLabel('Từ ngày').fill('2020'); await r.getByRole('button', { name: 'Lưu' }).click(); say('early date', await alerts())
await r.getByLabel('Từ ngày').fill(''); await r.getByRole('button', { name: 'Lưu' }).click(); await settle()
say('after role', await row(who).allInnerTexts()); say('ban', banOf(who))
await row(who).getByRole('button', { name: 'Rời ban' }).click(); await win.getByRole('form', { name: 'Rời ban' }).getByRole('button', { name: 'Lưu' }).click(); await settle()
say('after leave rows', await row(who).count()); say('ban', banOf(who))
// bottom-of-list form visibility
const last = mp.locator('.ministry-members tbody tr').last()
await last.getByRole('button', { name: 'Rời ban' }).click(); await settle()
say('form after click on LAST row', await win.getByRole('form', { name: 'Rời ban' }).evaluate(el => { const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight } }))
await win.screenshot({ path: 'F:/Church Manager App/evidence/T-150/shots/07-leave-last-row-viewport.png' })
await win.keyboard.press('Escape'); say('leave form after Escape', await win.getByRole('form', { name: 'Rời ban' }).count())
// row chevron
await openM('Thiếu niên'); await mp.locator('.ministry-members tbody tr').first().locator('td').nth(2).click(); await settle()
say('click row age cell -> person page?', await win.locator('.page[data-page="person"]').count())

// step 7
await openM('Thiếu niên'); await mp.getByRole('button', { name: 'Sửa độ tuổi' }).click()
const e = win.getByRole('form', { name: 'Sửa độ tuổi' })
await e.getByLabel('Đến tuổi').fill('12'); await e.getByLabel('Từ tuổi').fill('13'); await e.getByRole('button', { name: 'Lưu' }).click(); say('range bad', (await alerts()).slice(0, 40))
await e.getByLabel('Từ tuổi').fill('12'); await e.getByLabel('Đến tuổi').fill('16'); await e.getByRole('button', { name: 'Lưu' }).click(); await settle()
say('kind', await mp.locator('.ministry-kind').innerText()); say('alert heading', (await mp.locator('.ministry-alert h4').allInnerTexts()))
await shot('08-range-12-16')
await mp.getByRole('button', { name: 'Sửa độ tuổi' }).click(); await e.getByLabel('Đến tuổi').fill('17'); await e.getByRole('button', { name: 'Lưu' }).click(); await settle()
// functional
await openM('Ban Âm nhạc'); await mp.getByRole('button', { name: 'Thêm người' }).click(); say('roles functional', await f.getByLabel('Vai trò').locator('option').allInnerTexts()); say('Sửa độ tuổi on functional', await mp.getByRole('button', { name: 'Sửa độ tuổi' }).count()); await shot('09-functional-ministry')

// step 8 Chuyển
await openM('Trung niên')
const al = mp.getByRole('region', { name: 'Không còn trong độ tuổi' })
await shot('10-alert-before-move'); say('alert', await al.innerText())
n0 = lines(); const moved = await al.locator('li').first().innerText(); await al.getByRole('button', { name: 'Chuyển' }).first().click(); await settle()
const mn = moved.split(' · ')[0]
say('alert after', (await al.count()) ? await al.innerText() : 'gone'); say('moved ban', banOf(mn)); say('log lines', lines() - n0); say('last log', logText().trim().split('\n').at(-1))
await shot('11-alert-after-move')
await al.getByRole('button', { name: 'Chuyển' }).first().click(); await settle(); say('alert after 2nd', await al.count())

// two fit: Sinh viên 18-25 overlaps Thanh niên 18-35. Put a 20-year-old into Thiếu niên
const Y = new Date().getFullYear()
wr('Người', 'Đỗ Thị Hai Mươi', `---\nho_ten: Đỗ Thị Hai Mươi\nngay_sinh: "${Y - 20}-01-01"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n`)
await win.waitForTimeout(2500)
await openM('Thiếu niên'); await mp.getByRole('button', { name: 'Thêm người' }).click(); await f.getByLabel('Người').fill('Đỗ Thị Hai Mươi'); await f.getByRole('button', { name: 'Lưu' }).click(); await settle()
await al.getByRole('button', { name: 'Chuyển', exact: true }).click(); say('choices', await al.locator('button').allInnerTexts()); await shot('12-two-targets')
await win.keyboard.press('Escape'); say('choices after Escape', await al.locator('button').allInnerTexts())
say('focus now', await win.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.innerText.slice(0, 40)))
if (await al.getByRole('button', { name: 'Huỷ' }).count()) await al.getByRole('button', { name: 'Huỷ' }).click()
await al.getByRole('button', { name: 'Chuyển', exact: true }).click(); await al.getByRole('button', { name: 'Chuyển sang Ban Sinh viên' }).click(); await settle(); say('ban', banOf('Đỗ Thị Hai Mươi'))
// no fit
wr('Người', 'Đỗ Văn Ba Tuổi', `---\nho_ten: Đỗ Văn Ba Tuổi\nngay_sinh: "${Y - 3}-01-01"\ntrang_thai:\n  - ten: Khách\n    tu: "2025"\n---\n`)
await win.waitForTimeout(2500)
await openM('Thiếu nhi'); await mp.getByRole('button', { name: 'Thêm người' }).click(); await f.getByLabel('Người').fill('Đỗ Văn Ba Tuổi'); await f.getByRole('button', { name: 'Lưu' }).click(); await settle()
say('no fit', await al.innerText())
// step 9 broken
wr('Ban ngành', 'Ban Tiếp tân', '---\nten: "Ban Tiếp tân\nloai: chuc_nang\n---\n'); await win.waitForTimeout(2500)
await openM('Ban Tiếp tân'); say('broken page', await mp.innerText()); await shot('13-broken-ministry')
await nav('Ban ngành'); await shot('14-list-with-broken')
await app.close()

// restart: data survives
const s2 = await start('restart')
await s2.size(1440, 900); await s2.nav('Ban ngành'); await s2.win.locator('.ministry-name').first().waitFor()
say('after restart', await s2.win.locator('.page[data-page="ministries"]').innerText())
await s2.app.close()
