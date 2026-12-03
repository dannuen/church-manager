// Ban Chấp sự page, tile and history (plan 5 Task 3, T-145; GOAL checks 5, 6 view and tile, 7). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13). Months are built from the real today (PLAN decision 19).
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

const pad = (n: number) => String(n).padStart(2, '0')
const now = new Date()
const addMonths = (k: number) => { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
const M = addMonths(0)
const plus2y = (m: string) => `${Number(m.slice(0, 4)) + 2}${m.slice(4)}`
const termFile = (ten: string, tu: string, den: string, members: [string, string][]) =>
  `---\nten: ${ten}\ntu: "${tu}"\nden: "${den}"\nthanh_vien:\n${members.map(([p, v]) => `  - nguoi: "[[${p}]]"\n    vi_tri: ${v}\n`).join('')}---\n`
const w = (name: string, text: string) => writeFile(join(vault, 'Ban Chấp sự', `${name}.md`), text)
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  // No fake people, so no fake terms: only the terms below.
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

// Hand-named terms, so a term made by Nhiệm kỳ mới never takes their names. The current one ends next month and has no Thủ quỹ.
async function twoTerms() {
  await w('Nhiệm kỳ trước', termFile('Nhiệm kỳ trước', addMonths(-48), addMonths(-23), [['Cũ Một', 'Thư ký'], ['Chung Hai', 'Thủ quỹ'], ['Cũ Ba', 'Ủy viên']]))
  await w('Nhiệm kỳ này', termFile('Nhiệm kỳ này', addMonths(-23), addMonths(1), [['Mới Năm', 'Ủy viên'], ['Chung Hai', 'Thư ký'], ['Mới Bốn', 'Ủy viên']]))
}

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' })

test('tile and page show the current term by position, the reminder and a missing Thủ quỹ; Các đời Chấp sự lists everyone once', async () => {
  await twoTerms()
  await w('Nhiệm kỳ hỏng', '---\nten: "Nhiệm kỳ hỏng\ntu: 2020-01\n---\n')
  const win = await launch()

  const tile = win.locator('.tile[data-module="bcs"]')
  await expect(tile.locator('.bcs-term')).toHaveText('Nhiệm kỳ này')
  await expect(tile.locator('.bcs-soon')).toHaveText('Nhiệm kỳ sắp hết')
  await expect(tile).toContainText('Thư ký: Chung Hai')
  await expect(tile).toContainText('Chưa có Thủ quỹ')
  await expect(tile.locator('.bcs-count')).toHaveText('2 Ủy viên')

  await tile.getByRole('button', { name: 'Xem tất cả' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ này')
  await expect(rail(win).getByRole('button', { name: 'Ban Chấp sự' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.bcs-months')).toHaveText(`Từ ${addMonths(-23)} đến ${addMonths(1)}`)
  await expect(page.locator('.bcs-soon')).toHaveText(`Nhiệm kỳ sắp hết (đến ${addMonths(1)})`)
  await expect(page.locator('.bcs-missing')).toHaveText(['Chưa có Thủ quỹ'])
  await expect(page.locator('.bcs-overlap')).toHaveCount(0)
  await expect(page.locator('.bcs-members tbody tr')).toHaveText([/Chung Hai\s*Thư ký/, /Mới Bốn\s*Ủy viên/, /Mới Năm\s*Ủy viên/])
  // Every term, newest first; the broken one says so and opens read only.
  await expect(page.locator('.bcs-terms li')).toHaveText([/Nhiệm kỳ này.*đang chạy/, /Nhiệm kỳ trước/, /Nhiệm kỳ hỏng.*Ghi chú có lỗi/])
  await page.locator('.bcs-terms').getByRole('button', { name: 'Nhiệm kỳ trước' }).click()
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ trước')
  await expect(page.locator('.bcs-soon')).toHaveCount(0)
  await expect(page.locator('.bcs-missing')).toHaveCount(0)
  await page.locator('.bcs-terms').getByRole('button', { name: 'Nhiệm kỳ hỏng' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.')

  await page.getByRole('button', { name: 'Các đời Chấp sự' }).click()
  const hist = win.locator('.page[data-page="bcs-history"]')
  await expect(win.getByRole('heading', { name: 'Các đời Chấp sự', exact: true })).toBeVisible()
  await expect(rail(win).getByRole('button', { name: 'Ban Chấp sự' })).toHaveAttribute('aria-current', 'page')
  await expect(hist.locator('tbody tr')).toHaveText([
    /Chung Hai\s*Nhiệm kỳ này, Nhiệm kỳ trước/, /Mới Bốn\s*Nhiệm kỳ này$/, /Mới Năm\s*Nhiệm kỳ này$/, /Cũ Ba\s*Nhiệm kỳ trước$/, /Cũ Một\s*Nhiệm kỳ trước$/])
})

test('Nhiệm kỳ mới makes the next term with the same members; the page switches to a term once it has started; two running terms warn', async () => {
  await twoTerms()
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ này')

  const from = addMonths(1), to = plus2y(from), name = `Nhiệm kỳ ${from.slice(0, 4)}-${to.slice(0, 4)}`
  await page.getByRole('button', { name: 'Nhiệm kỳ mới' }).click()
  const form = page.getByRole('form', { name: 'Nhiệm kỳ mới' })
  await expect(form.getByLabel('Từ tháng')).toBeFocused()
  await expect(form.getByLabel('Từ tháng')).toHaveValue(from)
  await expect(form.getByLabel('Đến tháng')).toHaveValue(to)
  await expect(form.getByLabel('Chép Chấp sự từ Nhiệm kỳ này')).toBeChecked()
  // A bad month and an end before the start save nothing.
  await form.getByLabel('Đến tháng').fill('2030-13')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText('Tháng chưa đúng. Hãy gõ năm và tháng, ví dụ 2025-01.')
  await form.getByLabel('Đến tháng').fill(from)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(`Tháng kết thúc phải sau tháng bắt đầu (${from}). Hãy gõ một tháng sau ${from}.`)
  expect(await readdir(join(vault, 'Ban Chấp sự'))).toHaveLength(2)

  await form.getByLabel('Đến tháng').fill(to)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.bcs-title')).toHaveText(name)
  await expect(page.locator('.bcs-title')).toBeFocused()
  const made = parseNote(await readFile(join(vault, 'Ban Chấp sự', `${name}.md`), 'utf8'))
  expect(Object.keys(made.data)).toEqual(['ten', 'tu', 'den', 'thanh_vien'])
  expect(made.data).toEqual({ ten: name, tu: from, den: to, thanh_vien: [
    { nguoi: '[[Mới Năm]]', vi_tri: 'Ủy viên' }, { nguoi: '[[Chung Hai]]', vi_tri: 'Thư ký' }, { nguoi: '[[Mới Bốn]]', vi_tri: 'Ủy viên' }] })
  expect((await logText()).match(/Lập nhiệm kỳ: \[\[.*\]\]/g)).toEqual([`Lập nhiệm kỳ: [[${name}]]`])

  // The same name again: refused, nothing overwritten; Escape closes and the focus goes back to Nhiệm kỳ mới.
  await page.getByRole('button', { name: 'Nhiệm kỳ mới' }).click()
  await form.getByLabel('Từ tháng').fill(from); await form.getByLabel('Đến tháng').fill(to)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toContainText('Đã có một nhiệm kỳ (hoặc một ghi chú khác) cùng tên.')
  await form.getByLabel('Từ tháng').press('Escape')
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Nhiệm kỳ mới' })).toBeFocused()

  // The new term has not started: the page with no term chosen still shows the current one.
  await rail(win).getByRole('button', { name: 'Trang chủ' }).click()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ này')
  await expect(win.locator('.page[data-page="bcs"] .bcs-overlap')).toHaveCount(0)

  // A term that started last month (written in Obsidian) is now the current one; both run, so the page warns.
  await w('Nhiệm kỳ thử', termFile('Nhiệm kỳ thử', addMonths(-1), plus2y(addMonths(-1)), [['Mới Bốn', 'Thư ký'], ['Mới Năm', 'Thủ quỹ']]))
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ thử')
  await expect(page.locator('.bcs-overlap')).toHaveText('Có nhiệm kỳ khác trùng ngày với nhiệm kỳ này. Ứng dụng lấy nhiệm kỳ bắt đầu sau cùng. Hãy bấm Sửa ngày để sửa.')
  await expect(page.locator('.bcs-missing')).toHaveCount(0)
})

test('an empty church: no term yet; Nhiệm kỳ mới from this month makes a term that lacks Thư ký and Thủ quỹ', async () => {
  const win = await launch()
  await expect(win.locator('.tile[data-module="bcs"] .bcs-none')).toHaveText('Chưa có nhiệm kỳ')
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await expect(page.locator('.bcs-empty')).toHaveText('Chưa có nhiệm kỳ nào.')
  await page.getByRole('button', { name: 'Nhiệm kỳ mới' }).click()
  const form = page.getByRole('form', { name: 'Nhiệm kỳ mới' })
  await expect(form.getByLabel('Từ tháng')).toHaveValue(M)
  await expect(form.getByLabel('Đến tháng')).toHaveValue(plus2y(M))
  await expect(form.getByRole('checkbox')).toHaveCount(0)
  await form.getByRole('button', { name: 'Lưu' }).click()
  const name = `Nhiệm kỳ ${M.slice(0, 4)}-${Number(M.slice(0, 4)) + 2}`
  await expect(page.locator('.bcs-title')).toHaveText(name)
  await expect(page.locator('.bcs-missing')).toHaveText(['Chưa có Thư ký', 'Chưa có Thủ quỹ'])
  await rail(win).getByRole('button', { name: 'Trang chủ' }).click()
  await expect(win.locator('.tile[data-module="bcs"] .bcs-term')).toHaveText(name)
  await expect(win.locator('.tile[data-module="bcs"]')).toContainText('Chưa có Thư ký')
})

// T-154 findings, fixed in T-156: a hand-edited duplicate must not stop the tile or Các đời Chấp sự (Svelte each_key_duplicate).
async function launchWatched(): Promise<{ win: Page; errs: string[] }> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const errs: string[] = []
  win.on('pageerror', e => errs.push(String(e))); win.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await expect(win.locator('.grid')).toBeVisible()
  return { win, errs }
}

test('the same person written twice as Thư ký: the tile still shows the term', async () => {
  await w('Nhiệm kỳ đôi', termFile('Nhiệm kỳ đôi', addMonths(-5), addMonths(10), [['An Một', 'Thư ký'], ['An Một', 'Thư ký'], ['Ba Hai', 'Thủ quỹ']]))
  const { win, errs } = await launchWatched()
  const tile = win.locator('.tile[data-module="bcs"]')
  await expect(tile.locator('.bcs-term')).toHaveText('Nhiệm kỳ đôi')
  await expect(tile).toContainText('Thủ quỹ: Ba Hai')
  expect(errs).toEqual([])
})

test('a copy of a term in a sub-folder (same name): Các đời Chấp sự still opens', async () => {
  const raw = termFile('Nhiệm kỳ đôi', addMonths(-5), addMonths(10), [['An Một', 'Thư ký'], ['Ba Hai', 'Thủ quỹ']])
  await w('Nhiệm kỳ đôi', raw)
  await mkdir(join(vault, 'Ban Chấp sự', 'cũ'))
  await writeFile(join(vault, 'Ban Chấp sự', 'cũ', 'Nhiệm kỳ đôi.md'), raw)
  const { win, errs } = await launchWatched()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  await win.getByRole('button', { name: 'Các đời Chấp sự' }).click()
  await expect(win.locator('.bcs-history tbody tr')).toHaveCount(2)
  expect(errs).toEqual([])
})
