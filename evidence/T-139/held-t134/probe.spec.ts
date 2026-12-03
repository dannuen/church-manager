// Tester probe for T-134 (throwaway). Needs CM_MAIN. Fake data only, temp folder.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../../scripts/fake-church'

const MAIN = process.env.CM_MAIN!
const SHOTS = join(__dirname, 'shots')
const CHANGED = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t139-h134-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const w = (f: string, n: string, t: string) => writeFile(join(vault, f, `${n}.md`), t)
  const P = (name: string, extra = '', body = '') => `---\nho_ten: ${name}\nngay_sinh: "1980"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n${extra}---\n${body}`
  await w('Người', 'Tô Văn Một', P('Tô Văn Một'))
  await w('Người', 'Tô Văn Ba', P('Tô Văn Ba'))
  await w('Người', 'Lê Thị Mai', P('Lê Thị Mai', 'dia_chi: 1 Đường Cũ\n', 'Ghi chú chung của Mai.\n'))
  await w('Chi phái', 'Chi phái Tô', `---\nten: Chi phái Tô\ntruong:\n  - nguoi: "[[Tô Văn Một]]"\n    tu: "2018"\n---\nNhóm họp tối thứ Sáu.\n`)
  await w('Gia đình', 'Gia đình Tô Văn Một', `---\nten: Gia đình Tô Văn Một\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái Tô]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Tô Văn Một]]"\n    vai: Chủ hộ\n    tu: "2018"\n---\nGhi chú gia đình cũ.\n`)
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

