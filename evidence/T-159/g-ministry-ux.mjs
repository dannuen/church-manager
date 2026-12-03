// G: ministry Đổi vai trò / Rời ban outside-edit guard; immediate-click races; keyboard, focus, sizes, long data, a11y numbers.
import { church, step, check, note, month, sleep } from './lib.mjs'
import { writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const term = (ten, tu, den, m = []) => `---\nten: ${ten}\ntu: "${tu}"\nden: "${den}"\nthanh_vien:${m.length ? '\n' + m.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}\n`).join('') : ' []\n'}---\n`
const G = await church('g-ministry', 0)
await writeFile(join(G.vault, 'Ban ngành', 'Ban Âm nhạc.md'), '---\nten: Ban Âm nhạc\nloai: chuc_nang\n---\n')
const mine = (extra = '') => `---\nho_ten: An Một\nngay_sinh: "1970"\n${extra}ban_nganh:\n  - ten: "[[Ban Âm nhạc]]"\n    tu: "2020-01"\n---\n`
const pf = join(G.vault, 'Người', 'An Một.md')
await writeFile(pf, mine()); await G.person('Bình Hai')
const longName = 'Nguyễn Hoàng Phương Thảo Nguyên Đặng Thị Ngọc Quỳnh Anh Trần Lê Khánh Vy Ưởng Ơn Ễ'
const many = Array.from({ length: 60 }, (_, i) => `Người Đông ${i + 1}`)
for (const n of [longName, ...many]) await G.person(n)
await G.write('Kỳ đông', term('Kỳ đông', month(-5), month(10), [[longName, 'Thư ký'], ...many.map(n => [n, 'Ủy viên'])]))
let w = await G.launch()
const log = async () => (await G.log()).split('\n').filter(l => /Đổi vai trò|rời|Đổi vị trí|Bỏ \[\[|Thêm Chấp/.test(l))
const openBan = async () => { await G.rail('Ban ngành').click(); await w.getByRole('button', { name: 'Ban Âm nhạc' }).click(); await w.getByRole('region', { name: 'Ban Âm nhạc' }).waitFor() }

for (const kind of ['Đổi vai trò', 'Rời ban']) for (const wait of [2500, 0]) {
  await step(`G1 ministry ${kind}, member left outside, Lưu after ${wait} ms`, async () => {
    await writeFile(pf, mine()); await sleep(2000); await openBan()
    await w.getByRole('row').filter({ hasText: 'An Một' }).getByRole('button', { name: kind }).click()
    const f = w.getByRole('form', { name: kind })
    if (kind === 'Đổi vai trò') await f.getByLabel(/Vai trò/).selectOption('Trưởng ban')
    const left = mine().replace('    tu: "2020-01"\n', '    tu: "2020-01"\n    den: "2026-10"\n')
    const n = (await log()).length
    await writeFile(pf, left); if (wait) await sleep(wait)
    await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(1500)
    note('alerts', await G.alerts(), 'form open', await f.count())
    check(await readFile(pf, 'utf8') === left && (await log()).length === n, 'nothing written')
    if (await f.count()) { await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(1500); note('2nd Lưu alerts', await G.alerts(), 'form', await f.count()); check(await readFile(pf, 'utf8') === left, 'second Lưu writes nothing') }
  })
}
await step('G2 ministry Đổi vai trò, unrelated outside edit: kept', async () => {
  await writeFile(pf, mine()); await sleep(2000); await openBan()
  await w.getByRole('row').filter({ hasText: 'An Một' }).getByRole('button', { name: 'Đổi vai trò' }).click()
  const f = w.getByRole('form', { name: 'Đổi vai trò' }); await f.getByLabel(/Vai trò/).selectOption('Trưởng ban')
  await writeFile(pf, mine('khoa_la: giữ # tay\n')); await sleep(2500)
  await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(1000)
  const t = await readFile(pf, 'utf8'); check(t.includes('khoa_la: giữ # tay') && t.includes('vai: Trưởng ban') && t.includes('den:'), 'kept + saved + old entry closed', t)
})

await G.size(1280, 720)
await G.bcs()
await step('G3 immediate click (app not yet refreshed): Bỏ and Đổi vị trí after outside removal', async () => {
  const full = await G.read('Kỳ đông')
  for (const kind of ['rm', 'pos']) {
    await G.write('Kỳ đông', full); await sleep(2500)
    await G.row('Người Đông 7').first().getByRole('button', { name: kind === 'rm' ? 'Bỏ khỏi nhiệm kỳ' : 'Đổi vị trí' }).click()
    if (kind === 'pos') await G.form('Đổi vị trí').getByLabel('Vị trí mới').selectOption('Thư ký')
    const b = kind === 'rm' ? G.ask().getByRole('button', { name: 'Bỏ' }) : G.form('Đổi vị trí').getByRole('button', { name: 'Lưu' })
    const less = full.replace('  - nguoi: "[[Người Đông 7]]"\n    vi_tri: Ủy viên\n', '')
    const n = (await log()).length
    await G.write('Kỳ đông', less); await b.click(); await sleep(2000)
    note(kind, 'alerts', await G.alerts(), 'open', await b.count())
    check(await G.read('Kỳ đông') === less && (await log()).length === n, `${kind}: nothing written`)
    if (await b.count()) { await b.click(); await sleep(1000); note('second', await G.alerts()); check(await G.read('Kỳ đông') === less, 'second press writes nothing') }
  }
  await G.write('Kỳ đông', full); await sleep(2500)
})
await step('G4 where is the form when a row far down is acted on (61 deacons, 1280x720)', async () => {
  const inView = l => l.evaluate(e => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, visible: r.bottom > 0 && r.top < innerHeight } })
  const last = G.page().locator('.bcs-members tbody tr').last()
  await last.getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click(); await sleep(500)
  note('question', await inView(G.ask())); await G.shot('g4-question-far-row'); await G.ask().getByRole('button', { name: 'Huỷ' }).click()
  await last.getByRole('button', { name: 'Đổi vị trí' }).click(); await sleep(500)
  note('pos form', await inView(G.form('Đổi vị trí'))); await G.form('Đổi vị trí').getByRole('button', { name: 'Huỷ' }).click(); await sleep(400)
  note('focus after Huỷ', await G.focus())
})
await step('G5 keyboard: tab order, visible focus, Escape', async () => {
  await G.rail('Trang chủ').click(); await G.bcs()
  await G.btn('Nhiệm kỳ mới').focus()
  const seen = []
  for (let i = 0; i < 8; i++) {
    seen.push(await w.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return `${e.textContent.trim().slice(0, 22)} | outline ${s.outlineStyle} ${s.outlineWidth} | ${Math.round(r.width)}x${Math.round(r.height)}` }))
    await w.keyboard.press('Tab')
  }
  note(seen.join('\n'))
  for (const open of ['Thêm Chấp sự', 'Sửa ngày']) {
    await G.btn(open).focus(); await w.keyboard.press('Enter'); await sleep(200)
    const order = []
    for (let i = 0; i < 5; i++) { order.push(await w.evaluate(() => { const e = document.activeElement; return e.closest('label')?.textContent.trim().slice(0, 12) ?? e.textContent.trim().slice(0, 12) })); await w.keyboard.press('Tab') }
    note(open, 'tab order', order)
    await G.page().locator('.bcs-mode input').first().focus(); await w.keyboard.press('Escape'); await sleep(300)
    check((await G.focus()).includes(open), `Escape closes ${open}, focus back`, await G.focus())
  }
})
await step('G6 Alt+Left mid-form, then back', async () => {
  const t = await G.read('Kỳ đông'), n = (await log()).length
  await G.btn('Sửa ngày').click(); await G.form('Sửa ngày').getByLabel('Đến tháng').fill('2099-01')
  await w.keyboard.press('Alt+ArrowLeft'); await sleep(500)
  note('after Alt+Left page:', await w.locator('.page').count() ? await w.locator('.page').first().getAttribute('data-page') : 'dashboard')
  await w.keyboard.press('Alt+ArrowRight'); await sleep(500)
  await G.bcs()
  check(await G.read('Kỳ đông') === t && (await log()).length === n && await G.form('Sửa ngày').count() === 0, 'nothing saved, form gone')
})
await step('G7 widths: sideways scroll, clipped text, screenshots with each form open', async () => {
  for (const [wd, h] of [[1280, 720], [1920, 1040], [3840, 2080]]) {
    await G.size(wd, h)
    for (const m of ['view', 'add', 'dates', 'pos', 'remove']) {
      await G.rail('Trang chủ').click(); await G.bcs()
      const r = G.row('Nguyễn Hoàng Phương')
      if (m === 'add') await G.btn('Thêm Chấp sự').click()
      if (m === 'dates') await G.btn('Sửa ngày').click()
      if (m === 'pos') await r.getByRole('button', { name: 'Đổi vị trí' }).click()
      if (m === 'remove') await r.getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
      await sleep(300)
      const info = await w.evaluate(() => {
        const sc = [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)).map(e => e.className)
        const clip = [...document.querySelectorAll('.page button, .page td, .page label, .page p, .page h3')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') }).length
        return { iw: innerWidth, doc: document.documentElement.scrollWidth, sc, clip }
      })
      check(info.doc <= info.iw && !info.sc.length && !info.clip, `${wd} ${m}: no sideways scroll or clipped text`, info)
      await G.shot(`g7-${wd}-${m}`)
    }
  }
  await G.size(1280, 720)
})
await step('G8 contrast and target sizes on the term page', async () => {
  await G.rail('Trang chủ').click(); await G.bcs()
  const res = await w.evaluate(() => {
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3]] }
    const bg = e => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 200) return c.slice(0, 3) } return [255, 255, 255] }
    return ['.bcs-actions button', '.row-actions button', '.bcs-members td', '.bcs-missing', '.bcs-months', '.bcs-notes .muted', '.bcs-terms .muted'].map(s => {
      const e = document.querySelector(s); if (!e) return `${s}: none`
      const a = lum(rgba(getComputedStyle(e).color).slice(0, 3)), b = lum(bg(e)), r = e.getBoundingClientRect()
      return `${s}: contrast ${((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)}, ${Math.round(r.width)}x${Math.round(r.height)}, font ${getComputedStyle(e).fontSize}`
    })
  })
  note(res.join('\n'))
  note('row button names:', await w.locator('.row-actions button').first().evaluate(e => e.getAttribute('aria-label') ?? e.textContent))
})
await G.close()
