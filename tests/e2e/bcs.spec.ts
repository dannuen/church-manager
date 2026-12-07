// Ban Chấp sự page, tile and history (plan 5 Task 3, T-145; GOAL checks 5, 6 view and tile, 7). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13). Months are built from the real today (docs/plans/plan-5.md decision 19).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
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
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first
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
  await expect(win.locator('.tile[data-module="bcs"] .bcs-none')).toHaveText('Chưa có nhiệm kỳ nào.')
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

// ---- Term editing (plan 5 Task 3b, T-146; docs/plans/plan-5.md decisions 13, 14, 18; GOAL checks 6 and 9) ----
const person = (name: string) => writeFile(join(vault, 'Người', `${name}.md`), `---\nho_ten: ${name}\nngay_sinh: "1970"\n---\n`)
const termRaw = (name: string) => readFile(join(vault, 'Ban Chấp sự', `${name}.md`), 'utf8')
const logCount = async (s: string) => (await logText()).split('\n').filter(l => l.includes(s)).length
const openTerm = async (win: Page, name: string) => {
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('.bcs-title')).toHaveText(name)
  return page
}
const row = (page: ReturnType<Page['locator']>, name: string) => page.locator('.bcs-members tbody tr').filter({ hasText: name })

test('first term, add a Thư ký, Đổi vị trí, Bỏ asks first (Huỷ and Escape change nothing), each change one log line', async () => {
  for (const n of ['Lê Văn Một', 'Lê Thị Hai', 'Lê Văn Ba']) await person(n)
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await page.getByRole('button', { name: 'Nhiệm kỳ mới' }).click()
  await page.getByRole('form', { name: 'Nhiệm kỳ mới' }).getByRole('button', { name: 'Lưu' }).click()
  const name = `Nhiệm kỳ ${M.slice(0, 4)}-${Number(M.slice(0, 4)) + 2}`
  await expect(page.locator('.bcs-missing')).toHaveText(['Chưa có Thư ký', 'Chưa có Thủ quỹ'])

  // Thêm Chấp sự as Thư ký: the line goes; Escape closes the form and focus returns to Thêm Chấp sự.
  const add = async (who: string, pos: string) => {
    await page.getByRole('button', { name: 'Thêm Chấp sự' }).click()
    const f = page.getByRole('form', { name: 'Thêm Chấp sự' })
    await f.getByLabel('Người').fill(who)
    await f.getByLabel('Vị trí').selectOption(pos)
    await f.getByRole('button', { name: 'Lưu' }).click()
    await expect(f).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Thêm Chấp sự' })).toBeFocused()
  }
  await add('Lê Văn Một', 'Thư ký')
  await expect(page.locator('.bcs-missing')).toHaveText(['Chưa có Thủ quỹ'])
  await add('Lê Thị Hai', 'Ủy viên')
  expect(await logCount(`Thêm Chấp sự [[Lê Văn Một]] vào [[${name}]]: Thư ký`)).toBe(1)
  // Someone already in the term, and someone who is not a person note: refused in the form, nothing saved.
  await page.getByRole('button', { name: 'Thêm Chấp sự' }).click()
  const f = page.getByRole('form', { name: 'Thêm Chấp sự' })
  await f.getByLabel('Người').fill('Lê Văn Một')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText('Lê Văn Một đã có trong nhiệm kỳ này.')
  await f.getByLabel('Người').fill('Không Có Ai')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText('Hãy chọn một người có trong danh sách Người.')
  await f.getByLabel('Người').press('Escape')
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first
  await expect(f).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Thêm Chấp sự' })).toBeFocused()

  // Đổi vị trí to the held Thư ký: the old holder becomes Ủy viên, one log line names both.
  await row(page, 'Lê Thị Hai').getByRole('button', { name: 'Đổi vị trí' }).click()
  const pf = page.getByRole('form', { name: 'Đổi vị trí' })
  await pf.getByLabel('Vị trí mới').selectOption('Thư ký')
  await pf.getByRole('button', { name: 'Lưu' }).click()
  await expect(pf).toHaveCount(0)
  await expect(row(page, 'Lê Thị Hai').locator('.bcs-position')).toHaveText('Thư ký')
  await expect(row(page, 'Lê Văn Một').locator('.bcs-position')).toHaveText('Ủy viên')
  expect(await logCount(`Đổi vị trí [[Lê Thị Hai]] trong [[${name}]]: Thư ký ([[Lê Văn Một]] thành Ủy viên)`)).toBe(1)
  await expect(row(page, 'Lê Thị Hai').getByRole('button', { name: 'Đổi vị trí' })).toBeFocused()

  // Bỏ khỏi nhiệm kỳ asks first, focus on Huỷ; Huỷ and Escape write nothing.
  const before = await termRaw(name), lines = (await logText()).split('\n').length
  const ask = page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' })
  await row(page, 'Lê Văn Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await expect(ask).toContainText(`Bỏ Lê Văn Một khỏi ${name}? Các nhiệm kỳ khác vẫn giữ người này.`)
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0)
  await expect(row(page, 'Lê Văn Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' })).toBeFocused()
  await row(page, 'Lê Văn Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  expect(await termRaw(name)).toBe(before)
  expect((await logText()).split('\n').length).toBe(lines)
  await row(page, 'Lê Văn Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await ask.getByRole('button', { name: 'Bỏ' }).click()
  await expect(row(page, 'Lê Văn Một')).toHaveCount(0)
  expect(await logCount(`Bỏ [[Lê Văn Một]] khỏi [[${name}]]`)).toBe(1)
  expect(parseNote(await termRaw(name)).data.thanh_vien).toEqual([{ nguoi: '[[Lê Thị Hai]]', vi_tri: 'Thư ký' }])
  await expect(page.getByRole('button', { name: 'Thêm Chấp sự' })).toBeFocused()
})

test('Sửa ngày: a month change keeps the name; a year change renames the file and its links; bad months refused', async () => {
  const old = `Nhiệm kỳ ${Number(M.slice(0, 4)) - 1}-${Number(M.slice(0, 4)) + 1}`
  const tu = `${Number(M.slice(0, 4)) - 1}-01`, den = `${Number(M.slice(0, 4)) + 1}-01`
  await w(old, termFile(old, tu, den, [['Lê Văn Một', 'Thư ký']]))
  await writeFile(join(vault, 'Người', 'Lê Văn Một.md'), `---\nho_ten: Lê Văn Một\nghi: "[[${old}]]"\n---\n`)
  const win = await launch()
  const page = await openTerm(win, old)
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  const f = page.getByRole('form', { name: 'Sửa ngày' })
  await expect(f.getByLabel('Từ tháng')).toHaveValue(tu)
  await f.getByLabel('Đến tháng').fill(tu)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText(`Tháng kết thúc phải sau tháng bắt đầu (${tu}). Hãy gõ một tháng sau ${tu}.`)
  await f.getByLabel('Đến tháng').fill('2027-13')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText('Tháng chưa đúng. Hãy gõ năm và tháng, ví dụ 2025-01.')
  // Month only: same file.
  const tu2 = tu.replace('-01', '-03')
  await f.getByLabel('Từ tháng').fill(tu2); await f.getByLabel('Đến tháng').fill(den)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sửa ngày' })).toBeFocused()
  expect(parseNote(await termRaw(old)).data).toMatchObject({ ten: old, tu: tu2, den })
  expect(await logCount(`Sửa ngày [[${old}]]: ${tu2} → ${den}`)).toBe(1)
  // Across a year: the file and every link follow.
  const nu = `Nhiệm kỳ ${Number(M.slice(0, 4))}-${Number(M.slice(0, 4)) + 2}`
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  await f.getByLabel('Từ tháng').fill(M); await f.getByLabel('Đến tháng').fill(plus2y(M))
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.bcs-title')).toHaveText(nu)
  await expect(page.locator('.bcs-title')).toBeFocused()
  await expect(readFile(join(vault, 'Ban Chấp sự', `${old}.md`))).rejects.toThrow()
  expect(parseNote(await termRaw(nu)).data).toMatchObject({ ten: nu, tu: M, den: plus2y(M), thanh_vien: [{ nguoi: '[[Lê Văn Một]]', vi_tri: 'Thư ký' }] })
  expect(await readFile(join(vault, 'Người', 'Lê Văn Một.md'), 'utf8')).toContain(`[[${nu}]]`)
  expect(await logCount(`Sửa ngày [[${old}]]: ${M} → ${plus2y(M)}`) + await logCount(`Sửa ngày [[${nu}]]: ${M} → ${plus2y(M)}`)).toBe(1)
  // Plan 1's rename line (main also writes one `… trong [[<note>]]` line per note whose links it fixed).
  expect((await logText()).split('\n').filter(l => l.endsWith(`· Đổi tên ${old} → ${nu}`))).toHaveLength(1)
  // A year change onto a name another note has: the exists (term) sentence, nothing saved.
  await w('Nhiệm kỳ 2001-2003', termFile('Nhiệm kỳ 2001-2003', '2001-01', '2003-01', []))
  await expect(page.locator('.bcs-terms').getByRole('button', { name: 'Nhiệm kỳ 2001-2003' })).toBeVisible()
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  await f.getByLabel('Từ tháng').fill('2001-01'); await f.getByLabel('Đến tháng').fill('2003-01')
  const before = await termRaw(nu)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText('Đã có một nhiệm kỳ (hoặc một ghi chú khác) cùng tên. Hãy đổi năm, hoặc mở nhiệm kỳ đó để sửa. Không có gì bị ghi đè.')
  expect(await termRaw(nu)).toBe(before)
})

test('only ended terms: the tile and the page say the same sentence (plan 6 decision 16a)', async () => {
  await w('Nhiệm kỳ cũ', termFile('Nhiệm kỳ cũ', addMonths(-48), addMonths(-23), [['Cũ Một', 'Thư ký']]))
  const win = await launch()
  await expect(win.locator('.tile[data-module="bcs"] .bcs-none')).toHaveText('Chưa có nhiệm kỳ nào đang chạy')
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  await expect(win.locator('.page[data-page="bcs"] .bcs-none')).toHaveText('Chưa có nhiệm kỳ nào đang chạy')
})

test('Sửa ngày on a stuck rename (old file name, new ten and months): the file takes the new name, every name equals its ten (plan 6 decision 16c)', async () => {
  // The file a part-way stop leaves: named 2025-2027, but ten, tu, den already 2026-2028.
  await w('Nhiệm kỳ 2025-2027', termFile('Nhiệm kỳ 2026-2028', '2026-01', '2028-01', [['Lê Văn Một', 'Thư ký']]))
  const win = await launch()
  const page = await openTerm(win, 'Nhiệm kỳ 2025-2027')
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  const f = page.getByRole('form', { name: 'Sửa ngày' })
  await f.getByLabel('Từ tháng').fill('2027-01'); await f.getByLabel('Đến tháng').fill('2029-01')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ 2027-2029')
  expect(await readdir(join(vault, 'Ban Chấp sự'))).toEqual(['Nhiệm kỳ 2027-2029.md'])
  expect(parseNote(await termRaw('Nhiệm kỳ 2027-2029')).data).toMatchObject({ ten: 'Nhiệm kỳ 2027-2029', tu: '2027-01', den: '2029-01' })
  for (const file of await readdir(join(vault, 'Ban Chấp sự'))) expect(parseNote(await termRaw(file.slice(0, -3))).data.ten).toBe(file.slice(0, -3))
})

test('safe saves on a hand-written term: plain-link list, comments and unknown keys kept; outside edit not overwritten; broken term read only', async () => {
  for (const n of ['An Tay', 'Bình Tay', 'Chi Tay', 'Dũng Mới']) await person(n)
  const raw = `---\nten: Nhiệm kỳ tay\ntu: "${addMonths(-5)}"\nden: "${addMonths(10)}"\nthanh_vien:\n  - "[[An Tay]]"\n  - nguoi: "[[Bình Tay]]"   # ghi tay\n    vi_tri: Thư ký\n    ghi_them: giữ\n  - "[[Chi Tay]]"\nkhoa_la: { a: 1 }\n---\nGhi chú tay.\n`
  await w('Nhiệm kỳ tay', raw)
  await w('Nhiệm kỳ hỏng', '---\nten: [oops\n---\n')
  const win = await launch()
  const page = await openTerm(win, 'Nhiệm kỳ tay')
  // A plain link inside the list counts as in the term.
  await page.getByRole('button', { name: 'Thêm Chấp sự' }).click()
  const f = page.getByRole('form', { name: 'Thêm Chấp sự' })
  await f.getByLabel('Người').fill('An Tay')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText('An Tay đã có trong nhiệm kỳ này.')
  await f.getByLabel('Người').fill('Dũng Mới')
  await f.getByLabel('Vị trí').selectOption('Thủ quỹ')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f).toHaveCount(0)
  const after = await termRaw('Nhiệm kỳ tay')
  expect(after).toContain('  - "[[An Tay]]"\n  - nguoi: "[[Bình Tay]]"   # ghi tay\n    vi_tri: Thư ký\n    ghi_them: giữ\n  - "[[Chi Tay]]"\n')
  expect(after).toContain('khoa_la: { a: 1 }\n')
  expect(after).toContain('Ghi chú tay.')
  expect(parseNote(after).data.thanh_vien).toEqual(['[[An Tay]]', { nguoi: '[[Bình Tay]]', vi_tri: 'Thư ký', ghi_them: 'giữ' }, '[[Chi Tay]]', { nguoi: '[[Dũng Mới]]', vi_tri: 'Thủ quỹ' }])
  // Đổi vị trí and Bỏ keep every other line too.
  await row(page, 'Dũng Mới').getByRole('button', { name: 'Đổi vị trí' }).click()
  await page.getByRole('form', { name: 'Đổi vị trí' }).getByLabel('Vị trí mới').selectOption('Thư ký')
  await page.getByRole('form', { name: 'Đổi vị trí' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(row(page, 'Dũng Mới').locator('.bcs-position')).toHaveText('Thư ký')
  await row(page, 'Dũng Mới').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' }).getByRole('button', { name: 'Bỏ' }).click()
  await expect(row(page, 'Dũng Mới')).toHaveCount(0)
  const end = parseNote(await termRaw('Nhiệm kỳ tay')).data
  expect(end.thanh_vien).toEqual(['[[An Tay]]', { nguoi: '[[Bình Tay]]', vi_tri: 'Ủy viên', ghi_them: 'giữ' }, '[[Chi Tay]]'])
  expect(await termRaw('Nhiệm kỳ tay')).toContain('  - "[[An Tay]]"\n')
  expect(end.khoa_la).toEqual({ a: 1 })

  // Sửa ngày after an outside edit: refused with the edit sentence; the outside text kept, no log line.
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  const d = page.getByRole('form', { name: 'Sửa ngày' })
  await d.getByLabel('Đến tháng').fill(addMonths(11))
  const file = join(vault, 'Ban Chấp sự', 'Nhiệm kỳ tay.md')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Thêm ngoài Ắ.\n')
  await expect(page.locator('.bcs-body')).toContainText('Thêm ngoài Ắ.')
  await win.waitForTimeout(3000)
  await d.getByRole('button', { name: 'Lưu' }).click()
  await expect(d.getByRole('alert')).toHaveText('Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.')
  expect(parseNote(await termRaw('Nhiệm kỳ tay')).data.den).toBe(addMonths(10))
  expect(await logCount('Sửa ngày [[Nhiệm kỳ tay]]')).toBe(0)
  await d.getByRole('button', { name: 'Lưu' }).click()
  await expect(d).toHaveCount(0)
  expect(await termRaw('Nhiệm kỳ tay')).toContain('Thêm ngoài Ắ.')
  expect(parseNote(await termRaw('Nhiệm kỳ tay')).data.den).toBe(addMonths(11))

  // A broken term: no button that saves.
  await page.locator('.bcs-terms').getByRole('button', { name: 'Nhiệm kỳ hỏng' }).click()
  await expect(page.locator('.bcs-title')).toHaveText('Nhiệm kỳ hỏng')
  await expect(page.getByRole('button', { name: /Thêm Chấp sự|Sửa ngày|Đổi vị trí|Bỏ khỏi nhiệm kỳ/ })).toHaveCount(0)
})

// T-160 (T-158 findings 1 and 2): an open form or question acts only on the term and person it was opened for. When either
// changed outside the app, nothing is written, no log line, and a plain sentence says why.
const SWAPPED = 'Trang vừa chuyển sang nhiệm kỳ khác vì có sửa bên ngoài ứng dụng. Chưa có gì được lưu. Hãy xem lại rồi làm lại.'
const goneFrom = (who: string) => `${who} không còn trong nhiệm kỳ này (đã được sửa bên ngoài ứng dụng). Chưa có gì được lưu.`

test('a person removed in Obsidian while Đổi vị trí or the Bỏ question is open: nothing written, the Thư ký kept', async () => {
  for (const n of ['An Một', 'Bình Hai', 'Chi Ba']) await person(n)
  const both = termFile('Kỳ A', addMonths(-5), addMonths(10), [['An Một', 'Ủy viên'], ['Chi Ba', 'Ủy viên'], ['Bình Hai', 'Thư ký']])
  await w('Kỳ A', both)
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  // Đổi vị trí: An goes in Obsidian; Lưu must not make Bình Ủy viên.
  await row(page, 'An Một').getByRole('button', { name: 'Đổi vị trí' }).click()
  const f = page.getByRole('form', { name: 'Đổi vị trí' })
  await f.getByLabel('Vị trí mới').selectOption('Thư ký')
  const noAn = termFile('Kỳ A', addMonths(-5), addMonths(10), [['Chi Ba', 'Ủy viên'], ['Bình Hai', 'Thư ký']])
  await w('Kỳ A', noAn)
  await expect(row(page, 'An Một')).toHaveCount(0)
  await win.waitForTimeout(3000)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('alert')).toHaveText(goneFrom('An Một'))
  await expect(f).toHaveCount(0)
  expect(await termRaw('Kỳ A')).toBe(noAn)
  // The Bỏ question: Chi goes in Obsidian; Bỏ writes nothing and no "Bỏ" log line.
  await row(page, 'Chi Ba').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  const ask = page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' })
  const noChi = termFile('Kỳ A', addMonths(-5), addMonths(10), [['Bình Hai', 'Thư ký']])
  await w('Kỳ A', noChi)
  await expect(row(page, 'Chi Ba')).toHaveCount(0)
  await win.waitForTimeout(3000)
  await ask.getByRole('button', { name: 'Bỏ' }).click()
  await expect(page.getByRole('alert')).toHaveText(goneFrom('Chi Ba'))
  await expect(ask).toHaveCount(0)
  expect(await termRaw('Kỳ A')).toBe(noChi)
  expect(await logText()).not.toMatch(/Đổi vị trí|Bỏ \[\[/)
})

test('another term becomes current outside the app while Sửa ngày, Thêm Chấp sự or the Bỏ question is open: the form closes, nothing written', async () => {
  await person('An Một')
  const a = termFile('Kỳ A', addMonths(-5), addMonths(10), [['An Một', 'Ủy viên']])
  await w('Kỳ A', a)
  await w('Kỳ B', termFile('Kỳ B', addMonths(10), addMonths(20), []))
  const win = await launch()
  await rail(win).getByRole('button', { name: 'Ban Chấp sự' }).click()
  const page = win.locator('.page[data-page="bcs"]')
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ A')
  // Sửa ngày open on A; B starts (Obsidian): A's months never go into B.
  await page.getByRole('button', { name: 'Sửa ngày' }).click()
  const f = page.getByRole('form', { name: 'Sửa ngày' })
  await f.getByLabel('Đến tháng').fill(addMonths(11))
  const b = termFile('Kỳ B', addMonths(-1), addMonths(20), [])
  await w('Kỳ B', b)
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ B')
  await expect(f).toHaveCount(0)
  await expect(page.getByText(SWAPPED)).toBeVisible()
  // Thêm Chấp sự open on B; B moves back to the future: An is not added to A.
  await page.getByRole('button', { name: 'Thêm Chấp sự' }).click()
  const add = page.getByRole('form', { name: 'Thêm Chấp sự' })
  await add.getByLabel('Người').fill('An Một')
  const b2 = termFile('Kỳ B', addMonths(10), addMonths(20), [])
  await w('Kỳ B', b2)
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ A')
  await expect(add).toHaveCount(0)
  await expect(page.getByText(SWAPPED)).toBeVisible()
  // The Bỏ question on A; B starts again: the question goes, never naming another term.
  await row(page, 'An Một').getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
  await w('Kỳ B', b)
  await expect(page.locator('.bcs-title')).toHaveText('Kỳ B')
  await expect(page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' })).toHaveCount(0)
  await expect(page.getByText(SWAPPED)).toBeVisible()
  await win.waitForTimeout(1500)
  expect(await termRaw('Kỳ A')).toBe(a)
  expect(await termRaw('Kỳ B')).toBe(b)
  expect(await logText()).not.toMatch(/Sửa ngày|Thêm Chấp sự|Bỏ \[\[/)
})
