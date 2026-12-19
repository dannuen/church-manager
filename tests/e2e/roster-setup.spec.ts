// Đặt lịch phục vụ (T-410; GOAL checks 1, 2, 3, 4 and 7, built on screen). The spec drives the setup steps from the blank page
// with made-up shapes and names (tests/roster-fake.ts, CONSTITUTION 13), then reads the files `Dùng lịch này` wrote.
// Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { SHAPES, CHECK3, type FakeService } from '../roster-fake'
import { parseNote, serializeNote } from '../../src/core/note'
import { readSetup } from '../../src/core/roster'
import { writeYear, cellKey, offKey } from '../../src/core/roster-file'

type Locator = ReturnType<Page['locator']>
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const DAYS = ['Chúa nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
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
  await win.evaluate(d => window.__setToday!(d), '2027-02-10')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
async function openSetup(): Promise<Page> {
  const win = await launch()
  await win.getByRole('button', { name: 'Thêm buổi nhóm' }).click()
  await expect(win.getByRole('heading', { name: 'Các buổi nhóm' })).toBeVisible()
  return win
}
const dir = () => join(vault, 'Roster', 'Lịch phục vụ')
/** From step 2 to the preview: through step 4 `Danh sách` when a service needs lists (T-412). */
async function toPreview(win: Page): Promise<void> {
  const lists = win.getByRole('button', { name: 'Tiếp: Danh sách' })
  if (await lists.count()) await lists.click()
  await win.getByRole('button', { name: 'Tiếp: Xem trước' }).click()
}
const readData = async (f: string) => parseNote(await readFile(join(dir(), f), 'utf8')).data as Record<string, any>

/** Builds one service on step 1 the way the pastor would. */
async function step1(win: Page, s: FakeService): Promise<void> {
  await win.locator('#add-service').click()
  const box = win.locator('fieldset.roster-service').last()
  await box.getByLabel('Tên buổi').fill(s.ten)
  const n = s.ngay as any
  const day = box.getByLabel('Ngày nhóm')
  if (n.kieu === 'tuan') { await day.selectOption(String(n.thu[0])); await box.getByLabel('Bao lâu một lần').selectOption(`w${n.cach ?? 1}`) }
  if (n.kieu === 'thang') {
    await day.selectOption(String(n.thu)); await box.getByLabel('Bao lâu một lần').selectOption('thang')
    await box.getByLabel('Tuần nào').selectOption(String(n.tuan[0]))
  }
  if (n.kieu === 'hang_ngay') {
    await day.selectOption('daily')
    for (const w of n.tru) await box.getByRole('group', { name: 'Những ngày nào trong tuần' }).getByRole('button', { name: DAYS[w], exact: true }).click()
  }
  if (n.kieu === 'rieng') {
    await day.selectOption('date')
    for (const d of n.ngay) { await box.getByLabel('Ngày nhóm mới').fill(d); await box.getByRole('button', { name: 'Thêm ngày' }).click() }
  }
  const le = s.le ?? [{ ten: 'Lễ sáng' }]
  for (let i = 1; i < le.length; i++) await box.getByRole('button', { name: 'Thêm một lễ' }).click()
  for (const [k, l] of le.entries()) {
    if (le.length > 1) await box.getByLabel(`Tên lễ ${k + 1}`, { exact: true }).fill(l.ten)
    if (l.gio) await box.getByLabel(le.length > 1 ? `Giờ ${l.ten}` : 'Giờ', { exact: true }).fill(l.gio)
  }
}

/** Picks one service's items on step 2: chips for suggestions, typed names otherwise, then counts and "khi". */
async function step2(win: Page, s: FakeService): Promise<void> {
  const sec = win.getByRole('region', { name: s.ten, exact: true })
  if (s.tu_nhap_het) await sec.getByLabel('Tự nhập hết').check()
  const le = s.le ?? [{ ten: 'Lễ sáng' }]
  const perSitting = s.tiet_muc.some(t => t.le)
  if (perSitting) await sec.getByRole('button', { name: 'Riêng từng lễ' }).click()
  const add = async (group: Locator, ten: string, typeLabel: string) => {
    const chip = group.getByRole('button', { name: ten, exact: true })
    if (await chip.count()) await chip.click()
    else { await sec.getByLabel(typeLabel, { exact: true }).fill(ten); await sec.getByLabel(typeLabel, { exact: true }).press('Enter') }
    await expect(group.getByRole('button', { name: ten, exact: true })).toHaveAttribute('aria-pressed', 'true')
  }
  for (const t of s.tiet_muc) {
    if (perSitting) {
      for (const k of t.le ?? le.map((_, i) => i)) {
        const label = le[k].gio ? `${le[k].ten} · ${le[k].gio}` : le[k].ten
        await add(sec.getByRole('group', { name: `Tiết mục của ${label}`, exact: true }), t.ten, `Tiết mục khác cho ${label}`)
      }
    } else await add(sec.getByRole('group', { name: `Tiết mục của ${s.ten}`, exact: true }), t.ten, 'Tiết mục khác')
    const row = sec.locator('.roster-item').filter({ has: win.locator('b', { hasText: new RegExp(`^${t.ten}`) }) })
    if (!s.tu_nhap_het) {
      const want = t.so_nguoi ?? 1
      const out = row.locator('output')
      for (let i = 0; i < 50 && Number(await out.innerText()) !== want; i++)
        await row.getByRole('button', { name: Number(await out.innerText()) < want ? 'Thêm một người' : 'Bớt một người' }).click()
      await expect(out).toHaveText(String(want))
    }
    const k = (t.khi ?? { kieu: 'moi_tuan' }) as any
    await row.getByLabel(`Khi nào có ${t.ten}`).selectOption(k.kieu === 'tuan_n' ? `tuan_${k.n}` : k.kieu)
  }
}

/** Steps 1, 2 and 7 for these services; returns after `Dùng lịch này` lands on the roster page. */
async function build(win: Page, services: FakeService[]): Promise<void> {
  for (const s of services) await step1(win, s)
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  for (const s of services) await step2(win, s)
  await toPreview(win)
  await expect(win.locator('.roster-setup [role=alert]')).toHaveCount(0)
  await win.getByRole('button', { name: 'Dùng lịch này' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
}

/** The written setup says what the shape says (names, days, sittings, items, counts, "khi", per sitting). */
async function expectWritten(services: FakeService[]): Promise<void> {
  const data = await readData('Cách đặt lịch.md')
  expect(data.loai).toBe('lich-phuc-vu')
  const got = data.phien[0].buoi.map((b: any) => ({
    ten: b.ten, ngay: b.ngay, le: b.le.length > 1 ? b.le.map((l: any) => [l.ten, l.gio]) : [b.le[0].gio], tu_nhap_het: !!b.tu_nhap_het,
    items: b.tiet_muc.map((t: any) => [t.ten, t.so_nguoi, t.khi ?? { kieu: 'moi_tuan' }, t.le && t.le.length < b.le.length ? t.le.map((id: string) => b.le.findIndex((l: any) => l.id === id)) : null]), // every sitting = absent
  }))
  const want = services.map(s => {
    const le = s.le ?? [{ ten: 'Lễ sáng' }]
    return { ten: s.ten, ngay: s.ngay, le: le.length > 1 ? le.map(l => [l.ten, l.gio]) : [le[0].gio], tu_nhap_het: !!s.tu_nhap_het,
      items: s.tiet_muc.map(t => [t.ten, s.tu_nhap_het ? 1 : t.so_nguoi ?? 1, t.khi ?? { kieu: 'moi_tuan' }, t.le ?? null]) }
  })
  expect(got).toEqual(want)
}
const heads = (t: Locator) => t.locator('thead tr:last-child th:not(.roster-date)').allInnerTexts()
const mainOf = (win: Page, name: string) => win.getByRole('region', { name, exact: true }).locator('.roster-block[data-item=""] table')

test('check 1: from the blank page, Chúa nhật with HDCT and Dâng hiến, Dùng lịch này: two columns, empty cells, kept after a restart', async () => {
  const win = await launch()
  // No template page: the blank page leads straight to step 1, which is blank too.
  await win.getByRole('button', { name: 'Thêm buổi nhóm' }).click()
  await expect(win.locator('.roster-service')).toHaveCount(0)
  const steps = win.getByRole('navigation', { name: 'Các bước đặt lịch' })
  expect(await steps.locator('b').allInnerTexts()).toEqual(['Các buổi nhóm', 'Tiết mục', 'Danh sách', 'Xem trước'])
  await expect(win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' })).toHaveAttribute('aria-current', 'page')
  // Huỷ before anything: nothing on disk.
  await steps.getByRole('button', { name: 'Huỷ' }).click()
  await expect(win.getByRole('heading', { name: 'Chưa có lịch phục vụ' })).toBeVisible()
  await win.getByRole('button', { name: 'Thêm buổi nhóm' }).click()

  const minimal: FakeService = { ten: 'Nhóm Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ ten: 'Lễ sáng', gio: '08:00' }],
    tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'Dâng hiến', so_nguoi: 2 }] }
  await step1(win, minimal)
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  await step2(win, minimal)
  // Nothing written before Dùng lịch này; Huỷ with a draft asks, and staying keeps the draft.
  await expect(readdir(dir())).rejects.toThrow()
  await steps.getByRole('button', { name: 'Huỷ' }).click()
  // The question names this page's button, not a Lưu it does not have (T-417, T-430 m1).
  await expect(win.getByRole('alertdialog')).toContainText('Bạn chưa bấm Dùng lịch này. Nếu rời trang này, các buổi nhóm vừa đặt sẽ mất.')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Ở lại' }).click()
  await toPreview(win)
  // The preview is the real roster table, before anything is written.
  expect(await heads(mainOf(win, 'Nhóm Chúa nhật'))).toEqual(['Hướng dẫn chương trình', 'Dâng hiến'])
  await expect(readdir(dir())).rejects.toThrow()
  await win.screenshot({ path: 'evidence/T-410/check1-preview.png', fullPage: true })
  await win.getByRole('button', { name: 'Dùng lịch này' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expectWritten([minimal])
  expect((await readdir(dir())).sort()).toEqual(['2027.md', 'Cách đặt lịch.md'])
  const y = await readData('2027.md')
  expect([y.loai, y.nam, y.may_xep, y.khong_xep]).toEqual(['lich-phuc-vu-nam', 2027, {}, []])

  // Restart: still there, the whole year of Sundays, two columns, every seat empty; the log has one line.
  await app!.close(); app = null
  const logs = await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))
  expect(logs.join('').split('Tạo lịch phục vụ').length - 1).toBe(1)
  const again = await launch()
  const main = mainOf(again, 'Nhóm Chúa nhật')
  expect(await heads(main)).toEqual(['Hướng dẫn chương trình', 'Dâng hiến'])
  let rows = 0
  for (const q of [1, 2, 3, 4]) {
    await again.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` }).click()
    await expect(again.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` })).toHaveAttribute('aria-pressed', 'true')
    rows += await main.locator('tbody tr[data-day]').count()
  }
  expect(rows).toBe(52)
  await expect(again.locator('.roster-slot:not(.empty)')).toHaveCount(0)
  await again.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 1' }).click()
  await again.screenshot({ path: 'evidence/T-410/check1-after-restart.png', fullPage: true })
})

