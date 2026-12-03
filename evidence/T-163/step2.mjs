import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
export default async ({ win, rail, wait, shot, scan, styles, cur, former, D, size, V }) => {
  const person = win.locator('.page[data-page="person"]'), table = win.locator('.people-table')
  const click = async n => { await win.getByRole('button', { name: n, exact: true }).first().click(); await wait() }
  const all = async () => { await rail('Người'); await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click(); await wait() }
  await all(); await win.mouse.move(0, 0); await wait()
  const b = table.getByRole('button', { name: D, exact: true }); await b.scrollIntoViewIfNeeded()
  console.log('unhovered deacon', await styles(b)); await b.hover(); await wait(); console.log('hovered deacon', await styles(b))
  const other = table.locator('tbody .person-name:not(.deacon)').nth(3); await other.hover(); await wait(); console.log('hovered plain', await styles(other))
  await win.mouse.move(0, 0)
  // keyboard: focus a marked name, Enter opens the person
  await b.focus(); await win.keyboard.press('Shift+Tab'); await win.keyboard.press('Tab'); await wait()
  console.log('focus ring', await b.evaluate(e => [document.activeElement === e, getComputedStyle(e).outline, getComputedStyle(e).boxShadow])); await shot('13-keyboard-focus')
  await win.keyboard.press('Enter'); await wait(); console.log('Enter opened:', await person.locator('.person-deacon').allInnerTexts())
  // every ministry
  for (const m of ['Thiếu nhi', 'Thiếu niên', 'Thanh niên', 'Trung niên', 'Cao niên', 'Ban Âm nhạc', 'Ban Tiếp tân']) {
    await rail('Ban ngành'); await win.locator('.page').getByRole('button', { name: m, exact: true }).last().click(); await scan('ministry ' + m)
    if (m === 'Trung niên') await shot('14-ministry')
  }
  await rail('Ban Chấp sự'); await click('Các đời Chấp sự'); await scan('history'); await shot('15-history')
  await rail('Ban Chấp sự'); await click('Nhiệm kỳ mới'); await scan('after Nhiệm kỳ mới'); await shot('16-new-term')
  for (const w of [1280, 3840]) { await size(w); await all(); await b.scrollIntoViewIfNeeded(); await scan('people @' + w); await shot('17-people-' + w); await b.click(); await wait(); await shot('18-person-' + w) }
  await size(1600)
  // grayscale: can the mark be told apart without colour?
  await all(); await b.scrollIntoViewIfNeeded(); await win.evaluate(() => document.documentElement.style.filter = 'grayscale(1)'); await shot('19-people-grayscale')
  await win.evaluate(() => document.documentElement.style.filter = '')
  // QUICKSTART step 3: edit the current term outside the app
  const f = join(V, 'Ban Chấp sự', 'Nhiệm kỳ 2025-2027.md'), orig = readFileSync(f, 'utf8')
  const nu = (await table.locator('tbody .person-name:not(.deacon)').allInnerTexts()).find(n => !cur.includes(n) && !former.includes(n))
  writeFileSync(f, orig.replace(`[[${D}]]`, `[[${nu}]]`)); await win.waitForTimeout(2500)
  const cls = n => table.getByRole('button', { name: n, exact: true }).getAttribute('class')
  console.log('outside edit: removed', D, await cls(D), '| added', nu, await cls(nu))
  writeFileSync(f, orig); await win.waitForTimeout(2500); console.log('restored:', await cls(D), '|', await cls(nu))
}
