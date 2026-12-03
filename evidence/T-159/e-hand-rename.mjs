// E: broken-while-form-open on a chosen term; vanishing term; hand-written lists; CRLF; stuck rename; app-named rename edge cases.
import { church, step, check, note, month, sleep } from './lib.mjs'
import { writeFile, readFile, rm } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'

const term = (ten, tu, den, m = []) => `---\nten: ${ten}\ntu: "${tu}"\nden: "${den}"\nthanh_vien:${m.length ? '\n' + m.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}\n`).join('') : ' []\n'}---\n`
const E = await church('e-hand', 0)
for (const n of ['An Một', 'Bình Hai', 'Chi Ba', 'Dung Bốn']) await E.person(n)
await E.write('Kỳ A', term('Kỳ A', month(-5), month(10), [['An Một', 'Thư ký'], ['Chi Ba', 'Ủy viên']]))
const w = await E.launch()
const actions = async () => (await E.log()).split('\n').filter(l => /Thêm Chấp sự|Đổi vị trí|Bỏ \[\[|Sửa ngày|Đổi tên/.test(l)).length
const lines = async () => (await E.log()).split('\n').filter(Boolean)
const open = async n => { await E.rail('Trang chủ').click(); await E.bcs(); await E.btn(n).click() }
const lưu = () => E.page().locator('.bcs-mode').getByRole('button', { name: 'Lưu' })

for (const kind of ['dates', 'add', 'pos']) {
  await step(`E1 chosen term broken outside while ${kind} form open`, async () => {
    await E.write('Kỳ A', term('Kỳ A', month(-5), month(10), [['An Một', 'Thư ký'], ['Chi Ba', 'Ủy viên']])); await sleep(2000); await open('Kỳ A')
    if (kind === 'dates') await E.btn('Sửa ngày').click()
    if (kind === 'add') { await E.btn('Thêm Chấp sự').click(); await E.form('Thêm Chấp sự').getByLabel('Người').fill('Dung Bốn') }
    if (kind === 'pos') { await E.row('Chi Ba').getByRole('button', { name: 'Đổi vị trí' }).click(); await E.form('Đổi vị trí').getByLabel('Vị trí mới').selectOption('Thư ký') }
    const broken = '---\nten: "Kỳ A\n---\n'
    await E.write('Kỳ A', broken); await sleep(2500)
    note('before Lưu: Lưu buttons', await lưu().count(), 'alerts', await E.alerts())
    if (await lưu().count()) { await lưu().click(); await sleep(800); note('after Lưu: form still open', await lưu().count(), 'alerts', await E.alerts()); await E.shot(`e1-broken-${kind}`) }
    check(await E.read('Kỳ A') === broken, 'nothing written')
  })
}
await step('E2 only term deleted while Thêm open, then it comes back', async () => {
  const t = term('Kỳ A', month(-5), month(10), [['An Một', 'Thư ký']])
  await E.write('Kỳ A', t); await sleep(2000); await E.rail('Trang chủ').click(); await E.bcs()
  await E.btn('Thêm Chấp sự').click(); await rm(E.term('Kỳ A')); await sleep(2500)
  note('page after delete:', JSON.stringify(await E.page().innerText()))
  await E.write('Kỳ A', t); await sleep(2500)
  note('page after return:', JSON.stringify(await E.page().innerText()))
})
await step('E3 CRLF, comments, unknown keys, plain links, quoted/unquoted: exact diffs', async () => {
  const raw = ['---', '# đầu tệp', 'ten: Kỳ tay', `tu: ${month(-5)}`, `den: "${month(10)}"   # hết hạn`, 'khoa_la:', '  - x', 'thanh_vien:', '  - "[[An Một]]"   # viết tay', '  - \'[[Bình Hai]]\'', '  - nguoi: "[[Chi Ba]]"', '    vi_tri: Ủy viên', '    ghi_them: giữ', '  - 42', '---', 'Thân bài.', ''].join('\r\n')
  await E.write('Kỳ tay', raw); await sleep(2000); await open('Kỳ tay')
  note('rows', await E.rows())
  await E.btn('Thêm Chấp sự').click(); await E.form('Thêm Chấp sự').getByLabel('Người').fill('Dung Bốn'); await lưu().click(); await sleep(800)
  let t = await E.read('Kỳ tay')
  const added = '  - nguoi: "[[Dung Bốn]]"\r\n    vi_tri: Ủy viên\r\n'
  check(t.replace(added, '') === raw, 'add: only two lines added, rest byte for byte', t)
  await E.row('Dung Bốn').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click(); await E.ask().getByRole('button', { name: 'Bỏ' }).click(); await sleep(800)
  check(await E.read('Kỳ tay') === raw, 'remove: back to the exact original', await E.read('Kỳ tay'))
  await E.btn('Sửa ngày').click(); await E.form('Sửa ngày').getByLabel('Đến tháng').fill(month(11)); await lưu().click(); await sleep(800)
  check(await E.read('Kỳ tay') === raw.replace(`"${month(10)}"`, `"${month(11)}"`), 'dates: only den changed', await E.read('Kỳ tay'))
  await E.row('Chi Ba').getByRole('button', { name: 'Đổi vị trí' }).click(); await E.form('Đổi vị trí').getByLabel('Vị trí mới').selectOption('Thư ký'); await lưu().click(); await sleep(800)
  check(await E.read('Kỳ tay') === raw.replace(`"${month(10)}"`, `"${month(11)}"`).replace('vi_tri: Ủy viên', 'vi_tri: Thư ký'), 'position: only vi_tri changed', await E.read('Kỳ tay'))
})
await step('E4 thanh_vien written as one plain link', async () => {
  await E.write('Kỳ một', `---\nten: Kỳ một\ntu: "2001-01"\nden: "2003-01"\nthanh_vien: "[[An Một]]"\n---\n`); await sleep(2000); await open('Kỳ một')
  note('rows', await E.rows())
  await E.btn('Thêm Chấp sự').click(); await E.form('Thêm Chấp sự').getByLabel('Người').fill('Bình Hai'); await lưu().click(); await sleep(800)
  const t = await E.read('Kỳ một'); note(t); check(t.includes('[[An Một]]') && t.includes('[[Bình Hai]]'), 'plain link kept')
})
await step('E5 year change onto a name used by a person note, letter case differs', async () => {
  const x = 'Nhiệm kỳ 2011-2013'
  await E.write(x, term(x, '2011-01', '2013-01')); await E.person('nhiệm kỳ 2015-2017'); await sleep(2500); await open(x)
  const before = await E.read(x)
  await E.btn('Sửa ngày').click(); const f = E.form('Sửa ngày'); await f.getByLabel('Từ tháng').fill('2015-01'); await f.getByLabel('Đến tháng').fill('2017-01'); await lưu().click(); await sleep(800)
  note('alerts', await E.alerts()); check(await E.read(x) === before, 'nothing saved')
})
await step('E6 part-way rename (a linking note is read-only), Thử lại', async () => {
  const x = 'Nhiệm kỳ 2011-2013', p = join(E.vault, 'Người', 'An Một.md')
  await writeFile(p, `---\nho_ten: An Một\nghi: "[[${x}]]"\n---\n`); execSync(`attrib +r "${p}"`)
  await sleep(2000); await open(x)
  await E.btn('Sửa ngày').click(); let f = E.form('Sửa ngày'); await f.getByLabel('Từ tháng').fill('2012-01'); await f.getByLabel('Đến tháng').fill('2014-01'); await lưu().click(); await sleep(3000)
  note('title', await E.title(), 'alerts', await E.alerts(), 'terms', await E.terms()); note((await lines()).slice(-3))
  await E.shot('e6-stuck-rename')
  // T-158 optional 5: a second year change while stuck
  if (await E.btn('Thử lại').count()) {
    await E.btn('Sửa ngày').click(); f = E.form('Sửa ngày'); await f.getByLabel('Từ tháng').fill('2013-01'); await f.getByLabel('Đến tháng').fill('2015-01'); await lưu().click(); await sleep(2000)
    note('second change: title', await E.title(), 'alerts', await E.alerts(), 'terms', await E.terms())
    execSync(`attrib -r "${p}"`)
    if (await E.btn('Thử lại').count()) { await E.btn('Thử lại').click(); await sleep(2500) }
    note('after Thử lại: title', await E.title(), 'alerts', await E.alerts(), 'terms', await E.terms())
    for (const n of await E.terms()) if (/201[2-5]/.test(n)) note(n, JSON.stringify(await E.read(n.slice(0, -3))))
    note('person link', await readFile(p, 'utf8'))
  }
  execSync(`attrib -r "${p}"`)
})
await step('E7 term file itself read-only: save says why, keeps form', async () => {
  await E.write('Kỳ khoá', term('Kỳ khoá', '1980-01', '1982-01', [['An Một', 'Ủy viên']])); await sleep(2000); await open('Kỳ khoá')
  execSync(`attrib +r "${E.term('Kỳ khoá')}"`)
  const n = await actions()
  await E.btn('Thêm Chấp sự').click(); await E.form('Thêm Chấp sự').getByLabel('Người').fill('Bình Hai'); await lưu().click(); await sleep(2500)
  note('alerts', await E.alerts(), 'form open', await lưu().count(), 'log lines added', await actions() - n)
  execSync(`attrib -r "${E.term('Kỳ khoá')}"`)
})
await E.close()

// F: app-made name, no term chosen, new years end its running (D2 redo)
const F = await church('f-rename-noarg', 0)
const x = 'Nhiệm kỳ 2025-2027'
await F.write(x, term(x, '2025-01', '2027-01')); await F.write('Kỳ khác', term('Kỳ khác', '2020-01', '2030-01'))
const w2 = await F.launch(); await F.bcs()
await step('F1', async () => {
  note('title', await F.title())
  await F.btn('Sửa ngày').click(); const f = F.form('Sửa ngày'); await f.getByLabel('Từ tháng').fill('2010-01'); await f.getByLabel('Đến tháng').fill('2012-01'); await f.getByRole('button', { name: 'Lưu' }).click(); await sleep(2500)
  note('title now', await F.title(), 'alerts', await F.alerts(), 'terms', await F.terms())
  check((await F.title()) === 'Nhiệm kỳ 2010-2012', 'opens under new name')
  check(!(await F.alerts()).some(s => s.includes('Chưa có gì được lưu')), 'no false message')
})
await F.close()
