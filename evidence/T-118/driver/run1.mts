import { setup, launch, openFamilies, shot, rec, EV, readdir, readFile, writeFile, join } from './common.mts'
const { vault, userData } = await setup()
rec('vault ' + vault)
const { app, win, log } = await launch(userData, { width: 1280, height: 900 })
await win.waitForTimeout(1500)
await shot(win, '01-start')
await openFamilies(win)
await shot(win, '02-families-desktop')
rec('count: ' + await win.locator('.families-count').innerText())
rec('rows: ' + await win.locator('.families-table tbody tr').count())
rec('table headers: ' + (await win.locator('.families-table thead th').allInnerTexts()).join(' | '))
rec('first row: ' + (await win.locator('.families-table tbody tr').first().innerText()).replace(/\s+/g, ' '))
const files = (await readdir(join(vault, 'Gia đình'))).filter(f => f.endsWith('.md'))
rec('family files: ' + files.length)
rec('regions: ' + (await win.locator('section[aria-label], [role=region]').evaluateAll(e => e.map(x => x.getAttribute('aria-label')))).join(' | '))
rec('headings: ' + (await win.getByRole('heading').allInnerTexts()).join(' | '))
// search no accents
const box = win.getByRole('searchbox', { name: 'Tìm gia đình' })
for (const q of ['tran', 'TRẦN', 'nguyen', 'Nguyễn', 'tr an', 'le loi', 'zzz']) {
  await box.fill(q)
  await win.waitForTimeout(100)
  rec(`search "${q}": rows=${await win.locator('.families-table tbody tr').count()}`)
}
await box.fill('tran'); await shot(win, '03-search-tran')
// NFD
await box.fill('Tra\u0302\u0300n'.normalize('NFD')); await win.waitForTimeout(100)
rec('search NFD "Trần": rows=' + await win.locator('.families-table tbody tr').count())
await box.fill('')
// Gia đình cũ and chưa
const sections = await win.locator('main section, section').evaluateAll(e => e.map(x => (x.getAttribute('aria-label') || '') + ' :: ' + (x as HTMLElement).innerText.slice(0, 120).replace(/\s+/g, ' ')))
rec('sections:\n' + sections.join('\n'))
rec('LOG: ' + JSON.stringify(log))
await app.close()
await writeFile(EV + '/run1-notes.txt', (await import('./common.mts')).R.join('\n'))
