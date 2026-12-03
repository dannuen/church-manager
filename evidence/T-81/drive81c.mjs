// Tester T-81 part C: 29 February birthday with the renderer clock faked (addInitScript replaces Date). Commit 62606df build.
import { _electron } from '@playwright/test'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
const T = join(process.env.TEMP, 'cm81'), ud = join(process.env.TEMP, 'cm81-ud')
const PEOPLE = join(T, 'Hội Thánh Ân Điển', 'Vault', 'Người')
const EV = 'F:/Church Manager App/evidence/T-81'
const f1 = 'Bùi Hữu An (1947).md', f2 = 'Bùi Hữu Cường.md'
const o1 = await readFile(join(PEOPLE, f1), 'utf8'), o2 = await readFile(join(PEOPLE, f2), 'utf8')
const setBirth = (t, v) => t.replace(/^ngay_sinh: .*$/m, `ngay_sinh: ${v}`)
console.log('statuses', (o1.match(/ten: (.*)/g) || []).join(','), '|', (o2.match(/ten: (.*)/g) || []).join(','))
const cases = [['2026-02-23T10:00:00', 'Monday of the week with 28 Feb 2026 (non-leap)'], ['2026-03-01T10:00:00', 'Sunday 1 Mar 2026 (same week)'], ['2027-02-28T10:00:00', 'Sun 28 Feb 2027 (non-leap)'], ['2027-03-01T10:00:00', 'Mon 1 Mar 2027 (week after)'], ['2028-02-29T10:00:00', 'Tue 29 Feb 2028 (leap year, real day)'], ['2028-02-23T10:00:00', 'Wed 23 Feb 2028 (leap, week before 29 Feb week)']]
for (const [iso, label] of cases) {
  await writeFile(join(PEOPLE, f1), setBirth(o1, '2000-02-29')); await writeFile(join(PEOPLE, f2), setBirth(o2, '1996-03-01'))
  const app = await _electron.launch({ args: [join(process.env.TEMP, 'cm81src', 'out/main/index.js'), `--user-data-dir=${ud}`] })
  const win = await app.firstWindow()
  await app.context().addInitScript(`(() => { const R = Date; const off = new R('${iso}').getTime() - R.now(); class D extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a) } static now() { return R.now() + off } } window.Date = D })()`)
  await win.reload(); await win.waitForSelector('.tile[data-module="people"] .big'); await win.waitForTimeout(900)
  const t = (await win.locator('.tile[data-module="people"]').innerText()).replace(/\n+/g, ' | ')
  console.log(`${label}: date seen by page ${await win.evaluate(() => new Date().toDateString())} -> 29 Feb person ${t.includes('Bùi Hữu An') ? 'SHOWN' : 'not shown'}, 1 Mar person ${t.includes('Bùi Hữu Cường') ? 'SHOWN' : 'not shown'}`)
  if (iso.startsWith('2026-02-23')) await win.screenshot({ path: `${EV}/23-tile-29feb-week-of-28feb-2026.png` })
  await app.close()
}
await writeFile(join(PEOPLE, f1), o1); await writeFile(join(PEOPLE, f2), o2)
console.log('files restored')
