// Đặt lịch phục vụ, step 4 `Danh sách` (T-412; GOAL US4, checks 8 and 9; plan 10a lists and parts). A fake church in a temp
// folder with made-up people and a made-up Ban Chấp sự term (CONSTITUTION 13). Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { setupData, writeRoster } from '../roster-fake'
import { parseNote, serializeNote } from '../../src/core/note'
import { cellKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null
let errors: string[] = []

// Two men, two women, one with no gender written (check 8: the app asks, never guesses from the name).
const BCS: [string, string | null][] = [['Đinh Văn Giả', 'nam'], ['Lâm Thị Thử', 'nữ'], ['Kha Minh Chưa', null], ['Hồ Văn Mẫu', 'nam'], ['Vũ Thị Nháp', 'nữ']]

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(join(root, 'bin'))
  const pkg = await makeFakeChurch(hub, { people: 12, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  for (const [n, g] of BCS) await writeFile(join(vault, 'Người', `${n}.md`), serializeNote(null, { ho_ten: n, ...(g ? { gioi_tinh: g } : {}) }, ''))
  // The newest term (starts after any of the fake church's), so it is the current one on 2027-02-10.
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ Giả 2027-2029.md'), serializeNote(null, {
    ten: 'Nhiệm kỳ Giả 2027-2029', tu: '2027-02', den: '2029-02', thanh_vien: BCS.map(([n]) => ({ nguoi: `[[${n}]]`, vi_tri: 'Ủy viên' })) }, ''))
  errors = []
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  expect(errors).toEqual([])
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('pageerror', e => errors.push(e.message))
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-02-10'))
  // T-413: a change after first use sends copies to the Recycle Bin first; here a folder of the test stands in for it.
  await app.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    shell.trashItem = (async (p: string) => { fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  }, join(root, 'bin'))
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
const dir = () => join(vault, 'Roster', 'Lịch phục vụ')
const readData = async (rel: string) => parseNote(await readFile(join(vault, rel), 'utf8')).data as Record<string, any>
const log = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [] as string[])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const item = (win: Page, ten: string) => win.locator('.roster-list-item').filter({ has: win.locator('header b', { hasText: new RegExp(`^${ten}$`) }) })
const names = (l: ReturnType<Page['locator']>) => l.locator('.roster-person b').allInnerTexts()

