import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t -c core.quotepath=off ${c}`) } catch (e) { return 'ERR ' + e.message.split('\n')[0] } }
await setup()
const files = {
 'Tay Một': '---\nho_ten: Tay Một\n# ghi chú của Obsidian\ngioi_tinh: nam   \nngay_sinh: \ndia_chi: 12 Lê Lợi  \ntags:\n- nguoi\n- khac\ntrang_thai:\n- ten: Tín hữu\n  tu: "2020"\ndien_thoai:\n- nhan: Nhà\n  so: "0901234567"\n---\nThân bài [[Bùi Hữu An]].\n',
 'Tay Hai': '---\nho_ten: Tay Hai\ndia_chi: Số 12 đường Lê Lợi,\n  phường Bến Nghé, quận 1,\n  thành phố Hồ Chí Minh\nghi_chu_x: |\n  dòng một\n  dòng hai\n\n  sau dòng trống\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\nThân bài.\n',
 'Tay Ba CRLF': '---\r\nho_ten: Tay Ba CRLF\r\n# chú thích\r\ndia_chi: 5 Nguyễn Huệ  \r\ntrang_thai:\r\n  - ten: Tín hữu\r\n    tu: "2020"\r\n---\r\nThân bài một.\r\nThân bài hai.\r\n',
 'Tay Bốn Rỗng': '---\n---\nChỉ có thân bài [[Bùi Hữu An]].\n',
 'Tay Năm Alias': '---\nho_ten: Tay Năm Alias\ndien_thoai:\n  - &p\n    nhan: Nhà\n    so: "0901 234 567"\nchinh: *p\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\nx\n',
 'Tay Sáu Trống': '---\nho_ten: Tay Sáu Trống\n\n\ndia_chi: A\n\n# cuối\n---\n\nthân bài sau dòng trống\n',
}
const { app, win, errs } = await launch()
const btn = n => win.getByRole('button', { name: n, exact: true })
const alerts = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
const diffOf = async n => git(`diff -U0 --no-color -- "Người/${n}.md"`).split('\n').filter(l => /^[-+]/.test(l) && !/^(---|\+\+\+) (a|b)\//.test(l)).map(l => JSON.stringify(l)).join('\n')
async function trial(n, search, field, value, shot) {
  console.log(`\n===== ${n}: change ${field} -> ${JSON.stringify(value)}`)
  try {
    await openPerson(win, n, search)
  } catch (e) { console.log('OPEN FAIL', e.message.split('\n')[0]); await win.screenshot({ path: `${EV}/hand-open-fail-${shot}.png` }); return }
  console.log('Sửa count', await btn('Sửa').count(), '| alerts', await alerts())
  await btn('Sửa').click()
  await win.getByLabel(field, { exact: true }).fill(value)
  await btn('Lưu').click(); await win.waitForTimeout(900)
  console.log('alerts after Lưu:', await alerts(), '| form still open:', await win.getByLabel(field, { exact: true }).count())
  await win.screenshot({ path: `${EV}/hand-${shot}.png` })
  console.log('diff:\n' + await diffOf(n)); console.log('git log tail:', sh('tail -n 1 _log/2026-11.md').trim())
  git('add -A'); git('commit -qm hand-' + shot)
}

async function reset() { if (await win.getByRole('button',{name:'Huỷ',exact:true}).count()) { await btn('Huỷ').click(); await win.waitForTimeout(300); if (await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).count()) await win.getByRole('button',{name:'Bỏ chữ đã gõ'}).click(); await win.waitForTimeout(300) } }
await reset()
console.log('===== Tay Bốn Rỗng: type Họ tên too')
await openPerson(win, 'Tay Bốn Rỗng', 'tay bon')
console.log('page text:', JSON.stringify((await win.locator('main').innerText()).slice(0,300)))
await win.screenshot({ path: EV + '/hand-bon-page.png' })
await btn('Sửa').click(); console.log('Họ tên in form:', JSON.stringify(await win.getByLabel('Họ tên',{exact:true}).inputValue()))
await win.getByLabel('Họ tên',{exact:true}).fill('Tay Bốn Rỗng'); await win.getByLabel('Tên gọi',{exact:true}).fill('Bốn nhỏ'); await btn('Lưu').click(); await win.waitForTimeout(900)
console.log('alerts', await alerts()); console.log('diff:' + String.fromCharCode(10)+await diffOf('Tay Bốn Rỗng')); git('add -A'); git('commit -qm bon')
await reset()
// body-only save on empty top part: edit Ghi chú chung only after name exists
await openPerson(win, 'Tay Bốn Rỗng', 'tay bon'); await btn('Sửa').click(); await win.getByLabel('Ghi chú chung',{exact:true}).fill('Thân bài mới.'); await btn('Lưu').click(); await win.waitForTimeout(900)
console.log('body edit alerts', await alerts()); console.log('diff:' + String.fromCharCode(10)+await diffOf('Tay Bốn Rỗng')); git('add -A'); git('commit -qm bon2')
await reset()
console.log('===== Tay Sáu Trống')
await openPerson(win, 'Tay Sáu Trống', 'tay sau'); await btn('Sửa').click(); await win.getByLabel('Zalo',{exact:true}).fill('0912345678'); await btn('Lưu').click(); await win.waitForTimeout(900)
console.log('alerts', await alerts()); console.log('diff:' + String.fromCharCode(10)+await diffOf('Tay Sáu Trống')); git('add -A'); git('commit -qm sau')
await reset()
console.log('===== Tay Năm Alias (guard refusal)')
await openPerson(win, 'Tay Năm Alias', 'tay nam'); await btn('Sửa').click()
const before = await readFile(join(PEOPLE, 'Tay Năm Alias.md'), 'utf8')
const logBefore = sh('cat _log/2026-11.md')
await win.getByLabel('Điện thoại', { exact: true }).fill('Quê: 0901 234 567'); await btn('Lưu').click(); await win.waitForTimeout(900)
console.log('alerts:', await alerts()); console.log('typed text kept:', JSON.stringify(await win.getByLabel('Điện thoại', { exact: true }).inputValue()))
console.log('file unchanged:', before === await readFile(join(PEOPLE, 'Tay Năm Alias.md'), 'utf8'), '| log unchanged:', logBefore === sh('cat _log/2026-11.md'))
await win.screenshot({ path: EV + '/hand-guard-refusal.png' })
await win.getByLabel('Điện thoại', { exact: true }).fill('Nhà: 0901 234 567'); await win.getByLabel('Zalo', { exact: true }).fill('0777000111'); await btn('Lưu').click(); await win.waitForTimeout(900)
console.log('Zalo only -> alerts', await alerts()); console.log('diff:' + String.fromCharCode(10) + await diffOf('Tay Năm Alias'))
console.log('errs', JSON.stringify(errs)); await app.close()
