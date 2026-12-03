// A4 again, step by step: add deacons to the first term by keyboard only.
import { church, step, check, note, month, sleep } from './lib.mjs'

const Y = Number(month(0).slice(0, 4)), term = `Nhiệm kỳ ${Y}-${Y + 2}`
const E = await church('a2-empty', 0)
const names = ['Nguyễn Thị Ánh Tuyết', 'Đỗ Văn Ửng', 'Trần Quốc Bảo']
for (const n of names) await E.person(n)
const w = await E.launch()
await E.bcs()
await E.btn('Nhiệm kỳ mới').click(); await E.form('Nhiệm kỳ mới').getByRole('button', { name: 'Lưu' }).click()
await E.page().locator('.bcs-title').waitFor()
const state = () => w.evaluate(() => { const f = document.querySelector('form[aria-label="Thêm Chấp sự"]'); const a = document.activeElement; return { open: !!f, name: f?.querySelector('input')?.value, pos: f?.querySelector('select')?.value, alert: f?.querySelector('[role=alert]')?.textContent ?? null, focus: `${a.tagName} ${a.textContent.trim().slice(0, 30)}` } })
for (const [i, key] of [[0, 'T'], [1, 'T'], [2, null]]) {
  await step(`add ${names[i]} by keyboard`, async () => {
    await E.btn('Thêm Chấp sự').focus(); await w.keyboard.press('Enter')
    await sleep(200)
    await w.keyboard.type(names[i]); await w.keyboard.press('Tab'); note('after name+Tab', await state())
    // select by keyboard: arrows
    if (i < 2) for (let k = 0; k < (i === 0 ? 1 : 4); k++) await w.keyboard.press('ArrowDown')
    note('after arrows', await state())
    await w.keyboard.press('Tab'); note('after Tab', await state())
    await w.keyboard.press('Enter'); await sleep(800); note('after Enter', await state())
    check(!(await state()).open, 'form closed')
  })
}
note('rows', await E.rows()); note('file', await E.read(term)); note('log', await E.log())
await E.shot('a4-members')
await step('restart keeps it; tile and history', async () => {
  const before = await E.read(term), log = await E.log()
  await E.app.close(); const w2 = await E.launch()
  const tile = await w2.locator('.tile[data-module="bcs"]').innerText()
  note('tile', JSON.stringify(tile))
  await E.bcs(); check((await E.rows()).length === 3, 'three rows')
  await E.btn('Các đời Chấp sự').click()
  check(await w2.locator('.bcs-history tbody tr').count() === 3, 'history has three')
  check(await E.read(term) === before && await E.log() === log, 'restart wrote nothing')
})
await E.close()
