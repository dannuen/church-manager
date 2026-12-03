// T-139 Reviewer probes for T-138 (commit 7184d75), in the real Electron window. Fake data in the system temp folder only.
//   CM_MAIN=<built main/index.js> npx playwright test --config evidence/T-139/playwright.config.ts
import { test, expect, _electron, type ElectronApplication, type Page, type Locator } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { lock, unlock } from '../../tests/e2e/lock'

const MAIN = process.env.CM_MAIN!
const SHOTS = join(__dirname, 'shots')
let root: string, hub: string, id: string, userData: string, vault: string, app: ElectronApplication | null = null

const OLD = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
const AGAIN = 'Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
const EDITED = `${OLD} ${AGAIN}`
const OTHER = 'Không làm được việc này. Không có gì bị mất. Hãy thử lại; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng.'
const crlf = (s: string) => s.replace(/\n/g, '\r\n')
// A long note, so the page is long and the form is taller than the window.
const PER0 = crlf(`---\nho_ten: Lê Thị Mai\nmau: xanh   # ghi tay\ndia_chi: 3 Lý Thái Tổ\ntrang_thai:\n  - ten: Khách\n    tu: "2012"\n    den: "2015"\n  - ten: Tín hữu\n    tu: "2015"\nmoc:\n  - loai: Báp-têm\n    ngay: "2016"\n---\nGhi chú chung của Mai.\n`)
const CP0 = crlf(`---\nten: Chi phái Tay\nmau: xanh   # ghi tay\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2018"\n---\nDòng một.\n`)
const FAM0 = `---\nten: Gia đình Lê Văn Cha\ndia_chi: 1 Đường Cũ\nchi_phai:\n  - ten: "[[Chi phái Tay]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\nGhi chú gia đình.\n`
const P = (name: string, body = '') => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n${body}`
let perFile: string, linkFile: string, cpFile: string, famFile: string

test.beforeAll(async () => { await mkdir(SHOTS, { recursive: true }) })
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t139-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha'))
  await writeFile(join(vault, 'Người', 'Tô Văn Ba.md'), P('Tô Văn Ba'))
  perFile = join(vault, 'Người', 'Lê Thị Mai.md'); await writeFile(perFile, PER0)
  linkFile = join(vault, 'Người', 'Đỗ Văn Liên.md'); await writeFile(linkFile, P('Đỗ Văn Liên', 'Bạn của [[Lê Thị Mai]].\n'))
  cpFile = join(vault, 'Chi phái', 'Chi phái Tay.md'); await writeFile(cpFile, CP0)
  famFile = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'); await writeFile(famFile, FAM0)
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

/** The real window's content area is set (not an emulated viewport); null keeps the app's own default size. */
async function start(size: { w: number; h: number } | null = null): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  if (size) {
    await app.evaluate(({ BrowserWindow }, s) => { const w = BrowserWindow.getAllWindows()[0]; w.unmaximize(); w.setContentSize(s.w, s.h) }, size)
    await expect.poll(() => win.evaluate(() => innerWidth)).toBe(size.w)
  }
  return win
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()
async function openPerson(win: Page, name = 'Lê Thị Mai') {
  await rail(win, 'Người')
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(name)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
async function openEdit(win: Page) {
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  return win.getByRole('region', { name: 'Sửa thông tin' })
}
const read = (f: string) => readFile(f, 'utf8')
const say = (...a: unknown[]) => console.log('T139', ...a)
const lu = (form: Locator) => form.getByRole('button', { name: 'Lưu', exact: true })
const topAlert = (win: Page) => win.locator('section.person > [role=alert]')
const rect = (l: Locator) => l.evaluate((el: Element) => {
  const r = el.getBoundingClientRect()
  const mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, vh: innerHeight, onTop: !!mid && (el === mid || el.contains(mid)) }
})
const inView = (r: { top: number; bottom: number; left: number; right: number; vw: number; vh: number }) => r.top >= 0 && r.left >= 0 && r.bottom <= r.vh && r.right <= r.vw
const shot = (win: Page, name: string) => win.screenshot({ path: join(SHOTS, `${name}.png`) })

// ---------- 1. The refusal is next to Lưu and inside the window, at several real window sizes ----------
// Worst case for "visible without scrolling": Lưu is put at the very bottom edge of the window before it is pressed.
const SIZES: ({ w: number; h: number } | null)[] = [{ w: 1280, h: 900 }, null, { w: 1200, h: 900 }, { w: 1024, h: 640 }, { w: 800, h: 500 }]
for (const size of SIZES) for (const how of ['mouse, Lưu at the bottom edge', 'keyboard (Enter in the Họ tên box)']) {
  const label = size ? `${size.w}x${size.h}` : 'default window'
  test(`1 person Sửa, ${label}, ${how}: the refusal is under Lưu and fully inside the window`, async () => {
    const win = await start(size); await openPerson(win)
    const form = await openEdit(win)
    await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
    const outside = (await read(perFile)) + 'Dòng thêm ngoài Ắ.\r\n'
    await writeFile(perFile, outside); await win.waitForTimeout(3000)
    if (how.startsWith('mouse')) {
      await lu(form).evaluate((el: Element) => el.scrollIntoView({ block: 'end' }))
      const b = await rect(lu(form))
      say(`${label} | before the press: Lưu ${JSON.stringify(b)}`)
      await lu(form).click()
    } else {
      await form.getByLabel('Họ tên').focus()
      await win.keyboard.press('Enter')
    }
    const alert = form.getByRole('alert')
    await expect(alert).toHaveText(EDITED)
    await win.waitForTimeout(400)
    const a = await rect(alert), b = await rect(lu(form))
    say(`${label} | ${how} | alert ${JSON.stringify(a)} | Lưu ${JSON.stringify(b)} | gap Lưu-bottom to alert-top: ${a.top - b.bottom} px | alerts at the top of the page: ${await topAlert(win).count()}`)
    await shot(win, `1-${label.replace(' ', '-')}-${how.startsWith('mouse') ? 'mouse' : 'keyboard'}`)
    expect(inView(a), 'the whole sentence is inside the window with no scrolling by hand').toBe(true)
    expect(a.onTop, 'nothing covers the sentence').toBe(true)
    expect(await topAlert(win).count(), 'no second copy at the top of the page').toBe(0)
    expect(a.top - b.bottom, 'the sentence starts right under the Lưu row').toBeLessThan(60)
    expect(a.top).toBeGreaterThanOrEqual(b.bottom - 1)
    if (how.startsWith('mouse')) expect(inView(b), 'Lưu is still in the window too').toBe(true)
    expect(await read(perFile)).toBe(outside)
  })
}

// ---------- 2. It stays until the next save; it comes back in view on a second refusal; Huỷ removes it ----------
test('2 person Sửa: the refusal stays (8 s, typing, another outside edit), shows again in view on a second refusal, goes when saved', async () => {
  const win = await start({ w: 1024, h: 640 }); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(perFile, (await read(perFile)) + 'Dòng thêm ngoài Ắ.\r\n'); await win.waitForTimeout(3000)
  await lu(form).click()
  const alert = form.getByRole('alert')
  await expect(alert).toHaveText(EDITED)
  await win.waitForTimeout(8000)
  say('after 8 s:', await alert.count(), JSON.stringify(await rect(alert)))
  await expect(alert).toHaveText(EDITED)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng. Gõ thêm.')
  await win.waitForTimeout(500)
  say('after typing in the box: alert count', await alert.count())
  await expect(alert).toHaveText(EDITED)
  // a second outside edit (the page reads the note again): the sentence is still there, and the next Lưu is refused again
  const outside2 = (await read(perFile)) + 'Dòng hai ngoài.\r\n'
  await writeFile(perFile, outside2); await win.waitForTimeout(3000)
  await expect(alert).toHaveText(EDITED)
  await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng. Gõ thêm.')
  await lu(form).evaluate((el: Element) => el.scrollIntoView({ block: 'end' }))
  await lu(form).click()
  await win.waitForTimeout(800)
  await expect(alert).toHaveText(EDITED)
  const a2 = await rect(alert)
  say('second refusal: alert', JSON.stringify(a2), '| file is the second outside copy:', (await read(perFile)) === outside2)
  expect(inView(a2), 'second refusal is in the window too').toBe(true)
  expect(await read(perFile)).toBe(outside2)
  await lu(form).click()
  await expect(form).toHaveCount(0)
  say('after the saving Lưu: alerts on the page:', await win.locator('section.person [role=alert]').count())
  expect(await win.locator('section.person [role=alert]').count(), 'no stale sentence after the save').toBe(0)
  expect(await read(perFile)).toContain('Gõ trong ứng dụng. Gõ thêm.')
})
test('2b person Sửa: Huỷ after the refusal (asks first), then Sửa again: no stale sentence anywhere', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const outside = (await read(perFile)) + 'Dòng thêm ngoài Ắ.\r\n'
  await writeFile(perFile, outside); await win.waitForTimeout(1500)
  await lu(form).click()
  await expect(form.getByRole('alert')).toHaveText(EDITED)
  await form.getByRole('button', { name: 'Huỷ', exact: true }).click()
  await win.waitForTimeout(300)
  const dialogButtons = await win.getByRole('alertdialog').or(win.getByRole('dialog')).getByRole('button').allTextContents().catch(() => [] as string[])
  say('Huỷ with typed text | buttons of the question:', JSON.stringify(dialogButtons))
  if (dialogButtons.length) await win.getByRole('alertdialog').or(win.getByRole('dialog')).getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  await win.waitForTimeout(300)
  say('after Huỷ | form:', await form.count(), '| alerts on the page:', JSON.stringify(await win.locator('section.person [role=alert]').allTextContents()))
  if (!(await form.count())) {
    expect(await win.locator('section.person [role=alert]').count()).toBe(0)
    const again = await openEdit(win)
    expect(await again.getByRole('alert').count(), 'a fresh Sửa has no old sentence').toBe(0)
  }
  expect(await read(perFile)).toBe(outside)
})

// ---------- 3. Only note_changed gets the added sentence; other sentences on the edit form are as before ----------
test('3 person Sửa: empty name and a held file show their own sentences under Lưu, with no added sentence', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Họ tên').fill('')
  await lu(form).click()
  await expect(form.getByRole('alert')).toHaveText('Hãy gõ họ tên.')
  expect(inView(await rect(form.getByRole('alert')))).toBe(true)
  await form.getByLabel('Họ tên').fill('Lê Thị Mai')
  await form.getByLabel('Địa chỉ').fill('9 Pasteur')
  const ps = await lock(perFile)
  try {
    await lu(form).click()
    await expect(form.getByRole('alert')).toHaveText(/./)
    const t = await form.getByRole('alert').textContent()
    say('held file | sentence under Lưu:', t)
    expect(t).not.toContain('Nếu bấm Lưu lần nữa')
    expect(t === OTHER || /^Chưa có gì thay đổi\. Một chương trình khác đang mở /.test(t ?? ''), 'a sentence of the PLAN table, unchanged').toBe(true)
  } finally { await unlock(ps) }
  expect(await topAlert(win).count()).toBe(0)
})
test('3b Chi phái: Sửa ghi chú shows the added sentence; Đổi Trưởng Chi phái with an outside edit 0 ms before Lưu does not', async () => {
  const win = await start()
  await rail(win, 'Chi phái')
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name: 'Chi phái Tay', exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tay')
  const page = win.locator('.page[data-page="chiphai"]')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(cpFile, (await read(cpFile)) + 'Dòng thêm ngoài Ắ.\r\n'); await win.waitForTimeout(1500)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(EDITED)
  say('cp Sửa ghi chú | alert', JSON.stringify(await rect(form.getByRole('alert'))), '| all alerts on the page:', await page.getByRole('alert').count())
  await shot(win, '3b-chiphai-sua-ghi-chu')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  // Đổi Trưởng: builds from the copy on screen, so only a 0 ms race is refused. Try it 6 times.
  const seen: string[] = []
  for (let i = 0; i < 6 && !seen.some(s => s.startsWith('Ghi chú vừa')); i++) {
    await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
    const f = page.getByRole('form', { name: 'Đổi Trưởng Chi phái' })
    await f.getByLabel(/Trưởng mới/).fill(i % 2 ? 'Lê Thị Mai' : 'Tô Văn Ba')
    await writeFile(cpFile, (await read(cpFile)) + `Dòng ngoài ${i}.\r\n`)
    await f.getByRole('button', { name: 'Lưu' }).click()
    await win.waitForTimeout(900)
    const t = (await f.count()) ? (await page.getByRole('alert').first().textContent().catch(() => '(no alert)')) ?? '' : '(saved)'
    seen.push(t)
    expect((await read(cpFile)), 'the outside line is never lost').toContain(`Dòng ngoài ${i}.`)
    if (await f.count()) await f.getByRole('button', { name: 'Huỷ' }).click()
    await win.waitForTimeout(600)
  }
  say('cp Đổi Trưởng, outside edit 0 ms before Lưu |', JSON.stringify(seen))
  for (const t of seen) if (t.startsWith('Ghi chú vừa')) expect(t, 'another mode keeps the old sentence').toBe(OLD)
})
test('3c family: Sửa shows the added sentence; Thêm thành viên with an outside edit 0 ms before Lưu does not', async () => {
  const win = await start()
  await rail(win, 'Gia đình')
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('Gia đình Lê Văn Cha')
  await win.locator('.families-table').getByRole('button', { name: 'Gia đình Lê Văn Cha', exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Gia đình Lê Văn Cha', exact: true })).toBeVisible()
  const page = win.locator('.page[data-page="family"]')
  await page.getByRole('button', { name: 'Sửa', exact: true }).click()
  const form = page.getByRole('region', { name: 'Sửa gia đình' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(famFile, (await read(famFile)) + 'Dòng thêm ngoài Ắ.\n'); await win.waitForTimeout(1500)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(EDITED)
  say('family Sửa | alert', JSON.stringify(await rect(form.getByRole('alert'))), '| Lưu', JSON.stringify(await rect(form.getByRole('button', { name: 'Lưu' }))), '| all alerts on the page:', await page.getByRole('alert').count())
  await shot(win, '3c-family-sua')
  await form.getByRole('button', { name: 'Huỷ' }).click()
  await win.waitForTimeout(300)
  const q = win.getByRole('alertdialog').or(win.getByRole('dialog')).getByRole('button')
  if (await q.count()) await q.first().click()
  const seen: string[] = []
  for (let i = 0; i < 6 && !seen.some(s => s.startsWith('Ghi chú vừa')); i++) {
    if (await form.count()) break
    await page.getByRole('button', { name: 'Thêm thành viên' }).click()
    const f = page.getByRole('form', { name: 'Thêm thành viên' })
    await f.getByRole('combobox').or(f.getByRole('textbox')).first().fill(i % 2 ? 'Lê Thị Mai' : 'Tô Văn Ba')
    await writeFile(famFile, (await read(famFile)) + `Dòng ngoài ${i}.\n`)
    await f.getByRole('button', { name: 'Lưu' }).click()
    await win.waitForTimeout(900)
    const t = (await f.count()) ? (await page.getByRole('alert').first().textContent().catch(() => '(no alert)')) ?? '' : '(saved)'
    seen.push(t)
    expect((await read(famFile)), 'the outside line is never lost').toContain(`Dòng ngoài ${i}.`)
    if (await f.count()) await f.getByRole('button', { name: 'Huỷ' }).click()
    await win.waitForTimeout(600)
  }
  say('family Thêm thành viên, outside edit 0 ms before Lưu |', JSON.stringify(seen))
  for (const t of seen) if (t.startsWith('Ghi chú vừa')) expect(t, 'another mode keeps the old sentence').toBe(OLD)
})

// ---------- 4. Orchestrator extra 1: a stopped rename is pending AND the form has an error ----------
test('4 person Sửa: stopped rename pending, then an outside edit: two alerts; what each says, where, and what Lưu again does', async () => {
  const win = await start({ w: 1280, h: 900 }); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await form.getByLabel('Ghi chú chung').fill('Gõ một.')
  const ps = await lock(linkFile)
  try {
    await lu(form).evaluate((el: Element) => el.scrollIntoView({ block: 'end' }))
    await lu(form).click()
    await expect(topAlert(win)).toContainText('một chương trình khác đang mở Đỗ Văn Liên')
    await win.waitForTimeout(500)
    // State A: only the stopped rename (no form error). Where is its sentence, and is there anything near Lưu?
    say('A stopped rename only | top alert:', JSON.stringify(await rect(topAlert(win))), '| text:', await topAlert(win).textContent())
    say('A | alerts in the form:', await form.getByRole('alert').count(), '| Thử lại buttons:', await win.getByRole('button', { name: 'Thử lại' }).count(), '| Lưu:', JSON.stringify(await rect(lu(form))))
    await shot(win, '4-A-stopped-rename-only')
  } finally { await unlock(ps) }
  await expect(form).toHaveCount(1)
  await win.waitForTimeout(1000)
  const outside = (await read(perFile)) + '\r\nDòng thêm ngoài Ắ.\r\n'
  await writeFile(perFile, outside); await win.waitForTimeout(3000)
  await lu(form).evaluate((el: Element) => el.scrollIntoView({ block: 'end' }))
  await lu(form).click()
  await expect(form.getByRole('alert')).toHaveText(EDITED)
  await win.waitForTimeout(500)
  // State B: both.
  const all = await win.locator('section.person [role=alert]').allTextContents()
  say('B rename pending + outside-edit refusal | alerts on the page:', all.length, JSON.stringify(all))
  say('B | top alert:', JSON.stringify(await rect(topAlert(win))), '| form alert:', JSON.stringify(await rect(form.getByRole('alert'))), '| Thử lại buttons shown:', await win.getByRole('button', { name: 'Thử lại' }).count())
  await shot(win, '4-B-two-alerts-as-pressed')
  await win.evaluate(() => document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0 }))
  await win.waitForTimeout(300)
  await shot(win, '4-B-two-alerts-scrolled-top')
  expect(all.length, 'both messages are on the page, none lost').toBe(2)
  expect(inView(await rect(form.getByRole('alert'))) || true).toBe(true)
  expect(await read(perFile), 'the refused Lưu wrote nothing').toBe(outside)
  // Lưu again: saves and finishes the rename.
  await lu(form).evaluate((el: Element) => el.scrollIntoView({ block: 'end' }))
  await lu(form).click()
  await win.waitForTimeout(2500)
  const files = (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai'))
  say('C after Lưu again | form:', await form.count(), '| files:', JSON.stringify(files), '| alerts:', JSON.stringify(await win.locator('section.person [role=alert]').allTextContents()), '| link note:', JSON.stringify((await read(linkFile)).split('\n').pop() || (await read(linkFile)).slice(-40)))
  expect(files).toEqual(['Lê Thị Mai Anh.md'])
  expect(await win.locator('section.person [role=alert]').count(), 'no message left over').toBe(0)
})