// Check 2: the fourteen shapes of "Kiểu phải thử", built on screen in three drafts.
const ALL = Object.entries(SHAPES)
for (const [part, shapes] of [['1 to 5', ALL.slice(0, 5)], ['6 to 9', ALL.slice(5, 9)], ['10 to 14', ALL.slice(9)]] as const) {
  test(`check 2: shapes ${part} are built on screen and show only what each has`, async () => {
    test.setTimeout(150_000)
    const services = shapes.flatMap(([, s]) => s)
    const win = await openSetup()
    await build(win, services)
    await expectWritten(services)
    // Only what each has: every column head named, a group head per sitting only with two or more.
    expect(await win.locator('.roster-table thead th').evaluateAll(ths => ths.filter(t => !t.textContent!.trim()).length)).toBe(0)
    for (const s of services) {
      if (s.ngay.kieu === 'hang_ngay') { await expect(win.getByRole('region', { name: s.ten, exact: true }).locator('.roster-day').first()).toBeVisible(); continue }
      const sheet = win.getByRole('region', { name: s.ten, exact: true })
      if (!(await sheet.count())) continue // no meeting day this quarter (single days)
      const le = s.le ?? [{ ten: 'Lễ sáng' }]
      const main = sheet.locator('.roster-block[data-item=""] table')
      const regular = s.tiet_muc.filter(t => !t.khi)
      const want = le.flatMap((_, k) => regular.filter(t => !t.le || t.le.includes(k)).map(t => t.ten))
      expect(await heads(main), s.ten).toEqual(want)
      expect(await main.locator('th.roster-group').count(), s.ten).toBe(le.length > 1 ? le.length : 0)
      if (le.length === 1) await expect(sheet.locator('thead')).not.toContainText(le[0].ten)
    }
    await win.screenshot({ path: `evidence/T-410/check2-shapes-${part.replace(/ /g, '')}.png`, fullPage: true })
  })
}

