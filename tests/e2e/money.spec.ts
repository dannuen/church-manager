// Tài chính: the money page and its graph (plan 7 Task 2, T-205; GOAL checks 2, 3; PLAN plan 7 decisions 1, 3 to 5, 8).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). The screens' day is set with __setToday.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote, serializeNote } from '../../src/core/note'
import { parseYear, totals, formatDong, yearEnds, type MonthRow } from '../../src/core/money'
import { ledgerOf, MERGE_2027, YEAR_2028, BROKEN_2027 } from './money-ledger'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const file = (y: number) => join(vault, 'Tài chính', `${y}.md`)
const read = (y: number) => readFile(file(y), 'utf8')
const rowsOf = (text: string): MonthRow[] => { const n = parseNote(text); return parseYear({ name: '2026', data: n.data, body: n.body, error: n.error }).rows }
const logs = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const box = (n: number) => formatDong(n).replace(' đ', '')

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

async function openMoney(today = '2026-11-15'): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), today)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài chính' }).click()
  await expect(win.locator('.page[data-page="money"] h2')).toHaveText('Tài chính')
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toBeVisible()
  return win
}
const row = (win: Page, m: number) => win.locator(`.money-table tbody[data-month="${m}"]`)
const sum = (win: Page, key: 'thu' | 'chi' | 'con' | 'dau' | 'cuoi') => win.locator(`.money-sum dd[data-sum="${key}"]`)

test('the year picker lists the years with a file, this year opens, and the page shows the totals, the 12 rows and the graph; browsing writes nothing', async () => {
  const before = await read(2026)
  const win = await openMoney()
  const pick = win.getByRole('combobox', { name: 'Năm' })
  await expect(pick).toHaveValue('2026')
  await expect(pick.locator('option')).toHaveText(['2026', '2025'])
  await expect(win.getByRole('button', { name: 'Năm mới' })).toBeVisible()

  const rows = rowsOf(before), t = totals(rows)
  await expect(sum(win, 'thu')).toHaveText(formatDong(t.thu))
  await expect(sum(win, 'chi')).toHaveText(formatDong(t.chi))
  await expect(sum(win, 'con')).toHaveText(formatDong(t.thu - t.chi)) // Còn lại = Thu − Chi (T-228, the pastor's yes of 2026-12-06)
  const bal = (await ledgerOf(vault)).bals.get(2026)!, ends = yearEnds(rows, bal)
  await expect(sum(win, 'dau')).toHaveText(formatDong(ends.dauKy))
  await expect(sum(win, 'cuoi')).toHaveText(formatDong(ends.cuoiKy))
  await expect(win.locator('.money-table tbody')).toHaveCount(12)
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toHaveValue(box(rows[0].thu!))
  await expect(win.getByRole('textbox', { name: 'Chi tháng 1', exact: true })).toHaveValue(box(rows[0].chi!))
  await expect(win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })).toHaveValue('')
  await expect(win.getByRole('textbox', { name: 'Ghi chú tháng 4', exact: true })).toHaveValue(rows[3].note)
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 1', exact: true })).toHaveAttribute('placeholder', box(bal[0].dauKy))
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 1', exact: true })).toHaveAttribute('placeholder', box(bal[0].calcCuoiKy))
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 1', exact: true })).toHaveValue('')

  // The graph: a Thu and a Chi bar for each month with a value, one dashed line per average, all four switches on.
  const chart = win.locator('.page[data-page="money"] .money-chart')
  await expect(chart.getByRole('img')).toBeVisible()
  await expect(chart.locator('.bar-thu')).toHaveCount(11)
  await expect(chart.locator('.bar-chi')).toHaveCount(11)
  await expect(chart.locator('.avg-thu')).toHaveCount(1)
  await expect(chart.locator('.avg-chi')).toHaveCount(1)
  for (const s of ['Thu', 'Chi', 'TB Thu', 'TB Chi']) await expect(win.getByRole('button', { name: s, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await win.screenshot({ path: 'test-results/evidence/T-205/money-2026.png' })

  await pick.selectOption('2025')
  await expect(chart.locator('.bar-thu')).toHaveCount(12)
  await expect(win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })).not.toHaveValue('')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await app!.close(); app = null
  expect(await read(2026)).toBe(before)
  expect(await logs()).toBe('')
})

