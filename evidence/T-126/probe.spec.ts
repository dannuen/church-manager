// T-126 Reviewer window probes for T-125 (3155cca) and T-109 (001a712). Run from the project folder:
//   npx playwright test --config evidence/T-126/playwright.config.ts
// CM_MAIN = path of a built out/main/index.js (default: out/ in the current folder). The review ran it on a build of
// commit 3155cca made in a scratch folder, because out/ in the project was rebuilt by another Task meanwhile.
// Fake church in a temp folder only (CONSTITUTION rule 13).
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

async function church(people: number) {
  root = await mkdtemp(join(tmpdir(), 'cm-t126-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
}
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})
async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()
async function openCp(win: Page, name: string) {
  await rail(win, 'Chi phái')
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name, exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText(name)
  return win.locator('.page[data-page="chiphai"]')
}
const saving = (win: Page) => win.getByText('Đang lưu…')

test('1,000 people: time of notes("") in the window; Chi phái, family and person rename under 3 s; nothing stale after each', async () => {
  test.setTimeout(240_000)
  await church(1000)
  const famFiles = (await readdir(join(vault, 'Gia đình'))).filter(f => f.endsWith('.md'))
  const in3 = [] as string[]
  for (const f of famFiles) if (/\[\[Chi phái 3\]\]"\s*\n\s*tu: [^\n]*\n(?!\s*den)/.test(await readFile(join(vault, 'Gia đình', f), 'utf8'))) in3.push(f.slice(0, -3))
  const win = await start()
  await rail(win, 'Chi phái')
  await expect(win.locator('.chiphai-table tbody tr')).toHaveCount(8)

  // The extra call T-125 added at each Lưu of Đổi tên.
  const t = await win.evaluate(async () => {
    const out: number[] = []; let n = 0
    for (let i = 0; i < 7; i++) { const a = performance.now(); n = (await (window as any).church.notes('')).length; out.push(Math.round(performance.now() - a)) }
    return { out, n }
  })
  console.log(`T126-NOTES-ALL notes=${t.n} round trips in the window, ms: ${t.out.join(', ')}`)

  // Chi phái rename.
  const cp = await openCp(win, 'Chi phái 3')
  const count0 = await cp.locator('.chiphai-count').textContent()
  await cp.getByRole('button', { name: 'Đổi tên' }).click()
  await cp.getByRole('form', { name: 'Đổi tên Chi phái' }).getByLabel('Tên mới').fill('Chi phái Ba')
  let a = Date.now()
  await cp.getByRole('form', { name: 'Đổi tên Chi phái' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Ba', { timeout: 30_000 })
  await expect(saving(win)).toHaveCount(0, { timeout: 30_000 })
  const cpMs = Date.now() - a
  const count1 = await win.locator('.chiphai-count').textContent()
  console.log(`T126-TIME chi-phai-rename=${cpMs}ms families-in-files=${in3.length} count-before="${count0}" count-right-after="${count1}"`)
  expect(count1, 'the page still shows its families right after the rename (no stale family)').toBe(count0)
  expect(count1).toContain(`${in3.length} gia đình`)
  await expect(win.getByRole('alert')).toHaveCount(0)
  // Chi phái list: no link-only "Chi phái 3" left over, the new name has the families.
  await rail(win, 'Chi phái')
  await expect(win.locator('.chiphai-table tbody tr')).toHaveCount(8)
  await expect(win.locator('.chiphai-table')).not.toContainText('Chi phái 3')
  // A family of it shows the new Chi phái at once.
  const cp2 = await openCp(win, 'Chi phái Ba')
  const famName = (await cp2.locator('.chiphai-family .family-name').first().textContent())!
  await cp2.locator('.chiphai-family .family-name').first().click()
  const fam = win.locator('.page[data-page="family"]')
  await expect(fam.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái Ba')

  // Family rename.
  const newFam = `${famName} Mới`
  await fam.getByRole('button', { name: 'Đổi tên' }).click()
  await fam.getByRole('form', { name: 'Đổi tên gia đình' }).getByLabel('Tên mới').fill(newFam)
  a = Date.now()
  await fam.getByRole('form', { name: 'Đổi tên gia đình' }).getByRole('button', { name: 'Lưu' }).click()
  await expect(win.locator('.family-title')).toHaveText(newFam, { timeout: 30_000 })
  await expect(saving(win)).toHaveCount(0, { timeout: 30_000 })
  const famMs = Date.now() - a
  console.log(`T126-TIME family-rename=${famMs}ms`)
  await expect(win.getByRole('alert')).toHaveCount(0)
  const person = (await win.locator('.family-members tbody .person-name').first().textContent())!
  await win.locator('.family-members tbody .person-name').first().click()
  const famBox = win.getByRole('region', { name: 'Gia đình', exact: true })
  await expect(famBox.getByRole('button', { name: newFam, exact: true })).toBeVisible()
  await expect(famBox.getByRole('button', { name: famName, exact: true })).toHaveCount(0)

  // Person rename (PersonPage: ho_ten saved, then the file).
  const newPerson = 'Thử Đổi Tên Người'
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill(newPerson)
  a = Date.now()
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('heading', { name: newPerson, exact: true })).toBeVisible({ timeout: 30_000 })
  const pMs = Date.now() - a
  console.log(`T126-TIME person-rename=${pMs}ms old="${person}"`)
  // Right after: the person page still has its family, and the family page lists the new name with an age.
  await expect(win.getByRole('region', { name: 'Gia đình', exact: true }).getByRole('button', { name: newFam, exact: true })).toBeVisible()
  await win.getByRole('region', { name: 'Gia đình', exact: true }).getByRole('button', { name: newFam, exact: true }).click()
  const rowNew = win.locator('.family-members tbody tr').filter({ has: win.getByRole('button', { name: newPerson, exact: true }) })
  await expect(rowNew).toHaveCount(1)
  await expect(win.locator('.family-members tbody').getByRole('button', { name: person, exact: true })).toHaveCount(0)
  console.log('T126-ROW after person rename: ' + JSON.stringify(await rowNew.locator('td').allTextContents()))
  expect((await rowNew.locator('td').nth(4).textContent())!.trim(), 'the renamed member still has a status (its person note is found)').not.toBe('')
  // Theo người on the Chi phái page has the new name, not the old.
  const cp3 = await openCp(win, 'Chi phái Ba')
  await cp3.getByRole('button', { name: 'Theo người' }).click()
  await expect(cp3.locator('.chiphai-people').getByRole('button', { name: newPerson, exact: true })).toHaveCount(1)
  await expect(cp3.locator('.chiphai-people').getByRole('button', { name: person, exact: true })).toHaveCount(0)

  expect(cpMs, 'Chi phái rename').toBeLessThan(3000)
  expect(famMs, 'family rename').toBeLessThan(3000)
  expect(pMs, 'person rename').toBeLessThan(3000)
})

// Finding 1: a hand-written `truong` that is not a list (what Obsidian's property box writes for one link).
test('FINDING 1: Đổi Trưởng Chi phái on a note whose truong was written by hand as one link: the old Trưởng must not be lost', async () => {
  await church(30)
  const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
  for (const n of ['Lê Văn Cha', 'Lê Văn Mới']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
  const file = join(vault, 'Chi phái', 'Chi phái Tay.md')
  const HAND = '---\nten: Chi phái Tay\ntruong: "[[Lê Văn Cha]]"\n---\n'
  await writeFile(file, HAND)
  const win = await start()
  const cp = await openCp(win, 'Chi phái Tay')
  console.log('T126-HAND page says: ' + JSON.stringify(await cp.locator('.chiphai-leader').textContent()))
  await cp.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = cp.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await form.getByLabel('Trưởng mới').fill('Lê Văn Mới')
  await form.getByLabel('Từ ngày').fill('2026-11')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(1000)
  const after = await readFile(file, 'utf8')
  console.log('T126-HAND alerts: ' + JSON.stringify(await cp.getByRole('alert').allTextContents()))
  console.log('T126-HAND file after Lưu:\n' + after)
  console.log('T126-HAND Các Trưởng trước: ' + JSON.stringify(await cp.getByRole('region', { name: 'Các Trưởng trước' }).textContent()))
  // Either the save is refused (file as it was), or the old Trưởng is kept in the file.
  expect(after, 'the hand-written Trưởng is still in the file').toContain('Lê Văn Cha')
})

test('broken Chi phái YAML: read-only page, families still shown; link-only Chi phái: Tạo ghi chú; early date refused', async () => {
  await church(30)
  const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
  for (const n of ['Lê Văn Cha', 'Lê Văn Mới']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
  const fam = (name: string, cp: string) => `---\nten: ${name}\ndia_chi: ""\nchi_phai:\n  - ten: "[[${cp}]]"\n    tu: "2020"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n  - nguoi: "[[Lê Văn Mới]]"\n    vai: Con\n    den: "2024"\n---\n`
  await writeFile(join(vault, 'Gia đình', 'Gia đình Hỏng.md'), fam('Gia đình Hỏng', 'Chi phái Hỏng'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Lẻ.md'), fam('Gia đình Lẻ', 'Chi phái Lẻ'))
  const BROKEN = '---\nten: [Chi phái Hỏng\ntruong: x: y\n---\nThân.\n'
  await writeFile(join(vault, 'Chi phái', 'Chi phái Hỏng.md'), BROKEN)
  const GOOD = '---\nten: Chi phái Ngày\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2021-06"\n---\n'
  await writeFile(join(vault, 'Chi phái', 'Chi phái Ngày.md'), GOOD)
  const win = await start()
  const cp = await openCp(win, 'Chi phái Hỏng')
  await expect(cp.getByRole('alert')).toContainText('Ghi chú có lỗi')
  await expect(cp.locator('input, textarea, select')).toHaveCount(0)
  for (const b of ['Đổi Trưởng Chi phái', 'Sửa ghi chú', 'Đổi tên', 'Tạo ghi chú', 'Lưu']) await expect(cp.getByRole('button', { name: b, exact: true })).toHaveCount(0)
  await expect(cp.locator('.chiphai-count')).toHaveText('1 gia đình · 1 người')
  expect(await readFile(join(vault, 'Chi phái', 'Chi phái Hỏng.md'), 'utf8')).toBe(BROKEN)

  const le = await openCp(win, 'Chi phái Lẻ')
  await expect(le.locator('.chiphai-count')).toHaveText('1 gia đình · 1 người')
  for (const b of ['Đổi Trưởng Chi phái', 'Sửa ghi chú', 'Đổi tên']) await expect(le.getByRole('button', { name: b, exact: true })).toHaveCount(0)
  await le.getByRole('button', { name: 'Tạo ghi chú' }).click()
  await expect(le.getByRole('button', { name: 'Đổi tên' })).toBeVisible()
  expect(await readFile(join(vault, 'Chi phái', 'Chi phái Lẻ.md'), 'utf8')).toBe('---\nten: Chi phái Lẻ\ntruong: []\n---\n')
  await expect(le.locator('.chiphai-count')).toHaveText('1 gia đình · 1 người')

  const ng = await openCp(win, 'Chi phái Ngày')
  await ng.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = ng.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  for (const d of ['2021-05', '2020', '2021-05-31', '2021-13', '31/12/2026']) {
    await form.getByLabel('Trưởng mới').fill('Lê Văn Mới')
    await form.getByLabel('Từ ngày').fill(d)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert'), d).toBeVisible()
    console.log(`T126-DATE "${d}" -> ${await form.getByRole('alert').textContent()}`)
  }
  await win.waitForTimeout(300)
  expect(await readFile(join(vault, 'Chi phái', 'Chi phái Ngày.md'), 'utf8')).toBe(GOOD)
  // The same month as the start is allowed (2021 and 2021-06 do not end 2021-06 early).
  await form.getByLabel('Từ ngày').fill('2021-06')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  const after = await readFile(join(vault, 'Chi phái', 'Chi phái Ngày.md'), 'utf8')
  expect(after).toBe('---\nten: Chi phái Ngày\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2021-06"\n    den: 2021-06\n  - nguoi: "[[Lê Văn Mới]]"\n    tu: 2021-06\n---\n')
})
