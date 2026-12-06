// Tài chính tile: the live money tile on the dashboard (plan 7 Task 3, T-206; GOAL check 4; PLAN plan 7 decisions 6, 8).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). The screens' day is set with __setToday.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote, serializeNote } from '../../src/core/note'
import { parseYear, setMonth, formatDong } from '../../src/core/money'
import { ledgerOf, MERGE_2027, YEAR_2028, BROKEN_2027 } from './money-ledger'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const file = (y: number) => join(vault, 'Tài chính', `${y}.md`)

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

async function launch(today: string): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), today)
  return win
}
const tile = (win: Page) => win.locator('.tile[data-module="money"]')
const kpi = (win: Page, k: 'thu' | 'chi' | 'con' | 'cuoi') => tile(win).locator(`[data-kpi="${k}"]`)
const cuoi = async (m: number) => formatDong((await ledgerOf(vault)).bals.get(2026)![m - 1].cuoiKy)

test('November 2026: Thu, Chi, Còn lại and Cuối kỳ of Tháng 11 and a small graph with the remembered switches, inside the 1×1 tile', async () => {
  // TB Chi is switched off in the Hub: the tile follows the page's switches (decision 5).
  await mkdir(join(hub, '_app', 'settings'), { recursive: true })
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ money: { show: { avgChi: false } } }))
  const n = parseNote(await readFile(file(2026), 'utf8'))
  const nov = parseYear({ name: '2026', data: n.data, body: n.body }).rows[10]
  const win = await launch('2026-11-15')

  await expect(tile(win).locator('.tile-title')).toHaveText('Tài chính')
  await expect(tile(win)).toHaveAttribute('data-w', '1')
  await expect(tile(win)).toHaveAttribute('data-h', '1')
  await expect(kpi(win, 'thu')).toContainText('Thu tháng 11')
  await expect(kpi(win, 'thu')).toContainText(formatDong(nov.thu!))
  await expect(kpi(win, 'chi')).toContainText('Chi tháng 11')
  await expect(kpi(win, 'chi')).toContainText(formatDong(nov.chi!))
  await expect(kpi(win, 'con')).toContainText('Còn lại')
  await expect(kpi(win, 'con')).toContainText(formatDong(nov.thu! - nov.chi!))
  await expect(kpi(win, 'cuoi')).toContainText('Cuối kỳ')
  await expect(kpi(win, 'cuoi')).toContainText(await cuoi(11))

  const chart = tile(win).locator('.money-chart.compact')
  await expect(chart.getByRole('img')).toBeVisible()
  await expect(chart.locator('.bar-thu')).toHaveCount(11)
  await expect(chart.locator('.bar-chi')).toHaveCount(11)
  await expect(chart.locator('.avg-thu')).toHaveCount(1)
  await expect(chart.locator('.avg-chi')).toHaveCount(0)
  // Works at 1×1: the numbers, the graph and Xem tất cả are inside the tile, and nothing scrolls sideways.
  const box = (await tile(win).boundingBox())!
  for (const el of [kpi(win, 'con'), kpi(win, 'cuoi'), chart.getByRole('img'), tile(win).getByRole('button', { name: 'Xem tất cả' })]) {
    const b = (await el.boundingBox())!
    expect(b.x >= box.x - 1 && b.y >= box.y - 1 && b.x + b.width <= box.x + box.width + 1 && b.y + b.height <= box.y + box.height + 1).toBe(true)
  }
  expect(await tile(win).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await expect(tile(win).getByRole('button', { name: 'Nhập ngay' })).toHaveCount(0)
  await win.screenshot({ path: 'test-results/evidence/T-206/tile-nov-2026.png' })

  await tile(win).getByRole('button', { name: 'Xem tất cả' }).click()
  await expect(win.locator('.page[data-page="money"] h2')).toHaveText('Tài chính')
})

