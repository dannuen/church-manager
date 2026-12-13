// Person page (plan 3 Task 6). Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { lock, unlock } from './lock'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

const person = (rel: string, text: string) => writeFile(join(vault, 'Người', rel), text)

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await person('Phan Văn Bạn.md', '---\nho_ten: Phan Văn Bạn\nghi_chu_khac: giữ chỗ này\ntrang_thai:\n  - ten: Thân hữu\n    tu: "2024"\nnguoi_phu_trach: "[[Trần Văn Hùng]]"\n---\n')
  await person('Lê Thị Mai.md', '---\nho_ten: Lê Thị Mai\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\nGhi chú chung của Mai.\n')
  await person('Đỗ Văn Liên.md', '---\nho_ten: Đỗ Văn Liên\nnguoi_cham_soc: "[[Lê Thị Mai]]"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\nBạn của [[Lê Thị Mai]].\n')
  await person('Hỏng Tệp.md', '---\nho_ten: [Hỏng Tệp\n---\n')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, name: string, search: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const data = async (file: string) => parseNote(await readFile(join(vault, 'Người', file), 'utf8')).data
const exists = (p: string) => stat(p).then(() => true, () => false)
async function allText(dir: string): Promise<string> {
  let out = ''
  for (const f of await readdir(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) out += await readFile(join(f.parentPath, f.name), 'utf8').catch(() => '')
  return out
}

test('Tin Chúa on a Thân hữu, only for a Thân hữu; Đổi trạng thái keeps the old entry; the unknown field keeps its place', async () => {
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await expect(win.getByRole('button', { name: 'Đổi trạng thái' })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Tin Chúa', exact: true })).toHaveCount(0) // a Tín hữu never sees it
  await expect(win.locator('.people-table')).toHaveCount(0)

  await openPerson(win, 'Phan Văn Bạn', 'phan van ban')
  await expect(win.locator('.rail-item[data-module="person"]')).toHaveCount(0) // the person page is not in the rail
  await expect(win.locator('.rail-item[data-module="people"]')).toHaveAttribute('aria-current', 'page')
  await win.getByRole('button', { name: 'Tin Chúa', exact: true }).click()
  await win.getByLabel('Ngày tin Chúa').fill('2026-11-20')
  await win.getByRole('form', { name: 'Tin Chúa' }).getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.locator('.person-status')).toHaveText('Tân tín hữu')
  await expect(win.locator('.timeline li').first()).toHaveText('2026-11-20 Tin Chúa')
  await expect(win.getByRole('button', { name: 'Tin Chúa', exact: true })).toHaveCount(0)
  let d = await data('Phan Văn Bạn.md')
  expect(d.moc).toEqual([{ loai: 'Tin Chúa', ngay: '2026-11-20' }])
  expect(d.nguoi_cham_soc).toBe('[[Trần Văn Hùng]]')
  expect(Object.keys(d).indexOf('ghi_chu_khac')).toBe(1)
  expect(d.ghi_chu_khac).toBe('giữ chỗ này')

  await win.getByRole('button', { name: 'Đổi trạng thái' }).click()
  await win.getByLabel('Trạng thái mới').selectOption('Nghỉ nhóm')
  await win.getByLabel('Từ ngày').fill('2026-11')
  await win.getByRole('form', { name: 'Đổi trạng thái' }).getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.locator('.person-status')).toHaveText('Nghỉ nhóm')
  await expect(win.locator('.timeline')).toContainText('Nghỉ nhóm từ 2026-11')
  await expect(win.locator('.timeline')).toContainText('Tân tín hữu từ 2026-11-20 đến 2026-11')
  await expect(win.locator('.timeline')).toContainText('Thân hữu từ 2024 đến 2026-11-20')
  d = await data('Phan Văn Bạn.md')
  expect(d.trang_thai).toEqual([
    { ten: 'Thân hữu', tu: '2024', den: '2026-11-20' },
    { ten: 'Tân tín hữu', tu: '2026-11-20', den: '2026-11' },
    { ten: 'Nghỉ nhóm', tu: '2026-11' }
  ])
  expect(Object.keys(d).indexOf('ghi_chu_khac')).toBe(1)
})

