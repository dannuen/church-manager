import { setup, launch, openFamilies, shot, rec, R, EV, readdir, readFile, writeFile, join } from './common.mts'
const { vault, userData } = await setup()
const fdir = join(vault, 'Gia đình')
const names = (await readdir(fdir)).filter(f => f.endsWith('.md'))
const t1 = names.find(f => f.includes('Bùi Hữu Nam'))!
const txt = await readFile(join(fdir, t1), 'utf8')
await writeFile(join(fdir, t1), txt.replace(/^dia_chi:.*$/m, 'dia_chi: "12 Lê Lợi'))
rec('broken family file: ' + t1 + ' members: ' + (txt.match(/\[\[.*?\]\]/g) || []).join(','))
const member = (txt.match(/nguoi: "\[\[(.*?)\]\]"/) || [])[1]
const { app, win, log } = await launch(userData, { width: 1280, height: 900 })
await win.waitForTimeout(1500)
await openFamilies(win)
await shot(win, '40-broken-visible')
const bad = win.getByRole('region', { name: 'Ghi chú có lỗi' })
rec('bad region: ' + (await bad.innerText()).replace(/\s+/g, ' '))
rec('count: ' + await win.locator('.families-count').innerText())
// search for broken family name
const box = win.getByRole('searchbox', { name: 'Tìm gia đình' })
await box.fill('bui huu nam'); await win.waitForTimeout(200)
rec('search broken family name rows=' + await win.locator('.families-table tbody tr').count() + ' ; bad region still shows=' + await bad.count())
await box.fill('')
// first member = person in broken family
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
const form = win.getByRole('region', { name: 'Lập gia đình mới' })
await form.getByLabel('Tên gia đình').fill('Gia đình Người Từ Nhà Lỗi')
await form.getByLabel('Chi phái').selectOption('Chi phái 3')
await form.getByLabel('Thành viên đầu tiên').fill(member)
const save = form.getByRole('button', { name: 'Lưu' })
rec('member from broken family=' + member + ' Lưu disabled=' + await save.isDisabled())
// tab order with Lưu enabled
await form.getByLabel('Ghi chú chung').focus(); await win.keyboard.press('Tab')
rec('after Ghi chú Tab goes to: ' + await win.evaluate(() => (document.activeElement as HTMLElement).innerText))
await win.keyboard.press('Tab'); rec('then: ' + await win.evaluate(() => (document.activeElement as HTMLElement).innerText))
await shot(win, '41-form-filled')
// Enter in name field submits?
await form.getByLabel('Tên gia đình').focus(); await win.keyboard.press('Enter'); await win.waitForTimeout(700)
rec('Enter in name: formOpen=' + await form.count() + ' file made=' + (await readdir(fdir)).filter(f => f.includes('Người Từ Nhà Lỗi')).length)
rec('count after: ' + await win.locator('.families-count').innerText())
await shot(win, '42-after-create-from-broken-member')
// Real typing timing: type in search box keystroke -> DOM rows settled
const t = await win.evaluate(async () => {
  const box = document.querySelector('input[aria-label="Tìm gia đình"]') as HTMLInputElement
  const out: number[] = []
  let v = ''
  for (const ch of 'nguyen van') {
    v += ch; const t0 = performance.now(); box.value = v; box.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(null))))
    out.push(Math.round(performance.now() - t0))
  }
  return out
})
rec('per-keystroke render ms (incl 2 frames): ' + t.join(','))
// "tr an" semantic
await box.fill('tr an'); await win.waitForTimeout(150)
rec('"tr an" rows: ' + await win.locator('.families-table tbody tr').count() + ' first: ' + (await win.locator('.families-table tbody tr').first().innerText()).replace(/\s+/g, ' ').slice(0, 140))
await box.fill('')
// Keyboard: Tab from search through list
await box.focus(); const seq: string[] = []
for (let i = 0; i < 4; i++) { await win.keyboard.press('Tab'); seq.push(await win.evaluate(() => { const e = document.activeElement as HTMLElement; return e.tagName + ':' + (e.innerText || e.getAttribute('aria-label') || '').slice(0, 25) })) }
rec('tab from search: ' + seq.join(' -> '))
await win.keyboard.press('Tab'); await shot(win, '43-focus-on-table-link')
rec('focus style on table link: ' + await win.evaluate(() => { const s = getComputedStyle(document.activeElement as HTMLElement); return `${s.outlineStyle} ${s.outlineWidth} | ${s.boxShadow}` }))
// resize narrow
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(700, 800)); await win.waitForTimeout(500)
await shot(win, '44-narrow-700')
rec('narrow: scrollWidth ' + await win.evaluate(() => document.documentElement.scrollWidth + ' vs client ' + document.documentElement.clientWidth))
await win.getByRole('button', { name: 'Lập gia đình mới' }).click(); await win.waitForTimeout(300); await shot(win, '45-narrow-form')
rec('LOG: ' + JSON.stringify(log))
await app.close()
await writeFile(EV + '/run6-notes.txt', R.join('\n'))
