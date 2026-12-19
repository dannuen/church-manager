// Lịch phục vụ, viewing (T-409; GOAL checks 2, 3 and 4 as they show on the page). The roster files are written by the spec
// (tests/roster-fake.ts: made-up shapes and names, CONSTITUTION 13) into a fake church in a temp folder. Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { SHAPES, CHECK3, setupData, writeRoster } from '../roster-fake'
import { cellKey, offKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, hub: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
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

async function open(day = '2027-02-10'): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), day)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
const sheet = (win: Page, name: string) => win.getByRole('region', { name, exact: true })
const heads = (t: ReturnType<Page['locator']>) => t.locator('thead tr:last-child th:not(.roster-date)').allInnerTexts()
const rows = (t: ReturnType<Page['locator']>) => t.locator('tbody tr[data-day]')

test('no roster yet: the blank page with Thêm buổi nhóm only, right after Thăm viếng in the rail', async () => {
  const win = await open()
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  const names = await rail.getByRole('button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') ?? b.textContent!.trim()))
  expect(names.indexOf('Lịch phục vụ')).toBe(names.indexOf('Thăm viếng') + 1)
  await expect(rail.getByRole('button', { name: 'Lịch phục vụ' })).toHaveAttribute('aria-current', 'page')
  await expect(win.getByRole('heading', { name: 'Chưa có lịch phục vụ' })).toBeVisible()
  await expect(win.getByRole('button', { name: 'Thêm buổi nhóm' })).toBeVisible()
  // Shown only what works (T-415 adds the import): no import button, no table, no church template.
  await expect(win.getByRole('button', { name: 'Nhập lịch có sẵn' })).toHaveCount(0)
  await expect(win.locator('.roster-table')).toHaveCount(0)
  await win.screenshot({ path: 'evidence/T-409/blank.png' })
})