test('private note stays in the Hub; renaming a person moves it and every [[link]] follows', async () => {
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await expect(win.getByText('Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao.')).toBeVisible()
  const secret = 'Bí mật riêng XYZ-731 chỉ Mục sư biết'
  await win.getByLabel('Ghi chú riêng').fill(secret)
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.getByText('Đã lưu.')).toBeVisible()
  const priv = join(hub, 'private', id, 'Người', 'Lê Thị Mai.md')
  expect(await readFile(priv, 'utf8')).toBe(secret)
  expect(await allText(pkg)).not.toContain('XYZ-731') // the whole church package
  const hubLog = await allText(join(hub, '_log'))
  expect(hubLog).toContain('Sửa ghi chú riêng: Người/Lê Thị Mai.md')
  expect(hubLog).not.toContain('XYZ-731')

  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  // The rename has finished only when Sửa is back: the form closes after main's renameNote returns, and main moves the
  // private note after the [[links]] are written (T-251), so the heading or a fixed link alone came too early.
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  expect(await exists(join(vault, 'Người', 'Lê Thị Mai Anh.md'))).toBe(true)
  expect(await exists(join(vault, 'Người', 'Lê Thị Mai.md'))).toBe(false)
  expect((await data('Lê Thị Mai Anh.md')).ho_ten).toBe('Lê Thị Mai Anh')
  const linker = await readFile(join(vault, 'Người', 'Đỗ Văn Liên.md'), 'utf8')
  expect(linker).toContain('nguoi_cham_soc: "[[Lê Thị Mai Anh]]"')
  expect(linker).toContain('Bạn của [[Lê Thị Mai Anh]].')
  expect(linker).not.toContain('[[Lê Thị Mai]]')
  // The private note followed the rename, and shows on the renamed page.
  expect(await readFile(join(hub, 'private', id, 'Người', 'Lê Thị Mai Anh.md'), 'utf8')).toBe(secret)
  expect(await exists(priv)).toBe(false)
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(secret)
  await expect(win.locator('.person-links')).toContainText('Đỗ Văn Liên')
  expect(await allText(pkg)).not.toContain('XYZ-731')
})

test('a broken person file shows the warning, read-only, with no Lưu or Sửa', async () => {
  const win = await launch()
  await openPerson(win, 'Hỏng Tệp', 'hong tep')
  await expect(win.getByRole('alert')).toHaveText('Ghi chú này có lỗi, hãy sửa trong Obsidian')
  await expect(win.getByRole('button', { name: 'Lưu', exact: true })).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Đổi trạng thái' })).toHaveCount(0)
})

test('unsaved typed text: Alt+← and Quay lại ask first; Ở lại keeps it, Bỏ và rời đi leaves', async () => {
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  const before = await readFile(join(vault, 'Người', 'Lê Thị Mai.md'), 'utf8')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt')
  await win.keyboard.press('Alt+ArrowLeft')
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.getByLabel('Địa chỉ')).toHaveValue('12 Lý Thường Kiệt')
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(ask).toBeVisible()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(win.getByLabel('Địa chỉ')).toHaveValue('12 Lý Thường Kiệt')
  // The rail asks too.
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Trang chủ' }).click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.locator('.page')).toHaveCount(0) // the dashboard
  expect(await readFile(join(vault, 'Người', 'Lê Thị Mai.md'), 'utf8')).toBe(before)

  // An unsaved private note asks too; with nothing typed, leaving is immediate.
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await win.getByRole('button', { name: 'Quay lại' }).click()
  await expect(win.getByRole('searchbox', { name: 'Tìm người' })).toBeVisible()
  await win.locator('.people-table').getByRole('button', { name: 'Lê Thị Mai', exact: true }).click()
  await win.getByLabel('Ghi chú riêng').fill('chưa lưu')
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('chưa lưu')
})