test('a month is saved by its own Lưu (or Enter in a money box): only that month changes, with one log line', async () => {
  const before = await read(2026)
  const win = await openMoney()
  const thu0 = totals(rowsOf(before)).thu
  await win.getByRole('textbox', { name: 'Thu tháng 12', exact: true }).fill('52.400.000')
  await win.getByRole('textbox', { name: 'Chi tháng 12', exact: true }).fill('41 200 000')
  await win.getByRole('textbox', { name: 'Ghi chú tháng 12', exact: true }).fill('Lễ Giáng Sinh.\n\n### Chi tiết\n- Quà cho [[Thiếu nhi]]')
  await row(win, 12).getByRole('button', { name: 'Lưu tháng 12', exact: true }).click()
  await expect(row(win, 12).getByRole('status')).toHaveText('Đã lưu.')
  await expect(sum(win, 'thu')).toHaveText(formatDong(thu0 + 52_400_000))
  await expect(win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })).toHaveValue('52.400.000')

  const after = await read(2026)
  expect(rowsOf(after)[11]).toEqual({ month: 12, thu: 52_400_000, chi: 41_200_000, note: 'Lễ Giáng Sinh.\n\n### Chi tiết\n- Quà cho [[Thiếu nhi]]' })
  // Every byte of the other months stays: the frontmatter only grows at the end of thang, the body before Tháng 12 is the same.
  const [, fmBefore, bodyBefore] = before.split('---\n'), [, fmAfter, bodyAfter] = after.split('---\n')
  expect(fmAfter.startsWith(fmBefore)).toBe(true)
  expect(bodyAfter.split('## Tháng 12')[0]).toBe(bodyBefore.split('## Tháng 12')[0])
  expect((await logs()).match(/· Sửa tài chính tháng 12\/2026$/gm)).toHaveLength(1)

  // Enter in the Chi box saves that row; the same numbers again write nothing and no log line.
  await win.getByRole('textbox', { name: 'Chi tháng 12', exact: true }).fill('41200001')
  await win.getByRole('textbox', { name: 'Chi tháng 12', exact: true }).press('Enter')
  await expect(row(win, 12).getByRole('status')).toHaveText('Đã lưu.')
  expect(rowsOf(await read(2026))[11].chi).toBe(41_200_001)
  await row(win, 12).getByRole('button', { name: 'Lưu tháng 12', exact: true }).click()
  await expect(row(win, 12).getByRole('status')).toHaveText('Đã lưu.')
  expect((await logs()).match(/· Sửa tài chính tháng 12\/2026$/gm)).toHaveLength(2)
})

