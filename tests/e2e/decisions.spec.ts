// The Quyết định lớn page (docs/plans/plan-8.md decision 16; GOAL check 11). Run `npm run build` first.
// Fake church in a temp folder (CONSTITUTION 13); app.close() always (CONSTITUTION 15). Read only: nothing is written.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { bbDecisions, bbMonth } from '../../src/core/bienban'
import { parseNote } from '../../src/core/note'
import { matches } from '../../src/core/text'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const BB = join('Tài liệu', 'Biên bản')
let root: string, vault: string, userData: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  for (const d of [join(hub, '_app'), userData]) await mkdir(d, { recursive: true })
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' }).click()
  return win
}
// What the page must list, worked out from the files with the same core rule: oldest month first, in the order written.
async function expected(): Promise<{ month: string; text: string }[]> {
  const names = (await readdir(join(vault, BB))).filter(n => n.endsWith('.md') && bbMonth(n)).sort()
  const out: { month: string; text: string }[] = []
  for (const n of names) for (const text of bbDecisions(parseNote(await readFile(join(vault, BB, n), 'utf8')).body)) out.push({ month: bbMonth(n)!, text })
  return out
}
const label = (m: string) => `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`
const rows = (win: Page) => win.locator('.dec-row')

test('check 11: every decision, oldest month first, each row names its month; a row opens its biên bản; Alt+← comes back', async () => {
  const want = await expected()
  expect(want.length).toBeGreaterThan(30) // the fake church has 1 to 3 decisions in each of 32 notes
  const win = await launch()
  await win.locator('.docs-bar').getByRole('button', { name: 'Quyết định lớn' }).click()
  await expect(rows(win)).toHaveCount(want.length)
  await expect(win.locator('.dec-text')).toHaveText(want.map(d => d.text))
  await expect(win.locator('.dec-month')).toHaveText(want.map(d => label(d.month)))
  await expect(win.locator('.dec-month').first()).toHaveText('Tháng 1/2024')
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' })).toHaveAttribute('aria-current', 'page')
  // Keyboard: Tab reaches the rows (search first), Enter opens the month's biên bản.
  const pick = want[5]!
  await rows(win).nth(5).focus()
  await win.keyboard.press('Enter')
  await expect(win.locator('.bb-month h3')).toHaveText(label(pick.month))
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(rows(win)).toHaveCount(want.length)
})

test('check 11: the search box filters on the text and the month without accents; no match says so', async () => {
  const want = await expected()
  const win = await launch()
  await win.locator('.docs-bar').getByRole('button', { name: 'Quyết định lớn' }).click()
  const search = win.getByRole('searchbox', { name: 'Tìm quyết định' })
  // By month: every decision of March 2025, typed as on the page or as YYYY-MM.
  const march = want.filter(d => d.month === '2025-03')
  expect(march.length).toBeGreaterThan(0)
  expect(want.filter(d => matches('thang 3/2025', d.text, label(d.month), d.month))).toEqual(march)
  await search.fill('2025-03')
  await expect(win.locator('.dec-text')).toHaveText(march.map(d => d.text))
  await search.fill('thang 3/2025')
  await expect(win.locator('.dec-text')).toHaveText(march.map(d => d.text))
  // By text, accents left out: the first word of a decision, folded.
  const word = want[0]!.text.split(' ')[0]!
  const plain = word.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  await search.fill(plain)
  const hits = want.filter(d => matches(plain, d.text, label(d.month), d.month))
  expect(hits).toContainEqual(want[0])
  await expect(win.locator('.dec-text')).toHaveText(hits.map(d => d.text))
  await search.fill('không có chữ này đâu xyz')
  await expect(win.getByText('Không có quyết định nào khớp.')).toBeVisible()
  await expect(rows(win)).toHaveCount(0)
  await search.fill('')
  await expect(rows(win)).toHaveCount(want.length)
})

test('the entry buttons: Tài liệu (after Biên bản by Tab) and the Biên bản page both open Quyết định lớn', async () => {
  const win = await launch()
  const bar = win.locator('.docs-bar')
  await bar.getByRole('button', { name: 'Biên bản' }).focus()
  await win.keyboard.press('Tab')
  await expect(bar.getByRole('button', { name: 'Quyết định lớn' })).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(win.getByRole('searchbox', { name: 'Tìm quyết định' })).toBeVisible()
  await win.keyboard.press('Alt+ArrowLeft')
  await bar.getByRole('button', { name: 'Biên bản' }).click()
  await expect(win.locator('.bb-month h3')).toBeVisible()
  // On the Biên bản page it sits after Thêm biên bản and before Khác.
  await win.getByRole('button', { name: 'Thêm biên bản' }).focus()
  await win.keyboard.press('Tab')
  await expect(win.locator('.bb-actions').getByRole('button', { name: 'Quyết định lớn' })).toBeFocused()
  await win.keyboard.press('Tab')
  await expect(win.getByRole('button', { name: 'Khác' })).toBeFocused()
  await win.locator('.bb-actions').getByRole('button', { name: 'Quyết định lớn' }).click()
  await expect(rows(win).first()).toBeVisible()
})

test('no decision at all: Chưa có quyết định nào.; a note that cannot be read is named in plain words', async () => {
  // Every note's Quyết định section left empty, and one note that is not UTF-8 (the store marks it unreadable).
  for (const n of (await readdir(join(vault, BB))).filter(n => n.endsWith('.md')))
    await writeFile(join(vault, BB, n), '---\nthang: "x"\n---\n## Tóm tắt\n\n## Quyết định\n\n## Việc cần làm\n')
  await writeFile(join(vault, BB, '2025-03 Biên bản họp BCS.md'), Buffer.concat([Buffer.from('---\nthang: 2025-03\n---\n## Quyết định\n- a '), Buffer.from([0xff, 0xfe]), Buffer.from('\n')]))
  const win = await launch()
  await win.locator('.docs-bar').getByRole('button', { name: 'Quyết định lớn' }).click()
  await expect(win.getByText('Chưa có quyết định nào.')).toBeVisible()
  await expect(win.getByRole('alert')).toContainText('Không đọc được ghi chú biên bản Tháng 3/2025')
})