test('every spec §6.2 field is editable; untouched and unknown keys stay', async () => {
  const win = await launch()
  await openPerson(win, 'Phan Văn Bạn', 'phan van ban')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const fill: [string, string][] = [
    ['Danh xưng', 'Anh'], ['Tên gọi', 'Bạn'], ['Ngày sinh', '1990-05-04'], ['Ảnh', 'Người/Phan Văn Bạn.jpg'],
    ['Điện thoại', 'Nhà: 0901 234 567\n0912 000 111'], ['Email', 'ban@example.com\nban2@example.com'], ['Địa chỉ', '12 Lý Thường Kiệt'],
    ['Zalo', '0901234567'], ['Facebook', 'fb.com/ban'], ['Công ty', 'Công ty Sao'], ['Chức danh', 'Kế toán'], ['Phòng ban', 'Tài vụ'],
    ['Ngày đáng nhớ khác', 'Ngày cưới: 2015-06-01'], ['Chức vụ', 'Trưởng lão'], ['Người chăm sóc', 'Lê Thị Mai'], ['Cách gặp', 'Bạn đồng nghiệp'],
    ['Ghi chú chung', 'Thích hát.']
  ]
  for (const [label, v] of fill) await win.locator('main').getByLabel(label).fill(v) // main: the rail's Ảnh & Video also has Ảnh in its name (T-356)
  await win.getByLabel('Giới tính').selectOption('nam')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Anh Phan Văn Bạn' })).toBeVisible()
  const raw = await readFile(join(vault, 'Người', 'Phan Văn Bạn.md'), 'utf8')
  const n = parseNote(raw)
  expect(n.data).toMatchObject({
    ho_ten: 'Phan Văn Bạn', ghi_chu_khac: 'giữ chỗ này', danh_xung: 'Anh', ten_goi: 'Bạn', gioi_tinh: 'nam', ngay_sinh: '1990-05-04',
    anh: 'Người/Phan Văn Bạn.jpg', dien_thoai: [{ nhan: 'Nhà', so: '0901 234 567' }, { so: '0912 000 111' }], email: ['ban@example.com', 'ban2@example.com'],
    dia_chi: '12 Lý Thường Kiệt', zalo: '0901234567', facebook: 'fb.com/ban', cong_ty: 'Công ty Sao', chuc_danh: 'Kế toán', phong_ban: 'Tài vụ',
    ngay_rieng: [{ ten: 'Ngày cưới', ngay: '2015-06-01' }], chuc_vu: 'Trưởng lão', nguoi_phu_trach: '[[Trần Văn Hùng]]', nguoi_cham_soc: '[[Lê Thị Mai]]', cach_gap: 'Bạn đồng nghiệp',
    trang_thai: [{ ten: 'Thân hữu', tu: '2024' }]
  })
  expect(Object.keys(n.data).slice(0, 4)).toEqual(['ho_ten', 'ghi_chu_khac', 'trang_thai', 'nguoi_phu_trach'])
  expect(n.body.trim()).toBe('Thích hát.')
  await expect(win.locator('.person-facts')).toContainText(['Nhà: 0901 234 567'])
  await expect(win.locator('.person-sections')).toContainText('Ngày cưới: 2015-06-01')
})

