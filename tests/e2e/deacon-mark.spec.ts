// Deacon mark everywhere (plan 5 Task 4, docs/plans/plan-5.md decision 17; GOAL check 8). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13). The fake church's 3 terms are anchored on the real today (decision 20).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseTerm, deaconSets, currentTerm } from '../../src/core/bcs'
import { parseFamily } from '../../src/core/families'
import type { NoteRec } from '../../src/shared/api'
import { expectFast } from '../timing'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function recs(folder: string): Promise<NoteRec[]> {
  const out: NoteRec[] = []
  for (const f of await readdir(join(vault, folder))) {
    if (!f.endsWith('.md')) continue
    const n = parseNote(await readFile(join(vault, folder, f), 'utf8'))
    out.push({ rel: `${folder}/${f}`, name: f.slice(0, -3).normalize('NFC'), data: n.data, body: n.body, error: n.error, mtimeMs: 0 })
  }
  return out
}
const rail = (win: Page) => win.getByRole('navigation', { name: 'Các mục' })
const nameBtn = (scope: ReturnType<Page['locator']>, name: string) => scope.getByRole('button', { name, exact: true })

test('current deacons are marked in the People table, a family member table and Chi phái Theo người; the person page names the term; a former deacon has only a small note', async () => {
  // Expected sets from the files, with the app's own rules.
  const terms = (await recs('Ban Chấp sự')).map(parseTerm)
  const { current, former } = deaconSets(terms, new Date())
  const term = currentTerm(terms, new Date()).term!
  expect(term).toBeTruthy()
  expect(current.size).toBeGreaterThanOrEqual(9)
  expect(former.size).toBeGreaterThan(0)
  // A current deacon who is a current member of a family that has a Chi phái.
  const fams = (await recs('Gia đình')).map(parseFamily).filter(f => !f.ended && f.chiPhai)
  const fam = fams.find(f => f.members.some(m => current.has(m.person)))!
  expect(fam).toBeTruthy()
  const deacon = fam.members.find(m => current.has(m.person))!.person
  const plain = fam.members.find(m => !current.has(m.person))?.person
  const wasOne = [...former][0]

  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()

  // People table, every status, 1,000 rows: the filter change still renders in under 200 ms with the mark on.
  await rail(win).getByRole('button', { name: 'Người' }).click()
  const table = win.locator('.people-table')
  await expect(table.locator('tbody tr').first()).toBeVisible()
  const t = await win.evaluate(async () => {
    const b = [...document.querySelectorAll('.people-filters button')].find(x => x.textContent?.trim() === 'Tất cả') as HTMLButtonElement
    const t0 = performance.now()
    b.click()
    await new Promise(r => requestAnimationFrame(() => r(null)))
    return { ms: performance.now() - t0, n: document.querySelectorAll('.people-table tbody tr').length }
  })
  expect(t.n).toBe(1000)
  expectFast(t.ms, 200, `filter change to Tất cả with the deacon mark (${t.n} rows)`)
  await expect(table.locator('.person-name.deacon')).toHaveCount(current.size)
  await expect(nameBtn(table, deacon)).toHaveClass(/\bdeacon\b/)
  await expect(nameBtn(table, deacon)).toHaveAttribute('title', 'Chấp sự')
  await expect(nameBtn(table, wasOne)).not.toHaveClass(/\bdeacon\b/)
  await expect(nameBtn(table, wasOne)).not.toHaveAttribute('title', 'Chấp sự')

  // Former deacon's own page: the small note only.
  await nameBtn(table, wasOne).click()
  const person = win.locator('.page[data-page="person"]')
  await expect(person.locator('.person-deacon-former')).toHaveText('Từng là Chấp sự')
  await expect(person.locator('.person-deacon')).toHaveCount(0)

  // Current deacon's page names the term; their family's member table marks them.
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(deacon)
  await nameBtn(table, deacon).click()
  await expect(person.locator('.person-deacon')).toHaveText(`Chấp sự (${term.name})`)
  await expect(person.locator('.person-deacon-former')).toHaveCount(0)
  await person.getByRole('button', { name: fam.name, exact: true }).first().click()
  const members = win.locator('.family-members')
  await expect(nameBtn(members, deacon)).toHaveClass(/\bdeacon\b/)
  if (plain) await expect(nameBtn(members, plain)).not.toHaveClass(/\bdeacon\b/)

  // Chi phái, Theo người.
  await rail(win).getByRole('button', { name: 'Chi phái' }).click()
  await win.locator('.chiphai-table').getByRole('button', { name: fam.chiPhai!, exact: true }).click()
  const cp = win.locator('.page[data-page="chiphai"]')
  await cp.getByRole('button', { name: 'Theo người' }).click()
  await expect(nameBtn(cp.locator('.chiphai-people'), deacon)).toHaveClass(/\bdeacon\b/)
  await expect(cp.locator('.chiphai-people .person-name.deacon').first()).toBeVisible()
})