test('December 2026 has no data: Chưa nhập tháng 12; a warned value counts as none; an outside edit shows within 2 s', async () => {
  const before = await readFile(file(2026), 'utf8')
  const win = await launch('2026-12-15')
  await expect(tile(win)).toContainText('Chưa nhập tháng 12')
  await expect(tile(win).getByRole('button', { name: 'Nhập ngay' })).toBeVisible()
  await expect(tile(win).locator('.money-chart.compact .bar-thu')).toHaveCount(11) // the year's graph still shows
  await win.screenshot({ path: 'test-results/evidence/T-206/tile-dec-empty.png' })

  // A hand-typed decimal is warned about and not counted (decision 6): still "Chưa nhập".
  await writeFile(file(2026), before.replace(/^thang:\n/m, 'thang:\n  "12":\n    thu: 52400000.5\n'))
  await expect.poll(async () => (await readFile(file(2026), 'utf8')).includes('52400000.5')).toBe(true)
  await win.waitForTimeout(2500)
  await expect(tile(win)).toContainText('Chưa nhập tháng 12')

  // Obsidian writes December: the tile shows it within 2 seconds, without a restart.
  const n = parseNote(before), next = setMonth(n.data, n.body, 12, 61_000_000, 45_500_000, '')
  await writeFile(file(2026), serializeNote(n, next.data, next.body))
  await expect(kpi(win, 'thu')).toContainText('61.000.000 đ', { timeout: 2000 })
  await expect(kpi(win, 'chi')).toContainText('45.500.000 đ')
  await expect(kpi(win, 'con')).toContainText('15.500.000 đ')
  await expect(kpi(win, 'cuoi')).toContainText(await cuoi(12))
  await expect(tile(win)).not.toContainText('Chưa nhập')
  await expect(tile(win).locator('.money-chart.compact .bar-thu')).toHaveCount(12)
  await win.screenshot({ path: 'test-results/evidence/T-206/tile-dec-outside-edit.png' })
})

