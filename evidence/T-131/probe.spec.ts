// T-131 Reviewer window probes for T-130 (a890cc7). Run from the project folder:
//   npx playwright test --config evidence/T-131/playwright.config.ts
// CM_MAIN = path of a built out/main/index.js of the commit (default: out/ in the current folder). The review ran it on a
// build made with `npx electron-vite build --outDir <scratch>/out`, so out/ in the project was not touched.
// Fake church in a temp folder only (CONSTITUTION rule 13).
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t131-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const P = (name: string) => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
  for (const n of ['Lê Văn Cha', 'Lê Văn Mới', 'Lê Thị Ba']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
})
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
async function openFamily(win: Page, name: string) {
  await rail(win, 'Gia đình')
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  return win.locator('.page[data-page="family"]')
}
const without = (text: string, key: string) => {
  const out: string[] = []; let skip = false
  for (const l of text.split(/(?<=\n)/)) { if (/^\S/.test(l)) skip = l.startsWith(key + ':'); if (!skip) out.push(l) }
  return out.join('')
}
const crlf = (s: string) => s.replace(/\n/g, '\r\n')
const dataOf = async (file: string) => parseNote(await readFile(file, 'utf8')).data as Record<string, any>
async function changeLeader(cp: ReturnType<Page['locator']>, who: string, date: string) {
  if (!await cp.getByRole('form', { name: 'Đổi Trưởng Chi phái' }).count()) await cp.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const form = cp.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await form.getByLabel('Trưởng mới').fill(who)
  await form.getByLabel('Từ ngày').fill(date)
  await form.getByRole('button', { name: 'Lưu' }).click()
  return form
}

test('Chi phái page: a truong typed by hand as one map (CRLF, comment, unknown fields) shows as current with its date; an early date is refused; Đổi Trưởng keeps it', async () => {
  const file = join(vault, 'Chi phái', 'Chi phái Tay.md')
  const HAND = crlf('---\nten: Chi phái Tay\n# ghi chú tay\nmau: "đỏ"\ntruong:\n  nguoi: "[[Lê Văn Cha]]"\n  tu: 2015\n  ly_do: bầu lại\nso: 007\n---\nThân bài.\n')
  await writeFile(file, HAND)
  const win = await start()
  const cp = await openCp(win, 'Chi phái Tay')
  await expect(cp.locator('.chiphai-leader')).toHaveText('Trưởng Chi phái: Lê Văn Cha · từ 2015')
  const form = await changeLeader(cp, 'Lê Văn Mới', '2014')
  await expect(form.getByRole('alert')).toContainText('sớm hơn ngày bắt đầu (từ 2015)')
  expect(await readFile(file, 'utf8')).toBe(HAND)
  await changeLeader(cp, 'Lê Văn Mới', '2026-11')
  await expect(cp.locator('.chiphai-leader')).toHaveText('Trưởng Chi phái: Lê Văn Mới · từ 2026-11')
  await expect(cp.getByRole('region', { name: 'Các Trưởng trước' })).toContainText('Lê Văn Cha · từ 2015 · đến 2026-11')
  const after = await readFile(file, 'utf8')
  console.log('T131-WIN one-map truong, file after Lưu:\n' + after)
  expect((await dataOf(file)).truong).toEqual([{ nguoi: '[[Lê Văn Cha]]', tu: 2015, ly_do: 'bầu lại', den: '2026-11' }, { nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }])
  expect(without(after, 'truong')).toBe(without(HAND, 'truong'))
  expect(/(^|[^\r])\n/.test(after)).toBe(false)
  // Picking the hand-written Trưởng again while current is refused (the page knows him): checked on a second note.
})

test('Chi phái page: truong as plain text, a number, empty; each shown and kept', async () => {
  const cases: [string, string, string, unknown][] = [
    ['Chi phái Chữ', 'truong: Lê Văn Cha', 'Trưởng Chi phái: Lê Văn Cha', { nguoi: 'Lê Văn Cha', den: '2026-11' }],
    ['Chi phái Số', 'truong: 7', 'Trưởng Chi phái: 7', { nguoi: 7, den: '2026-11' }],
    ['Chi phái Rỗng', 'truong:', 'Trưởng Chi phái: chưa có', null],
    ['Chi phái Trống', 'truong: ""', 'Trưởng Chi phái: chưa có', null],
  ]
  for (const [name, yaml] of cases) await writeFile(join(vault, 'Chi phái', `${name}.md`), `---\nten: ${name}\n${yaml}\nla: 01\n---\n`)
  const win = await start()
  for (const [name, yaml, shown, kept] of cases) {
    const file = join(vault, 'Chi phái', `${name}.md`)
    const cp = await openCp(win, name)
    await expect(cp.locator('.chiphai-leader'), yaml).toHaveText(shown)
    // The current hand-written Trưởng cannot be picked as the new one.
    if (name === 'Chi phái Chữ') { const f = await changeLeader(cp, 'Lê Văn Cha', '2026-11'); await expect(f.getByRole('alert')).toContainText('đang là Trưởng Chi phái này') }
    await changeLeader(cp, 'Lê Văn Mới', '2026-11')
    await expect(cp.locator('.chiphai-leader')).toContainText('Lê Văn Mới')
    const t = (await dataOf(file)).truong
    console.log(`T131-WIN ${yaml} -> ${JSON.stringify(t)}`)
    expect(t).toEqual(kept ? [kept, { nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }] : [{ nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }])
    expect(await readFile(file, 'utf8')).toContain('\nla: 01\n')
  }
})