test('a term note edited outside the app moves the mark at once: a new current deacon is marked, a removed one is not', async () => {
  const terms = (await recs('Ban Chấp sự')).map(parseTerm)
  const term = currentTerm(terms, new Date()).term!
  const { current } = deaconSets(terms, new Date())
  const people = (await recs('Người')).map(r => r.name)
  const newcomer = people.find(n => !current.has(n))!
  const dropped = [...current][0]

  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await rail(win).getByRole('button', { name: 'Người' }).click()
  const table = win.locator('.people-table')
  await table.locator('tbody tr').first().waitFor()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await expect(nameBtn(table, dropped)).toHaveClass(/\bdeacon\b/)
  await expect(nameBtn(table, newcomer)).not.toHaveClass(/\bdeacon\b/)

  // Swap one member for another, as Obsidian would.
  const file = join(vault, term.rec.rel)
  const text = await readFile(file, 'utf8')
  expect(text).toContain(`[[${dropped}]]`)
  await writeFile(file, text.replace(`[[${dropped}]]`, `[[${newcomer}]]`))
  await expect(nameBtn(table, newcomer)).toHaveClass(/\bdeacon\b/)
  await expect(nameBtn(table, dropped)).not.toHaveClass(/\bdeacon\b/)
})

// T-164 (T-163 findings 1-3): the families list marks deacons, a person page opens at the top, hover keeps the mark apart.
test('the families list marks current deacons; a person page opened from low in a long list starts at the top and Quay lại comes back down; hover keeps deacon and non-deacon apart', async () => {
  const terms = (await recs('Ban Chấp sự')).map(parseTerm)
  const { current } = deaconSets(terms, new Date())
  const fam = (await recs('Gia đình')).map(parseFamily).filter(f => !f.ended).find(f => f.members.some(m => current.has(m.person)) && f.members.some(m => !current.has(m.person)))!
  expect(fam).toBeTruthy()
  const deacon = fam.members.find(m => current.has(m.person))!.person
  const plain = fam.members.find(m => !current.has(m.person))!.person

  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()

  // Finding 1: Thành viên column.
  await rail(win).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(fam.name)
  const row = win.locator('.families-table tbody tr').filter({ has: win.getByRole('button', { name: fam.name, exact: true }) })
  await expect(nameBtn(row, deacon)).toHaveClass(/\bdeacon\b/)
  await expect(nameBtn(row, plain)).not.toHaveClass(/\bdeacon\b/)

  // Finding 3: hovering a non-deacon must not make it look like a deacon; hovering a deacon keeps its colour.
  const color = (l: ReturnType<Page['locator']>) => l.evaluate(e => getComputedStyle(e).color)
  const deaconRest = await color(nameBtn(row, deacon))
  const plainRest = await color(nameBtn(row, plain))
  await nameBtn(row, plain).hover()
  expect(await color(nameBtn(row, plain))).toBe(plainRest)
  await nameBtn(row, deacon).hover()
  expect(await color(nameBtn(row, deacon))).toBe(deaconRest)

  // Finding 2: open a person from low in the People table.
  await rail(win).getByRole('button', { name: 'Người' }).click()
  const table = win.locator('.people-table')
  await expect(table.locator('tbody tr').first()).toBeVisible()
  const page = win.locator('.page')
  await page.evaluate(e => { e.scrollTop = e.scrollHeight / 2 })
  const y = await page.evaluate(e => e.scrollTop)
  expect(y).toBeGreaterThan(1000)
  const low = await win.evaluate(() => {
    const vh = window.innerHeight
    const b = [...document.querySelectorAll('.people-table .person-name')].find(x => { const r = x.getBoundingClientRect(); return r.top > vh / 3 && r.bottom < vh }) as HTMLElement
    return b.textContent!
  })
  await nameBtn(table, low).click()
  const person = win.locator('.page[data-page="person"]')
  await expect(person.locator('.person h3')).toBeVisible()
  expect(await page.evaluate(e => e.scrollTop)).toBe(0)
  await expect(person.locator('.person h3')).toBeInViewport()
  // Quay lại: back where the list was, not at the top.
  await person.getByRole('button', { name: 'Quay lại' }).click()
  await expect(table.locator('tbody tr').first()).toBeAttached()
  await expect.poll(() => page.evaluate(e => e.scrollTop)).toBe(y)
  await expect(nameBtn(table, low)).toBeInViewport()
})

// Plan 6 decision 16b: the People filter is kept across Quay lại (and the rail), so the remembered scroll lands on the same rows.
test('Quay lại from a person keeps Tất cả pressed and the same row in view; the rail keeps it too', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await rail(win).getByRole('button', { name: 'Người' }).click()
  const table = win.locator('.people-table')
  await expect(table.locator('tbody tr').first()).toBeVisible()
  const all = win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true })
  await all.click()
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  const page = win.locator('.page')
  await page.evaluate(e => { e.scrollTop = e.scrollHeight * 0.8 })
  const y = await page.evaluate(e => e.scrollTop)
  expect(y).toBeGreaterThan(1000)
  const low = await win.evaluate(() => {
    const vh = window.innerHeight
    const b = [...document.querySelectorAll('.people-table .person-name')].find(x => { const r = x.getBoundingClientRect(); return r.top > vh / 3 && r.bottom < vh }) as HTMLElement
    return b.textContent!
  })
  await nameBtn(table, low).click()
  const person = win.locator('.page[data-page="person"]')
  await expect(person.locator('.person h3')).toBeVisible()
  await person.getByRole('button', { name: 'Quay lại' }).click()
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.evaluate(e => e.scrollTop)).toBe(y)
  await expect(nameBtn(table, low)).toBeInViewport()
  // Away by the rail and back: still Tất cả.
  await rail(win).getByRole('button', { name: 'Gia đình' }).click()
  await rail(win).getByRole('button', { name: 'Người' }).click()
  await expect(all).toHaveAttribute('aria-pressed', 'true')
})
