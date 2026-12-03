// C: outside edits while each form is open; hand-written plain lists; broken terms; Sửa ngày on the no-term-chosen view.
import { church, step, check, note, month, sleep } from './lib.mjs'
import { writeFile, readFile, rm, chmod, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const term = (ten, tu, den, m, extra = '') => `---\nten: ${ten}\ntu: "${tu}"\nden: "${den}"\nthanh_vien:\n${m.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}\n`).join('')}${extra}---\n`
const base = [['An Một', 'Thư ký'], ['Bình Hai', 'Thủ quỹ'], ['Chi Ba', 'Ủy viên']]
const A = (m = base, extra = '', body = '') => term('Kỳ A', month(-5), month(10), m, extra) + body

const C = await church('c-outside', 0)
for (const n of ['An Một', 'Bình Hai', 'Chi Ba', 'Dung Bốn', 'Én Năm']) await C.person(n)
await C.write('Kỳ A', A())
let w = await C.launch()
await C.bcs()
const reset = async (text = A()) => { await C.write('Kỳ A', text); await sleep(2500); await C.rail('Trang chủ').click(); await C.bcs() }
const outside = async t => { await C.write('Kỳ A', t); await sleep(2500) }
const actions = async () => (await C.log()).split('\n').filter(l => /Thêm Chấp sự|Đổi vị trí|Bỏ \[\[|Sửa ngày|Đổi tên/.test(l)).length
const save = f => f.getByRole('button', { name: 'Lưu' }).click()

await step('C1 Thêm open, outside adds a member and a comment: both kept', async () => {
  await C.btn('Thêm Chấp sự').click(); const f = C.form('Thêm Chấp sự'); await f.getByLabel('Người').fill('Dung Bốn')
  await outside(A([...base, ['Én Năm', 'Ủy viên']], '# ghi chú tay\nkhoa_la: giữ\n', 'Thân bài ngoài.\n'))
  await save(f); await sleep(800)
  const t = await C.read('Kỳ A')
  check(['Dung Bốn', 'Én Năm', '# ghi chú tay', 'khoa_la: giữ', 'Thân bài ngoài.'].every(s => t.includes(s)), 'outside edit kept and add saved', t)
})
await step('C2 Thêm open, outside adds the SAME person: refused', async () => {
  await reset()
  await C.btn('Thêm Chấp sự').click(); const f = C.form('Thêm Chấp sự'); await f.getByLabel('Người').fill('Dung Bốn')
  const t = A([...base, ['Dung Bốn', 'Ủy viên']]); await outside(t); await save(f); await sleep(500)
  note('alert', await C.alerts()); check(await C.read('Kỳ A') === t, 'nothing written')
})
await step('C3 Lưu immediately after an outside edit (before the app notices)', async () => {
  await reset()
  await C.btn('Thêm Chấp sự').click(); const f = C.form('Thêm Chấp sự'); await f.getByLabel('Người').fill('Dung Bốn')
  const t = A(base, 'khoa_la: vừa sửa\n'); await C.write('Kỳ A', t); await save(f); await sleep(1500)
  const now = await C.read('Kỳ A'); note('alerts', await C.alerts(), 'form open', await f.count())
  check(now.includes('khoa_la: vừa sửa'), 'outside edit not overwritten', now)
  if (await f.count()) { await save(f); await sleep(800); const x = await C.read('Kỳ A'); check(x.includes('khoa_la: vừa sửa') && x.includes('Dung Bốn'), 'second Lưu keeps both', x) }
})
await step('C4 Đổi vị trí open, outside gives that position to someone else: that new holder becomes Ủy viên', async () => {
  await reset()
  await C.row('Chi Ba').getByRole('button', { name: 'Đổi vị trí' }).click(); const f = C.form('Đổi vị trí')
  await f.getByLabel('Vị trí mới').selectOption('Phó thư ký')
  await outside(A([['An Một', 'Thư ký'], ['Bình Hai', 'Phó thư ký'], ['Chi Ba', 'Ủy viên']], 'khoa_la: giữ\n'))
  await save(f); await sleep(800); const t = await C.read('Kỳ A'); note(t, (await C.log()).split('\n').filter(Boolean).slice(-1))
  check(t.includes('khoa_la: giữ') && /Chi Ba\]\]"\n    vi_tri: Phó thư ký/.test(t) && /Bình Hai\]\]"\n    vi_tri: Ủy viên/.test(t), 'save built from the new copy')
})
await step('C5 Bỏ question open, outside adds a member: only the one goes', async () => {
  await reset()
  await C.row('Chi Ba').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await outside(A([...base, ['Én Năm', 'Ủy viên']]))
  await C.ask().getByRole('button', { name: 'Bỏ' }).click(); await sleep(800)
  const t = await C.read('Kỳ A'); check(!t.includes('Chi Ba') && t.includes('Én Năm') && t.includes('An Một'), 'only Chi gone', t)
})
await step('C6 person removed outside while Đổi vị trí / Bỏ open', async () => {
  for (const kind of ['pos', 'rm']) {
    await reset()
    await C.row('Chi Ba').getByRole('button', { name: kind === 'pos' ? 'Đổi vị trí' : 'Bỏ khỏi nhiệm kỳ' }).click()
    if (kind === 'pos') await C.form('Đổi vị trí').getByLabel('Vị trí mới').selectOption('Thư ký')
    const t = A(base.slice(0, 2)); await outside(t); const n = await actions()
    if (kind === 'pos') await save(C.form('Đổi vị trí')); else await C.ask().getByRole('button', { name: 'Bỏ' }).click()
    await sleep(600); note('alerts', await C.alerts(), 'focus', await C.focus())
    check(await C.read('Kỳ A') === t && await actions() === n, `${kind}: nothing written`)
  }
})
await step('C7 Sửa ngày open, outside changes tu: first Lưu refused, second saves; unrelated member change kept', async () => {
  await reset()
  await C.btn('Sửa ngày').click(); const f = C.form('Sửa ngày'); await f.getByLabel('Đến tháng').fill(month(12))
  const t = term('Kỳ A', month(-6), month(10), [...base, ['Én Năm', 'Ủy viên']]); await outside(t)
  const n = await actions(); await save(f); await sleep(700)
  note('alert', await C.alerts()); check(await C.read('Kỳ A') === t && await actions() === n, 'refused, nothing written')
  await C.shot('c7-outside-edit')
  await save(f); await sleep(800); const x = await C.read('Kỳ A'); note(x)
  check(x.includes(`den: "${month(12)}"`) && x.includes('Én Năm'), 'second Lưu saves typed months, keeps members')
})
for (const [label, make] of [['broken', () => C.write('Kỳ A', '---\nten: "Kỳ A\n---\n')], ['deleted', () => rm(C.term('Kỳ A'))]]) {
  for (const kind of ['dates', 'add', 'pos', 'rm']) {
    await step(`C8 term ${label} outside while ${kind} open`, async () => {
      await reset()
      if (kind === 'dates') await C.btn('Sửa ngày').click()
      if (kind === 'add') { await C.btn('Thêm Chấp sự').click(); await C.form('Thêm Chấp sự').getByLabel('Người').fill('Dung Bốn') }
      if (kind === 'pos') { await C.row('Chi Ba').getByRole('button', { name: 'Đổi vị trí' }).click(); await C.form('Đổi vị trí').getByLabel('Vị trí mới').selectOption('Thư ký') }
      if (kind === 'rm') await C.row('Chi Ba').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
      await make(); await sleep(2500)
      const n = await actions()
      const b = kind === 'rm' ? C.ask().getByRole('button', { name: 'Bỏ' }) : C.page().locator('.bcs-mode').getByRole('button', { name: 'Lưu' })
      if (await b.count()) { await b.click(); await sleep(800) } else note('form closed by itself')
      const after = await C.read('Kỳ A').catch(() => null)
      note('alerts', await C.alerts(), 'form still open', await b.count())
      check(label === 'deleted' ? after === null : after === '---\nten: "Kỳ A\n---\n', 'nothing written', after)
      check(await actions() === n, 'no action log line')
    })
  }
}
await step('C9 broken term is read only', async () => {
  await C.write('Kỳ A', '---\nten: "Kỳ A\n---\n'); await sleep(2500); await C.rail('Trang chủ').click(); await C.bcs()
  note(await C.page().innerText())
  check(await C.page().getByRole('button', { name: /Thêm Chấp sự|Sửa ngày|Đổi vị trí|Bỏ khỏi/ }).count() === 0, 'no saving button')
  await C.shot('c9-broken')
  await C.write('Kỳ A', term('Kỳ A', '2025', '?', base)); await sleep(2500)
  note('bad dates page:', await C.page().innerText())
  await C.btn('Sửa ngày').click(); const f = C.form('Sửa ngày')
  note('prefill', await f.getByLabel('Từ tháng').inputValue(), await f.getByLabel('Đến tháng').inputValue())
  await f.getByLabel('Từ tháng').fill(month(-5)); await f.getByLabel('Đến tháng').fill(month(10)); await save(f); await f.waitFor({ state: 'detached' })
  check((await C.read('Kỳ A')).includes(month(10)), 'bad dates fixed by Sửa ngày')
})
await step('C10 Sửa ngày blanks, year only, same dates (no change)', async () => {
  await reset()
  await C.btn('Sửa ngày').click(); const f = C.form('Sửa ngày')
  for (const [a, b] of [['', ''], ['2025', '2027'], ['2025-1', '2027-01'], ['2025-01-01', '2027-01'], ['abc', 'xyz']]) {
    await f.getByLabel('Từ tháng').fill(a); await f.getByLabel('Đến tháng').fill(b); await save(f)
    note(JSON.stringify([a, b]), await f.getByRole('alert').textContent())
  }
  await f.getByLabel('Từ tháng').fill(month(-5)); await f.getByLabel('Đến tháng').fill(month(10))
  const before = await C.read('Kỳ A'), n = await actions()
  await save(f); await sleep(800)
  note('no-change Lưu: file same', await C.read('Kỳ A') === before, 'log lines added', await actions() - n, 'open', await f.count(), await C.alerts())
})
await C.close()

// D: Sửa ngày on the page with no term chosen, when the new months make another term the shown one.
const D = await church('d-swap', 0)
for (const n of ['An Một']) await D.person(n)
const a = term('Kỳ cũ', month(-30), month(2), [['An Một', 'Thư ký']])
const b = term('Kỳ mới', month(-6), month(20), [['An Một', 'Ủy viên']])
await D.write('Kỳ cũ', a); await D.write('Kỳ mới', b)
w = await D.launch(); await D.bcs()
await step('D1 overlap warning says hãy bấm Sửa ngày; do it on the shown term', async () => {
  note('title', await D.title(), await D.alerts())
  await D.btn('Sửa ngày').click(); const f = D.form('Sửa ngày')
  // the pastor moves the shown term so it ends before today (no longer current)
  await f.getByLabel('Từ tháng').fill(month(-40)); await f.getByLabel('Đến tháng').fill(month(-6))
  await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(1500)
  const after = await D.read('Kỳ mới')
  note('title now', await D.title(), 'alerts', await D.alerts())
  note('file saved:', after.includes(month(-40)), 'log:', (await D.log()).split('\n').filter(l => l.includes('Sửa ngày')))
  check(!(await D.alerts()).some(s => s.includes('Chưa có gì được lưu')), 'no false "Chưa có gì được lưu" after a successful save', await D.alerts())
  await D.shot('d1-false-not-saved')
})
await step('D2 app-made name, no term chosen, years change makes it no longer current', async () => {
  const x = 'Nhiệm kỳ 2025-2027'
  await rm(D.term('Kỳ cũ')); await rm(D.term('Kỳ mới'))
  await D.write(x, term(x, '2025-01', '2027-01', [['An Một', 'Thư ký']])); await D.write('Kỳ khác', term('Kỳ khác', month(-20), month(20), []))
  await sleep(2500); await D.rail('Trang chủ').click(); await D.bcs()
  // make x the shown (latest-started current) one
  note('title', await D.title())
  await D.btn('Sửa ngày').click(); const f = D.form('Sửa ngày')
  await f.getByLabel('Từ tháng').fill('2019-01'); await f.getByLabel('Đến tháng').fill('2021-01')
  await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(2000)
  note('title now', await D.title(), 'alerts', await D.alerts(), 'terms', await D.terms())
  check(!(await D.alerts()).some(s => s.includes('Chưa có gì được lưu')), 'no false message after rename', await D.alerts())
})
await D.close()
