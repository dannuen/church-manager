// T-123 Reviewer probe (not app code). Uses the built out/ as it is (no rebuild). Fake data in a temp folder only.
// Run: npx playwright test --config evidence/T-123/pw.config.ts
import { test, expect, _electron, type ElectronApplication, type Page, type Locator } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t123-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

const FAM = (name: string, addr: string, members: string) => `---\nten: ${name}\ndia_chi: ${addr}\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\n${members}---\n`
const nfcText = async (l: Locator) => ((await l.textContent()) ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, search: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await expect(win.locator('.people-table tbody tr')).toHaveCount(1)
  const t = Date.now()
  await win.locator('.people-table tbody tr').getByRole('button').first().click()
  await expect(win.getByRole('region', { name: 'Gia đình', exact: true })).toBeVisible()
  return Date.now() - t
}

// The person's own file: unknown keys, odd quoting and spacing, CRLF line ends, an own dia_chi the form does not show.
const KEEP = ['---', 'ho_ten: Trần Thử Giữ', 'ten_goi: Cũ', "khoa_la: 'giữ   nguyên'", "dia_chi:   'Nhà riêng,  số 5'", 'ghi_chu_la:', '  - a', '  - {b: 1}', 'trang_thai:', '  - ten: Tín hữu', '    tu: "2010"', '---', 'Thân bài.', ''].join('\r\n')
const FAM_GIU = FAM('Gia đình Trần Giữ', '9 Nhà Chung', 'thanh_vien:\n  - nguoi: "[[Trần Thử Giữ]]"\n    vai: Chủ hộ\n')

test('hidden address box: saving another field keeps every other byte of the person file; family file untouched', async () => {
  const file = join(vault, 'Người', 'Trần Thử Giữ.md')
  await writeFile(file, KEEP)
  const famFile = join(vault, 'Gia đình', 'Gia đình Trần Giữ.md')
  await writeFile(famFile, FAM_GIU)
  const win = await start()
  await openPerson(win, 'Trần Thử Giữ')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  await expect(edit.getByLabel('Địa chỉ', { exact: true })).toHaveCount(0)
  await expect(edit.locator('.person-form-family')).toHaveText('Địa chỉ của Gia đình Trần Giữ: 9 Nhà Chung. Hãy sửa địa chỉ ở trang của gia đình.')
  // Save with nothing changed: the file must not be rewritten at all.
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  expect(await readFile(file, 'utf8')).toBe(KEEP)
  // Change one shown field.
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await edit.getByLabel('Tên gọi').fill('Mới')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  expect(await readFile(file, 'utf8')).toBe(KEEP.replace('ten_goi: Cũ', 'ten_goi: Mới'))
  expect(await readFile(famFile, 'utf8')).toBe(FAM_GIU)
})

test('left and rejoined, two closed entries, ended family, NFD names, family with no thanh_vien: the right entries show', async () => {
  const name = 'Lê Thử Dấu', nfd = name.normalize('NFD')
  await writeFile(join(vault, 'Người', `${nfd}.md`), `---\nho_ten: ${nfd}\ndia_chi: Riêng\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`)
  const m = (who: string, rest: string) => `  - nguoi: "[[${who}]]"\n${rest}`
  // R: left in 2005, back in 2010 -> current only. Z (NFD file name, NFD link): current. E: two closed entries -> two past rows. K: no thanh_vien.
  await writeFile(join(vault, 'Gia đình', 'Gia đình Rồi Về.md'), FAM('Gia đình Rồi Về', '1 R', 'thanh_vien:\n' + m(name, '    vai: Con\n    tu: "2001"\n    den: "2005"\n') + m(name, '    vai: Chủ hộ\n    tu: "2010"\n')))
  const z = 'Gia đình Ấm Áp'.normalize('NFD')
  await writeFile(join(vault, 'Gia đình', `${z}.md`), FAM(z, '2 Z', 'thanh_vien:\n' + m(nfd, '    vai: Cháu\n')))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Đã Xong.md'), FAM('Gia đình Đã Xong', '3 E', 'thanh_vien:\n' + m(nfd, '    vai: Con\n    tu: 1990\n    den: 1995\n') + m(name, '    vai: Cháu\n    den: "1999"\n') + m('Người Khác', '    vai: Mẹ\n    den: "2000"\n')))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Không Ai.md'), FAM('Gia đình Không Ai', '4 K', ''))
  const win = await start()
  await openPerson(win, name)
  const fam = win.getByRole('region', { name: 'Gia đình', exact: true })
  expect(await nfcText(fam.getByRole('alert'))).toBe('Đang ở 2 gia đình: Gia đình Ấm Áp, Gia đình Rồi Về')
  const rows = win.getByRole('region', { name: 'Gia đình trước đây' }).locator('li')
  await expect(rows).toHaveCount(2)
  expect(await nfcText(rows.nth(0))).toBe('Gia đình Đã Xong · Con · từ 1990 · đến 1995')
  expect(await nfcText(rows.nth(1))).toBe('Gia đình Đã Xong · Cháu · đến 1999')
  // The NFD-named family link opens its page.
  await fam.getByRole('button').first().click()
  await expect(win.locator('.page[data-page="family"]')).toBeVisible()
  expect(await nfcText(win.locator('.page[data-page="family"]'))).toContain('Lê Thử Dấu')
})

test('time: opening a person on the 1,000-person church until the Gia đình box shows', async () => {
  const dir = join(vault, 'Người')
  const f = (await readdir(dir)).filter(x => x.endsWith('.md'))[500].slice(0, -3)
  const win = await start()
  const ms = await openPerson(win, f)
  console.log(`T123-PAGE-TIME person="${f}" click-to-families-box=${ms}ms`)
  expect(ms).toBeLessThan(1000)
})

test('PROBE address typed, then the person joins a family while the form is open: is the hidden text saved?', async () => {
  const file = join(vault, 'Người', 'Trần Thử Giữ.md')
  await writeFile(file, KEEP)
  const win = await start()
  await openPerson(win, 'Trần Thử Giữ')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  await edit.getByLabel('Địa chỉ', { exact: true }).fill('GÕ NHẦM')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Trần Giữ.md'), FAM_GIU)
  await expect(edit.locator('.person-form-family')).toBeVisible({ timeout: 15_000 })
  await expect(edit.getByLabel('Địa chỉ', { exact: true })).toHaveCount(0)
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  const after = await readFile(file, 'utf8')
  console.log('T123-RACE own dia_chi line after save: ' + JSON.stringify(after.split('\r\n').find(l => l.startsWith('dia_chi'))))
  expect(after).toBe(KEEP) // the box was hidden when Lưu was pressed: the own address should be as it was
})
