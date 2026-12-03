// T-124 throwaway probe: real window, 1,000-person fake church, hand edits like Obsidian. Fake data only.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN!
const SH = join(__dirname, 'shots')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null, errs: string[] = []
const obs = (k: string, v: unknown) => console.log('OBS', k, JSON.stringify(v))

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t124-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  errs = []
})
test.afterEach(async () => { obs('errs', errs); await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

const P = (name: string, extra = '') => `---\nho_ten: ${name}\n${extra}trang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n`
const FAM = (name: string, addr: string, members: string, extra = '') => `---\nten: ${name}\ndia_chi: ${addr}\n${extra}chi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n${members}---\n`
const M = (n: string, vai = 'Chủ hộ', tu = '2018', den = '') => `  - nguoi: "[[${n}]]"\n    vai: ${vai}\n    tu: "${tu}"\n${den ? `    den: "${den}"\n` : ''}`
async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(`${m.type()}: ${m.text()}`) })
  win.on('pageerror', e => errs.push('pageerror: ' + e.message))
  await win.setViewportSize({ width: 1280, height: 900 }).catch(() => {})
  return win
}
async function openPerson(win: Page, name: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(name)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
async function openFamily(win: Page, name: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Gia đình' }).click()
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const shot = (win: Page, n: string) => win.screenshot({ path: join(SH, n + '.png') })

test('1 current family link, end membership on the family page, then Gia đình trước đây; own dia_chi kept', async () => {
  const f = join(vault, 'Người', 'Hà Thử Một.md')
  await writeFile(f, P('Hà Thử Một', 'dia_chi: Nhà riêng Ắ\nghi_chu_khac: giữ nguyên # chú thích\n'))
  await writeFile(join(vault, 'Người', 'Hà Thử Hai.md'), P('Hà Thử Hai'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Hà.md'), FAM('Gia đình Hà', '7 Hà Nội Ê', M('Hà Thử Một') + M('Hà Thử Hai', 'Con')))
  const win = await launch()
  await openPerson(win, 'Hà Thử Một')
  const fam = win.getByRole('region', { name: 'Gia đình', exact: true })
  obs('fam region', await fam.innerText()); obs('fam buttons', await fam.getByRole('button').allInnerTexts())
  obs('past region', await win.getByRole('region', { name: 'Gia đình trước đây' }).innerText())
  obs('facts', (await win.locator('.person-facts').allInnerTexts()).join(' | '))
  await shot(win, '01-person-one-family')
  // Sửa: no own address box, family address shown
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  obs('own addr boxes', await edit.getByLabel('Địa chỉ', { exact: true }).count())
  obs('family addr text', await edit.locator('.person-form-family').innerText())
  await shot(win, '02-form-hidden-address')
  await edit.getByLabel('Tên gọi').fill('Anh Một Ơ')
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await expect(edit).toHaveCount(0)
  const raw = await readFile(f, 'utf8'); obs('file after save', raw)
  expect(raw).toContain('dia_chi: Nhà riêng Ắ')
  // end the membership from the family page
  await openFamily(win, 'Gia đình Hà')
  const row = win.locator('.family-members tbody tr', { hasText: 'Hà Thử Một' })
  await row.getByRole('button', { name: 'Rời gia đình' }).click()
  await shot(win, '03-leave-prompt')
  const box = win.getByLabel('Đến ngày'); await box.fill('2024-05')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await shot(win, '04-family-after-leave')
  await win.locator('.family-members').getByRole('button', { name: 'Hà Thử Hai', exact: true }).waitFor()
  await openPerson(win, 'Hà Thử Một')
  const fam2 = win.getByRole('region', { name: 'Gia đình', exact: true })
  obs('after leave fam', await fam2.innerText())
  obs('after leave past', await win.getByRole('region', { name: 'Gia đình trước đây' }).innerText())
  obs('after leave facts', (await win.locator('.person-facts').allInnerTexts()).join(' | '))
  await shot(win, '05-person-after-leave')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const e2 = win.getByRole('region', { name: 'Sửa thông tin' })
  obs('own addr box after leave', await e2.getByLabel('Địa chỉ', { exact: true }).count())
  obs('own addr value', await e2.getByLabel('Địa chỉ', { exact: true }).inputValue().catch(() => null))
  await shot(win, '06-form-after-leave')
})

test('2 two families via hand edit while app open; both family pages list the person', async () => {
  const f = join(vault, 'Người', 'Kim Thử Hai.md')
  await writeFile(f, P('Kim Thử Hai', 'dia_chi: Nhà cũ Kim\n'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Kim A.md'), FAM('Gia đình Kim A', '1 Kim A', M('Kim Thử Hai')))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Kim B.md'), FAM('Gia đình Kim B', '2 Kim B', M('Người Khác Kim')))
  await writeFile(join(vault, 'Người', 'Người Khác Kim.md'), P('Người Khác Kim'))
  const win = await launch()
  await openPerson(win, 'Kim Thử Hai')
  obs('before fam', await win.getByRole('region', { name: 'Gia đình', exact: true }).innerText())
  await shot(win, '07-before-hand-edit')
  // Obsidian-style: add person to family B by hand while the person page is open
  await writeFile(join(vault, 'Gia đình', 'Gia đình Kim B.md'), FAM('Gia đình Kim B', '2 Kim B', M('Người Khác Kim') + M('Kim Thử Hai', 'Con', '2020')))
  await win.waitForTimeout(4000)
  const fam = win.getByRole('region', { name: 'Gia đình', exact: true })
  obs('after hand edit (no reload) fam', await fam.innerText())
  obs('alert', await fam.getByRole('alert').allInnerTexts()); obs('buttons', await fam.getByRole('button').allInnerTexts())
  await shot(win, '08-two-families-live')
  for (const n of ['Gia đình Kim A', 'Gia đình Kim B']) {
    await openFamily(win, n)
    obs('rows ' + n, await win.locator('.family-members tbody tr').allInnerTexts())
    await shot(win, '09-family-' + n.slice(-1))
  }
  // go back to person via a family link, open form
  await openPerson(win, 'Kim Thử Hai')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  obs('addr boxes', await edit.getByLabel('Địa chỉ', { exact: true }).count()); obs('family text', await edit.locator('.person-form-family').innerText())
  await shot(win, '10-two-families-form')
  await edit.getByLabel('Tên gọi').fill('Kim Hai')
  await edit.getByRole('button', { name: 'Lưu' }).click(); await expect(edit).toHaveCount(0)
  const raw = await readFile(f, 'utf8'); obs('file', raw); expect(raw).toContain('dia_chi: Nhà cũ Kim')
})

test('3 T-125: form open (no family) then a family file starts listing the person; save must not touch dia_chi', async () => {
  const f = join(vault, 'Người', 'Lâm Thử Ba.md')
  await writeFile(f, P('Lâm Thử Ba', 'dia_chi: 5 Lâm Cũ\n'))
  const win = await launch()
  await openPerson(win, 'Lâm Thử Ba')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  obs('own box before', await edit.getByLabel('Địa chỉ', { exact: true }).inputValue())
  await shot(win, '11-form-no-family')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Lâm.md'), FAM('Gia đình Lâm', '9 Lâm Mới', M('Lâm Thử Ba')))
  await win.waitForTimeout(4000)
  obs('own box after family appears', await edit.getByLabel('Địa chỉ', { exact: true }).count())
  obs('family text', await edit.locator('.person-form-family').innerText().catch(() => null))
  await shot(win, '12-form-after-family-appears')
  await edit.getByLabel('Tên gọi').fill('Lâm Ba').catch(() => {})
  await edit.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(1500)
  obs('alerts', await win.getByRole('alert').allInnerTexts()); await shot(win, '13-after-save')
  const raw = await readFile(f, 'utf8'); obs('file', raw)
  expect(raw).toContain('dia_chi: 5 Lâm Cũ')
})

test('4 T-125: typed into own address box, then a family starts listing the person: typed text not saved', async () => {
  const f = join(vault, 'Người', 'Mạc Thử Bốn.md')
  await writeFile(f, P('Mạc Thử Bốn', 'dia_chi: 6 Mạc Cũ\n'))
  const win = await launch()
  await openPerson(win, 'Mạc Thử Bốn')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const edit = win.getByRole('region', { name: 'Sửa thông tin' })
  await edit.getByLabel('Địa chỉ', { exact: true }).fill('GÕ DỞ KHÔNG ĐƯỢC LƯU')
  await writeFile(join(vault, 'Gia đình', 'Gia đình Mạc.md'), FAM('Gia đình Mạc', '8 Mạc Mới', M('Mạc Thử Bốn')))
  await win.waitForTimeout(4000)
  obs('boxes', await edit.getByLabel('Địa chỉ', { exact: true }).count()); obs('alerts', await win.getByRole('alert').allInnerTexts())
  await shot(win, '14-typed-then-family')
  await edit.getByLabel('Tên gọi').fill('Mạc Bốn').catch(() => {})
  await edit.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1500)
  await shot(win, '15-typed-then-saved')
  const raw = await readFile(f, 'utf8'); obs('file', raw)
  expect(raw).not.toContain('GÕ DỞ'); expect(raw).toContain('dia_chi: 6 Mạc Cũ')
})

test('5 no family, broken family note, reverse: family emptied while form open', async () => {
  await writeFile(join(vault, 'Người', 'Ninh Thử Lẻ.md'), P('Ninh Thử Lẻ', 'dia_chi: 1 Ninh\n'))
  await writeFile(join(vault, 'Người', 'Ninh Thử Lỗi.md'), P('Ninh Thử Lỗi', 'dia_chi: 2 Ninh\n'))
  await writeFile(join(vault, 'Gia đình', 'Gia đình Ninh Lỗi.md'), FAM('Gia đình Ninh Lỗi', '"3 Mở ngoặc', M('Ninh Thử Lỗi')))
  const win = await launch()
  await openPerson(win, 'Ninh Thử Lẻ')
  obs('no family', await win.getByRole('region', { name: 'Gia đình', exact: true }).innerText())
  obs('no family past', await win.getByRole('region', { name: 'Gia đình trước đây' }).innerText())
  await shot(win, '16-person-no-family')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  obs('own box (no family)', await win.getByLabel('Địa chỉ', { exact: true }).inputValue()); await shot(win, '17-form-no-family')
  await win.keyboard.press('Escape')
  await openPerson(win, 'Ninh Thử Lỗi')
  const bad = win.getByRole('region', { name: 'Gia đình', exact: true })
  obs('broken fam', await bad.innerText()); obs('broken buttons', await bad.getByRole('button').allInnerTexts())
  await shot(win, '18-person-broken-family')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const e = win.getByRole('region', { name: 'Sửa thông tin' })
  obs('broken: own boxes', await e.getByLabel('Địa chỉ', { exact: true }).count()); obs('broken: fam text', await e.locator('.person-form-family').innerText().catch(() => null))
  await shot(win, '19-form-broken-family')
  await e.getByLabel('Tên gọi').fill('Ninh Lỗi'); await e.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1500)
  const raw = await readFile(join(vault, 'Người', 'Ninh Thử Lỗi.md'), 'utf8'); obs('broken saved file', raw)
  expect(raw).toContain('dia_chi: 2 Ninh')
  // fix the broken family by hand: page updates
  await writeFile(join(vault, 'Gia đình', 'Gia đình Ninh Lỗi.md'), FAM('Gia đình Ninh Lỗi', '3 Ninh Sửa', M('Ninh Thử Lỗi')))
  await win.waitForTimeout(4000)
  await openPerson(win, 'Ninh Thử Lỗi')
  obs('fixed fam', await win.getByRole('region', { name: 'Gia đình', exact: true }).innerText()); await shot(win, '20-broken-fixed')
})
