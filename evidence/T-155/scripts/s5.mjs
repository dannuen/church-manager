import { launch, log, bcsDir, logText, vaultOf, T } from './h.mjs'
import fs from 'node:fs'
const term = (ten, tu, den, ms) => `---\nten: ${ten}\ntu: ${tu}\nden: ${den}\nthanh_vien:${ms.length ? '\n' + ms.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}`).join('\n') : ' []'}\n---\n`
const put = (c, n, s) => { fs.mkdirSync(`${bcsDir(c)}/${n}`.replace(/\/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(`${bcsDir(c)}/${n}.md`, s) }
const open = async (c) => { const h = await launch(c, c, { size: [1280, 800] }); const o = h.win.getByRole('button', { name: 'Ân Điển' }); if (await o.count()) await o.click(); await h.win.locator('.grid').waitFor(); await h.win.waitForTimeout(600); return h }

// duplicates
const cur = term('Nhiệm kỳ 2025-2027', '2025-01', '2027-01', [['Trần Thị Hai', 'Thư ký'], ['Trần Thị Hai', 'Thư ký'], ['Trần Thị Hai', 'Thủ quỹ'], ['Lê Ba', 'Ủy viên'], ['Lê Ba', 'Ủy viên']])
put('dup', 'Nhiệm kỳ 2025-2027', cur); put('dup', 'cũ/Nhiệm kỳ 2025-2027', cur)
let h = await open('dup')
log('DUP TILE', await h.text('.tile[data-module="bcs"]')); await h.shot('20-dup-tile')
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(400); log('DUP PAGE', await h.text()); await h.shot('21-dup-page')
await h.win.getByRole('button', { name: 'Các đời Chấp sự' }).click(); await h.win.waitForTimeout(400); log('DUP HIST', await h.text()); await h.shot('22-dup-history')
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(300)
await h.win.locator('.bcs-term-name').nth(1).click(); await h.win.waitForTimeout(300); log('DUP 2nd click title', await h.win.locator('.bcs-title').innerText())
await h.win.getByRole('button', { name: 'Nhiệm kỳ mới', exact: true }).click(); await h.win.getByRole('button', { name: 'Lưu' }).click(); await h.win.waitForTimeout(800); log('DUP new', await h.text()); log(fs.readFileSync(`${bcsDir('dup')}/Nhiệm kỳ 2027-2029.md`, 'utf8'))
await h.app.close()

// only ended terms
put('past', 'Nhiệm kỳ 2019-2021', term('Nhiệm kỳ 2019-2021', '2019-01', '2021-01', [['Cũ Một', 'Thư ký']]))
put('past', 'Nhiệm kỳ 2021-2023', term('Nhiệm kỳ 2021-2023', '2021-01', '2023-01', [['Cũ Hai', 'Thư ký'], ['Cũ Một', 'Ủy viên']]))
h = await open('past')
log('PAST TILE', await h.text('.tile[data-module="bcs"]')); await h.shot('23-past-only-tile')
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(400); log('PAST PAGE', await h.text()); await h.shot('24-past-only-page')
await h.win.getByRole('button', { name: 'Nhiệm kỳ mới', exact: true }).click()
log('PAST defaults', await h.win.getByLabel('Từ tháng').inputValue(), await h.win.getByLabel('Đến tháng').inputValue())
await h.win.getByRole('checkbox').uncheck(); await h.win.getByRole('button', { name: 'Lưu' }).click(); await h.win.waitForTimeout(800); log('PAST unticked new', await h.text())
log(fs.readFileSync(`${bcsDir('past')}/Nhiệm kỳ 2023-2025.md`, 'utf8'))
await h.app.close()

// edge
const longName = 'Nguyễn Hoàng Phương Thảo Quỳnh Như Ngọc Trân Châu Bảo Khánh Đan Thanh Tuyết Mai Anh Thư Gia Hân'
const many = [[longName, 'Thư ký'], ['Đỗ Thị Ư', 'Trưởng lão'], ['A'.repeat(90), 'Thủ quỹ'], ...Array.from({ length: 150 }, (_, i) => [`Người ${i}`, 'Ủy viên'])]
put('edge', 'Nhiệm kỳ lớn', term('Nhiệm kỳ lớn', '2025-01', '2027-06', many))
put('edge', 'Chỉ năm', term('Chỉ năm', '2020', '2022', [['Ẩn Một', 'Thư ký']]))
put('edge', 'Tháng mười ba', term('Tháng mười ba', '2020-13', '2022-01', [['Ẩn Hai', 'Thư ký']]))
put('edge', 'Ngược', term('Ngược', '2030-01', '2028-01', [['Ẩn Ba', 'Thư ký']]))
put('edge', 'Hỏng', '---\nten: "Hỏng\ntu: [\n---\nnội dung\n')
put('edge', 'Rỗng', '')
put('edge', 'Một người'.normalize('NFD'), '---\ntu: 2010-01\nden: 2012-01\nthanh_vien: { nguoi: "[[Đơn Lẻ]]", vi_tri: Thư ký }\n---\nDòng ghi chú một.\nDòng hai có chữ rất dài ' + 'x'.repeat(300) + '\n')
h = await open('edge')
log('EDGE TILE', await h.text('.tile[data-module="bcs"]')); await h.shot('25-edge-tile-long')
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(600); const pt = await h.text(); log('EDGE PAGE', pt.slice(0, 500), '...', pt.slice(-700)); await h.shot('26-edge-page-long')
const overflow = () => h.win.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' && e.clientWidth > 0).map(e => `${e.tagName}.${e.className} ${e.scrollWidth}/${e.clientWidth}`))
log('overflow', await overflow())
for (const n of ['Chỉ năm', 'Tháng mười ba', 'Ngược', 'Hỏng', 'Rỗng', 'Một người']) {
  await h.win.getByRole('button', { name: n, exact: true }).click(); await h.win.waitForTimeout(300)
  log('--', n, (await h.win.locator('.bcs-term-view').innerText()).replace(/\n+/g, ' | ').slice(0, 250))
  await h.shot('27-edge-' + n.replace(/ /g, '-'))
}
log('overflow after notes', await overflow())
await h.win.getByRole('button', { name: 'Các đời Chấp sự' }).click(); await h.win.waitForTimeout(500); const ht = await h.text(); log('EDGE HIST', ht.slice(0, 200), 'hidden?', /Ẩn/.test(ht), 'backwards listed', /Ẩn Ba/.test(ht)); log('overflow', await overflow()); await h.shot('28-edge-history')
// external change while open: overlap
await h.rail('Ban Chấp sự'); await h.win.waitForTimeout(300)
put('edge', 'Trùng', term('Trùng', '2026-06', '2028-06', [['Mới Trùng', 'Thủ quỹ']]))
await h.win.waitForTimeout(2000); log('OVERLAP live', (await h.text()).slice(0, 400)); await h.shot('29-overlap')
await h.rail('Trang chủ'); await h.win.waitForTimeout(400); log('OVERLAP TILE', await h.text('.tile[data-module="bcs"]'))
// form open, outside write takes the name
await h.rail('Ban Chấp sự'); await h.win.getByRole('button', { name: 'Nhiệm kỳ mới', exact: true }).click()
const f = await h.win.getByLabel('Từ tháng').inputValue(), t = await h.win.getByLabel('Đến tháng').inputValue(); log('edge defaults', f, t)
const nm = `Nhiệm kỳ ${f.slice(0,4)}-${t.slice(0,4)}`
fs.writeFileSync(`${vaultOf('edge')}/Người/${nm.toUpperCase().normalize('NFD')}.md`, '---\nho_ten: x\n---\n')
await h.win.waitForTimeout(1500)
await h.win.getByRole('button', { name: 'Lưu' }).click(); await h.win.waitForTimeout(800); log('taken name (person note)', await h.win.getByRole('alert').allInnerTexts(), fs.existsSync(`${bcsDir('edge')}/${nm}.md`))
// click another term while the form is open, with typed text
await h.win.getByLabel('Từ tháng').fill('2040-01')
await h.win.getByRole('button', { name: 'Ngược', exact: true }).click(); await h.win.waitForTimeout(300); log('form after switching term', await h.win.locator('form.bcs-new').count(), await h.win.locator('.bcs-title').innerText())
await h.app.close()
