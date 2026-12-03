// QUICKSTART person step 2 through the UI; 18-year-old and unknown age in Thiếu niên; focus after actions; contrast
import { start, rd } from './lib.mjs'
const { app, win, nav, shot, size } = await start('last')
await size(1440, 900)
const say = (k, v) => console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v))
const Y = new Date().getFullYear()
const active = () => win.evaluate(() => { const a = document.activeElement; return a === document.body ? 'BODY' : a.tagName + ' ' + a.innerText.slice(0, 30) })
const mp = win.locator('.page[data-page="ministry"]'), al = mp.getByRole('region', { name: 'Không còn trong độ tuổi' })
const openM = async n => { await nav('Ban ngành'); await win.locator('.page[data-page="ministries"]').getByRole('button', { name: n, exact: true }).click(); await win.locator('.ministry-title').waitFor() }
const newPerson = async (n, birth) => {
  await nav('Người'); await win.getByRole('button', { name: 'Thêm người' }).click()
  const f = win.locator('form.person-form')
  await f.getByRole('textbox').first().fill(n); await f.getByLabel('Trạng thái').selectOption('Tín hữu')
  if (birth) await f.getByLabel(/Ngày sinh/).first().fill(birth)
  await f.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1200); await win.screenshot({ path: 'F:/Church Manager App/evidence/T-150/shots/24-after-save.png' })
}
const openP = async n => { await nav('Người'); await win.locator('.page[data-page="people"] input').first().fill(n); await win.locator('.people-table').getByRole('button', { name: n, exact: true }).click(); await sec.waitFor() }
await newPerson('Trịnh Thị Mười Tám', `${Y - 18}-01-01`)
const sec = win.locator('.page[data-page="person"]').getByRole('region', { name: 'Ban ngành' })
await openP('Trịnh Thị Mười Tám'); say('new person section', await sec.innerText()); await shot('24-new-person')
await newPerson('Trịnh Văn Chưa Rõ', '')
await openP('Trịnh Văn Chưa Rõ'); say('new unknown-age section', await sec.innerText())
for (const n of ['Trịnh Thị Mười Tám', 'Trịnh Văn Chưa Rõ']) {
  await openM('Thiếu niên'); await mp.getByRole('button', { name: 'Thêm người' }).click()
  const f = win.getByRole('form', { name: 'Thêm người' }); await f.getByLabel('Người').fill(n); await f.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(900)
  say('focus after Thêm người save', await active())
}
say('alert', await al.innerText()); await shot('25-18-in-thieu-nien')
await al.getByRole('button', { name: 'Chuyển' }).focus(); await win.keyboard.press('Enter'); await win.waitForTimeout(900)
say('alert after keyboard Chuyển', await al.count()); say('focus after Chuyển', await active()); say('file', rd('Người', 'Trịnh Thị Mười Tám'))
await shot('26-after-chuyen-18')
const row = mp.locator('.ministry-members tbody tr', { hasText: 'Trịnh Văn Chưa Rõ' }); say('unknown row', await row.innerText())
await row.getByRole('button', { name: 'Đổi vai trò' }).click(); await win.keyboard.press('Escape'); say('focus after Escape on row form', await active())
const colors = await win.evaluate(() => {
  const rgb = s => s.match(/[\d.]+/g).map(Number)
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
  const bg = el => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length < 4 || c[3] > .5) return c } return [246, 240, 231] }
  return ['.ministry-kind', '.ministry-count', '.ministry-members th', '.ministry-members td', '.ministry-actions .primary', '.row-actions button', '.ministry-notes .muted'].map(q => { const e = document.querySelector(q); if (!e) return q + ' -'; const a = lum(rgb(getComputedStyle(e).color)), b = lum(bg(e)); const h = e.getBoundingClientRect().height; return `${q} ${((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)} h=${Math.round(h)}` })
})
say('contrast', colors)
await app.close()