test('letters, a comma, a decimal or a negative number are refused with the plain sentence and nothing is saved', async () => {
  const before = await read(2026)
  const win = await openMoney()
  for (const bad of ['52,4tr', '-5', '1.5', 'năm triệu', '52.400.000 đ']) {
    await win.getByRole('textbox', { name: 'Thu tháng 1', exact: true }).fill(bad)
    await row(win, 1).getByRole('button', { name: 'Lưu tháng 1', exact: true }).click()
    await expect(row(win, 1).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  }
  await win.getByRole('textbox', { name: 'Thu tháng 1', exact: true }).fill('1000')
  await win.getByRole('textbox', { name: 'Ghi chú tháng 1', exact: true }).fill('## Tiêu đề')
  await row(win, 1).getByRole('button', { name: 'Lưu tháng 1', exact: true }).click()
  await expect(row(win, 1).getByRole('alert')).toHaveText(/không được có dòng bắt đầu bằng # hoặc ##/)
  await win.screenshot({ path: 'test-results/evidence/T-205/money-refused.png' })
  expect(await read(2026)).toBe(before)
  expect(await logs()).toBe('')
})

test('a hand-typed decimal shows as written with a warning, is not counted, and a note-only save cannot drop it', async () => {
  const raw = await read(2026)
  const m3 = rowsOf(raw)[2].thu!
  const edited = raw.replace(`thu: ${m3}\n`, 'thu: 52400000.5\n')
  expect(edited).not.toBe(raw)
  await writeFile(file(2026), edited, 'utf8')
  const win = await openMoney()
  await expect(win.getByRole('textbox', { name: 'Thu tháng 3', exact: true })).toHaveValue('52400000.5')
  await expect(row(win, 3).locator('.money-warn')).toHaveText('Số 52400000.5 trong tệp không phải số đồng nguyên nên chưa được tính. Hãy gõ lại số đúng rồi bấm Lưu.')
  await expect(sum(win, 'thu')).toHaveText(formatDong(totals(rowsOf(raw)).thu - m3))
  await win.getByRole('textbox', { name: 'Ghi chú tháng 3', exact: true }).fill('Chỉ sửa ghi chú')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  expect(await read(2026)).toBe(edited)
  expect(await logs()).toBe('')
})

test('saving only a note keeps a hand-written number line and its comment as they are', async () => {
  const raw = await read(2026)
  const m2 = rowsOf(raw)[1].thu!
  const dotted = formatDong(m2).replace(' đ', '')
  const edited = raw.replace(`thu: ${m2}\n`, `thu: ${dotted}   # ghi tay\n`)
  await writeFile(file(2026), edited, 'utf8')
  const win = await openMoney()
  await expect(win.getByRole('textbox', { name: 'Thu tháng 2', exact: true })).toHaveValue(dotted)
  await win.getByRole('textbox', { name: 'Ghi chú tháng 2', exact: true }).fill('Ghi chú mới')
  await row(win, 2).getByRole('button', { name: 'Lưu tháng 2', exact: true }).click()
  await expect(row(win, 2).getByRole('status')).toHaveText('Đã lưu.')
  const after = await read(2026)
  expect(after).toContain(`thu: ${dotted}   # ghi tay\n`)
  expect(after).toBe(edited.replace('## Tháng 2\nDâng hiến Tết cao hơn mọi tháng.\n', '## Tháng 2\nGhi chú mới\n'))
})

test('the four switches hide and show their marks at once and are remembered after a restart, in the Hub only', async () => {
  let win = await openMoney()
  const chart = win.locator('.page[data-page="money"] .money-chart')
  await win.getByRole('button', { name: 'Thu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Thu', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(chart.locator('.bar-thu')).toHaveCount(0)
  await expect(chart.locator('.bar-chi')).toHaveCount(11)
  await win.getByRole('button', { name: 'TB Chi', exact: true }).click()
  await expect(chart.locator('.avg-chi')).toHaveCount(0)
  await expect(chart.locator('.avg-thu')).toHaveCount(1)
  await expect.poll(async () => JSON.parse(await readFile(join(hub, '_app', 'settings', `${id}.json`), 'utf8').catch(() => '{}')).money)
    .toEqual({ show: { thu: false, chi: true, avgThu: true, avgChi: false } })
  expect(await logs()).toBe('')

  await app!.close(); app = null
  win = await openMoney()
  await expect(win.getByRole('button', { name: 'Thu', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(win.getByRole('button', { name: 'TB Chi', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(win.locator('.page[data-page="money"] .money-chart .bar-thu')).toHaveCount(0)
  await expect(win.locator('.page[data-page="money"] .money-chart .bar-chi')).toHaveCount(11)
  // All four off: nothing to show.
  await win.getByRole('button', { name: 'Chi', exact: true }).click()
  await win.getByRole('button', { name: 'TB Thu', exact: true }).click()
  await expect(win.locator('.page[data-page="money"] .money-chart')).toContainText('Chưa có số liệu.')
  await win.screenshot({ path: 'test-results/evidence/T-205/money-switches-off.png' })
})

test('Năm mới opens an empty year in memory; the year file is made by the first Lưu; a wrong year is refused', async () => {
  const win = await openMoney()
  await win.getByRole('button', { name: 'Năm mới' }).click()
  const year = win.getByRole('textbox', { name: 'Năm mới', exact: true })
  await expect(year).toHaveValue('2027')
  await year.fill('27')
  await win.getByRole('button', { name: 'Mở', exact: true }).click()
  await expect(win.locator('.money-year').getByRole('alert')).toHaveText('Năm chưa đúng. Hãy gõ năm có 4 chữ số, ví dụ 2027.')
  await year.fill('2027')
  await year.press('Enter')
  await expect(win.getByRole('combobox', { name: 'Năm' })).toHaveValue('2027')
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toHaveValue('')
  await expect(sum(win, 'thu')).toHaveText('0 đ')
  await expect(win.locator('.page[data-page="money"] .money-chart')).toContainText('Chưa có số liệu.')
  expect(await readFile(file(2027), 'utf8').catch(() => null)).toBeNull()

  await win.getByRole('textbox', { name: 'Thu tháng 1', exact: true }).fill('50000000')
  await win.getByRole('textbox', { name: 'Thu tháng 1', exact: true }).press('Enter')
  await expect(row(win, 1).getByRole('status')).toHaveText('Đã lưu.')
  const made = await read(2027)
  expect(parseNote(made).data).toMatchObject({ nam: 2027, thang: { '01': { thu: 50_000_000 } } })
  expect(made).toContain('## Tháng 12')
  expect(await logs()).toMatch(/· Sửa tài chính tháng 1\/2027$/m)
  await expect(win.getByRole('combobox', { name: 'Năm' }).locator('option')).toHaveText(['2027', '2026', '2025'])
})

test('typed text not saved holds the way out with a question', async () => {
  const win = await openMoney()
  await win.getByRole('textbox', { name: 'Thu tháng 12', exact: true }).fill('1000')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await expect(win.getByRole('alertdialog')).toContainText('Bỏ chữ chưa lưu?')
  await win.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })).toHaveValue('1000')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.locator('.page[data-page="people"]')).toBeVisible()
})

test('a row typed before an outside edit is not saved over it: Lưu is refused once, the typed text stays, Lưu again saves', async () => {
  const win = await openMoney()
  await win.getByRole('textbox', { name: 'Thu tháng 12', exact: true }).fill('7000')
  // Another row typed too: saving the first row (the app's own write) must not refuse the second.
  await win.getByRole('textbox', { name: 'Chi tháng 12', exact: true }).fill('8000')
  const outside = (await read(2026)).replace('## Tháng 12', '## Tháng 12\nSửa trong Obsidian')
  await writeFile(file(2026), outside, 'utf8')
  await expect(win.getByRole('textbox', { name: 'Ghi chú tháng 3', exact: true })).toHaveValue('') // page still there
  // The watcher reloads the list; the month 12 note box keeps the typed draft (empty note), so wait on the file only.
  await expect.poll(async () => (await read(2026)).includes('Sửa trong Obsidian')).toBe(true)
  await win.waitForTimeout(1500)
  await win.getByRole('button', { name: 'Lưu tháng 12', exact: true }).click()
  await expect(row(win, 12).getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng')
  expect(await read(2026)).toBe(outside)
  await expect(win.getByRole('textbox', { name: 'Thu tháng 12', exact: true })).toHaveValue('7000')
  await win.getByRole('button', { name: 'Lưu tháng 12', exact: true }).click()
  await expect(row(win, 12).getByRole('status')).toHaveText('Đã lưu.')
  expect(rowsOf(await read(2026))[11]).toMatchObject({ thu: 7000, chi: 8000 })
})

test('saving one row does not refuse another row typed before it', async () => {
  const win = await openMoney()
  await win.getByRole('textbox', { name: 'Ghi chú tháng 5', exact: true }).fill('Tháng năm')
  await win.getByRole('textbox', { name: 'Ghi chú tháng 6', exact: true }).fill('Tháng sáu')
  await win.getByRole('button', { name: 'Lưu tháng 5', exact: true }).click()
  await expect(row(win, 5).getByRole('status')).toHaveText('Đã lưu.')
  await win.getByRole('button', { name: 'Lưu tháng 6', exact: true }).click()
  await expect(row(win, 6).getByRole('status')).toHaveText('Đã lưu.')
  const rows = rowsOf(await read(2026))
  expect([rows[4].note, rows[5].note]).toEqual(['Tháng năm', 'Tháng sáu'])
})

// T-214 (T-212 finding 1): saving one row moves only the drafts typed on that same copy; a row typed before an outside
// edit is still refused once, even after another row was saved on the new copy.
test('a row typed before an outside edit is still refused after another row was saved', async () => {
  const win = await openMoney()
  const tb = (name: string) => win.getByRole('textbox', { name, exact: true })
  await tb('Thu tháng 6').fill('7000')
  const outside = (await read(2026)).replace('## Tháng 6\n', '## Tháng 6\nSửa trong Obsidian\n').replace('## Tháng 3\n', '## Tháng 3\nDấu hiệu\n')
  expect(outside).toContain('Sửa trong Obsidian')
  await writeFile(file(2026), outside, 'utf8')
  await expect(tb('Ghi chú tháng 3')).toHaveValue('Dấu hiệu')
  await tb('Ghi chú tháng 5').fill('Tháng năm')
  await win.getByRole('button', { name: 'Lưu tháng 5', exact: true }).click()
  await expect(row(win, 5).getByRole('status')).toHaveText('Đã lưu.')
  await win.getByRole('button', { name: 'Lưu tháng 6', exact: true }).click()
  await expect(row(win, 6).getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng')
  expect(await read(2026)).toContain('Sửa trong Obsidian')
  await expect(tb('Thu tháng 6')).toHaveValue('7000')
})

// Đầu kỳ / cuối kỳ and the other funds (plan: tiền đầu kỳ + quỹ).
test('đầu kỳ carries from last year; a typed đầu kỳ that does not match is named with the gap; Dùng số tính clears it', async () => {
  const win = await openMoney()
  const bal = (await ledgerOf(vault)).bals
  // Tháng 1/2026 starts from cuối kỳ tháng 12/2025 (the fake 2025 starts from a typed 120.000.000).
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 1', exact: true })).toHaveAttribute('placeholder', box(bal.get(2025)![11].cuoiKy))
  await expect(win.locator('.money-issues')).toHaveCount(0)

  const calc = bal.get(2026)![2].calcDauKy!
  await win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true }).fill(box(calc + 200_000))
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  await expect(row(win, 3).locator('.money-issue')).toHaveText(
    `Đầu kỳ tháng 3 là ${formatDong(calc + 200_000)} nhưng cuối kỳ tháng 2 là ${formatDong(calc)}, lệch +200.000 đ.`)
  await expect(win.locator('.money-issues')).toContainText('Có 1 chỗ lệch trong năm 2026.')
  expect(rowsOf(await read(2026))[2].dauKy).toBe(calc + 200_000)
  // The typed number carries: tháng 3's cuối kỳ is worked out from it.
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true })).toHaveAttribute('placeholder', box((await ledgerOf(vault)).bals.get(2026)![2].calcCuoiKy))
  await win.screenshot({ path: 'test-results/evidence/money-balance/mismatch.png' })

  await row(win, 3).getByRole('button', { name: 'Dùng số tính' }).click()
  await expect(row(win, 3).locator('.money-issue')).toHaveCount(0)
  await expect(win.locator('.money-issues')).toHaveCount(0)
  expect(rowsOf(await read(2026))[2].dauKy).toBeUndefined()
})

test('Thêm quỹ makes a fund; its lines add up; Gộp quỹ moves the remainder into Quỹ Tự trị in that month', async () => {
  const win = await openMoney()
  const funds = win.getByRole('group', { name: 'Quỹ' })
  await expect(funds.getByRole('button', { name: 'Quỹ Tự trị' })).toHaveAttribute('aria-pressed', 'true')
  await expect(funds.getByRole('button', { name: 'Lễ Cảm Tạ 2026' })).toBeVisible()
  await expect(funds.getByRole('button', { name: /Giáng Sinh 2025/ })).toHaveCount(0) // merged funds hide until Quỹ đã gộp

  await funds.getByRole('button', { name: 'Thêm quỹ' }).click()
  await win.getByRole('textbox', { name: 'Tên quỹ mới' }).fill('lễ cảm tạ 2026')
  await win.getByRole('button', { name: 'Tạo quỹ' }).click()
  await expect(funds.getByRole('alert')).toHaveText('Đã có một quỹ tên này. Hãy đặt tên khác, ví dụ thêm năm. Không có gì bị ghi đè.')
  await win.getByRole('textbox', { name: 'Tên quỹ mới' }).fill('Giáng Sinh 2026')
  await win.getByRole('button', { name: 'Tạo quỹ' }).click()
  await expect(funds.getByRole('button', { name: 'Giáng Sinh 2026' })).toHaveAttribute('aria-pressed', 'true')
  const fundFile = join(vault, 'Tài chính', 'Quỹ', 'Giáng Sinh 2026.md')
  expect(parseNote(await readFile(fundFile, 'utf8')).data).toMatchObject({ ten: 'Giáng Sinh 2026', mo: '2026-11-15', khoan: [] })

  const add = win.locator('form.money-add')
  for (const [ngay, k, v, note] of [['2026-11-16', 'Thu', '3.000.000', 'Dâng hiến'], ['2026-11-20', 'Chi', '1000000', 'Quà']]) {
    await add.getByLabel('Ngày').fill(ngay)
    await add.getByLabel(k, { exact: true }).fill(v)
    await add.getByLabel('Ghi chú').fill(note)
    await add.getByRole('button', { name: 'Thêm khoản' }).click()
    await expect(add.getByLabel(k, { exact: true })).toHaveValue('')
  }
  await expect(win.locator('[data-sum="fund-left"]')).toHaveText('2.000.000 đ')
  await expect(win.locator('.money-fund-table tbody tr[data-entry]')).toHaveCount(2)

  await win.getByRole('button', { name: 'Gộp quỹ' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask.getByRole('combobox', { name: 'Gộp vào' }).locator('option')).toHaveText(['Quỹ Tự trị', 'Lễ Cảm Tạ 2026'])
  await ask.getByLabel('Ngày').fill('2026-11-25')
  await ask.getByRole('button', { name: 'Gộp quỹ' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.money-closed')).toHaveText('Đã gộp vào Quỹ Tự trị ngày 2026-11-25.')
  await expect(win.locator('form.money-add')).toHaveCount(0)
  expect(parseNote(await readFile(fundFile, 'utf8')).data).toMatchObject({ dong: '2026-11-25', chuyen_vao: 'tu-tri' })
  await win.screenshot({ path: 'test-results/evidence/money-balance/fund-merged.png' })

  await funds.getByRole('button', { name: 'Quỹ Tự trị' }).click()
  await expect(row(win, 11).locator('[data-col="gop"]')).toHaveText('2.000.000 đ')
  await expect(row(win, 11).locator('.money-merge')).toHaveText('Gộp từ quỹ Giáng Sinh 2026: +2.000.000 đ (ngày 2026-11-25)')
  const b = (await ledgerOf(vault)).bals.get(2026)![10]
  expect(b.gop).toBe(2_000_000)
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 11', exact: true })).toHaveAttribute('placeholder', box(b.calcCuoiKy))
  expect((await logs()).match(/Gộp quỹ Giáng Sinh 2026 vào Quỹ Tự trị/g)).toHaveLength(1)
})

// T-228: one rule for the years the chain walks (PLAN Open questions 7 and 9), a hand-typed balance kept, Còn lại back.
const report = (win: Page, key: 'dau' | 'cuoi' | 'con') => win.locator(`.page[data-page="money-report"] dd[data-sum="${key}"]`)
async function show2028(win: Page) {
  await win.getByRole('combobox', { name: 'Năm' }).selectOption('2028')
  await expect(win.getByRole('textbox', { name: 'Thu tháng 1', exact: true })).toHaveValue('5')
}

test('a merge dated in a year with no year file counts in the chain on the page and the report; no file is made for that year', async () => {
  const dec26 = (await ledgerOf(vault)).bals.get(2026)![11].cuoiKy
  await writeFile(join(vault, 'Tài chính', 'Quỹ', 'Xây Dựng.md'), MERGE_2027)
  await writeFile(file(2028), YEAR_2028)
  const win = await openMoney('2028-01-15')
  await show2028(win)
  await expect(sum(win, 'dau')).toHaveText(formatDong(dec26 + 900))
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 1', exact: true })).toHaveAttribute('placeholder', box(dec26 + 900))
  await expect(row(win, 1).locator('.money-issue')).toHaveCount(0)
  await win.screenshot({ path: 'test-results/evidence/T-228/merge-year-without-file-page.png' })
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  await expect(report(win, 'dau')).toHaveText(formatDong(dec26 + 900))
  await expect(report(win, 'cuoi')).toHaveText(formatDong(dec26 + 900 + 5))
  await expect(readFile(file(2027), 'utf8')).rejects.toThrow()
})

test('a broken year file is left out of the chain on the page and the report alike: the next tháng 1 starts at 0 with the sentence', async () => {
  await writeFile(file(2027), BROKEN_2027)
  await writeFile(file(2028), YEAR_2028)
  const win = await openMoney('2028-01-15')
  await show2028(win)
  await expect(sum(win, 'dau')).toHaveText('0 đ')
  await expect(row(win, 1).locator('.money-issue')).toHaveText('Chưa có tiền đầu kỳ tháng 1/2028 (không có số liệu năm 2027) nên đang tính từ 0 đ. Hãy gõ số đầu kỳ.')
  await win.screenshot({ path: 'test-results/evidence/T-228/broken-year-page.png' })
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  await expect(report(win, 'dau')).toHaveText('0 đ')
  await expect(report(win, 'cuoi')).toHaveText('5 đ')
})

test('a hand-typed đầu kỳ / cuối kỳ the app cannot read shows as written with a warning, and saving that month for another reason never drops it', async () => {
  const n = parseNote(await read(2026)), data = structuredClone(n.data), t = data.thang as Record<string, Record<string, unknown>>
  const k = Object.keys(t).find(x => Number(x) === 3)!
  t[k] = { ...t[k], dau_ky: '1,200,000', cuoi_ky: 5000.5 }
  await writeFile(file(2026), serializeNote(n, data, n.body))
  expect(await read(2026)).toContain('dau_ky: 1,200,000')
  const before = await read(2026)
  const win = await openMoney()
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true })).toHaveValue('1,200,000')
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true })).toHaveValue('5000.5')
  await expect(row(win, 3).locator('.money-warn')).toContainText('1,200,000, 5000.5')
  await win.getByRole('textbox', { name: 'Ghi chú tháng 3', exact: true }).fill('Chỉ sửa ghi chú')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  await win.screenshot({ path: 'test-results/evidence/T-228/typed-balance-kept.png' })
  expect(await read(2026)).toBe(before)
  // Fixing the number then saves it.
  await win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true }).fill('1.200.000')
  await win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true }).fill('5000')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  expect(rowsOf(await read(2026))[2]).toMatchObject({ dauKy: 1_200_000, cuoiKy: 5000, note: 'Chỉ sửa ghi chú' })
})

