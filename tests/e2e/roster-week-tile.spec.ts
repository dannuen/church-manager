// Tuần này tile (T-416; GOAL US7, check 15): this week's services by day with their people, daily services included; a click
// opens Lịch phục vụ; an empty week says so; at 1×1, 2×1, 1×2 and 3×2. Made-up names only (CONSTITUTION 13). Run `npm run build`.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { CHECK3, setupData, writeRoster } from '../roster-fake'
import { cellKey, offKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const one = (text: string) => [{ text, locked: true }]
// CHECK3 from 2026-01-01: b1 Chúa nhật (l1; t1 HDCT, t2 Dâng hiến, t3 Tiệc thánh đầu tháng), b2 Bồi linh Thứ Năm (l2; t4),
// b4 Cầu nguyện sáng daily except Sunday (l4; t6). The week of 2027-01-03 starts in 2026: two year files.
async function fill(): Promise<void> {
  await writeRoster(vault, setupData(CHECK3, '2026-01-01'), {
    2026: { cells: { [cellKey('b2', '2026-12-31', 'l2:t4:*')]: one('Bùi Lan') } },
    2027: {
      cells: {
        [cellKey('b4', '2027-01-02', 'l4:t6:*')]: one('Phạm Văn Lộc'),
        [cellKey('b1', '2027-01-03', 'l1:t1:*')]: one('Trần Minh Khang'),
        [cellKey('b1', '2027-01-03', 'l1:t2:*')]: [{ text: 'Lê Thu Hà', locked: true }, { text: '-', locked: true }],
        [cellKey('b1', '2027-01-03', 'l1:t3:*')]: one('Võ An'),
        [cellKey('b4', '2027-01-04', 'l4:t6:*')]: one('Đỗ Mai'),
        [cellKey('b4', '2027-01-05', 'l4:t6:*')]: one('Đỗ Mai'),
        [cellKey('b4', '2027-01-06', 'l4:t6:*')]: one('Hà Thanh'),
        [cellKey('b2', '2027-01-07', 'l2:t4:*')]: one('Hồ Quang'),
        [cellKey('b4', '2027-01-08', 'l4:t6:*')]: one('Hà Thanh'),
        [cellKey('b1', '2027-01-10', 'l1:t1:*')]: one('Ngô Bình'),
        [cellKey('b1', '2027-01-10', 'l1:t2:*')]: [{ text: 'Lý Hồng', locked: true }, { text: 'Mai Trúc', locked: true }],
      },
      offDays: { [offKey('b4', '2027-01-09')]: 'Tĩnh tâm' },
    },
  })
}
async function layout(tiles: object[]): Promise<void> {
  await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
  await writeFile(join(hub, '_app', 'layouts', `${id}.json`), JSON.stringify({ tiles }))
}
async function launch(today: string): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), today)
  return win
}
const tile = (win: Page) => win.locator('.tile[data-module="roster-week"]')
const day = (win: Page, d: string) => tile(win).locator(`li[data-day="${d}"]`)