test('check 3 and 4: every weekday kind, daily as month grids, 24/12, Tiệc thánh first Sundays, all on one page', async () => {
  const data = setupData(CHECK3)
  // b1 Chúa nhật (l1; t1 HDCT, t2 Dâng hiến, t3 Tiệc thánh), b4 daily (l4; t6 Cầu nguyện).
  const cells = {
    [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [{ text: 'Trần Minh Khang', locked: true }],
    [cellKey('b1', '2027-01-03', 'l1:t2:*')]: [{ text: '-', locked: true }],
    [cellKey('b1', '2027-01-10', 'l1:t1:*')]: [{ text: '<b>x</b>', locked: true }],
    [cellKey('b1', '2027-01-17', 'l1:t1:*')]: [{ text: 'Lê Thu Hà', locked: true }],
    [cellKey('b4', '2027-01-05', 'l4:t6:*')]: [{ text: 'Phạm Văn Lộc', locked: true }],
  }
  await writeRoster(vault, data, { 2027: { cells, offDays: { [offKey('b1', '2027-01-17')]: 'Mưa bão' } } })
  const win = await open()

  await expect(win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 1' })).toHaveAttribute('aria-pressed', 'true')
  const sun = sheet(win, 'Chúa nhật')
  const main = sun.locator('.roster-block[data-item=""] table')
  await expect(rows(main)).toHaveCount(13)
  expect(await heads(main)).toEqual(['Hướng dẫn chương trình', 'Dâng hiến'])
  await expect(sun.locator('.roster-sub')).toHaveText('Mỗi Chúa nhật')
  // A name, a lock, the empty-on-purpose dash, text shown as text, a day off with its reason (names kept in the file).
  const jan3 = main.locator('tr[data-day="2027-01-03"]')
  await expect(jan3.locator('td').first()).toHaveText('Trần Minh Khang')
  await expect(jan3.getByRole('img', { name: 'Ô khoá' })).toHaveCount(1)
  await expect(jan3.locator('td').nth(1)).toContainText('–')
  await expect(jan3.locator('.roster-note')).toHaveText('Tiệc thánh')
  await expect(main.locator('tr[data-day="2027-01-10"] .roster-note')).toHaveCount(0)
  await expect(main.locator('tr[data-day="2027-01-10"] td').first()).toHaveText('<b>x</b>')
  await expect(main.locator('tr[data-day="2027-01-17"]')).toContainText('Nghỉ: Mưa bão')
  await expect(main.locator('tr[data-day="2027-01-17"]')).not.toContainText('Lê Thu Hà')
  // Dâng hiến has 2 seats: two slots per row.
  await expect(main.locator('tr[data-day="2027-01-24"] td').nth(1).locator('.roster-slot')).toHaveCount(2)

  // Tiệc thánh: its own list under Chúa nhật, first Sundays only, 5 seats each.
  const tiec = sun.locator('.roster-block[data-item="Tiệc thánh"] table')
  await expect(sun.getByRole('heading', { name: 'Tiệc thánh' })).toBeVisible()
  await expect(rows(tiec)).toHaveCount(3)
  expect(await rows(tiec).evaluateAll(rs => rs.map(r => r.getAttribute('data-day')))).toEqual(['2027-01-03', '2027-02-07', '2027-03-07'])
  await expect(tiec.locator('tr[data-day="2027-02-07"] .roster-slot')).toHaveCount(5)

  await expect(rows(sheet(win, 'Bồi linh').locator('table'))).toHaveCount(12)
  expect(await rows(sheet(win, 'Cầu nguyện tháng').locator('table')).evaluateAll(rs => rs.map(r => r.getAttribute('data-day')))).toEqual(['2027-01-13', '2027-02-10', '2027-03-10'])
  const daily = sheet(win, 'Cầu nguyện sáng')
  await expect(daily.locator('table')).toHaveCount(0) // month grids, not a long table
  await expect(daily.getByRole('region', { name: 'Tháng 1' }).locator('.roster-day')).toHaveCount(26)
  await expect(daily.locator('.roster-day[data-day="2027-01-05"]')).toContainText('Phạm Văn Lộc')
  await expect(daily.getByRole('region', { name: 'Tháng 1' }).locator('.roster-wd')).toHaveText(['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'], { useInnerText: true })
  await expect(sheet(win, 'Đêm Giáng Sinh')).toHaveCount(0) // not in this quarter
  await win.screenshot({ path: 'evidence/T-409/check3-q1.png', fullPage: true })

  // The whole year: 12 Tiệc thánh days, 52 Sundays (2027), 24/12 in Quý 4.
  let tiecDays = 0, sundays = 0
  for (const q of [1, 2, 3, 4]) {
    await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` }).click()
    await expect(win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` })).toHaveAttribute('aria-pressed', 'true')
    tiecDays += await rows(sun.locator('.roster-block[data-item="Tiệc thánh"] table')).count()
    sundays += await rows(main).count()
  }
  expect(tiecDays).toBe(12)
  expect(sundays).toBe(52)
  const xmas = sheet(win, 'Đêm Giáng Sinh')
  expect(await rows(xmas.locator('table')).evaluateAll(rs => rs.map(r => r.getAttribute('data-day')))).toEqual(['2027-12-24'])
  await expect(xmas.locator('.roster-sub')).toHaveText('Ngày 24/12')
  await win.screenshot({ path: 'evidence/T-409/check3-q4.png', fullPage: true })

  // The year steps; a year with no file shows the same tables with empty seats.
  await win.getByRole('button', { name: 'Năm sau' }).click()
  await expect(win.getByRole('group', { name: 'Năm' }).getByRole('heading')).toHaveText('2028')
  await expect(sun.locator('.roster-slot:not(.empty)')).toHaveCount(0)
  await win.getByRole('button', { name: 'Năm trước' }).click()

  // Theo tuần: one card a week, kept in the Hub's per-church settings.
  await win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: 'Quý 1' }).click()
  await win.getByRole('button', { name: 'Theo tuần' }).click()
  const wk = win.getByRole('article', { name: 'Tuần 04/01 – 10/01' })
  await expect(wk).toBeVisible()
  expect(await wk.locator('h4').allInnerTexts()).toEqual(['Thứ Năm 07/01 · Bồi linh', 'Chúa nhật 10/01', 'Cầu nguyện sáng'])
  await expect(win.locator('.roster-week')).toHaveCount(14) // 28/12/2026 to 04/04/2027 cut to Q1: weeks touching Q1
  const church = JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))[0].id
  expect(JSON.parse(await readFile(join(hub, '_app', 'settings', `${church}.json`), 'utf8')).roster).toEqual({ view: 'tuan' })
  await win.screenshot({ path: 'evidence/T-409/theo-tuan.png', fullPage: true })
})