// T-239 (T-238 finding 1, PLAN Open question 12a): Dùng số tính clears only a balance that reads.
test('Dùng số tính never deletes a hand-typed balance the app cannot read: it clears only the readable one and saves nothing until that number is fixed', async () => {
  const calc = (await ledgerOf(vault)).bals.get(2026)![2].calcDauKy!
  const n = parseNote(await read(2026)), data = structuredClone(n.data), t = data.thang as Record<string, Record<string, unknown>>
  const k = Object.keys(t).find(x => Number(x) === 3)!
  t[k] = { ...t[k], dau_ky: calc + 200_000, cuoi_ky: '1,200,000' }
  await writeFile(file(2026), serializeNote(n, data, n.body))
  const before = await read(2026)
  const win = await openMoney()
  await expect(row(win, 3).locator('.money-issue')).toContainText('Đầu kỳ tháng 3 là')
  await row(win, 3).getByRole('button', { name: 'Dùng số tính' }).click()
  await expect(row(win, 3).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true })).toHaveValue('')
  await expect(win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true })).toHaveValue('1,200,000')
  expect(await read(2026)).toBe(before)
  // Once the pastor types the cuối kỳ as a whole number, Lưu saves it with the typed đầu kỳ gone.
  await win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true }).fill('1200000')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  const saved = rowsOf(await read(2026))[2]
  expect(saved.dauKy).toBeUndefined()
  expect(saved.cuoiKy).toBe(1_200_000)
})