test('check 15: 2027-01-05 then 2027-01-03, the services by day with their people, the daily service too; a click opens the roster', async () => {
  await fill()
  const win = await launch('2027-01-05')
  await expect(tile(win).locator('.tile-title')).toHaveText('Tuần này')
  await expect(tile(win)).toHaveAttribute('data-w', '1')
  await expect(tile(win)).toHaveAttribute('data-h', '2')
  await expect(tile(win).locator('.roster-tile-range')).toHaveText('04/01 – 10/01')
  await expect(tile(win).locator('li[data-day]')).toHaveCount(7)
  await expect(day(win, '2027-01-05')).toHaveClass(/is-today/)
  await expect(day(win, '2027-01-05')).toContainText('T3')
  await expect(day(win, '2027-01-05')).toContainText('Cầu nguyện sáng')
  await expect(day(win, '2027-01-05').locator('.roster-tile-line')).toHaveText('Cầu nguyện Đỗ Mai')
  await expect(day(win, '2027-01-07').locator('h3')).toHaveText('Bồi linh')
  await expect(day(win, '2027-01-07').locator('.roster-tile-line')).toHaveText('Chia sẻ Hồ Quang')
  await expect(day(win, '2027-01-09').locator('.roster-tile-off')).toHaveText('Nghỉ: Tĩnh tâm')
  await expect(day(win, '2027-01-10').locator('.roster-tile-line')).toHaveText(['Hướng dẫn chương trình Ngô Bình', 'Dâng hiến Lý Hồng, Mai Trúc'])
  await win.screenshot({ path: 'evidence/T-416/2027-01-05-1x2.png' })

  // Sunday 3 Jan: the week from Monday 28/12/2026, read from both year files; `-` is no one; Tiệc thánh on its first Sunday.
  await win.evaluate(() => window.__setToday!('2027-01-03'))
  await expect(tile(win).locator('.roster-tile-range')).toHaveText('28/12 – 03/01')
  await expect(tile(win).locator('li[data-day]')).toHaveCount(3)
  await expect(day(win, '2026-12-31').locator('.roster-tile-line')).toHaveText('Chia sẻ Bùi Lan')
  await expect(day(win, '2027-01-02').locator('.roster-tile-line')).toHaveText('Cầu nguyện Phạm Văn Lộc')
  await expect(day(win, '2027-01-03').locator('.roster-tile-line')).toHaveText(['Hướng dẫn chương trình Trần Minh Khang', 'Dâng hiến Lê Thu Hà', 'Tiệc thánh Võ An'])
  await expect(day(win, '2027-01-03')).toContainText('CN')
  await win.screenshot({ path: 'evidence/T-416/2027-01-03-1x2.png' })

  // The whole tile opens Lịch phục vụ.
  await day(win, '2027-01-02').click()
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' })).toHaveAttribute('aria-current', 'page')
  await expect(win.getByRole('region', { name: 'Chúa nhật', exact: true })).toBeVisible()
})

test('check 15: an empty week, and no roster at all, say "Tuần này chưa có lịch phân công"', async () => {
  const win = await launch('2027-01-05')
  await expect(tile(win).locator('.roster-tile-none')).toHaveText('Tuần này chưa có lịch phân công')
  await app!.close(); app = null
  await fill()
  const again = await launch('2027-03-10') // meeting days, but no one in them
  await expect(tile(again).locator('.roster-tile-none')).toHaveText('Tuần này chưa có lịch phân công')
  await expect(tile(again).locator('li[data-day]')).toHaveCount(0)
  await again.screenshot({ path: 'evidence/T-416/empty-week.png' })
})

for (const [w, h] of [[1, 1], [2, 1], [3, 2]] as const) {
  test(`check 15: the tile at ${w}×${h} shows the week, nothing past its edge sideways`, async () => {
    await fill()
    await layout(w === 3 ? [{ module: 'roster-week', col: 0, row: 0, w: 3, h: 2 }]
      : [{ module: 'roster-week', col: 0, row: 0, w, h: 1 }, { module: 'people', col: 0, row: 1, w: 1, h: 1 }])
    const win = await launch('2027-01-05')
    await expect(tile(win)).toHaveAttribute('data-w', String(w))
    await expect(tile(win)).toHaveAttribute('data-h', String(h))
    await expect(day(win, '2027-01-05').locator('.roster-tile-line')).toHaveText('Cầu nguyện Đỗ Mai')
    await expect(day(win, '2027-01-04')).toBeVisible()
    const wide = await tile(win).evaluate(el => [...el.querySelectorAll('.roster-tile-days > li')].some(li => li.getBoundingClientRect().right > el.getBoundingClientRect().right + 1))
    expect(wide).toBe(false)
    await win.screenshot({ path: `evidence/T-416/2027-01-05-${w}x${h}.png` })
  })
}