test('check 3: Chúa nhật, Thứ Năm weekly, Thứ Tư of week 2, daily but Sunday, and 24/12, all on one page', async () => {
  test.setTimeout(120_000)
  const win = await openSetup()
  await build(win, CHECK3)
  await expectWritten(CHECK3)
  const days = (name: string) => win.getByRole('region', { name, exact: true }).locator('.roster-block[data-item=""] tbody tr[data-day]').evaluateAll(rs => rs.map(r => r.getAttribute('data-day')))
  await expect(win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 1' })).toHaveAttribute('aria-pressed', 'true')
  expect((await days('Chúa nhật')).length).toBe(13)
  expect((await days('Bồi linh')).length).toBe(12) // Thursdays 07/01 to 25/03
  expect(await days('Cầu nguyện tháng')).toEqual(['2027-01-13', '2027-02-10', '2027-03-10'])
  const daily = win.getByRole('region', { name: 'Cầu nguyện sáng', exact: true })
  await expect(daily.locator('table')).toHaveCount(0)
  await expect(daily.getByRole('region', { name: 'Tháng 1' }).locator('.roster-day')).toHaveCount(26)
  await win.screenshot({ path: 'evidence/T-410/check3-q1.png', fullPage: true })
  await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 4' }).click()
  expect(await days('Đêm Giáng Sinh')).toEqual(['2027-12-24'])
})

test('check 4: Tiệc thánh suggests đầu tháng and 5 people; every "khi" choice gives the right days in the preview', async () => {
  test.setTimeout(150_000)
  const win = await openSetup()
  const sun: FakeService = { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến', so_nguoi: 2 }] }
  await step1(win, sun)
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  await step2(win, sun)
  const sec = win.getByRole('region', { name: 'Chúa nhật', exact: true })
  await sec.getByRole('group', { name: 'Tiết mục của Chúa nhật' }).getByRole('button', { name: 'Tiệc thánh', exact: true }).click()
  const row = sec.locator('.roster-item').filter({ hasText: 'Tiệc thánh' })
  await expect(row.getByLabel('Khi nào có Tiệc thánh')).toHaveValue('dau_thang')
  await expect(row.locator('output')).toHaveText('5')
  await win.screenshot({ path: 'evidence/T-410/check4-step2.png', fullPage: true })

  const steps = win.getByRole('navigation', { name: 'Các bước đặt lịch' })
  const preview = async (khi: string, sparse: boolean) => {
    await steps.getByRole('button', { name: /Tiết mục/ }).click()
    await row.getByLabel('Khi nào có Tiệc thánh').selectOption(khi)
    if (khi === 'ngay') {
      await row.getByLabel('Thêm ngày cho Tiệc thánh').selectOption('2027-01-17')
      await row.getByLabel('Thêm ngày cho Tiệc thánh').selectOption('2027-03-21')
    }
    await steps.getByRole('button', { name: /Xem trước/ }).click()
    const sheet = win.getByRole('region', { name: 'Chúa nhật', exact: true })
    if (!sparse) {
      expect(await heads(sheet.locator('.roster-block[data-item=""] table'))).toEqual(['Dâng hiến', 'Tiệc thánh'])
      return sheet.locator('.roster-block[data-item=""] tbody tr[data-day]').evaluateAll(rs => rs.filter(r => r.querySelector('td[data-col$=":t2:*"]')).map(r => r.getAttribute('data-day')))
    }
    return sheet.locator('.roster-block[data-item="Tiệc thánh"] tbody tr[data-day]').evaluateAll(rs => rs.map(r => r.getAttribute('data-day')))
  }
  expect(await preview('dau_thang', true)).toEqual(['2027-01-03', '2027-02-07', '2027-03-07'])
  const tiec = win.locator('.roster-block[data-item="Tiệc thánh"] table')
  await expect(tiec.locator('tr[data-day="2027-02-07"] .roster-slot')).toHaveCount(5)
  await expect(win.locator('.roster-block[data-item=""] tr[data-day="2027-02-07"] .roster-note')).toHaveText('Tiệc thánh')
  await win.screenshot({ path: 'evidence/T-410/check4-preview.png', fullPage: true })
  // 12 days in the year.
  let n = 0
  for (const q of [1, 2, 3, 4]) { await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` }).click(); n += await tiec.locator('tbody tr[data-day]').count() }
  expect(n).toBe(12)
  await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 1' }).click()

  expect(await preview('tuan_2', true)).toEqual(['2027-01-10', '2027-02-14', '2027-03-14'])
  expect(await preview('tuan_4', true)).toEqual(['2027-01-24', '2027-02-28', '2027-03-28'])
  expect(await preview('cuoi_thang', true)).toEqual(['2027-01-31', '2027-02-28', '2027-03-28'])
  expect(await preview('dau_quy', true)).toEqual(['2027-01-03'])
  expect(await preview('ngay', true)).toEqual(['2027-01-17', '2027-03-21'])
  const all = await preview('moi_tuan', false)
  expect(all.length).toBe(13)
  const rest = await preview('tru_dau_thang', false)
  expect(rest.length).toBe(10)
  expect(rest).not.toContain('2027-01-03')
})

test('check 7: Tự nhập hết asks no count, and its table looks like the others', async () => {
  const win = await openSetup()
  const s = SHAPES['Tự nhập hết'][0]
  await step1(win, s)
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  await step2(win, s)
  const sec = win.getByRole('region', { name: s.ten, exact: true })
  await expect(sec.getByText('App chỉ kẻ bảng và điền ngày.')).toBeVisible()
  await expect(sec.locator('.roster-num')).toHaveCount(0) // no "how many people"
  await expect(sec.getByText('Danh sách')).toHaveCount(0)
  await win.screenshot({ path: 'evidence/T-410/check7-step2.png', fullPage: true })
  await toPreview(win)
  await win.getByRole('button', { name: 'Dùng lịch này' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  const data = await readData('Cách đặt lịch.md')
  const b = data.phien[0].buoi[0]
  expect(b.tu_nhap_het).toBe(true)
  expect(b.tiet_muc.map((t: any) => [t.ten, t.so_nguoi, t.cach_chia])).toEqual([['Máy quay', 1, { kieu: 'tu_nhap' }], ['Trình chiếu', 1, { kieu: 'tu_nhap' }]])
  const main = mainOf(win, s.ten)
  expect(await heads(main)).toEqual(['Máy quay', 'Trình chiếu'])
  await expect(main.locator('tbody tr[data-day]').first().locator('td')).toHaveCount(2)
  await expect(main.locator('tbody tr[data-day]').first().locator('td').first().locator('.roster-slot')).toHaveCount(1)
  await win.screenshot({ path: 'evidence/T-410/check7-roster.png', fullPage: true })
})

test('keyboard only: blank page to Dùng lịch này, then the roster page, every control reached with Tab and a visible focus', async () => {
  test.setTimeout(120_000)
  const win = await launch()
  const tabTo = async (target: Locator) => {
    for (let i = 0; i < 80; i++) {
      if (await target.evaluate((el: Element) => el === document.activeElement)) {
        expect(await target.evaluate((el: Element) => el.matches(':focus-visible'))).toBe(true)
        // Clearly seen (check 16): a ring of at least 2 px, an outline or a box shadow (T-417).
        expect(await target.evaluate((el: Element) => { const c = getComputedStyle(el); return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || c.boxShadow !== 'none' })).toBe(true)
        return
      }
      await win.keyboard.press('Tab')
    }
    throw new Error(`Tab never reached ${target}`)
  }
  await tabTo(win.getByRole('button', { name: 'Thêm buổi nhóm' }))
  await win.keyboard.press('Enter')
  await tabTo(win.locator('#add-service'))
  await win.keyboard.press('Enter')
  await expect(win.getByLabel('Tên buổi')).toBeFocused() // a new service puts the cursor in its name
  await win.keyboard.type('Nhóm sáng')
  await tabTo(win.getByLabel('Ngày nhóm'))
  await tabTo(win.getByRole('button', { name: 'Thêm một lễ' }))
  await win.keyboard.press('Enter')
  await expect(win.locator('.roster-num output').first()).toHaveText('2')
  await tabTo(win.getByRole('button', { name: 'Tiếp: Tiết mục' }))
  await win.keyboard.press('Enter')
  await tabTo(win.getByRole('button', { name: 'Riêng từng lễ' }))
  await win.keyboard.press('Space')
  await tabTo(win.getByRole('group', { name: 'Tiết mục của Lễ 1' }).getByRole('button', { name: 'Dâng hiến', exact: true }))
  await win.keyboard.press('Space')
  await tabTo(win.getByLabel('Tiết mục khác cho Lễ 2'))
  await win.keyboard.type('Đón khách')
  await win.keyboard.press('Enter')
  await tabTo(win.getByRole('button', { name: 'Thêm một người' }).first())
  await win.keyboard.press('Enter')
  await tabTo(win.getByLabel('Khi nào có Đón khách'))
  await tabTo(win.getByRole('button', { name: 'Tiếp: Danh sách' })) // step 4 (T-412), then on to the preview
  await win.keyboard.press('Enter')
  // Step 4 by keys (T-417): a typed name, the Nghỉ form opened and closed with Escape, the focus back on its button.
  await tabTo(win.getByLabel('Thêm người cho Dâng hiến'))
  await win.keyboard.type('Khách Bàn Phím')
  await win.keyboard.press('Enter')
  const nghi = win.getByRole('button', { name: 'Nghỉ', exact: true }).first()
  await tabTo(nghi)
  await win.keyboard.press('Enter')
  await expect(win.getByRole('group', { name: 'Nghỉ: Khách Bàn Phím' }).getByLabel('Nghỉ từ ngày')).toBeFocused()
  await win.keyboard.press('Escape')
  await expect(win.getByRole('group', { name: 'Nghỉ: Khách Bàn Phím' })).toHaveCount(0)
  await expect(nghi).toBeFocused()
  await tabTo(win.getByRole('button', { name: 'Tiếp: Xem trước' }))
  await win.keyboard.press('Enter')
  await tabTo(win.getByRole('button', { name: 'Dùng lịch này' }))
  await win.screenshot({ path: 'evidence/T-410/keyboard-focus.png' })
  await win.keyboard.press('Enter')
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  const b = (await readData('Cách đặt lịch.md')).phien[0].buoi[0]
  expect(b.tiet_muc.map((t: any) => [t.ten, t.so_nguoi, t.le.length])).toEqual([['Dâng hiến', 3, 1], ['Đón khách', 1, 1]])

  // The roster page by keys (T-417, check 16): a cell, a date, Theo tuần, Xoá lịch năm; each stop has a visible focus.
  const cell = win.locator('.roster-cell').first()
  await tabTo(cell)
  await win.keyboard.press('Enter')
  const box = win.locator('dialog.roster-box')
  await expect(box).toBeVisible()
  await win.keyboard.type('Khách Bàn Phím')
  await win.keyboard.press('Enter')
  await expect(box).toHaveCount(0)
  await expect(cell).toContainText('Khách Bàn Phím')
  await expect(cell).toBeFocused() // the focus comes back to the cell
  const day = win.locator('.roster-daybtn').nth(1)
  await tabTo(day)
  await win.keyboard.press('Enter')
  await expect(box).toBeVisible()
  await win.keyboard.press('Escape')
  await expect(box).toHaveCount(0)
  await expect(day).toBeFocused()
  await tabTo(win.getByRole('button', { name: 'Theo tuần' }))
  await win.keyboard.press('Enter')
  await expect(win.locator('.roster-week').first()).toBeVisible()
  await tabTo(win.getByRole('button', { name: 'Xoá lịch năm 2027' }))
  await win.keyboard.press('Enter')
  await expect(win.getByRole('alertdialog')).toBeVisible()
  await win.keyboard.press('Escape')
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  await win.screenshot({ path: 'evidence/T-417/keyboard-roster-page.png' })
})

// T-431 (T-429 findings 1 to 3): files already on disk when `Dùng lịch này` is pressed. Made-up names only.
const oldSetup = (items: [string, string][]) => readSetup({ loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu: '2027-01-01', buoi: [
  { id: 'b1', ten: 'Nhóm cũ', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ id: 'l1', ten: 'Lễ 1' }],
    tiet_muc: items.map(([id, ten]) => ({ id, ten, so_nguoi: 1, khi: { kieu: 'moi_tuan' } })) }] }], danh_sach: [], luat: [], nhap: [] }).setup!
/** A year file of service b1 with a "-" on 10/01, a name on 24/01 (in `col`) and a day off on 17/01; returns its text. */
async function yearOnDisk(items: [string, string][], col: string): Promise<string> {
  const y = writeYear(null, oldSetup(items), 2027, {
    [cellKey('b1', '2027-01-10', 'l1:t1:*')]: [{ text: '-', locked: true }],
    [cellKey('b1', '2027-01-24', col)]: [{ text: 'Người Thử A', locked: true }],
  }, { [offKey('b1', '2027-01-17')]: 'Bão số 3' })
  const text = serializeNote(null, y.data, y.body)
  await mkdir(dir(), { recursive: true }); await writeFile(join(dir(), '2027.md'), text)
  return text
}
/** One service "Nhóm thử" (Sunday, one sitting) with one typed item, up to step 7. */
async function oneService(win: Page): Promise<Locator> {
  await win.locator('#add-service').click()
  await win.getByLabel('Tên buổi').fill('Nhóm thử')
  await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
  await win.getByLabel('Tiết mục khác').fill('Việc thử')
  await win.getByRole('button', { name: 'Thêm', exact: true }).click()
  await toPreview(win)
  return win.getByRole('button', { name: 'Dùng lịch này' })
}

test('year file on disk, same columns: the day off, the "-" and the name stay, and nothing is asked', async () => {
  const before = await yearOnDisk([['t1', 'Việc cũ']], 'l1:t1:*')
  const win = await openSetup()
  await (await oneService(win)).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByText('Ghi lịch mới?')).toHaveCount(0)
  const after = await readFile(join(dir(), '2027.md'), 'utf8')
  for (const x of ['(nghỉ: Bão số 3)', '| 10/01 | - |', 'Người Thử A']) { expect(before).toContain(x); expect(after).toContain(x) }
})

test('year file on disk, a column goes: the question counts the name, Không ghi keeps the file, Vẫn ghi writes', async () => {
  const before = await yearOnDisk([['t1', 'Việc cũ'], ['t2', 'Việc hai']], 'l1:t2:*')
  const win = await openSetup()
  const use = await oneService(win)
  await use.click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên trong tệp 2027.md')
  await ask.getByRole('button', { name: 'Không ghi' }).click()
  await expect(win.getByText('Ghi lịch mới?')).toHaveCount(0)
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(before)
  expect(await readdir(dir())).toEqual(['2027.md'])
  await use.click()
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  const after = await readFile(join(dir(), '2027.md'), 'utf8')
  expect(after).not.toContain('Người Thử A')
  for (const x of ['(nghỉ: Bão số 3)', '| 10/01 | - |']) expect(after).toContain(x)
})

test('setup file on disk with no service: its list, its own key and its body stay, and nothing is asked', async () => {
  const before = serializeNote(null, { loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu: '2026-01-01', buoi: [] }],
    danh_sach: [{ id: 'd1', ten: 'Nhóm thử', nguoi: [{ ten: 'Người Thử A' }, { ten: 'Người Thử B' }] }], luat: [], nhap: [], ghi_chu: 'chữ của tôi' }, 'Ghi chú riêng.\n')
  await mkdir(dir(), { recursive: true }); await writeFile(join(dir(), 'Cách đặt lịch.md'), before)
  const win = await openSetup()
  await (await oneService(win)).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  const after = await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')
  for (const x of ['Người Thử A', 'Người Thử B', 'chữ của tôi', 'Ghi chú riêng.', 'Nhóm thử']) expect(after).toContain(x)
  const back = readSetup(parseNote(after).data)
  expect(back.problems).toEqual([])
  expect(back.setup!.phien.map(v => v.tu)).toEqual(['2026-01-01', '2027-01-01'])
})

test('a year file not the app\'s, or a broken setup file: Dùng lịch này is refused and nothing is written', async () => {
  await mkdir(dir(), { recursive: true })
  const foreign = '---\nloai: khac\n---\nChữ của người khác.\n'
  await writeFile(join(dir(), '2027.md'), foreign)
  let win = await openSetup()
  const use = await oneService(win)
  await expect(win.locator('.roster-setup [role=alert]')).toContainText('2027.md')
  await expect(win.locator('.roster-setup [role=alert]')).toContainText('không do ứng dụng tạo')
  await expect(use).toBeDisabled()
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(foreign)
  expect(await readdir(dir())).toEqual(['2027.md'])
  await app!.close(); app = null

  const broken = '---\nloai: lich-phuc-vu\nphien: [\n---\n'
  await writeFile(join(dir(), 'Cách đặt lịch.md'), broken)
  await rm(join(dir(), '2027.md'))
  win = await launch() // a broken setup file: the roster page says so and offers no setup at all
  await expect(win.getByRole('alert')).toContainText('Cách đặt lịch.md')
  await expect(win.getByRole('alert')).toContainText('bị lỗi')
  await expect(win.getByRole('button', { name: 'Thêm buổi nhóm' })).toHaveCount(0)
  expect(await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')).toBe(broken)
  expect(await readdir(dir())).toEqual(['Cách đặt lịch.md'])
})