// T-243 (T-242 finding 1): a value the file reader refused can still look like a number to parseDong (`812.347` is a
// decimal for YAML, 812347 for the box). Such a box is never emptied by Dùng số tính and never saved as a number.
test('a hand-typed đầu kỳ 812.347 the page cannot read survives Dùng số tính and a plain Lưu; only a number typed in the box saves', async () => {
  const calc = (await ledgerOf(vault)).bals.get(2026)![2].calcCuoiKy
  const n = parseNote(await read(2026)), data = structuredClone(n.data), t = data.thang as Record<string, Record<string, unknown>>
  const k = Object.keys(t).find(x => Number(x) === 3)!
  t[k] = { ...t[k], dau_ky: 812.347, cuoi_ky: calc + 200_000 }
  await writeFile(file(2026), serializeNote(n, data, n.body))
  const before = await read(2026)
  expect(before).toMatch(/dau_ky: 812\.347/)
  const win = await openMoney()
  const dau = win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true }), cuoi = win.getByRole('textbox', { name: 'Cuối kỳ tháng 3', exact: true })
  await expect(dau).toHaveValue('812.347')
  await expect(row(win, 3).locator('.money-warn')).toContainText('812.347 trong tệp không phải số đồng nguyên')
  await expect(row(win, 3).locator('.money-issue')).toContainText('Cuối kỳ tháng 3 gõ')
  await row(win, 3).getByRole('button', { name: 'Dùng số tính' }).click()
  await expect(row(win, 3).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  await expect(dau).toHaveValue('812.347')
  await expect(cuoi).toHaveValue('')
  expect(await read(2026)).toBe(before)
  // A plain Lưu of that month is refused too, so the file's 812.347 is never rewritten as 812347 behind the pastor's back.
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('alert')).toHaveText('Hãy nhập số tiền bằng đồng, ví dụ 52400000')
  expect(await read(2026)).toBe(before)
  // A number the pastor types in the box himself reads and saves.
  await dau.fill('812.347.000')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  const saved = rowsOf(await read(2026))[2]
  expect(saved.dauKy).toBe(812_347_000)
  expect(saved.cuoiKy).toBeUndefined()
})

