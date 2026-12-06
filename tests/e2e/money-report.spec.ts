// Báo cáo năm: the year-end money report (plan 7 Task 4, T-207; GOAL check 5; PLAN plan 7 decision 7).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). The screens' day is set with __setToday.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote, serializeNote } from '../../src/core/note'
import { parseYear, totals, formatDong, reportMarkdown, setMonth, newYear, yearEnds, type MonthRow } from '../../src/core/money'
import { reportExtra } from './money-ledger'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const file = (y: number) => join(vault, 'Tài chính', `${y}.md`)
const reportFile = (y: number) => join(vault, 'Tài chính', `Báo cáo ${y}.md`)
const read = (y: number) => readFile(file(y), 'utf8')
const rowsOf = (text: string): MonthRow[] => { const n = parseNote(text); return parseYear({ name: 'x', data: n.data, body: n.body, error: n.error }).rows }
const logs = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')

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

/** Opens Tài chính on `year`, then Báo cáo năm. */
async function openReport(year = '2026', today = '2026-11-15'): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), today)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài chính' }).click()
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toBeVisible()
  await win.getByRole('combobox', { name: 'Năm' }).selectOption(year)
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  await expect(win.locator('.page[data-page="money-report"] h2')).toHaveText('Báo cáo năm')
  return win
}
const page = (win: Page) => win.locator('.page[data-page="money-report"]')
const saveBtn = (win: Page) => win.getByRole('button', { name: 'Lưu báo cáo' })

