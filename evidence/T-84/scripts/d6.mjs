import { setup, launch, openPerson, PEOPLE, VAULT, PKG, HUB, EV } from './lib.mjs'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t ${c}`) } catch (e) { return '' } }
await setup(); git('add -A'); git('commit -qm d6-baseline')
// outside edits before launch
const U = join(PEOPLE, 'Bùi Hữu Cường.md')
const orig = await readFile(U, 'utf8')
await writeFile(U, orig.replace(/^(gioi_tinh: .*\n)/m, '$1# ghi chú của Obsidian\nbi_danh: "Cường nhỏ"\nthe: [a, b]\nobsidian:\n  nhom: x\n') + '\nĐoạn thân bài thêm trong Obsidian [[Bùi Hữu An]].\n')
await writeFile(join(PEOPLE, 'Hỏng Yaml.md'), '---\nho_ten: [Hỏng\ntrang_thai: x\n---\nthân bài\n')
await writeFile(join(PEOPLE, 'Sửa Ngoài.md'), '---\nho_ten: Sửa Ngoài\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\nThân bài gốc.\n')
git('add -A'); git('commit -qm d6-files')
const { app, win, errs } = await launch()
const alerts = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
const btn = (n) => win.getByRole('button', { name: n, exact: true })
// ---- 6a unknown fields kept
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
await btn('Sửa').click(); await win.getByLabel('Zalo', { exact: true }).fill('0912345678'); await btn('Lưu').click(); await win.waitForTimeout(800)
console.log('[6a] diff:\n' + git('diff -U1 -- "Người/Bùi Hữu Cường.md"').split('\n').slice(4).join('\n'))
git('add -A'); git('commit -qm d6a')
// ---- 6b broken YAML
await openPerson(win, 'Hỏng Yaml', 'hong yaml')
console.log('[6b] alerts', await alerts(), '| Lưu', await btn('Lưu').count(), '| Sửa', await btn('Sửa').count(), '| Đổi trạng thái', await btn('Đổi trạng thái').count(), '| Thêm mốc', await btn('Thêm mốc').count(), '| Tin Chúa', await btn('Tin Chúa').count())
console.log('[6b] page text:', JSON.stringify((await win.locator('main').innerText()).slice(0, 400)))
await win.screenshot({ path: `${EV}/30-broken-yaml-person.png`, fullPage: true })
console.log('[6b] file unchanged:', (await readFile(join(PEOPLE, 'Hỏng Yaml.md'), 'utf8')) === '---\nho_ten: [Hỏng\ntrang_thai: x\n---\nthân bài\n')
// private note on broken file still ok?
if (await win.getByLabel('Ghi chú riêng').count()) { await win.getByLabel('Ghi chú riêng').fill('riêng cho file hỏng'); await btn('Lưu ghi chú riêng').click(); await win.waitForTimeout(600); console.log('[6b] private on broken: ', await win.locator('.private-note').innerText().then(t => t.includes('Đã lưu'))) }
// fix it while open
await writeFile(join(PEOPLE, 'Hỏng Yaml.md'), '---\nho_ten: Hỏng Yaml\n---\nthân bài\n'); await win.waitForTimeout(1500)
console.log('[6b] after fix outside, Sửa now:', await btn('Sửa').count(), 'alerts', await alerts())
// ---- 6c outside edit while open, then save
await openPerson(win, 'Sửa Ngoài', 'sua ngoai')
await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('99 Trần Hưng Đạo')
const F = join(PEOPLE, 'Sửa Ngoài.md')
await writeFile(F, (await readFile(F, 'utf8')).replace('Thân bài gốc.', 'Thân bài SỬA NGOÀI.'))
await btn('Lưu').click(); await win.waitForTimeout(500)
console.log('[6c] alert:', await alerts(), '| form kept:', await win.getByLabel('Địa chỉ', { exact: true }).inputValue(), '| outside edit on disk:', (await readFile(F, 'utf8')).includes('SỬA NGOÀI'), '| address on disk:', (await readFile(F, 'utf8')).includes('Trần Hưng'))
await win.screenshot({ path: `${EV}/31-outside-edit-refusal.png`, fullPage: true })
await win.waitForTimeout(1000); await btn('Lưu').click(); await win.waitForTimeout(800)
const after = await readFile(F, 'utf8'); console.log('[6c] second Lưu -> file:\n' + after)
// ---- 6d leave with unsaved text
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
await btn('Sửa').click(); await win.getByLabel('Địa chỉ', { exact: true }).fill('CHƯA LƯU 123')
await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(300)
console.log('[6d] Alt+Left: ask visible', await win.getByText('Bỏ chữ chưa lưu?').count(), '| buttons', JSON.stringify(await win.getByRole('alertdialog').or(win.getByRole('dialog')).allInnerTexts()))
await win.screenshot({ path: `${EV}/32-leave-question.png` })
await win.getByRole('button', { name: 'Ở lại' }).click(); console.log('[6d] after Ở lại value:', await win.getByLabel('Địa chỉ', { exact: true }).inputValue())
await btn('Quay lại').click(); await win.waitForTimeout(300); console.log('[6d] Quay lại ask:', await win.getByText('Bỏ chữ chưa lưu?').count())
await win.keyboard.press('Escape'); await win.waitForTimeout(300); console.log('[6d] Escape -> ask gone', await win.getByText('Bỏ chữ chưa lưu?').count(), 'value kept:', await win.getByLabel('Địa chỉ', { exact: true }).inputValue())
await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tuần này' }).click(); await win.waitForTimeout(300); console.log('[6d] rail click ask:', await win.getByText('Bỏ chữ chưa lưu?').count())
await win.keyboard.press('Escape'); await win.waitForTimeout(200)
await win.keyboard.press('Alt+ArrowLeft'); await win.getByRole('button', { name: 'Bỏ và rời đi' }).click(); await win.waitForTimeout(500)
console.log('[6d] after Bỏ và rời đi: on page', JSON.stringify((await win.locator('main h1, main h2').allInnerTexts())), '| disk address unchanged:', !(await readFile(U, 'utf8')).includes('CHƯA LƯU'))
// no unsaved text -> leaves at once
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong'); await win.keyboard.press('Alt+ArrowLeft'); await win.waitForTimeout(400)
console.log('[6d] no text, Alt+Left asks?', await win.getByText('Bỏ chữ chưa lưu?').count())
console.log('errs', JSON.stringify(errs)); await app.close()