// T-229: PLAN Open questions 4, 8, 11 and the T-234 risk (the pastor's yes of 2026-12-06). Hand-made fund files, fake data only.
const fundFile = (ten: string, khoan: string, dong: string, vao: string) =>
  `---\nten: ${ten}\nmo: "2026-03-01"\nkhoan:\n  - ngay: "2026-03-02"\n    thu: ${khoan}\ndong: "${dong}"\nchuyen_vao: ${vao}\n---\n`
const quyDir = () => join(vault, 'Tài chính', 'Quỹ')
async function openFund(win: Page, ten: string) {
  const funds = win.getByRole('group', { name: 'Quỹ' })
  if (await funds.getByRole('button', { name: /^Quỹ đã gộp/ }).getAttribute('aria-pressed') !== 'true') await funds.getByRole('button', { name: /^Quỹ đã gộp/ }).click()
  await funds.getByRole('button', { name: `${ten} (đã gộp)` }).click()
  return win.locator(`section.money-fund[aria-label="Quỹ ${ten}"]`)
}

test('two funds merged into each other by hand count their money once, each says to fix chuyen_vao, and nothing is written', async () => {
  await writeFile(join(quyDir(), 'Vòng A.md'), fundFile('Vòng A', '100', '2026-04-01', 'Vòng B'))
  await writeFile(join(quyDir(), 'Vòng B.md'), fundFile('Vòng B', '10', '2026-04-02', 'Vòng A'))
  const before = await read(2026)
  const win = await openMoney()
  for (const [ten, so] of [['Vòng A', '100 đ'], ['Vòng B', '10 đ']]) {
    const f = await openFund(win, ten)
    await expect(f.locator('[data-sum="fund-left"]')).toHaveText(so)
    await expect(f.locator('[data-problem="FUND_LOOP"]')).toHaveText(/Hãy sửa dòng chuyen_vao của quỹ này trong Obsidian\.$/)
  }
  await win.screenshot({ path: 'test-results/evidence/T-229/fund-loop.png' })
  await win.getByRole('group', { name: 'Quỹ' }).getByRole('button', { name: 'Quỹ Tự trị' }).click()
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  const rows = win.locator('.report-funds tbody tr')
  await expect(rows.filter({ has: win.getByRole('rowheader', { name: 'Vòng A', exact: true }) }).locator('td').nth(2)).toHaveText('100 đ')
  await expect(rows.filter({ has: win.getByRole('rowheader', { name: 'Vòng B', exact: true }) }).locator('td').nth(2)).toHaveText('10 đ')
  expect(await read(2026)).toBe(before)
  expect(await readFile(join(quyDir(), 'Vòng A.md'), 'utf8')).toBe(fundFile('Vòng A', '100', '2026-04-01', 'Vòng B'))
})