test('the report shows the totals, the month table, the graph with all four marks, every note and the comparison; Lưu báo cáo writes the report once with one log line and never touches the year file', async () => {
  const y2026 = await read(2026), y2025 = await read(2025)
  const rows = rowsOf(y2026), last = rowsOf(y2025), t = totals(rows), l = totals(last)
  // The pastor turned two switches off on the money page; the report still shows all four (decision 5).
  await mkdir(join(hub, '_app', 'settings'), { recursive: true })
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ money: { show: { thu: false, chi: true, avgThu: true, avgChi: false } } }))
  const win = await openReport()
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài chính' })).toHaveAttribute('aria-current', 'page')
  const p = page(win)
  await expect(p.getByRole('heading', { name: 'Báo cáo tài chính 2026' })).toBeVisible()
  await expect(p.locator('.money-sum dd[data-sum="thu"]')).toHaveText(formatDong(t.thu))
  await expect(p.locator('.money-sum dd[data-sum="chi"]')).toHaveText(formatDong(t.chi))
  await expect(p.locator('.money-sum dd[data-sum="con"]')).toHaveText(formatDong(t.balance))
  const extra = await reportExtra(vault, 2026), ends = yearEnds(rows, extra.bal)
  await expect(p.locator('.money-sum dd[data-sum="dau"]')).toHaveText(formatDong(ends.dauKy))
  await expect(p.locator('.money-sum dd[data-sum="cuoi"]')).toHaveText(formatDong(ends.cuoiKy))
  // Từng tháng: 12 rows with đầu kỳ and cuối kỳ, December empty.
  const months = p.locator('.report-months tbody tr')
  await expect(months).toHaveCount(12)
  await expect(months.nth(0)).toContainText(['Tháng 1', formatDong(extra.bal[0].dauKy), formatDong(rows[0].thu!), formatDong(rows[0].chi!), formatDong(extra.bal[0].cuoiKy)].join(''))
  await expect(months.nth(11).locator('td')).toHaveText(['', '', '', '', ''])
  // Các quỹ khác: the fund opened in 2026, still open.
  await expect(p.locator('.report-funds tbody tr')).toHaveText([/Lễ Cảm Tạ 2026.*Đang mở/])
  // The graph: all four marks, whatever the money page's switches say.
  const chart = p.locator('.money-chart')
  await expect(chart.getByRole('img')).toBeVisible()
  await expect(chart.locator('.bar-thu')).toHaveCount(11)
  await expect(chart.locator('.bar-chi')).toHaveCount(11)
  await expect(chart.locator('.avg-thu')).toHaveCount(1)
  await expect(chart.locator('.avg-chi')).toHaveCount(1)
  // Every month's note, as written (the fake April note has ### Chi tiết and a link).
  const noted = rows.filter(r => r.note)
  expect(noted.length).toBe(4)
  for (const r of noted) await expect(p.locator(`.report-note[data-month="${r.month}"]`)).toHaveText(new RegExp(`Tháng ${r.month}[\\s\\S]*${r.note.split('\n')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
  // So với năm 2025: three rows with the difference and the percent, and the months each year has.
  const cmp = p.locator('.report-compare')
  await expect(cmp.getByRole('heading', { name: 'So với năm 2025' })).toBeVisible()
  await expect(cmp.locator('tbody tr').nth(0)).toContainText(formatDong(l.thu))
  await expect(cmp.locator('tbody tr').nth(0)).toContainText(formatDong(t.thu))
  await expect(cmp.locator('tbody tr').nth(0)).toContainText(`${t.thu - l.thu > 0 ? '+' : ''}${formatDong(t.thu - l.thu)}`)
  await expect(cmp).toContainText('Năm 2026 có số liệu 11 tháng, năm 2025 có 12 tháng.')
  await win.screenshot({ path: 'test-results/evidence/T-207/report-2026.png' })
  expect(await logs()).toBe('') // opening the report writes nothing

  // First save: the file is exactly reportMarkdown(…), one log line.
  await saveBtn(win).click()
  await expect(p.getByRole('status')).toHaveText('Đã lưu.')
  const text = reportMarkdown(2026, rows, last, extra)
  expect(await readFile(reportFile(2026), 'utf8')).toBe(text)
  expect(text).toContain('Xem biểu đồ trong ứng dụng Church Manager.')
  expect((await logs()).match(/Lưu báo cáo tài chính 2026/g)).toHaveLength(1)
  const m1 = (await stat(reportFile(2026))).mtimeMs

  // Second save with no change: nothing written, no new line.
  await saveBtn(win).click()
  await expect(p.getByRole('status')).toHaveText('Báo cáo không có gì mới.')
  expect((await stat(reportFile(2026))).mtimeMs).toBe(m1)
  expect((await logs()).match(/Lưu báo cáo tài chính/g)).toHaveLength(1)
  await expect(win.getByRole('alertdialog')).toHaveCount(0)

  await app!.close(); app = null
  expect(await read(2026)).toBe(y2026) // the year files are only read
  expect(await read(2025)).toBe(y2025)
  expect((await logs()).split('\n').filter(Boolean)).toHaveLength(1)
})

test('a saved report that differs asks first: Huỷ (or Escape) keeps it, Thay báo cáo replaces it and keeps the pastor\'s frontmatter', async () => {
  const rows = rowsOf(await read(2026)), last = rowsOf(await read(2025))
  const edited = '---\ntags: [tài chính]\n---\n# Báo cáo tài chính 2026\n\nMục sư sửa tay.\n'
  await writeFile(reportFile(2026), edited)
  const win = await openReport()

  await saveBtn(win).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Đã có Báo cáo 2026.md khác với báo cáo này. Thay bằng báo cáo mới?')
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await saveBtn(win).click()
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0)
  expect(await readFile(reportFile(2026), 'utf8')).toBe(edited)
  expect(await logs()).toBe('')

  await saveBtn(win).click()
  await ask.getByRole('button', { name: 'Thay báo cáo' }).click()
  await expect(page(win).getByRole('status')).toHaveText('Đã lưu.')
  expect(await readFile(reportFile(2026), 'utf8')).toBe('---\ntags: [tài chính]\n---\n' + reportMarkdown(2026, rows, last, await reportExtra(vault, 2026)))
  expect((await logs()).match(/Lưu báo cáo tài chính 2026/g)).toHaveLength(1)
  await win.screenshot({ path: 'test-results/evidence/T-207/report-replaced.png' })
})

test('a year with no last year has no comparison; a year with no value says so and has no Lưu báo cáo', async () => {
  const win = await openReport('2025')
  await expect(page(win).getByRole('heading', { name: 'Báo cáo tài chính 2025' })).toBeVisible()
  await expect(page(win).locator('.report-compare')).toHaveCount(0)
  await expect(saveBtn(win)).toBeVisible()

  // Năm mới 2027 (no file): the report says it has no numbers yet and offers no save.
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await win.getByRole('button', { name: 'Năm mới' }).click()
  await win.getByRole('textbox', { name: 'Năm mới' }).fill('2027')
  await win.getByRole('button', { name: 'Mở', exact: true }).click()
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  await expect(page(win)).toContainText('Năm 2027 chưa có số liệu.')
  await expect(saveBtn(win)).toHaveCount(0)
  await app!.close(); app = null
  expect(await logs()).toBe('')
  await expect(stat(file(2027))).rejects.toThrow()
})

test('a year file of the wrong shape shows its sentence and no Lưu báo cáo', async () => {
  await writeFile(file(2026), '---\nnam: 2026\nthang: [1, 2]\n---\n')
  const win = await openReport()
  await expect(page(win).getByRole('alert')).toContainText('Tệp Tài chính/2026.md có phần số liệu không đúng dạng')
  await expect(saveBtn(win)).toHaveCount(0)
})

// Amounts up to 999.999.999.999 đ a month are never cut off or pushed out, from 1280 to 3840 wide.
async function setWidth(win: Page, w: number): Promise<void> {
  await app!.evaluate(({ BrowserWindow }, w) => {
    const bw = BrowserWindow.getAllWindows()[0]
    bw.maximize()
    bw.webContents.setZoomFactor(bw.getContentSize()[0] / w)
  }, w)
  await win.waitForFunction(w => Math.abs(window.innerWidth - w) <= 2, w)
  await win.waitForTimeout(150)
}

test('@fullscreen the report shows amounts up to 999.999.999.999 đ whole from 1280 to 3840 wide', async () => {
  test.setTimeout(120_000)
  // 2026: Thu at the limit every month, Chi 0 (Tổng thu 11.999.999.999.988 đ). 2025: the reverse, so every difference is huge.
  for (const [y, thu, chi] of [[2026, 999_999_999_999, 0], [2025, 0, 999_999_999_999]] as const) {
    let next = newYear(y)
    for (let m = 1; m <= 12; m++) next = setMonth(next.data, next.body, m, thu, chi, '')
    await writeFile(file(y), serializeNote(parseNote(''), next.data, next.body))
  }
  const win = await openReport()
  await expect(page(win).locator('.money-sum dd[data-sum="thu"]')).toHaveText(formatDong(12 * 999_999_999_999))
  for (const w of [1280, 1366, 1920, 2560, 3840]) {
    await setWidth(win, w)
    const bad = await page(win).evaluate(el => {
      const out: string[] = [], box = el.getBoundingClientRect()
      for (const c of el.querySelectorAll<HTMLElement>('.money-sum dd, .report td, .report th')) {
        const r = document.createRange(); r.selectNodeContents(c)
        const t = r.getBoundingClientRect()
        if (!c.textContent!.trim() || c.closest('.sr-only')) continue
        if (c.scrollWidth > c.clientWidth + 1) out.push(`${c.textContent} cut by ${c.scrollWidth - c.clientWidth}px`)
        if (/đ$/.test(c.textContent!.trim()) && r.getClientRects().length > 1) out.push(`${c.textContent} on ${r.getClientRects().length} lines`)
        if (t.left < box.left - 1 || t.right > box.right + 1) out.push(`${c.textContent} outside the page`)
      }
      const doc = document.scrollingElement!
      if (doc.scrollWidth > doc.clientWidth + 1) out.push('window scrolls sideways')
      for (const e of el.querySelectorAll<HTMLElement>('*')) if (/(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1) out.push(`${e.className} scrolls sideways`)
      return out
    })
    expect(bad, `at ${w}`).toEqual([])
  }
  const shot = async (w: number) => {
    await setWidth(win, w)
    const png = await app!.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'))
    await mkdir('test-results/evidence/T-207', { recursive: true })
    await writeFile(`test-results/evidence/T-207/report-big-${w}.png`, Buffer.from(png, 'base64'))
  }
  await shot(1280); await shot(3840)
})