test('check 2: the fourteen shapes show only what each has (columns, sittings, no empty column or word)', async () => {
  const all = Object.values(SHAPES).flat()
  await writeRoster(vault, setupData(all))
  const win = await open()
  const main = (name: string) => sheet(win, name).locator('.roster-block[data-item=""] table')
  const expectHeads = async (name: string, h: string[]) => expect(await heads(main(name)), name).toEqual(h)

  await expectHeads('Nhóm Chúa nhật', ['Hướng dẫn chương trình', 'Dâng hiến'])
  await expect(sheet(win, 'Nhóm Chúa nhật')).not.toContainText('Lễ')
  await expect(sheet(win, 'Nhóm Chúa nhật')).toContainText('Mỗi Chúa nhật · 08:00')
  await expectHeads('Thờ phượng Chúa nhật', ['Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát', 'Hát dẫn', 'Hướng dẫn chương trình', 'Dâng hiến', 'Hát dẫn', 'Chia sẻ'])
  expect(await main('Thờ phượng Chúa nhật').locator('th.roster-group').allInnerTexts()).toEqual(['Lễ 1 · 07:00', 'Lễ 2 · 09:30'])
  await expect(sheet(win, 'Thờ phượng Chúa nhật').getByRole('heading', { name: 'Tiệc thánh' })).toBeVisible()
  await expectHeads('Chúa nhật có ban hát', ['Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát'])
  await expectHeads('Chúa nhật một lễ', ['Hướng dẫn chương trình', 'Dâng hiến', 'Cầu nguyện'])
  await expect(sheet(win, 'Chúa nhật một lễ')).not.toContainText('Lễ sáng')
  await expectHeads('Hai lễ giống nhau', ['Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát', 'Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát'])
  await expectHeads('Lễ 2 gọn', ['Hướng dẫn chương trình', 'Dâng hiến', 'Chia sẻ', 'Ban hát', 'Hướng dẫn chương trình', 'Dâng hiến'])
  expect(await main('Năm lễ').locator('th.roster-group').count()).toBe(5)
  expect((await heads(main('Năm lễ'))).length).toBe(15)
  expect(await main('Ba lễ').locator('th.roster-group').allInnerTexts()).toEqual(['Lễ sớm', 'Lễ giữa', 'Lễ chiều'])
  await expectHeads('Ba lễ', ['Hướng dẫn chương trình', 'Ban hát', 'Hướng dẫn chương trình', 'Chia sẻ', 'Dâng hiến', 'Đàn'])
  await expectHeads('Chúa nhật', ['Hướng dẫn chương trình', 'Dâng hiến'])
  await expectHeads('Bồi linh Thứ Năm', ['Cầu nguyện', 'Chia sẻ'])
  await expect(sheet(win, 'Bồi linh Thứ Năm').locator('.roster-sub')).toHaveText('Mỗi Thứ Năm')
  await expect(sheet(win, 'Cầu nguyện tháng').locator('.roster-sub')).toHaveText('Thứ Tư tuần thứ 2 mỗi tháng')
  await expectHeads('Ngày truyền giảng', ['Hướng dẫn chương trình', 'Đàn'])
  await expect(sheet(win, 'Cầu nguyện hàng ngày').locator('.roster-day').first()).toBeVisible()
  await expectHeads('Thanh niên Thứ Bảy', ['Hướng dẫn chương trình', 'Hát dẫn'])
  await expectHeads('Một cột', ['Đàn'])
  await expectHeads('Ban Truyền thông', ['Máy quay', 'Trình chiếu'])
  await expect(main('Ban Truyền thông').locator('tr[data-day] td').first().locator('.roster-slot')).toHaveCount(1)
  // No empty column anywhere: every column head has a name, and no sheet has a sparse list it does not need.
  expect(await win.locator('.roster-table thead th').evaluateAll(ths => ths.filter(t => !t.textContent!.trim()).length)).toBe(0)
  expect(await win.locator('.roster-block[data-item]:not([data-item=""])').count()).toBe(1) // only Đầy đủ's Tiệc thánh
  await win.screenshot({ path: 'evidence/T-409/check2-shapes.png', fullPage: true })
})