const nav = async (label: string, head: string): Promise<Page> => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await win.setViewportSize({ width: 1200, height: 900 }).catch(() => {})
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: label }).click()
  await expect(win.getByRole('heading', { name: head, exact: true })).toBeVisible()
  return win
}
const shot = async (win: Page, name: string) => {
  await win.screenshot({ path: join(SHOTS, `${name}.png`) })
  await writeFile(join(SHOTS, `${name}.txt`), await win.locator('body').innerText())
}
const cpFile = () => join(vault, 'Chi phái', 'Chi phái Tô.md')
const faFile = () => join(vault, 'Gia đình', 'Gia đình Tô Văn Một.md')
const maiFile = () => join(vault, 'Người', 'Lê Thị Mai.md')
const append = async (f: string, s: string) => writeFile(f, (await readFile(f, 'utf8')) + s)
const sub = async (f: string, a: string, b: string) => writeFile(f, (await readFile(f, 'utf8')).replace(a, b))
const logText = async () => { let s = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8'); return s }
test.beforeAll(async () => { await mkdir(SHOTS, { recursive: true }) })

async function openCp(win: Page) {
  await win.locator('.chiphai-table tbody tr').filter({ has: win.getByRole('button', { name: 'Chi phái Tô', exact: true }) }).getByRole('button', { name: 'Chi phái Tô', exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tô')
  return win.locator('.page[data-page="chiphai"]')
}
async function openFam(win: Page) {
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('Gia đình Tô Văn Một')
  await win.locator('.families-table').getByRole('button', { name: 'Gia đình Tô Văn Một', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Tô Văn Một', exact: true })).toBeVisible()
  return win.locator('.page[data-page="family"]')
}
async function openMai(win: Page) {
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('le thi mai')
  await win.locator('.people-table').getByRole('button', { name: 'Lê Thị Mai', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Lê Thị Mai', exact: true })).toBeVisible()
}

for (const ms of [3000, 300]) {
  test(`CP same field ${ms}ms`, async () => {
    const win = await nav('Chi phái', 'Chi phái'); const page = await openCp(win)
    await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
    const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
    await form.getByLabel('Ghi chú chung').fill('Chữ pastor gõ: Họp sáng Chủ nhật.')
    await shot(win, `cp-${ms}-1-typed`)
    await append(cpFile(), 'Chữ gõ ngoài Obsidian: Họp thêm thứ Tư.\n')
    await expect(page.locator('.chiphai-body')).toContainText('Họp thêm thứ Tư.')
    await win.waitForTimeout(ms)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toHaveText(CHANGED)
    await shot(win, `cp-${ms}-2-warning`)
    expect(await readFile(cpFile(), 'utf8')).toContain('Họp thêm thứ Tư.')
    await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Chữ pastor gõ: Họp sáng Chủ nhật.')
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form).toHaveCount(0)
    await shot(win, `cp-${ms}-3-after-second-luu`)
    const t = await readFile(cpFile(), 'utf8'); console.log(`CP ${ms} FILE AFTER:\n${t}`)
    expect(t).toContain('Chữ pastor gõ'); expect(t).not.toContain('Họp thêm thứ Tư.') // same field: outside text replaced
  })
}
test('CP different field (outside edits frontmatter, typed notes)', async () => {
  const win = await nav('Chi phái', 'Chi phái'); const page = await openCp(win)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Chữ pastor gõ.')
  await sub(cpFile(), 'ten: Chi phái Tô\n', 'ten: Chi phái Tô\nphong_hop: Phòng 2 ngoài\n')
  await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  await shot(win, 'cp-diff-1-warning')
  expect(await readFile(cpFile(), 'utf8')).toContain('phong_hop: Phòng 2 ngoài')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  const t = await readFile(cpFile(), 'utf8'); console.log(`CP DIFF FILE AFTER:\n${t}`)
  expect(t).toContain('phong_hop: Phòng 2 ngoài'); expect(t).toContain('Chữ pastor gõ.')
  expect(t).toContain('nguoi: "[[Tô Văn Một]]"')
})
for (const ms of [3000, 300]) {
  test(`FAM same field (notes) ${ms}ms`, async () => {
    const win = await nav('Gia đình', 'Gia đình'); const page = await openFam(win)
    await page.getByRole('button', { name: 'Sửa', exact: true }).click()
    const edit = page.getByRole('region', { name: 'Sửa gia đình' })
    await edit.getByLabel('Ghi chú chung').fill('Chữ pastor gõ cho gia đình.')
    await shot(win, `fam-${ms}-1-typed`)
    await append(faFile(), 'Chữ gõ ngoài cho gia đình.\n')
    await expect(win.locator('body')).toContainText('Chữ gõ ngoài cho gia đình.')
    await win.waitForTimeout(ms)
    await edit.getByRole('button', { name: 'Lưu' }).click()
    await expect(edit.getByRole('alert')).toHaveText(CHANGED)
    await shot(win, `fam-${ms}-2-warning`)
    expect(await readFile(faFile(), 'utf8')).toContain('Chữ gõ ngoài cho gia đình.')
    await expect(edit.getByLabel('Ghi chú chung')).toHaveValue('Chữ pastor gõ cho gia đình.')
    await edit.getByRole('button', { name: 'Lưu' }).click()
    await expect(page.getByRole('region', { name: 'Sửa gia đình' })).toHaveCount(0)
    await shot(win, `fam-${ms}-3-after-second-luu`)
    const t = await readFile(faFile(), 'utf8'); console.log(`FAM ${ms} FILE AFTER:\n${t}`)
    expect(t).toContain('Chữ pastor gõ cho gia đình.'); expect(t).not.toContain('Chữ gõ ngoài cho gia đình.')
  })
}
test('FAM different field (typed address, outside notes)', async () => {
  const win = await nav('Gia đình', 'Gia đình'); const page = await openFam(win)
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = page.getByRole('region', { name: 'Sửa gia đình' })
  await edit.getByLabel('Địa chỉ').fill('9 Pasteur Gõ')
  await append(faFile(), 'Dòng ghi chú ngoài.\n')
  await win.waitForTimeout(3000)
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit.getByRole('alert')).toHaveText(CHANGED)
  await shot(win, 'fam-diff-1-warning')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Sửa gia đình' })).toHaveCount(0)
  const t = await readFile(faFile(), 'utf8'); console.log(`FAM DIFF FILE AFTER:\n${t}`)
  expect(t).toContain('dia_chi: 9 Pasteur Gõ'); expect(t).toContain('Dòng ghi chú ngoài.'); expect(t).toContain('Ghi chú gia đình cũ.')
})
test('PERSON different field (typed notes, outside address) and same field', async () => {
  const win = await nav('Người', 'Người'); await openMai(win)
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const form = win.getByRole('region', { name: 'Sửa thông tin' })
  await form.getByLabel('Ghi chú chung').fill('Mai: chữ gõ trong app.')
  await sub(maiFile(), 'dia_chi: 1 Đường Cũ', 'dia_chi: 99 Đường Ngoài')
  await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  await shot(win, 'person-diff-1-warning')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  let t = await readFile(maiFile(), 'utf8'); console.log(`PERSON DIFF FILE AFTER:\n${t}`)
  expect(t).toContain('dia_chi: 99 Đường Ngoài'); expect(t).toContain('Mai: chữ gõ trong app.')
  // same field
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await form.getByLabel('Ghi chú chung').fill('Mai lần hai gõ trong app.')
  await shot(win, 'person-same-1-typed')
  await append(maiFile(), 'Mai dòng ngoài Obsidian.\n')
  await expect(win.locator('.person-body')).toContainText('Mai dòng ngoài Obsidian.')
  await win.waitForTimeout(300)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  await shot(win, 'person-same-2-warning')
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form).toHaveCount(0)
  t = await readFile(maiFile(), 'utf8'); console.log(`PERSON SAME FILE AFTER:\n${t}`)
  expect(t).toContain('Mai lần hai gõ trong app.'); expect(t).not.toContain('Mai dòng ngoài Obsidian.')
})
test('Done 7 and 9 steps: Đổi Trưởng, Đổi tên, Thêm Chi phái; unknown field and past entries kept', async () => {
  await sub(cpFile(), 'ten: Chi phái Tô\n', 'ten: Chi phái Tô\nphong_hop: Phòng 2 giữ\n')
  const win = await nav('Chi phái', 'Chi phái'); let page = await openCp(win)
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  const f = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
  await f.getByLabel(/Trưởng mới/).fill('Tô Văn Ba')
  await shot(win, 'd7-1-doi-truong-form')
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('region', { name: 'Các Trưởng trước' })).toContainText('Tô Văn Một')
  await shot(win, 'd7-2-after-doi-truong')
  let t = await readFile(cpFile(), 'utf8'); console.log(`DOI TRUONG FILE:\n${t}`)
  expect(t).toContain('phong_hop: Phòng 2 giữ'); expect(t).toContain('tu: "2018"'); expect(t).toMatch(/den:/)
  await page.getByRole('button', { name: 'Đổi tên' }).click()
  const r = page.getByRole('form', { name: 'Đổi tên Chi phái' })
  await r.getByLabel(/Tên mới/).fill('Chi phái Tô Mới')
  await r.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tô Mới', { timeout: 20000 })
  await shot(win, 'd7-3-after-rename')
  t = await readFile(join(vault, 'Chi phái', 'Chi phái Tô Mới.md'), 'utf8'); console.log(`RENAMED FILE:\n${t}`)
  expect(t).toContain('phong_hop: Phòng 2 giữ')
  expect(await readFile(faFile(), 'utf8')).toContain('[[Chi phái Tô Mới]]')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Chi phái' }).click()
  await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  const a = win.getByRole('form', { name: 'Thêm Chi phái' })
  await a.getByLabel('Tên Chi phái').fill('Chi phái Thử Mới')
  await a.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByRole('button', { name: 'Chi phái Thử Mới', exact: true })).toBeVisible()
  await shot(win, 'd7-4-after-them')
  expect((await readdir(join(vault, 'Chi phái'))).includes('Chi phái Thử Mới.md')).toBe(true)
  console.log('LOG:\n' + (await logText()).split('\n').slice(-8).join('\n'))
})
