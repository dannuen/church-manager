import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => sh(`git -c user.name=t -c user.email=t@t ${c}`)
await setup()
// outside edit: unknown field in An
const fAn = join(PEOPLE, 'Bùi Hữu An.md')
let t = await readFile(fAn, 'utf8'); t = t.replace(/^(ngay_sinh: .*\n)/m, '$1ghi_chu_obsidian: giữ chỗ này\n'); await writeFile(fAn, t)
git('add -A'); git('commit -qm baseline-a3')
const { app, win, errs } = await launch()
// --- Tin Chúa on a Than huu
await openPerson(win, 'Bùi Hữu Thắng', 'bui huu thang')
console.log('Tin Chua button count (Thang, Thân hữu):', await win.getByRole('button', { name: 'Tin Chúa', exact: true }).count())
await win.screenshot({ path: `${EV}/10-person-than-huu-desktop.png` })
await win.getByRole('button', { name: 'Tin Chúa', exact: true }).click()
await win.getByLabel('Ngày tin Chúa').fill('2026-11-20')
await win.screenshot({ path: `${EV}/11-tin-chua-form.png` })
await win.getByRole('form', { name: 'Tin Chúa' }).getByRole('button', { name: 'Lưu', exact: true }).click()
await win.waitForTimeout(800)
console.log('status now:', await win.locator('.person-status').innerText(), '| timeline first:', await win.locator('.timeline li').first().innerText())
console.log('Tin Chua after:', await win.getByRole('button', { name: 'Tin Chúa', exact: true }).count())
await win.screenshot({ path: `${EV}/12-after-tin-chua.png` })
console.log('--- git diff Thắng:\n' + git('diff -- "Người/Bùi Hữu Thắng.md"'))
console.log('--- log:\n' + sh('tail -n 3 _log/*.md'))
git('add -A'); git('commit -qm after-tinchua')
// --- Tin Chúa absent for non Thân hữu: An (Tín hữu), plus Khách and Tân tín hữu if any
await openPerson(win, 'Bùi Hữu An', 'bui huu an')
console.log('Tin Chua button count (An, Tín hữu):', await win.getByRole('button', { name: 'Tin Chúa', exact: true }).count())
await win.screenshot({ path: `${EV}/13-person-tin-huu-desktop.png` })
// --- edit all fields
await win.getByRole('button', { name: 'Sửa', exact: true }).click()
await win.screenshot({ path: `${EV}/14-edit-form-desktop.png`, fullPage: true })
const labels = await win.locator('form label, .person-form label').allInnerTexts()
console.log('form labels:', JSON.stringify(labels))
const fill = [['Danh xưng', 'Ông'], ['Tên gọi', 'Bác An'], ['Ngày sinh', '1947-03-02'], ['Ảnh', 'Người/An.jpg'],
 ['Điện thoại', 'Nhà: 0901 234 567\n0912 000 111'], ['Email', 'an@example.com\nan2@example.com'], ['Địa chỉ', '12 Lý Thường Kiệt, Quận 10'],
 ['Zalo', '0901234567'], ['Facebook', 'fb.com/an'], ['Công ty', 'Công ty Sao'], ['Chức danh', 'Kế toán'], ['Phòng ban', 'Tài vụ'],
 ['Ngày đáng nhớ khác', 'Ngày cưới: 1970-06-01'], ['Chức vụ', 'Trưởng lão'], ['Người phụ trách', 'Phạm Kim Hương'], ['Người chăm sóc', 'Lê Thị Mai'], ['Cách gặp', 'Bạn đồng nghiệp'],
 ['Ghi chú chung', 'Thích hát. Tiếng Việt: ặ ữ ỳ.']]
for (const [l, v] of fill) { try { await win.getByLabel(l, { exact: true }).fill(v) } catch (e) { console.log('FIELD FAIL', l, e.message.split('\n')[0]) } }
try { await win.getByLabel('Giới tính').selectOption('nam') } catch (e) { console.log('FIELD FAIL Giới tính') }
await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(1000)
console.log('heading now:', await win.locator('h1,h2').first().innerText(), '| alerts:', JSON.stringify(await win.getByRole('alert').allInnerTexts()))
await win.screenshot({ path: `${EV}/15-after-edit-save.png`, fullPage: true })
console.log('--- file An after:\n' + await readFile(fAn, 'utf8'))
console.log('--- git diff An:\n' + git('diff --stat') + git('diff -- "Người/Bùi Hữu An.md"'))
console.log('--- log:\n' + sh('tail -n 2 _log/*.md'))
console.log('errs', JSON.stringify(errs))
await app.close()