test('check 8: Ban Chấp sự split Nam và nữ, 2 each; the one without a gender is asked and the answer saved on the note; columns Dâng hiến · Nam and · Nữ', async () => {
  const win = await launch()
  await win.getByRole('button', { name: 'Thêm buổi nhóm' }).click()
  await win.locator('#add-service').click()
  await win.getByLabel('Tên buổi').fill('Chúa nhật')
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  await win.getByRole('group', { name: 'Tiết mục của Chúa nhật' }).getByRole('button', { name: 'Dâng hiến', exact: true }).click()
  await win.getByRole('button', { name: 'Tiếp: Danh sách' }).click()
  const steps = win.getByRole('navigation', { name: 'Các bước đặt lịch' })
  expect(await steps.locator('b').allInnerTexts()).toEqual(['Các buổi nhóm', 'Tiết mục', 'Danh sách', 'Xem trước'])
  const dh = item(win, 'Dâng hiến')
  // The whole Ban Chấp sự into one list first, then split.
  await dh.getByLabel('Thêm cả nhóm cho Dâng hiến').selectOption({ label: 'Ban Chấp sự (Nhiệm kỳ Giả 2027-2029)' })
  await expect(dh.getByRole('status')).toHaveText('Đã thêm 5 người từ Ban Chấp sự (Nhiệm kỳ Giả 2027-2029).')
  expect(await names(dh)).toEqual(BCS.map(([n]) => n))
  await dh.getByRole('button', { name: 'Nam và nữ' }).click()
  await expect(dh.getByRole('button', { name: 'Nam và nữ' })).toHaveAttribute('aria-pressed', 'true')
  const lists = dh.locator('.roster-list')
  await expect(lists).toHaveCount(2)
  expect(await names(lists.nth(0))).toEqual(['Đinh Văn Giả', 'Hồ Văn Mẫu'])
  expect(await names(lists.nth(1))).toEqual(['Lâm Thị Thử', 'Vũ Thị Nháp'])
  // Asked, never guessed: Kha Minh Chưa is in no list until answered.
  const ask = dh.getByRole('group', { name: 'Giới tính của Kha Minh Chưa' })
  await expect(ask).toContainText('Kha Minh Chưa chưa ghi giới tính trong hồ sơ. Nam hay nữ?')
  await win.screenshot({ path: 'evidence/T-412/check8-ask.png' })
  // T-441: while someone waits, the other steps wait too (the person would be lost), with a plain sentence.
  await expect(win.getByRole('button', { name: 'Tiếp: Xem trước' })).toBeDisabled()
  await expect(win.getByText('Còn 1 người chưa biết nam hay nữ. Hãy trả lời ở trên trước khi sang bước khác.')).toBeVisible()
  await steps.getByRole('button', { name: /Xem trước/ }).click()
  await expect(win.getByRole('heading', { name: 'Danh sách', exact: true })).toBeVisible()
  await ask.getByRole('button', { name: 'Nữ', exact: true }).click()
  await expect(ask).toHaveCount(0)
  expect(await names(lists.nth(1))).toEqual(['Lâm Thị Thử', 'Vũ Thị Nháp', 'Kha Minh Chưa'])
  await expect.poll(async () => (await readData('Người/Kha Minh Chưa.md')).gioi_tinh).toBe('nữ')
  expect(await log()).toContain('Sửa giới tính [[Kha Minh Chưa]]: nữ')
  // Each side its own count: 2 (from Dâng hiến's 2).
  await expect(dh.getByRole('group', { name: 'Số người Dâng hiến · Nam mỗi lần' }).locator('output')).toHaveText('2')
  await expect(dh.getByRole('group', { name: 'Số người Dâng hiến · Nữ mỗi lần' }).locator('output')).toHaveText('2')
  await win.screenshot({ path: 'evidence/T-412/check8-lists.png' })
  await win.getByRole('button', { name: 'Tiếp: Xem trước' }).click()
  const heads = await win.locator('.roster-table thead th').allInnerTexts()
  expect(heads.map(h => h.trim())).toEqual(['Ngày', 'Dâng hiến · Nam', 'Dâng hiến · Nữ'])
  await win.getByRole('button', { name: 'Dùng lịch này' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  // The files: two parts with loc, each its own list.
  const s = await readData('Roster/Lịch phục vụ/Cách đặt lịch.md')
  const t = s.phien[0].buoi[0].tiet_muc[0]
  expect(t.phan.map((p: any) => [p.ten, p.so_nguoi, p.loc.gioi_tinh])).toEqual([['Nam', 2, 'nam'], ['Nữ', 2, 'nữ']])
  const listOf = (id: string) => s.danh_sach.find((l: any) => l.id === id).nguoi.map((p: any) => [p.nguoi, p.nguon])
  expect(listOf(t.phan[0].danh_sach)).toEqual([['[[Đinh Văn Giả]]', '[[Nhiệm kỳ Giả 2027-2029]]'], ['[[Hồ Văn Mẫu]]', '[[Nhiệm kỳ Giả 2027-2029]]']])
  expect(listOf(t.phan[1].danh_sach).map((x: string[]) => x[0])).toEqual(['[[Lâm Thị Thử]]', '[[Vũ Thị Nháp]]', '[[Kha Minh Chưa]]'])
  // The roster page: two columns, a cell has 2 places, and the Nữ cell suggests the Nữ list.
  await expect(win.locator('.roster-table thead th').nth(1)).toHaveText('Dâng hiến · Nam')
  const nu = win.locator(`[data-cell="${cellKey('b1', '2027-03-07', `l1:${t.id}:${t.phan[1].id}`)}"]`)
  await nu.click()
  const box = win.locator('dialog.roster-box')
  await expect(box.getByRole('combobox')).toHaveCount(2)
  const opts = await box.locator('datalist option').evaluateAll(os => os.map(o => (o as HTMLOptionElement).value))
  expect(opts.slice(0, 3)).toEqual(['Lâm Thị Thử', 'Vũ Thị Nháp', 'Kha Minh Chưa'])
  await win.screenshot({ path: 'evidence/T-412/check8-roster.png' })
  await box.getByRole('button', { name: 'Huỷ' }).click()
})

test('check 9: Nghỉ from 01/07 on a roster already made: not suggested from that day, still before it, names kept; a renamed person stays linked', async () => {
  const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }] }])
  data.danh_sach = [{ id: 'd1', ten: 'Hướng dẫn chương trình', nguoi: [{ nguoi: '[[Đinh Văn Giả]]', ten: 'Đinh Văn Giả' }, { nguoi: '[[Hồ Văn Mẫu]]', ten: 'Hồ Văn Mẫu' }] }]
  ;(data.phien as any)[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  const k = (d: string) => cellKey('b1', d, 'l1:t1:*')
  await writeRoster(vault, data, { 2027: { cells: { [k('2027-07-11')]: [{ text: 'Đinh Văn Giả', locked: true }], [k('2027-01-03')]: [{ text: 'Đinh Văn Giả', locked: true }] } } })
  const yearBefore = await readFile(join(dir(), '2027.md'), 'utf8'), setupBefore = await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  // A roster already made: steps 1, 2 and 4 on its last version (T-413), opened on step 4; no preview step.
  const steps = win.getByRole('navigation', { name: 'Các bước đặt lịch' })
  expect(await steps.locator('b').allInnerTexts()).toEqual(['Các buổi nhóm', 'Tiết mục', 'Danh sách'])
  const hd = item(win, 'Hướng dẫn chương trình')
  const giả = hd.locator('li').filter({ hasText: 'Đinh Văn Giả' })
  await giả.getByRole('button', { name: 'Nghỉ', exact: true }).click()
  const form = giả.getByRole('group', { name: 'Nghỉ: Đinh Văn Giả' })
  await expect(form.getByLabel('Nghỉ từ ngày')).toHaveValue('2027-02-10') // default today
  await form.getByLabel('Nghỉ từ ngày').fill('2027-07-01')
  await form.getByRole('button', { name: 'Cho nghỉ' }).click()
  await expect(giả).toContainText('Nghỉ từ 01/07/2027')
  await win.screenshot({ path: 'evidence/T-412/check9-nghi.png' })
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  const s = await readData('Roster/Lịch phục vụ/Cách đặt lịch.md')
  expect(s.danh_sach[0].nguoi[0].nghi).toEqual([{ tu: '2027-07-01' }])
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(yearBefore) // a list change touches no year file
  // A lists-only save sends a copy of the setup file to the Recycle Bin first, like every setup write (T-446).
  const bins = (await readdir(join(root, 'bin'))).map(f => f.normalize('NFC'))
  expect(bins).toEqual([expect.stringMatching(/^Cách đặt lịch \(trước khi đổi \d{4}-\d\d-\d\d \d{4}\)\.md$/)])
  expect(await readFile(join(root, 'bin', (await readdir(join(root, 'bin')))[0]), 'utf8')).toBe(setupBefore)
  expect(await log()).toContain('Lưu bản cũ vào Thùng rác: Cách đặt lịch.md')
  expect(await log()).toContain('Sửa cách đặt lịch')

  // On the roster page: suggested on 27/06, not on 04/07; the names already in the lịch stay.
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  const box = win.locator('dialog.roster-box')
  const offered = async (d: string, q: number) => {
    await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` }).click()
    await win.locator(`[data-cell="${k(d)}"]`).click()
    const v = await box.locator('datalist option').evaluateAll(os => os.map(o => (o as HTMLOptionElement).value))
    await box.getByRole('button', { name: 'Huỷ' }).click()
    return v
  }
  expect(await offered('2027-06-27', 2)).toContain('Đinh Văn Giả')
  const july = await offered('2027-07-04', 3)
  expect(july).not.toContain('Đinh Văn Giả')
  expect(july).toContain('Hồ Văn Mẫu')
  await expect(win.locator(`[data-cell="${k('2027-07-11')}"]`)).toContainText('Đinh Văn Giả')
  await win.screenshot({ path: 'evidence/T-412/check9-roster-q3.png' })

  // Cho phục vụ lại from 01/09: a dated end, the entry kept.
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const giả2 = item(win, 'Hướng dẫn chương trình').locator('li').filter({ hasText: 'Đinh Văn Giả' })
  await giả2.getByRole('button', { name: 'Cho phục vụ lại' }).first().click()
  const back = giả2.getByRole('group', { name: 'Cho phục vụ lại: Đinh Văn Giả' })
  await back.getByLabel('Phục vụ lại từ ngày').fill('2027-06-01')
  await back.getByRole('button', { name: 'Cho phục vụ lại' }).click()
  await expect(back.getByRole('alert')).toHaveText('Ngày phục vụ lại phải sau ngày bắt đầu nghỉ.')
  await back.getByLabel('Phục vụ lại từ ngày').fill('2027-09-05')
  await back.getByRole('button', { name: 'Cho phục vụ lại' }).click()
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  expect((await readData('Roster/Lịch phục vụ/Cách đặt lịch.md')).danh_sach[0].nguoi[0].nghi).toEqual([{ tu: '2027-07-01', den: '2027-09-05' }])

  // Rename Hồ Văn Mẫu in Người (Sửa, Họ tên, Lưu: the note moves): the list's link follows (renameNote rewrites links).
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('ho van mau')
  await win.locator('.people-table').getByRole('button', { name: 'Hồ Văn Mẫu', exact: true }).click()
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill('Hồ Văn Mẫu Mới')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  // He is only in a list, in no cell: the question speaks of the list alone (T-462).
  await expect(win.getByRole('alertdialog')).toContainText('"Hồ Văn Mẫu" sẽ thành "Hồ Văn Mẫu Mới" trong danh sách người phục vụ.')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Lưu và đổi tên' }).click()
  await expect(win.getByRole('heading', { name: 'Hồ Văn Mẫu Mới', exact: true })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  await expect.poll(async () => (await readData('Roster/Lịch phục vụ/Cách đặt lịch.md')).danh_sach[0].nguoi[1].nguoi).toBe('[[Hồ Văn Mẫu Mới]]')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const mau = item(win, 'Hướng dẫn chương trình').locator('li').filter({ hasText: 'Hồ Văn Mẫu' })
  await expect(mau).toContainText('Hồ Văn Mẫu Mới') // the list's name is the profile's again, so no `Hồ sơ: …` line beside it (T-462)
  await expect(mau).not.toContainText('Không thấy hồ sơ')
  await win.screenshot({ path: 'evidence/T-412/check9-rename.png' })
})

test('a split on a roster already made asks from which day; from the first day it takes away a column with names and asks first; Không ghi writes nothing', async () => {
  const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến', so_nguoi: 2 }] }])
  await writeRoster(vault, data, { 2027: { cells: { [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [{ text: 'Tên Đã Gõ', locked: true }] } } })
  const before = await Promise.all(['Cách đặt lịch.md', '2027.md'].map(f => readFile(join(dir(), f), 'utf8')))
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const dh = item(win, 'Dâng hiến')
  await dh.getByRole('button', { name: 'Nhóm tự đặt' }).click()
  await dh.getByLabel('Tên nhóm').first().fill('Thanh niên')
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  // T-413: the split is asked from a day; from the first day it reaches 03/01, and the question names that cell.
  const day = win.getByRole('alertdialog').filter({ hasText: 'Đổi từ ngày nào?' })
  await expect(day.getByLabel('Đổi từ ngày')).toHaveValue('2027-02-14') // the next meeting day after today
  await day.getByLabel('Đổi từ ngày').fill('2027-01-01')
  await day.getByRole('button', { name: 'Đổi từ ngày này' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Dâng hiến từ 03/01) trong tệp 2027.md. Tiếp tục?')
  await ask.getByRole('button', { name: 'Không ghi' }).click()
  expect(await Promise.all(['Cách đặt lịch.md', '2027.md'].map(f => readFile(join(dir(), f), 'utf8')))).toEqual(before)
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await win.getByRole('alertdialog').getByLabel('Đổi từ ngày').fill('2027-01-01')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  const y = parseNote(await readFile(join(dir(), '2027.md'), 'utf8'))
  expect(y.body).toContain('| Ngày | Dâng hiến · Thanh niên | Dâng hiến · Nhóm 2 |')
  expect(y.body).not.toContain('Tên Đã Gõ')
})

// T-441 (T-439 findings 1 to 3).
async function made(lists: Record<string, unknown>[]) {
  const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến', so_nguoi: 2 }] }])
  data.danh_sach = [{ id: 'd1', ten: 'Dâng hiến', nguoi: lists }]
  ;(data.phien as any)[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  await writeRoster(vault, data, { 2027: {} })
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  return win
}

test('Nam và nữ before the answers: Lưu waits with a sentence; nobody leaves the file, a Nghỉ entry stays', async () => {
  const win = await made([{ ten: 'Khách Một', nghi: [{ tu: '2027-03-01' }] }, { ten: 'Khách Hai' }, { nguoi: '[[Đinh Văn Giả]]', ten: 'Đinh Văn Giả' }])
  const before = await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')
  const dh = item(win, 'Dâng hiến')
  await dh.getByRole('button', { name: 'Nam và nữ' }).click()
  await expect(dh.getByText('Nam hay nữ?')).toHaveCount(2)
  const save = win.getByRole('button', { name: 'Lưu thay đổi' })
  await expect(save).toBeDisabled()
  await expect(win.getByText('Còn 2 người chưa biết nam hay nữ. Hãy trả lời ở trên trước khi lưu.')).toBeVisible()
  await expect(win.getByRole('navigation', { name: 'Các bước đặt lịch' })).toContainText('3 người trong danh sách')
  await win.screenshot({ path: 'evidence/T-441/wait-save.png' })
  expect(await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')).toBe(before)
  await dh.getByRole('group', { name: 'Giới tính của Khách Một' }).getByRole('button', { name: 'Nữ', exact: true }).click()
  await expect(save).toBeDisabled()
  await dh.getByRole('group', { name: 'Giới tính của Khách Hai' }).getByRole('button', { name: 'Nam', exact: true }).click()
  await save.click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click() // a split is asked from a day (T-413)
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  const s = await readData('Roster/Lịch phục vụ/Cách đặt lịch.md')
  // The lists of the split (from 14/02 on); the days before keep the old list d1 as it was (T-413).
  const parts = s.phien[s.phien.length - 1].buoi[0].tiet_muc[0].phan.map((p: any) => p.danh_sach)
  expect(s.danh_sach.find((l: any) => l.id === 'd1').nguoi).toHaveLength(3)
  const all = s.danh_sach.filter((l: any) => parts.includes(l.id)).flatMap((l: any) => l.nguoi)
  expect(all.map((p: any) => p.ten).sort()).toEqual(['Khách Hai', 'Khách Một', 'Đinh Văn Giả'].sort())
  expect(all.find((p: any) => p.ten === 'Khách Một').nghi).toEqual([{ tu: '2027-03-01' }])
})

test('the same free name twice in a list: Nam và nữ asks about both, no error', async () => {
  const win = await made([{ ten: 'Khách Lạ' }, { ten: 'Khách Lạ' }])
  const dh = item(win, 'Dâng hiến')
  await dh.getByRole('button', { name: 'Nam và nữ' }).click()
  await expect(dh.getByRole('button', { name: 'Nam và nữ' })).toHaveAttribute('aria-pressed', 'true')
  await expect(dh.getByText('Nam hay nữ?')).toHaveCount(2)
  await dh.getByRole('group', { name: 'Giới tính của Khách Lạ' }).first().getByRole('button', { name: 'Nam', exact: true }).click()
  await expect(dh.getByText('Nam hay nữ?')).toHaveCount(1)
})

test('two people with one name: typing it asks who, the gender answer goes on the one picked', async () => {
  await writeFile(join(vault, 'Người', 'Tô Văn Trùng.md'), serializeNote(null, { ho_ten: 'Tô Văn Trùng', ngay_sinh: '1970-01-01' }, ''))
  await writeFile(join(vault, 'Người', 'Tô Văn Trùng 2.md'), serializeNote(null, { ho_ten: 'Tô Văn Trùng', ngay_sinh: '1999-01-01' }, ''))
  const win = await made([])
  const dh = item(win, 'Dâng hiến')
  await dh.getByRole('button', { name: 'Nam và nữ' }).click()
  await dh.getByPlaceholder('Tên người…').fill('Tô Văn Trùng')
  await dh.getByRole('button', { name: 'Thêm', exact: true }).click()
  const who = dh.getByRole('group', { name: 'Đây là ai?' })
  await expect(who).toContainText('Có 2 người tên “Tô Văn Trùng” trong Người. Đây là ai?')
  await win.screenshot({ path: 'evidence/T-441/same-name.png' })
  await who.getByRole('button', { name: 'Tô Văn Trùng 2, sinh 1999' }).click()
  await dh.getByRole('group', { name: 'Giới tính của Tô Văn Trùng' }).getByRole('button', { name: 'Nữ', exact: true }).click()
  await expect(dh.getByRole('list', { name: 'Danh sách Dâng hiến · Nữ' })).toContainText('Hồ sơ: Tô Văn Trùng 2')
  await expect.poll(async () => (await readData('Người/Tô Văn Trùng 2.md')).gioi_tinh).toBe('nữ')
  expect((await readData('Người/Tô Văn Trùng.md')).gioi_tinh).toBeUndefined()
})

// T-443 (T-442 findings 1 and 2): leaving step 4 with changes not saved asks first, by every way out.
test('Về lịch phục vụ with a typed name not saved asks first; Ở lại keeps it', async () => {
  const win = await made([{ ten: 'Khách Một' }])
  const dh = item(win, 'Dâng hiến')
  await dh.getByPlaceholder('Tên người…').fill('Khách Hai')
  await dh.getByRole('button', { name: 'Thêm', exact: true }).click()
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Bỏ chữ chưa lưu?' })
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  expect(await names(dh)).toEqual(['Khách Một', 'Khách Hai'])
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.getByRole('heading', { name: 'Danh sách', exact: true })).toHaveCount(0)
})

test('an item already Nam và nữ: one typed name waiting for an answer counts as not saved; the left rail asks', async () => {
  const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến', so_nguoi: 2 }] }])
  ;(data.phien as any)[0].buoi[0].tiet_muc[0].phan = [{ id: 'p1', ten: 'Nam', so_nguoi: 2, loc: { gioi_tinh: 'nam' } }, { id: 'p2', ten: 'Nữ', so_nguoi: 2, loc: { gioi_tinh: 'nữ' } }]
  await writeRoster(vault, data, { 2027: {} })
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const dh = item(win, 'Dâng hiến')
  await dh.getByPlaceholder('Tên người…').fill('Khách Mới')
  await dh.getByRole('button', { name: 'Thêm', exact: true }).click()
  await expect(dh.getByText('Nam hay nữ?')).toHaveCount(1)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người', exact: true }).click()
  await expect(win.getByRole('alertdialog').filter({ hasText: 'Bỏ chữ chưa lưu?' })).toBeVisible()
})

// T-417 (T-440 findings 1, 2, 4, 5): keyboard and limits in step 4. Made-up names only.
test('keyboard: answering Nam hay nữ keeps the focus in the item; Escape closes the Nghỉ form back to its button', async () => {
  const win = await made([{ ten: 'Khách Một' }, { ten: 'Khách Hai' }])
  const dh = item(win, 'Dâng hiến')
  await dh.getByRole('button', { name: 'Nam và nữ' }).click()
  const nu = dh.getByRole('group', { name: 'Giới tính của Khách Một' }).getByRole('button', { name: 'Nữ', exact: true })
  await nu.focus(); await win.keyboard.press('Space')
  // The next question takes the focus, then the name field: never the page top.
  await expect(dh.getByRole('group', { name: 'Giới tính của Khách Hai' }).getByRole('button', { name: 'Nam', exact: true })).toBeFocused()
  await win.keyboard.press('Space')
  await expect(dh.getByLabel('Thêm người cho Dâng hiến')).toBeFocused()
  const nghi = dh.getByRole('button', { name: 'Nghỉ', exact: true }).first()
  await nghi.focus(); await win.keyboard.press('Enter')
  const form = dh.getByRole('group', { name: /^Nghỉ: / })
  await expect(form.getByLabel('Nghỉ từ ngày')).toBeFocused() // the form takes the focus
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
  await expect(nghi).toBeFocused()
})

test('a name at the letter limit says so; two groups with one name are marked and stop Lưu', async () => {
  const win = await made([{ ten: 'Khách Một' }])
  const dh = item(win, 'Dâng hiến')
  await dh.getByPlaceholder('Tên người…').fill('Ngô '.repeat(40))
  await expect(dh.getByText('Tối đa 120 chữ; phần dài hơn không được giữ.')).toBeVisible()
  await dh.getByPlaceholder('Tên người…').fill('')
  await dh.getByRole('button', { name: 'Nhóm tự đặt' }).click()
  const fields = dh.getByLabel('Tên nhóm')
  await fields.nth(1).fill('Nhóm 1')
  await expect(fields.nth(1)).toHaveAttribute('aria-invalid', 'true')
  await expect(dh.getByText('Tên này trùng với một nhóm ở trên. Hãy đổi tên.')).toBeVisible()
  await expect(win.getByRole('alert').filter({ hasText: 'Hai nhóm cùng tên "Nhóm 1". Hãy đổi tên một nhóm.' })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
  await fields.nth(1).fill('Nhóm thanh niên')
  await expect(dh.getByText('Tên này trùng với một nhóm ở trên. Hãy đổi tên.')).toHaveCount(0)
})
