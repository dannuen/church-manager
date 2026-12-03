// T-102 check 2 (Thêm người) + phone-width screenshots
import { setup, launch, rail, EV, sh, git, PEOPLE, VAULT } from './lib.mjs'
import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const say = console.log
await setup()
const { app, win, errs } = await launch()
const shot = n => win.screenshot({ path: `${EV}/${n}.png` })
const sha = async f => createHash('sha1').update(await readFile(join(PEOPLE, f))).digest('hex')
const mais = async () => (await readdir(PEOPLE)).filter(f => f.startsWith('Lê Thị Mai'))
say('before: Mai files', JSON.stringify(await mais()))
await rail(win).getByRole('button', { name: 'Người' }).click(); await win.waitForSelector('.people-table')
const add = async (name, o = {}) => {
  await win.getByRole('button', { name: 'Thêm người', exact: true }).click()
  await win.getByLabel('Họ tên', { exact: true }).fill(name)
  if (o.sex) await win.getByLabel('Giới tính').selectOption(o.sex)
  if (o.birth) await win.getByLabel('Ngày sinh').fill(o.birth)
  if (o.tag) await win.getByLabel('Chữ ngắn để phân biệt').fill(o.tag)
  if (o.shot) await shot(o.shot)
  await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(900)
}
await add('Lê Thị Mai', { sex: 'nữ', birth: '1990', shot: '10-add-form-filled' })
say('after add 1: files', JSON.stringify(await mais()))
const f1 = 'Lê Thị Mai.md'
say('file 1 content:\n' + await readFile(join(PEOPLE, f1), 'utf8'))
const h1 = await sha(f1)
say('log tail:', sh('tail -n 2 Vault/_log/*.md').trim())
await win.locator('.people-filters').getByRole('button', { name: 'Đang đến', exact: true }).click(); await win.waitForTimeout(300)
say('Đang đến rows containing Mai:', await win.locator('.people-table tbody tr', { hasText: 'Lê Thị Mai' }).count())
await shot('11-dang-den-with-mai')
await add('Lê Thị Mai', { sex: 'nữ', birth: '1990' })
say('after add 2: files', JSON.stringify(await mais()), '| file1 unchanged:', h1 === await sha(f1))
await add('Lê Thị Mai', { sex: 'nữ', birth: '1990' })
say('after add 3 (no tag): files', JSON.stringify(await mais()), '| alerts/boxes:', JSON.stringify(await win.locator('.warn, [role=alert], .box').allInnerTexts()), '| tag box count', await win.getByLabel('Chữ ngắn để phân biệt').count())
await shot('12-ask-for-tag')
await win.getByLabel('Chữ ngắn để phân biệt').fill('Q7'); await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(900)
say('after tag Q7: files', JSON.stringify(await mais()), '| file1 unchanged:', h1 === await sha(f1))
// same name with no birth year
await add('Trần Không Năm'); await add('Trần Không Năm')
say('Trần Không Năm after 2 adds: files', JSON.stringify((await readdir(PEOPLE)).filter(f => f.startsWith('Trần Không Năm'))), '| tag box:', await win.getByLabel('Chữ ngắn để phân biệt').count())
await win.getByRole('button', { name: 'Huỷ' }).click().catch(() => {}); await win.waitForTimeout(400)
say('tail of Mai (1990) file:\n' + await readFile(join(PEOPLE, 'Lê Thị Mai (1990).md'), 'utf8'))
say('log lines for adds:', sh('grep -c "Thêm người" Vault/_log/*.md').trim())
say('git status:', JSON.stringify(sh('git status --short')))
// phone width
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setSize(420, 800) })
await win.waitForTimeout(600)
say('width now', JSON.stringify(await win.evaluate(() => [innerWidth, innerHeight, document.documentElement.scrollWidth])))
await rail(win).getByRole('button', { name: 'Người' }).click().catch(() => {}); await win.waitForTimeout(400)
await shot('20-people-420')
await win.getByRole('button', { name: 'Thêm người', exact: true }).click(); await win.waitForTimeout(300); await shot('21-add-form-420')
say('scrollW/innerW on add form', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth])))
await win.getByRole('button', { name: 'Huỷ' }).click(); await win.waitForTimeout(300)
await rail(win).getByRole('button', { name: 'Trang chủ' }).click(); await win.waitForTimeout(500); await shot('22-dashboard-420')
say('scrollW/innerW on dashboard', JSON.stringify(await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth])))
say('errs', JSON.stringify(errs))
await app.close()