test('an Obsidian edit just before Lưu: plain sentence, typed text kept, the edit kept, a second Lưu keeps both', async () => {
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt')
  const file = join(vault, 'Người', 'Lê Thị Mai.md')
  await writeFile(file, (await readFile(file, 'utf8')).replace('Ghi chú chung của Mai.', 'Sửa trong Obsidian.'))
  await win.getByRole('button', { name: 'Lưu', exact: true }).click() // before the watcher (300 ms) has read the edit
  await expect(win.getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng.')
  await expect(win.getByLabel('Địa chỉ')).toHaveValue('12 Lý Thường Kiệt')
  expect(await readFile(file, 'utf8')).toContain('Sửa trong Obsidian.')
  await win.waitForTimeout(800) // the screen reads the new copy
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  const after = parseNote(await readFile(file, 'utf8'))
  expect(after.data.dia_chi).toBe('12 Lý Thường Kiệt')
  expect(after.body).toContain('Sửa trong Obsidian.')

  // The private note: an edit in the Hub after the page read it is refused, the typed text stays.
  const priv = join(hub, 'private', id, 'Người', 'Lê Thị Mai.md')
  await win.getByLabel('Ghi chú riêng').fill('chữ của tôi')
  await mkdir(join(hub, 'private', id, 'Người'), { recursive: true })
  await writeFile(priv, 'sửa bên ngoài')
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.locator('.private-note').getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng.')
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('chữ của tôi')
  await expect(win.locator('.private-newer')).toHaveText('sửa bên ngoài')
  expect(await readFile(priv, 'utf8')).toBe('sửa bên ngoài')
})

test('T-85: Thử lại finishes a rename whose links were left in a broken note, once the note is repaired', async () => {
  await person('Hỏng Liên Kết.md', '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  await expect(win.getByRole('alert')).toContainText('vẫn dùng tên cũ: Hỏng Liên Kết')
  await person('Hỏng Liên Kết.md', '---\nho_ten: Hỏng Liên Kết\n---\nGặp [[Lê Thị Mai]] tuần trước.\n') // repaired in Obsidian
  await expect.poll(async () => (await data('Hỏng Liên Kết.md')).ho_ten).toBe('Hỏng Liên Kết')
  await win.waitForTimeout(800) // the app reads the repaired note
  await win.getByRole('button', { name: 'Thử lại' }).click()
  await expect(win.getByRole('button', { name: 'Thử lại' })).toHaveCount(0)
  await expect(win.getByRole('alert')).toHaveCount(0)
  expect(await readFile(join(vault, 'Người', 'Hỏng Liên Kết.md'), 'utf8')).toContain('[[Lê Thị Mai Anh]]')
})

test('T-85: no Tin Chúa button once the milestone is there; impossible dates are refused with a plain sentence', async () => {
  await person('Đã Tin.md', '---\nho_ten: Đã Tin\ntrang_thai:\n  - ten: Thân hữu\n    tu: "2024"\nmoc:\n  - loai: Tin Chúa\n    ngay: "2025"\n---\n')
  const before = await readFile(join(vault, 'Người', 'Đã Tin.md'), 'utf8')
  const win = await launch()
  await openPerson(win, 'Đã Tin', 'da tin')
  await expect(win.getByRole('button', { name: 'Đổi trạng thái' })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Tin Chúa', exact: true })).toHaveCount(0)

  await win.getByRole('button', { name: 'Đổi trạng thái' }).click()
  const st = win.getByRole('form', { name: 'Đổi trạng thái' })
  await st.getByLabel('Trạng thái mới').selectOption('Tín hữu')
  await st.getByLabel('Từ ngày').fill('2026-13')
  await st.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('alert')).toHaveText(/^Ngày chưa đúng\./)
  await st.getByRole('button', { name: 'Huỷ' }).click()
  await win.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click() // typed text: asks first

  await win.getByRole('button', { name: 'Thêm mốc' }).click()
  const m = win.getByRole('form', { name: 'Thêm mốc' })
  await m.getByLabel('Loại mốc').fill('Báp-têm')
  await m.getByLabel('Ngày').fill('2026-02-45')
  await m.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('alert')).toHaveText(/^Ngày chưa đúng\./)
  expect(await readFile(join(vault, 'Người', 'Đã Tin.md'), 'utf8')).toBe(before)
  await m.getByLabel('Ngày').fill('2026-02-28') // a real date goes through
  await m.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Thêm mốc' })).toBeVisible()
  expect((await data('Đã Tin.md')).moc).toEqual([{ loai: 'Tin Chúa', ngay: '2025' }, { loai: 'Báp-têm', ngay: '2026-02-28' }])
})

const aged = async () => {
  await person('Có Tuổi.md', '---\nho_ten: Có Tuổi\nngay_sinh: "1990"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "1996"\n---\n')
  const win = await launch()
  await openPerson(win, 'Có Tuổi', 'co tuoi')
  return win
}
test('T-92 (T-84 finding 1): the person header keeps its spaces', async () => {
  const win = await aged()
  await expect(win.locator('.person-sub')).toHaveText(/^\d+ tuổi · Tín hữu từ 1996$/)
})

test('T-92 (T-84 finding 2): a double click on Lưu in Sửa saves once, with one log line and no error', async () => {
  const win = await aged()
  const now = new Date(), log = join(vault, '_log', `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}.md`)
  const lines = async () => (await readFile(log, 'utf8').catch(() => '')).split('\n').filter(l => l.includes('Sửa người Có Tuổi')).length
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt')
  await win.getByRole('button', { name: 'Lưu', exact: true }).dblclick()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  await win.waitForTimeout(500) // a second save, if any, has time to land
  expect(await lines()).toBe(1)
  await expect(win.getByRole('alert')).toHaveCount(0)
  expect((await data('Có Tuổi.md')).dia_chi).toBe('12 Lý Thường Kiệt')
})

test('T-92 (T-84 findings 3, 4): Huỷ and Escape in Sửa ask first when text was typed; Ở lại keeps it, Bỏ chữ đã gõ closes', async () => {
  const win = await aged()
  const before = await readFile(join(vault, 'Người', 'Có Tuổi.md'), 'utf8')
  const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  const form = win.getByRole('region', { name: 'Sửa thông tin' })
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Zalo').fill('0911')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toBeVisible()
  await expect(ask).toContainText('Nếu đóng ô Sửa')
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(win.getByLabel('Zalo')).toHaveValue('0911')
  await win.getByLabel('Zalo').focus()
  await win.keyboard.press('Escape')
  await expect(ask).toBeVisible()
  await win.keyboard.press('Escape') // Escape in the question = Ở lại
  await expect(ask).toHaveCount(0)
  await expect(win.getByLabel('Zalo')).toHaveValue('0911')
  await win.getByLabel('Zalo').focus()
  await win.keyboard.press('Escape')
  await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await expect(form).toHaveCount(0)
  expect(await readFile(join(vault, 'Người', 'Có Tuổi.md'), 'utf8')).toBe(before)
  // Nothing typed: Huỷ and Escape close at once.
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await expect(form).toHaveCount(0)
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Zalo').focus()
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
  await expect(ask).toHaveCount(0)
})

test('T-94/T-96: a save the write guard refuses shows the plain sentence naming the note, writes nothing and keeps the typed text', async () => {
  // An untouched key (`chinh: *p`) shares the phone being edited: keeping it as written is impossible, so the save is refused.
  const raw = '---\nho_ten: Võ Thị Neo\ndien_thoai:\n  - &p\n    nhan: Nhà\n    so: "0901 234 567"\nchinh: *p\n---\n'
  await person('Võ Thị Neo.md', raw)
  const win = await launch()
  await openPerson(win, 'Võ Thị Neo', 'vo thi neo')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Điện thoại').fill('Quê: 0901 234 567')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('alert')).toContainText('Chưa lưu gì. Ứng dụng không lưu được ghi chú Võ Thị Neo một cách an toàn, vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây.') // T-96 sentence
  await expect(win.getByLabel('Điện thoại')).toHaveValue('Quê: 0901 234 567')
  expect(await readFile(join(vault, 'Người', 'Võ Thị Neo.md'), 'utf8')).toBe(raw)
  expect(await allText(join(vault, '_log'))).not.toContain('Võ Thị Neo')
})

test('T-100 (T-99 finding 4): Sửa puts the keyboard in the first field, so Escape with nothing typed closes it', async () => {
  const win = await aged()
  const form = win.getByRole('region', { name: 'Sửa thông tin' })
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await expect(win.getByLabel('Họ tên')).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
})

test('T-100 (T-99 finding 3): a note with an empty top part gets no status the pastor did not pick', async () => {
  await person('Tay Bảy Rỗng.md', '---\n---\nx\n')
  const win = await launch()
  await openPerson(win, 'Tay Bảy Rỗng', 'tay bay')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Họ tên').fill('Tay Bảy Rỗng')
  await win.getByLabel('Zalo').fill('0911')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  expect(await readFile(join(vault, 'Người', 'Tay Bảy Rỗng.md'), 'utf8')).toBe('---\nho_ten: Tay Bảy Rỗng\nzalo: "0911"\n---\nx\n')
})

test('T-100 (T-99 finding 2): a body typed into a CRLF note is saved with CRLF', async () => {
  await person('Tay Ba CRLF.md', '---\r\nho_ten: Tay Ba CRLF\r\ntrang_thai:\r\n  - ten: Tín hữu\r\n    tu: "2015"\r\n---\r\nDòng cũ\r\n')
  const win = await launch()
  await openPerson(win, 'Tay Ba CRLF', 'tay ba')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Ghi chú chung').fill('Dòng cũ\nDòng mới một\nDòng mới hai\n')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  expect(await readFile(join(vault, 'Người', 'Tay Ba CRLF.md'), 'utf8')).toBe('---\r\nho_ten: Tay Ba CRLF\r\ntrang_thai:\r\n  - ten: Tín hữu\r\n    tu: "2015"\r\n---\r\nDòng cũ\r\nDòng mới một\r\nDòng mới hai\r\n')
})

test('T-110: Chọn ảnh… opens the photo folder for images only, fills the path, refuses a file outside, never touches the file', async () => {
  const media = join(pkg, 'Ảnh & Video'), photo = join(media, 'Người', 'Phan Văn Bạn.jpg'), outside = join(root, 'ngoài.jpg')
  await mkdir(join(media, 'Người'), { recursive: true })
  await writeFile(photo, 'ảnh thật'); await writeFile(outside, 'x')
  // What the media folder holds before (the fake church puts its History film and photo there too, plan 9 T-353).
  const before = (await readdir(media, { recursive: true })).map(String).sort()
  expect(before).toContain(join('Người', 'Phan Văn Bạn.jpg'))
  const win = await launch()
  // The dialog is stubbed in the main process: each call answers the next path (null = cancel) and keeps the options it was given.
  const answer = (file: string | null) => app!.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = (async (_w: unknown, o: unknown) => { (globalThis as any).photoAsked = o; return file ? { canceled: false, filePaths: [file] } : { canceled: true, filePaths: [] } }) as any
  }, file)
  await openPerson(win, 'Phan Văn Bạn', 'phan van ban')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const box = win.getByLabel('Ảnh (tệp trong thư mục ảnh)'), pick = win.getByRole('button', { name: 'Chọn ảnh…' })

  await answer(photo)
  await pick.click()
  await expect(box).toHaveValue('Người/Phan Văn Bạn.jpg')
  const asked = await app!.evaluate(() => (globalThis as any).photoAsked)
  expect(asked.defaultPath).toBe(media)
  expect(asked.filters).toEqual([{ name: 'Ảnh', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic'] }])

  await answer(null)
  await pick.click()
  await expect(box).toHaveValue('Người/Phan Văn Bạn.jpg') // cancel changes nothing
  await expect(win.getByRole('alert')).toHaveCount(0)

  await answer(outside)
  await pick.click()
  await expect(win.getByRole('alert')).toHaveText('Ảnh này không nằm trong thư mục Ảnh & Video của Hội Thánh, nên ứng dụng chưa điền vào. Hãy chép ảnh vào thư mục đó rồi bấm Chọn ảnh… lần nữa. Ứng dụng không chép, không chuyển và không xoá tệp nào.')
  await expect(box).toHaveValue('Người/Phan Văn Bạn.jpg')

  await answer(photo)
  await pick.click()
  await expect(win.getByRole('alert')).toHaveCount(0) // a good pick clears the sentence
  await box.fill('Người/Bạn tự gõ.jpg') // typing by hand still works
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  expect((await data('Phan Văn Bạn.md')).anh).toBe('Người/Bạn tự gõ.jpg')
  expect(await readFile(photo, 'utf8')).toBe('ảnh thật') // never copied, moved or deleted
  expect(await readFile(outside, 'utf8')).toBe('x')
  expect((await readdir(media, { recursive: true })).map(String).sort()).toEqual(before) // nothing added or removed
})

test('T-136: Sửa on a person never overwrites an Obsidian edit made while the form was open, also after a failed Lưu', async () => {
  const CHANGED = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
  const file = join(vault, 'Người', 'Lê Thị Mai.md')
  const win = await launch()
  await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const form = win.getByRole('region', { name: 'Sửa thông tin' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng thêm ngoài Ắ.\n')
  await expect(win.locator('.person-body')).toContainText('Dòng thêm ngoài Ắ.')
  await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  // T-138: the refusal sits in the form next to Lưu and is inside the window without scrolling by hand.
  const alert = form.getByRole('alert')
  await expect(alert).toHaveText(CHANGED)
  await expect(win.locator('section.person > [role=alert]')).toHaveCount(0)
  await expect(alert).toBeInViewport({ ratio: 1 })
  const box = (await alert.boundingBox())!, vp = await win.evaluate(() => ({ w: innerWidth, h: innerHeight }))
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(vp.h)
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(vp.w)
  await win.screenshot({ path: resolve('test-results/evidence/T-138/person-refusal-in-view.png') })
  expect(await readFile(file, 'utf8')).toContain('Dòng thêm ngoài Ắ.')
  await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  await expect(alert).toHaveText(CHANGED) // still there after reading the form back
  await form.getByRole('button', { name: 'Lưu' }).click() // after the warning: saves
  await expect(form).toHaveCount(0)
  expect(parseNote(await readFile(file, 'utf8')).body).toBe('Gõ trong ứng dụng.')

  // A first Lưu that fails for another reason (file held) must not let the next Lưu save over a second outside edit.
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await form.getByLabel('Ghi chú chung').fill('Lần hai gõ.')
  await writeFile(file, (await readFile(file, 'utf8')) + 'Dòng hai ngoài.\n')
  await expect(win.locator('.person-body')).toContainText('Dòng hai ngoài.')
  await win.waitForTimeout(1000)
  const ps = await lock(file)
  try {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toHaveText(/^Không làm được việc này/)
  } finally { await unlock(ps) }
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  expect(await readFile(file, 'utf8')).toContain('Dòng hai ngoài.')
})