test('chuyen_vao typed as Quỹ Tự trị joins the main fund; an unknown name or an unreadable merge day shows a plain warning on that fund', async () => {
  await writeFile(join(quyDir(), 'Tay Một.md'), fundFile('Tay Một', '700', '2026-04-10', 'Quỹ Tự trị'))
  await writeFile(join(quyDir(), 'Tay Hai.md'), fundFile('Tay Hai', '900', '2026-04-10', 'Không Có Quỹ Này'))
  await writeFile(join(quyDir(), 'Tay Ba.md'), fundFile('Tay Ba', '300', '10-04-2026', 'tu-tri'))
  const win = await openMoney()
  await expect(row(win, 4).locator('[data-col="gop"]')).toHaveText('700 đ')
  await expect(row(win, 4).locator('.money-merge')).toHaveText('Gộp từ quỹ Tay Một: +700 đ (ngày 2026-04-10)')
  const one = await openFund(win, 'Tay Một')
  await expect(one.locator('.money-closed')).toHaveText('Đã gộp vào Quỹ Tự trị ngày 2026-04-10.')
  await expect(one.locator('[data-problem]')).toHaveCount(0)
  await expect((await openFund(win, 'Tay Hai')).locator('[data-problem="FUND_LOST"]')).toContainText('chưa được tính vào quỹ nào')
  await expect((await openFund(win, 'Tay Ba')).locator('[data-problem="FUND_MERGE_DAY"]')).toContainText('chưa được tính vào Quỹ Tự trị')
  await win.screenshot({ path: 'test-results/evidence/T-229/fund-bad-merge-day.png' })
})

