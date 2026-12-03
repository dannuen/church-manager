// Finding 2 retry: another age ministry also fits, so a suggestion has something to offer
import { start, rd, wr } from './lib.mjs'
const { app, win, nav, shot, size } = await start('f2')
await size(1440, 900)
const say = (k, v) => console.log(k, '::', typeof v === 'string' ? v : JSON.stringify(v))
const Y = new Date().getFullYear(), N = 'Ngô Văn Ban Hỏng'
wr('Ban ngành', 'Ban Mười Mấy', '---\nten: Ban Mười Mấy\nloai: tuoi\ntuoi_tu: 10\ntuoi_den: 15\n---\n')
wr('Người', N, `---\nho_ten: ${N}\nngay_sinh: "${Y - 14}-01-01"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\nban_nganh:\n  - ten: "[[Thiếu niên]]"\n    tu: "2024"\n---\n`)
await win.waitForTimeout(3000)
const sec = win.locator('.page[data-page="person"]').getByRole('region', { name: 'Ban ngành' })
const openP = async () => { await nav('Người'); await win.locator('.page[data-page="people"] input').first().fill(N); await win.locator('.people-table').getByRole('button', { name: N, exact: true }).click(); await sec.waitFor() }
await openP(); say('before break', await sec.innerText())
const good = rd('Ban ngành', 'Thiếu niên'); wr('Ban ngành', 'Thiếu niên', good.replace('ten: Thiếu niên', 'ten: "Thiếu niên')); await win.waitForTimeout(3000)
say('after break', await sec.innerText()); await shot('20-broken-age-ministry-suggestion')
const b = sec.getByRole('button', { name: /^Thêm vào/ })
if (await b.count()) { await b.first().click(); await win.waitForTimeout(900); say('after add', await sec.innerText()); say('file', rd('Người', N)); await shot('20b-two-age-ministries') }
wr('Ban ngành', 'Thiếu niên', good); await win.waitForTimeout(3000); say('after repair', await sec.innerText())
await app.close()
