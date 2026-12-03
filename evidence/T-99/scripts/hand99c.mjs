import { setup, launch, openPerson, PEOPLE, VAULT, EV } from './lib.mjs'
import { writeFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t -c core.quotepath=off ${c}`) } catch (e) { return 'ERR ' + e.message.split('\n')[0] } }
await setup()
await writeFile(join(PEOPLE, 'Tay Bảy Rỗng.md'), '---\n---\nx\n')
await writeFile(join(PEOPLE, 'Tay Tám Không Trạng Thái.md'), '---\nho_ten: Tay Tám Không Trạng Thái\ndia_chi: A\n---\ny\n')
git('add -A'); git('commit -qm c-base')
const { app, win, errs } = await launch()
const btn = n => win.getByRole('button', { name: n, exact: true })
const diffOf = async n => git(`diff -U0 --no-color -- "Người/${n}.md"`).split('\n').filter(l => /^[-+]/.test(l) && !/^(---|\+\+\+) (a|b)\//.test(l)).join(' | ')
for (const [n, s] of [['Tay Bảy Rỗng', 'tay bay'], ['Tay Tám Không Trạng Thái', 'tay tam']]) {
  await openPerson(win, n, s); await btn('Sửa').click()
  const sel = win.locator('label', { hasText: /^Trạng thái/ }).locator('select')
  console.log(n, '| status select value:', JSON.stringify(await sel.inputValue()), '| options:', JSON.stringify(await sel.locator('option').allInnerTexts()))
  await win.getByLabel('Họ tên', { exact: true }).fill(n); await win.getByLabel('Zalo', { exact: true }).fill('0900000000'); await btn('Lưu').click(); await win.waitForTimeout(900)
  console.log(' diff:', await diffOf(n)); git('add -A'); git('commit -qm ' + s.replace(/ /g, '-'))
}
console.log('errs', JSON.stringify(errs)); await app.close()