test('Gộp quỹ refuses a day before the fund\'s last line with a plain sentence and writes nothing; a blank or bad fund name names Tạo quỹ', async () => {
  const lct = join(quyDir(), 'Lễ Cảm Tạ 2026.md'), before = await readFile(lct, 'utf8')
  const win = await openMoney()
  const funds = win.getByRole('group', { name: 'Quỹ' })
  await funds.getByRole('button', { name: 'Lễ Cảm Tạ 2026' }).click()
  await win.getByRole('button', { name: 'Gộp quỹ' }).click()
  const ask = win.getByRole('alertdialog')
  await ask.getByLabel('Ngày').fill('2026-11-01') // the last line is 2026-11-02
  await ask.getByRole('button', { name: 'Gộp quỹ' }).click()
  await expect(ask.getByRole('alert')).toHaveText('Ngày gộp sớm hơn ngày mở quỹ hoặc ngày của một khoản trong quỹ. Hãy chọn ngày từ khoản cuối cùng trở đi. Chưa có gì được ghi.')
  await win.screenshot({ path: 'test-results/evidence/T-229/merge-too-early.png' })
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  expect(await readFile(lct, 'utf8')).toBe(before)
  expect(await logs()).not.toMatch(/Gộp quỹ Lễ Cảm Tạ/)

  await funds.getByRole('button', { name: 'Thêm quỹ' }).click()
  await win.getByRole('button', { name: 'Tạo quỹ' }).click()
  await expect(funds.getByRole('alert')).toHaveText('Hãy gõ tên quỹ rồi bấm Tạo quỹ.')
  await win.getByRole('textbox', { name: 'Tên quỹ mới' }).fill('Quỹ: mới')
  await win.getByRole('button', { name: 'Tạo quỹ' }).click()
  await expect(funds.getByRole('alert')).toHaveText(/Hãy sửa rồi bấm Tạo quỹ lại\.$/)
})

// T-246 (T-245 finding 1): every hand-typed money value in a file follows one rule: thousands dots read as typed. A typed
// đầu kỳ 120.000 counts as 120.000 đ with no notice, and a fund line thu 500.000 merges as 500.000 đ.
test('a hand-typed đầu kỳ 120.000 and a fund line thu 500.000 count as typed, not 1000 times smaller', async () => {
  const n = parseNote(await read(2026)), data = structuredClone(n.data), t = data.thang as Record<string, Record<string, unknown>>
  const k = Object.keys(t).find(x => Number(x) === 3)!
  t[k] = { ...t[k], dau_ky: 777777 }
  await writeFile(file(2026), serializeNote(n, data, n.body).replace('dau_ky: 777777', 'dau_ky: 120.000'))
  await writeFile(join(vault, 'Tài chính', 'Quỹ', 'Tay Chấm.md'), fundFile('Tay Chấm', '500.000', '2026-04-10', 'tu-tri'))
  const before = await read(2026)
  const win = await openMoney()
  await expect(win.getByRole('textbox', { name: 'Đầu kỳ tháng 3', exact: true })).toHaveValue('120.000')
  await expect(row(win, 3).locator('.money-warn')).toHaveCount(0)
  await expect(row(win, 3).locator('.money-issue')).toContainText('120.000 đ')
  await expect(row(win, 4).locator('[data-col="gop"]')).toHaveText('500.000 đ')
  // Saving the month for another reason keeps the written 120.000 line as it is.
  await win.getByRole('textbox', { name: 'Ghi chú tháng 3', exact: true }).fill('Ghi chú mới')
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  const after = await read(2026)
  expect(after).toContain('dau_ky: 120.000')
  expect(rowsOf(after)[2]).toMatchObject({ dauKy: 120_000, note: 'Ghi chú mới' })
  expect(before).not.toBe(after)
})

// T-246 (T-245 finding 2): a draft keeps only the boxes the pastor typed. A refused Thu he never typed follows the file, so an
// Obsidian fix of it is never written over with a number nobody typed.
test('a note typed in a row with a refused Thu, then Thu fixed in Obsidian, then Lưu twice: the Obsidian fix stays', async () => {
  const n = parseNote(await read(2026)), data = structuredClone(n.data), t = data.thang as Record<string, Record<string, unknown>>
  const k = Object.keys(t).find(x => Number(x) === 3)!
  t[k] = { ...t[k], thu: 888888 }
  await writeFile(file(2026), serializeNote(n, data, n.body).replace('thu: 888888', 'thu: 812.347'))
  const win = await openMoney()
  const thu = win.getByRole('textbox', { name: 'Thu tháng 3', exact: true })
  await expect(thu).toHaveValue('812.347')
  await win.getByRole('textbox', { name: 'Ghi chú tháng 3', exact: true }).fill('Ghi chú mới')
  const outside = (await read(2026)).replace('thu: 812.347', 'thu: 900000')
  await writeFile(file(2026), outside)
  await expect(thu).toHaveValue('900.000') // the untouched box follows the file
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng')
  expect(await read(2026)).toBe(outside)
  await row(win, 3).getByRole('button', { name: 'Lưu tháng 3', exact: true }).click()
  await expect(row(win, 3).getByRole('status')).toHaveText('Đã lưu.')
  const after = await read(2026)
  expect(after).not.toMatch(/thu: 812347\b/)
  expect(rowsOf(after)[2]).toMatchObject({ thu: 900_000, note: 'Ghi chú mới' })
})
