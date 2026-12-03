import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { writeFile, readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t -c core.quotepath=off ${c}`) } catch (e) { return 'ERR ' + e.message.split('\n')[0] } }
await setup()
const person = n => `---\nho_ten: ${n}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\n`
for (const n of ['Đích Một', 'Đích Hai', 'Đích Ba']) await writeFile(join(PEOPLE, n + '.md'), person(n))
await writeFile(join(VAULT, 'Ghi Không An Toàn.md'), '---\n  voi: "[[Đích Một]]"\n  x: 1\n---\n')
await writeFile(join(VAULT, 'Ghi Rỗng.md'), '---  \n---\nGặp [[Đích Hai]].\n')
await writeFile(join(VAULT, 'Ghi Rỗng CRLF.md'), '---\r\n---\r\nGặp [[Đích Hai]] nữa.\r\n')
await writeFile(join(VAULT, 'Ghi Ba Không An Toàn.md'), '---\n  voi: "[[Đích Ba]]"\n  x: 1\n---\nGặp [[Đích Ba]].\n')
await writeFile(join(VAULT, 'Ghi Ba Thường.md'), '---\nnguoi: "[[Đích Ba]]"\n---\nGặp [[Đích Ba]].\n')
git('add -A'); git('commit -qm t98-base')
const { app, win, errs } = await launch()
const btn = n => win.getByRole('button', { name: n, exact: true })
const alerts = async () => JSON.stringify(await win.getByRole('alert').allInnerTexts())
const diff = () => git('diff -U0 --no-color').split('\n').filter(l => /^[-+]/.test(l) && !/^(---|\+\+\+) (a|b)\//.test(l)).map(l => JSON.stringify(l)).join('\n')
async function rename(n, to, shot) {
  await openPerson(win, n, n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase())
  await btn('Sửa').click(); await win.getByLabel('Họ tên', { exact: true }).fill(to); await btn('Lưu').click(); await win.waitForTimeout(1500)
  console.log(`\n== rename ${n} -> ${to}\nalerts:`, await alerts(), '| Thử lại count:', await win.getByRole('button', { name: 'Thử lại' }).count(), '| heading:', await win.locator('main h1, main h2').allInnerTexts().then(a => a.slice(0, 2).join(' / ')))
  await win.screenshot({ path: `${EV}/${shot}.png`, fullPage: true })
  console.log('git status:', git('status --short').trim().split('\n').join(' ; ')); console.log('diff (all):\n' + diff()); console.log('log tail:', sh('tail -n 3 _log/2026-11.md').trim().split('\n').join(' ; '))
  git('add -A'); git('commit -qm ' + shot)
}
await rename('Đích Một', 'Đích Một Mới', 't98-unsafe-only')
await rename('Đích Hai', 'Đích Hai Mới', 't98-empty-top')
await rename('Đích Ba', 'Đích Ba Mới', 't98-unsafe-plus-normal')
console.log('errs', JSON.stringify(errs)); await app.close()