test('a broken setup or year file is named and read only; a file that is not the app\'s is named', async () => {
  await writeRoster(vault, setupData(SHAPES['Tối giản']), { 2027: {} })
  const dir = join(vault, 'Roster', 'Lịch phục vụ')
  await writeFile(join(dir, '2027.md'), '---\nloai: lich-phuc-vu-nam\nnam: [oops\n---\n')
  await writeFile(join(dir, 'Ghi chú.md'), '---\ntitle: của tôi\n---\nchữ\n')
  const win = await open()
  await expect(win.getByRole('alert').filter({ hasText: 'Đầu tệp 2027.md (phần giữa hai dòng ---) bị lỗi' })).toBeVisible()
  await expect(win.getByRole('alert').filter({ hasText: 'Tệp Ghi chú.md trong thư mục Lịch phục vụ không do ứng dụng tạo' })).toBeVisible()
  await writeFile(join(dir, 'Cách đặt lịch.md'), '---\nloai: lich-phuc-vu\nphien: [\n---\n')
  await expect(win.getByRole('alert').filter({ hasText: 'Đầu tệp Cách đặt lịch.md (phần giữa hai dòng ---) bị lỗi' })).toBeVisible()
  await expect(win.locator('.roster-table')).toHaveCount(0)
})

// T-427 (T-425 findings 1 and 2): two notes with the same words, or two sparse items with the same name, once made the whole
// page blank (Svelte `each_key_duplicate`). Each case must name the file once and still show the roster, with no page error.
async function openWatched(): Promise<{ win: Page; errors: string[] }> {
  const errors: string[] = []
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  win.on('pageerror', e => errors.push(e.message))
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(d => window.__setToday!(d), '2027-02-10')
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return { win, errors }
}

test('Q1: the shown year file is the pastor\'s own note: named once, the roster still shows', async () => {
  await writeRoster(vault, setupData(SHAPES['Tối giản']), { 2027: {} })
  await writeFile(join(vault, 'Roster', 'Lịch phục vụ', '2027.md'), '---\ntitle: của tôi\n---\nchữ của tôi\n')
  const { win, errors } = await openWatched()
  await expect(win.getByRole('alert').filter({ hasText: 'Tệp 2027.md trong thư mục Lịch phục vụ không do ứng dụng tạo' })).toHaveCount(1)
  await expect(win.locator('.roster-table').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('Q3: two broken tables of one service: named once, the other tables still show', async () => {
  await writeRoster(vault, setupData(CHECK3), { 2027: {} })
  const f = join(vault, 'Roster', 'Lịch phục vụ', '2027.md')
  let n = 0 // the main table and the Tiệc thánh list of Chúa nhật: the first two header lines of the file
  await writeFile(f, (await readFile(f, 'utf8')).split('\n').map(l => (/^\|\s*Ngày\b/.test(l) && n++ < 2 ? l + ' thêm |' : l)).join('\n'))
  const { win, errors } = await openWatched()
  await expect(win.getByRole('alert').filter({ hasText: 'Bảng Chúa nhật trong 2027.md' })).toHaveCount(1)
  await expect(sheet(win, 'Bồi linh').locator('table')).toBeVisible()
  expect(errors).toEqual([])
})

test('R1: two sparse items with the same name in one service: both named under the date, in both views', async () => {
  await writeRoster(vault, setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Dâng hiến' },
    { ten: 'Tiệc thánh', so_nguoi: 2, khi: { kieu: 'dau_thang' } }, { ten: 'Tiệc thánh', so_nguoi: 3, khi: { kieu: 'dau_thang' } }] }]), { 2027: {} })
  const { win, errors } = await openWatched()
  const main = sheet(win, 'Chúa nhật').locator('.roster-block[data-item=""] table')
  await expect(main.locator('tr[data-day="2027-01-03"] .roster-note')).toHaveText(['Tiệc thánh', 'Tiệc thánh'])
  await win.getByRole('button', { name: 'Theo tuần' }).click()
  await expect(win.locator('.roster-week').first()).toBeVisible()
  expect(errors).toEqual([])
})
