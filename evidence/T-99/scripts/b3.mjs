import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t ${c}`) } catch (e) { return '' } }
await setup(); git('add -A'); try { git('commit -qm after-a3') } catch {}
const { app, win, errs } = await launch()
const alerts = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
// 1. save with nothing changed on another person
await openPerson(win, 'Bùi Hữu Cường', 'bui huu cuong')
await win.getByRole('button', { name: 'Sửa', exact: true }).click(); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(800)
console.log('[no-change save] git status:', JSON.stringify(sh('git status --short')), '| log tail:', sh('tail -n 1 _log/*.md').trim())
// 2. An: Ảnh, partial date, header spacing
await openPerson(win, 'Bùi Hữu An', 'bui huu an', 'Ông Bùi Hữu An')
console.log('header text:', JSON.stringify(await win.locator('.person-head, header').filter({ hasText: 'tuổi' }).first().innerText()))
await win.getByRole('button', { name: 'Sửa', exact: true }).click()
await win.getByLabel('Ảnh', { exact: false }).fill('Người/An.jpg')
await win.getByLabel('Ngày sinh', { exact: true }).fill('1947')
await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(800)
console.log('alerts', await alerts()); console.log(git('diff -U0 -- "Người/Bùi Hữu An.md"').split('\n').slice(4).join('\n'))
git('add -A'); git('commit -qm b2')
// 3. Sửa form: change Trạng thái select
await win.getByRole('button', { name: 'Sửa', exact: true }).click()
await win.locator('label', { hasText: /^Trạng thái/ }).locator('select').selectOption('Nghỉ nhóm')
await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(800)
console.log('[status via Sửa] alerts', await alerts(), '| status:', await win.locator('.person-status').innerText())
console.log(git('diff -U0 -- "Người/Bùi Hữu An.md"').split('\n').slice(4).join('\n'))
git('add -A'); git('commit -qm b3')
// 4. Thêm mốc x2 then Đổi trạng thái: timeline order
await win.getByRole('button', { name: 'Thêm mốc', exact: true }).click()
await win.screenshot({ path: `${EV}/16-them-moc-form.png` })
const mf = win.getByRole('form', { name: 'Thêm mốc' })
console.log('moc form labels', JSON.stringify(await mf.locator('label').allInnerTexts()))
await mf.getByLabel('Loại mốc', { exact: false }).first().selectOption({ label: 'Báp-têm' }).catch(async e => { console.log('selectOption failed, try fill', e.message.split('\n')[0]); await mf.getByLabel('Loại mốc', { exact: false }).first().fill('Báp-têm') })
await mf.getByLabel('Ngày', { exact: false }).first().fill('2001-05-01')
await mf.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(800)
console.log('after moc alerts', await alerts())
await win.getByRole('button', { name: 'Đổi trạng thái' }).click()
const sf = win.getByRole('form', { name: 'Đổi trạng thái' })
await sf.getByLabel('Trạng thái mới').selectOption('Tín hữu'); await sf.getByLabel('Từ ngày').fill('2026-11')
await sf.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(800)
console.log('status:', await win.locator('.person-status').innerText(), '| timeline:', JSON.stringify(await win.locator('.timeline li').allInnerTexts()))
await win.screenshot({ path: `${EV}/17-timeline-newest-first.png`, fullPage: true })
console.log(git('diff -U0 -- "Người/Bùi Hữu An.md"').split('\n').slice(4).join('\n'))
console.log('--- log:\n' + sh('tail -n 6 _log/*.md'))
console.log('errs', JSON.stringify(errs)); await app.close()
