import { setup, launch, openFamilies, shot, rec, R, EV, readdir, readFile, writeFile, join } from './common.mts'
const { vault, userData } = await setup()
const { app, win, log } = await launch(userData, { width: 1280, height: 900 })
await win.waitForTimeout(1500)
await openFamilies(win)
const fdir = join(vault, 'Gia đình')
const nfiles = async () => (await readdir(fdir)).filter(f => f.endsWith('.md')).length
const n0 = await nfiles()
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
const form = win.getByRole('region', { name: 'Lập gia đình mới' })
await shot(win, '10-form-open')
rec('form text: ' + (await form.innerText()).replace(/\s+/g, ' '))
rec('form labels: ' + (await form.locator('label').allInnerTexts()).join(' | '))
const save = form.getByRole('button', { name: 'Lưu' })
const name = form.getByLabel('Tên gia đình')
rec('focus on name: ' + await name.evaluate(e => e === document.activeElement))
rec('Lưu disabled initially: ' + await save.isDisabled())
// Tab order
const order: string[] = []
await name.focus()
for (let i = 0; i < 12; i++) {
  order.push(await win.evaluate(() => { const e = document.activeElement as HTMLElement; return e ? `${e.tagName}:${e.getAttribute('aria-label') || e.innerText?.slice(0, 20) || e.id}` : 'none' }))
  await win.keyboard.press('Tab')
}
rec('tab order: ' + order.join(' -> '))
await name.focus(); await win.keyboard.press('Tab'); await shot(win, '11-tab-focus-visible')
// outline check on focused
rec('focus ring (outline/box-shadow) on focused: ' + await win.evaluate(() => { const e = document.activeElement as HTMLElement; const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} | ${s.boxShadow}` }))

// Empty name: with chi phai + member set
const person = (await readdir(join(vault, 'Người'))).filter(f => f.endsWith('.md'))[0].slice(0, -3)
rec('person used: ' + person)
await form.getByLabel('Chi phái').selectOption('Chi phái 2')
await form.getByLabel('Thành viên đầu tiên').fill(person)
rec('empty name: Lưu disabled=' + await save.isDisabled())
await name.fill('   ')
rec('whitespace name: Lưu disabled=' + await save.isDisabled())
await shot(win, '12-whitespace-name')

const before0 = (await readdir(fdir)).slice()
async function tryName(n: string, tag: string) {
  if (!(await form.count())) { await win.getByRole('button', { name: 'Lập gia đình mới' }).click(); await form.getByLabel('Chi phái').selectOption('Chi phái 2'); await form.getByLabel('Thành viên đầu tiên').fill(person) }
  await name.fill(n)
  const dis = await save.isDisabled()
  let alert = '', created = ''
  if (!dis) {
    const before = await nfiles()
    await save.click()
    await win.waitForTimeout(700)
    alert = await form.getByRole('alert').first().innerText({ timeout: 500 }).catch(() => '')
    created = `${(await nfiles()) - before} new file(s); newest: ` + JSON.stringify((await readdir(fdir)).filter(f=>!before0.includes(f)).slice(-3))
  }
  rec(`name ${tag} [${JSON.stringify(n.slice(0, 40))}]: disabled=${dis} alert="${alert.slice(0, 110)}" ${created}`)
}
const longName = 'Gia đình ' + 'Nguyễn '.repeat(60)
const before = (await readdir(fdir)).sort()
for (const [n, t] of [['Gia/đình', 'slash'], ['Gia\đình', 'backslash'], ['Gia: đình', 'colon'], ['..', 'dotdot'], ['../Người/Hack', 'traversal'], ['Gia đình...', 'trailing dots'], ['CON', 'reserved CON'], ['Gia [đình]', 'brackets'], ['Gia # đình', 'hash'], ['Gia*', 'star'], [longName, 'very long'], ['A'.repeat(300), '300 A'], ['  Gia đình Khoảng Trắng  ', 'padded']] as const) await tryName(n, t)
const after = (await readdir(fdir)).sort()
rec('files added during bad names: ' + JSON.stringify(after.filter(f => !before.includes(f))))
rec('LOG: ' + JSON.stringify(log))
await shot(win, '13-after-bad-names')
await app.close()
await writeFile(EV + '/run2-notes.txt', R.join('\n'))