test('Family page: chi_phai as one map and thanh_vien as one link (CRLF, comment, unknown fields): shown; Rời gia đình, Thêm thành viên and Đổi Chi phái keep both with their dates', async () => {
  const file = join(vault, 'Gia đình', 'Gia đình Tay.md')
  const HAND = crlf('---\nten: Gia đình Tay\n# giữ dòng này\nkhoa_la: 007\ndia_chi: "3 Lý Thái Tổ"\nchi_phai:\n  ten: "[[Chi phái 1]]"\n  tu: "2019"\nthanh_vien: "[[Lê Văn Cha]]"\ncuoi: 0012\n---\nGhi chú.\n')
  await writeFile(file, HAND)
  const win = await start()
  const page = await openFamily(win, 'Gia đình Tay')
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 1')
  const table = page.locator('.family-members')
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Cha' })).toBeVisible()

  // Đổi Chi phái: a date before the hand-written tu is refused, then saved.
  await page.getByRole('button', { name: 'Đổi Chi phái' }).click()
  const move = page.getByRole('form', { name: 'Đổi Chi phái' })
  await move.getByLabel('Chi phái mới').selectOption('Chi phái 3')
  await move.getByLabel('Từ ngày').fill('2018')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(move.getByRole('alert')).toContainText('sớm hơn ngày bắt đầu (từ 2019)')
  expect(await readFile(file, 'utf8')).toBe(HAND)
  await move.getByLabel('Từ ngày').fill('2026-11')
  await move.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.family-chiphai')).toHaveText('Chi phái: Chi phái 3')

  // Thêm thành viên, then Rời gia đình of the hand-written member.
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const add = page.getByRole('form', { name: 'Thêm thành viên' })
  await add.getByLabel('Người').fill('Lê Văn Mới')
  await add.getByLabel('Từ ngày').fill('2026-11')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Mới' })).toBeVisible()
  await table.getByRole('button', { name: 'Rời gia đình: Lê Văn Cha' }).click()
  const leave = page.getByRole('form', { name: 'Rời gia đình' })
  await leave.getByLabel('Đến ngày').fill('2026-12')
  await leave.getByRole('button', { name: 'Lưu' }).click()
  await expect(table.locator('tbody tr', { hasText: 'Lê Văn Cha' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Thành viên cũ' })).toContainText('Lê Văn Cha')

  const after = await readFile(file, 'utf8'), d = await dataOf(file)
  console.log('T131-WIN family file after 3 saves:\n' + after)
  expect(d.chi_phai).toEqual([{ ten: '[[Chi phái 1]]', tu: '2019', den: '2026-11' }, { ten: '[[Chi phái 3]]', tu: '2026-11' }])
  expect(d.thanh_vien[0]).toEqual({ nguoi: '[[Lê Văn Cha]]', den: '2026-12' })
  expect(d.thanh_vien[1]).toMatchObject({ nguoi: '[[Lê Văn Mới]]', tu: '2026-11' })
  expect(d.thanh_vien).toHaveLength(2)
  expect(without(without(after, 'chi_phai'), 'thanh_vien')).toBe(without(without(HAND, 'chi_phai'), 'thanh_vien'))
  expect(/(^|[^\r])\n/.test(after)).toBe(false)
})

// Orchestrator's extra (1): a bare link inside a real list. Not shown (as before T-130); is it lost from the file?
test('bare links inside real lists: what the pages show, and the file after Đổi Trưởng Chi phái, Đổi Chi phái and Thêm thành viên', async () => {
  const cpFile = join(vault, 'Chi phái', 'Chi phái Danh.md'), famFile = join(vault, 'Gia đình', 'Gia đình Danh.md')
  await writeFile(cpFile, '---\nten: Chi phái Danh\ntruong:\n  - "[[Lê Văn Cha]]"\n---\n')
  await writeFile(famFile, '---\nten: Gia đình Danh\nchi_phai:\n  - "[[Chi phái 1]]"\nthanh_vien:\n  - "[[Lê Văn Cha]]"\n  - nguoi: "[[Lê Thị Ba]]"\n    vai: Con\n---\n')
  const win = await start()
  const cp = await openCp(win, 'Chi phái Danh')
  console.log('T131-BARE-WIN Chi phái page says: ' + JSON.stringify(await cp.locator('.chiphai-leader').textContent()))
  await changeLeader(cp, 'Lê Văn Mới', '2026-11')
  await expect(cp.locator('.chiphai-leader')).toContainText('Lê Văn Mới')
  console.log('T131-BARE-WIN Các Trưởng trước: ' + JSON.stringify(await cp.getByRole('region', { name: 'Các Trưởng trước' }).textContent()))
  console.log('T131-BARE-WIN Chi phái file after Lưu:\n' + await readFile(cpFile, 'utf8'))
  expect((await dataOf(cpFile)).truong).toEqual(['[[Lê Văn Cha]]', { nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }])

  const page = await openFamily(win, 'Gia đình Danh')
  console.log('T131-BARE-WIN family page says: ' + JSON.stringify(await page.locator('.family-chiphai').textContent()) + ' members: ' + JSON.stringify(await page.locator('.family-members tbody tr td:first-child').allTextContents()))
  // A family with no Chi phái shown has the picker in Sửa, not Đổi Chi phái; use Thêm thành viên, which every family has.
  await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  const add = page.getByRole('form', { name: 'Thêm thành viên' })
  await add.getByLabel('Người').fill('Lê Văn Mới')
  await add.getByLabel('Từ ngày').fill('2026-11')
  await add.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.locator('.family-members tbody tr', { hasText: 'Lê Văn Mới' })).toBeVisible()
  const d = await dataOf(famFile)
  console.log('T131-BARE-WIN family file after Lưu:\n' + await readFile(famFile, 'utf8'))
  expect(d.thanh_vien[0]).toBe('[[Lê Văn Cha]]')
  expect(d.thanh_vien).toHaveLength(3)
  expect(d.chi_phai).toEqual(['[[Chi phái 1]]'])
})