// T-218 (T-217 finding 1): the largest amounts are never cut with "…", wrapped or pushed outside the tile,
// at 1×1 and 1×2, from 1280 to 3840 wide. The zoom factor sets the page width, like fullscreen.spec.ts.
async function setWidth(win: Page, w: number): Promise<void> {
  await app!.evaluate(({ BrowserWindow }, w) => {
    const bw = BrowserWindow.getAllWindows()[0]
    bw.maximize()
    bw.webContents.setZoomFactor(bw.getContentSize()[0] / w)
  }, w)
  await win.waitForFunction(w => Math.abs(window.innerWidth - w) <= 2, w)
  await win.waitForTimeout(150)
}
const TALL: { tiles: object[] } = { tiles: [ // money 1×2 in the first column; people gives up its cell
  { module: 'money', col: 0, row: 0, w: 1, h: 2 },
  { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
  { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 },
  { module: 'bcs', col: 1, row: 1, w: 1, h: 1 }
] }

for (const size of ['1×1', '1×2'] as const) {
  test(`@fullscreen amounts up to 999.999.999.999 đ show whole on a ${size} tile from 1280 to 3840 wide`, async () => {
    test.setTimeout(120_000)
    if (size === '1×2') {
      await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
      await writeFile(join(hub, '_app', 'layouts', `${id}.json`), JSON.stringify(TALL))
    }
    const before = await readFile(file(2026), 'utf8')
    const n = parseNote(before)
    const win = await launch('2026-12-15')
    await expect(tile(win)).toHaveAttribute('data-h', size === '1×2' ? '2' : '1')
    await expect(tile(win)).toHaveAttribute('data-w', '1')
    // Big Thu with big Còn lại, then big Chi with the longest figure, a negative Còn lại.
    for (const [thu, chi] of [[999_999_999_999, 0], [0, 999_999_999_999]]) {
      const next = setMonth(n.data, n.body, 12, thu, chi, '')
      await writeFile(file(2026), serializeNote(n, next.data, next.body))
      await expect(kpi(win, 'chi')).toContainText(formatDong(chi), { timeout: 2000 })
      await expect(kpi(win, 'con')).toContainText(formatDong(thu - chi), { timeout: 2000 })
      await expect(kpi(win, 'cuoi')).toContainText(await cuoi(12), { timeout: 2000 })
      for (const w of [1280, 1366, 1920, 2560, 3840]) {
        await setWidth(win, w)
        const bad = await tile(win).evaluate(el => {
          const box = el.getBoundingClientRect(), out: string[] = []
          for (const dd of el.querySelectorAll('.money-kpis dd')) {
            const r = document.createRange(); r.selectNodeContents(dd)
            const lines = r.getClientRects().length, t = r.getBoundingClientRect(), s = getComputedStyle(dd)
            if (dd.scrollWidth > dd.clientWidth + 1) out.push(`${dd.textContent} cut by ${dd.scrollWidth - dd.clientWidth}px`)
            if (lines > 1) out.push(`${dd.textContent} on ${lines} lines`)
            if (t.left < box.left - 1 || t.right > box.right + 1 || t.bottom > box.bottom + 1) out.push(`${dd.textContent} outside the tile`)
            if (parseFloat(s.fontSize) < 15) out.push(`${dd.textContent} at ${s.fontSize}`)
          }
          if (el.scrollWidth > el.clientWidth) out.push(`tile scrolls sideways by ${el.scrollWidth - el.clientWidth}px`)
          const g = el.querySelector('svg[role=img]')!.getBoundingClientRect(), see = el.querySelector('.see-all')!.getBoundingClientRect()
          if (g.bottom > see.top + 1) out.push(`graph runs under Xem tất cả by ${Math.round(g.bottom - see.top)}px`)
          return out
        })
        expect(bad, `${size} at ${w}`).toEqual([])
        await expect(tile(win).locator('.money-chart.compact').getByRole('img')).toBeVisible()
      }
      // Playwright's screenshot misplaces a zoomed page, so Electron takes the picture.
      const shot = async (w: number) => {
        await setWidth(win, w)
        const png = await app!.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'))
        await mkdir('test-results/evidence/T-218', { recursive: true })
        await writeFile(`test-results/evidence/T-218/tile-${size.replace('×', 'x')}-${thu ? 'thu' : 'chi'}-${w}.png`, Buffer.from(png, 'base64'))
      }
      await shot(3840); await shot(1280)
    }
  })
}

test('Nhập ngay opens the money page at that month: the focus is in its Thu box, also for a year with no file yet', async () => {
  let win = await launch('2026-12-15')
  await tile(win).getByRole('button', { name: 'Nhập ngay' }).click()
  await expect(win.locator('.page[data-page="money"] h2')).toHaveText('Tài chính')
  await expect(win.getByRole('combobox', { name: 'Năm' })).toHaveValue('2026')
  const dec = win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })
  await expect(dec).toBeFocused()
  await expect(dec).toBeInViewport()
  await app!.close(); app = null

  // January 2027 has no file: the tile says so, and Nhập ngay opens 2027 (12 empty rows) at Tháng 1; nothing is written.
  win = await launch('2027-01-10')
  await expect(tile(win)).toContainText('Chưa nhập tháng 1')
  await tile(win).getByRole('button', { name: 'Nhập ngay' }).click()
  await expect(win.getByRole('combobox', { name: 'Năm' })).toHaveValue('2027')
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toBeFocused()
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toHaveValue('')
  await expect(readFile(file(2027), 'utf8')).rejects.toThrow()
})

// T-228 (PLAN Open questions 7 and 9): the tile walks the same years as the page and the report.
test('the tile counts a merge dated in a year with no file, and leaves a broken year file out', async () => {
  const dec26 = (await ledgerOf(vault)).bals.get(2026)![11].cuoiKy
  await writeFile(join(vault, 'Tài chính', 'Quỹ', 'Xây Dựng.md'), MERGE_2027)
  await writeFile(file(2028), YEAR_2028)
  let win = await launch('2028-01-15')
  await expect(kpi(win, 'con').locator('dd')).toHaveText('5 đ')
  await expect(kpi(win, 'cuoi').locator('dd')).toHaveText(formatDong(dec26 + 900 + 5))
  await app!.close(); app = null

  await writeFile(file(2027), BROKEN_2027)
  win = await launch('2028-01-15')
  await expect(kpi(win, 'cuoi').locator('dd')).toHaveText('5 đ')
})
