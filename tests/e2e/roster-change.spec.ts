// Changes after first use and deletes (T-413; GOAL US5, checks 10 and 14; plan 10a "roster-setup page" and "Deletes"). A fake
// church in a temp folder with made-up names (CONSTITUTION 13). shell.trashItem is replaced in main, so the pastor's Recycle Bin
// stays as it is: a folder of the test stands in for it. Run `npm run build` first.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, chmod } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { setupData, writeRoster } from '../roster-fake'
import { parseNote } from '../../src/core/note'
import { cellKey } from '../../src/core/roster-file'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, bin: string, app: ElectronApplication | null = null
let errors: string[] = []

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData'); bin = join(root, 'bin')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(bin)
  const pkg = await makeFakeChurch(hub, { people: 6, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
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
  await win.evaluate(() => window.__setToday!('2027-03-20'))
  await app.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    shell.trashItem = (async (p: string) => { fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  }, bin)
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Lịch phục vụ' }).click()
  return win
}
const dir = () => join(vault, 'Roster', 'Lịch phục vụ')
const files = () => Promise.all(['Cách đặt lịch.md', '2027.md'].map(f => readFile(join(dir(), f), 'utf8')))
const readData = async (f: string) => parseNote(await readFile(join(dir(), f), 'utf8')).data as Record<string, any>
const log = async () => (await Promise.all((await readdir(join(vault, '_log')).catch(() => [] as string[])).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const binned = async () => (await readdir(bin)).map(f => f.normalize('NFC')).sort()
const k = (d: string, t: string) => cellKey('b1', d, `l1:${t}:*`)
const one = (text: string) => [{ text, locked: true }]

/** Chúa nhật: Organ (t1), Chụp hình 2 people (t2), Hướng dẫn chương trình (t3); then Bồi linh Thứ Năm (t4). */
async function roster() {
  await writeRoster(vault, setupData([
    { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Organ' }, { ten: 'Chụp hình', so_nguoi: 2 }, { ten: 'Hướng dẫn chương trình' }] },
    { ten: 'Bồi linh Thứ Năm', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Chia sẻ' }] }]), { 2027: { cells: {
    [k('2027-01-03', 't1')]: one('Đàn Quý Một'), [k('2027-01-03', 't2')]: [{ text: 'Thợ Ảnh A', locked: true }, { text: 'Thợ Ảnh B', locked: true }],
    [k('2027-04-04', 't1')]: one('Đàn Quý Hai'), [k('2027-04-11', 't3')]: one('Người Dẫn Giả') } } })
}
const quarter = async (win: Page, q: number) => win.getByRole('group', { name: 'Quý' }).getByRole('button', { name: `Quý ${q}` }).click()
const sheet = (win: Page) => win.locator('section.roster-sheet[data-buoi="b1"]')

test('check 10: from 01/04 Organ to Keyboard and photographers 2 to 1; quarter 1 keeps its columns and names; removing a column with names says how many and waits', async () => {
  await roster()
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const steps = win.getByRole('navigation', { name: 'Các bước đặt lịch' })
  await steps.getByRole('button', { name: /Tiết mục/ }).click()
  await win.locator('input.roster-item-name').first().fill('Keyboard')
  await win.getByRole('group', { name: 'Số người Chụp hình mỗi lần' }).getByRole('button', { name: 'Bớt một người' }).click()
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  const day = win.getByRole('alertdialog').filter({ hasText: 'Đổi từ ngày nào?' })
  await expect(day).toContainText('Những ngày trước ngày này giữ nguyên các cột và tên như cũ.')
  await expect(day.getByLabel('Đổi từ ngày')).toHaveValue('2027-03-21') // the next meeting day after 20/03
  await day.getByLabel('Đổi từ ngày').fill('2027-04-01')
  await win.screenshot({ path: 'evidence/T-413/check10-day.png' })
  await day.getByRole('button', { name: 'Đổi từ ngày này' }).click()
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  const s = await readData('Cách đặt lịch.md')
  expect(s.phien.map((v: any) => v.tu)).toEqual(['2027-01-01', '2027-04-01'])
  expect(s.phien[0].buoi[0].tiet_muc.map((t: any) => [t.ten, t.so_nguoi])).toEqual([['Organ', 1], ['Chụp hình', 2], ['Hướng dẫn chương trình', 1]])
  expect(s.phien[1].buoi[0].tiet_muc.map((t: any) => [t.ten, t.so_nguoi])).toEqual([['Keyboard', 1], ['Chụp hình', 1], ['Hướng dẫn chương trình', 1]])
  const b = await binned() // main stamps the copies with the real clock
  expect(b).toHaveLength(2)
  expect(b[0]).toMatch(/^2027 \(trước khi đổi \d{4}-\d{2}-\d{2} \d{4}\)\.md$/)
  expect(b[1]).toMatch(/^Cách đặt lịch \(trước khi đổi \d{4}-\d{2}-\d{2} \d{4}\)\.md$/)
  const l = await log()
  expect(l).toContain('Sửa cách đặt lịch từ 01/04/2027')
  expect(l).toContain('Lưu bản cũ vào Thùng rác: Cách đặt lịch.md, 2027.md')

  // The roster page: quarter 1 as before, quarter 2 with the new column.
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  await quarter(win, 1)
  await expect(sheet(win).getByRole('columnheader', { name: 'Organ', exact: true })).toBeVisible()
  await expect(sheet(win).getByRole('columnheader', { name: 'Keyboard', exact: true })).toHaveCount(0)
  await expect(win.locator(`[data-cell="${k('2027-01-03', 't1')}"]`)).toContainText('Đàn Quý Một')
  await expect(win.locator(`[data-cell="${k('2027-01-03', 't2')}"]`)).toContainText('Thợ Ảnh B')
  await win.screenshot({ path: 'evidence/T-413/check10-q1.png' })
  await quarter(win, 2)
  await expect(sheet(win).getByRole('columnheader', { name: 'Keyboard', exact: true })).toBeVisible()
  await expect(win.locator(`[data-cell="${k('2027-04-04', 't1')}"]`)).toContainText('Đàn Quý Hai')
  await win.screenshot({ path: 'evidence/T-413/check10-q2.png' })

  // Removing a column that has names: the question names how many and which; Không ghi changes nothing, then Vẫn ghi.
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await steps.getByRole('button', { name: /Tiết mục/ }).click()
  await win.getByRole('group', { name: 'Tiết mục của Chúa nhật' }).getByRole('button', { name: 'Hướng dẫn chương trình', exact: true }).click()
  const before = await files()
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(win.getByRole('alertdialog').getByLabel('Đổi từ ngày')).toHaveValue('2027-04-01') // not before the last change
  await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Hướng dẫn chương trình từ 11/04) trong tệp 2027.md. Tiếp tục?')
  await win.screenshot({ path: 'evidence/T-413/check10-loss.png' })
  await ask.getByRole('button', { name: 'Không ghi' }).click()
  expect(await files()).toEqual(before)
  await win.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(win.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  const t = await readData('Cách đặt lịch.md')
  expect(t.phien[1].buoi[0].tiet_muc.map((x: any) => x.ten)).toEqual(['Keyboard', 'Chụp hình'])
  expect(t.phien[0].buoi[0].tiet_muc.map((x: any) => x.ten)).toEqual(['Organ', 'Chụp hình', 'Hướng dẫn chương trình'])
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).not.toContain('Người Dẫn Giả')
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toContain('Đàn Quý Một')
})

test('check 10: a write that stops half way says so, the page stays unsaved and asks before leaving, the next Lưu finishes only the held file (T-449)', async () => {
  await roster()
  await writeRoster(vault, setupData([
    { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Organ' }, { ten: 'Chụp hình', so_nguoi: 2 }, { ten: 'Hướng dẫn chương trình' }] },
    { ten: 'Bồi linh Thứ Năm', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Chia sẻ' }] }]), { 2028: { cells: { [k('2028-01-02', 't1')]: one('Đàn Năm Sau') } } })
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await win.getByRole('navigation', { name: 'Các bước đặt lịch' }).getByRole('button', { name: /Tiết mục/ }).click()
  await win.getByRole('group', { name: 'Tiết mục của Chúa nhật' }).getByRole('button', { name: 'Organ', exact: true }).click()
  const save = win.locator('.roster-foot button.primary')
  const toLoss = async () => {
    await save.click()
    await win.getByRole('alertdialog').getByLabel('Đổi từ ngày').fill('2027-04-01')
    await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click()
    return win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  }
  let ask = await toLoss()
  await expect(ask).toHaveAttribute('aria-modal', 'true')
  await expect(ask).toContainText('trong tệp 2027.md')
  await expect(ask).toContainText('trong tệp 2028.md')
  await expect(ask).toContainText('Thùng rác của Windows')
  await win.keyboard.press('Escape') // focus goes back to the button that opened the questions
  await expect(ask).toHaveCount(0)
  await expect(save).toBeFocused()

  const held = join(dir(), '2028.md'), old2028 = await readFile(held, 'utf8')
  ask = await toLoss()
  await chmod(held, 0o444) // another program holds 2028.md
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  const alert = win.getByRole('alert').filter({ hasText: 'Đã lưu một phần' })
  await expect(alert).toContainText('Một chương trình khác đang mở 2028, nên còn 1 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Lưu thay đổi để làm nốt.')
  await expect(win.getByText('Chưa có gì thay đổi')).toHaveCount(0)
  await expect(save).toHaveText('Lưu thay đổi')
  await expect(save).toBeEnabled()
  expect((await readData('Cách đặt lịch.md')).phien).toHaveLength(2)
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).not.toContain('Đàn Quý Hai')
  expect(await readFile(held, 'utf8')).toBe(old2028)
  await win.screenshot({ path: 'evidence/T-449/half.png' })

  // Leaving with a part not written asks first, saying what really happens (T-451 M1), not "typed text is lost".
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  const leaveAsk = win.getByRole('alertdialog').filter({ hasText: 'Rời trang khi chưa ghi xong?' })
  await expect(leaveAsk).toContainText('Một phần chưa được ghi: 2028.md. Nếu rời trang, lịch năm đó giữ kiểu cũ và tên trong cột cũ sẽ chưa hiện trên trang. Mở lại Đặt lịch rồi Lưu để làm nốt.')
  await expect(leaveAsk).not.toContainText('chữ vừa gõ')
  await leaveAsk.getByRole('button', { name: 'Ở lại' }).click()

  // The program lets go; the next Lưu asks again for what 2028.md loses, and writes only it.
  await chmod(held, 0o666)
  await save.click()
  ask = win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md.')
  await expect(ask).not.toContainText('2027.md')
  const set1 = await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8'), y1 = await readFile(join(dir(), '2027.md'), 'utf8')
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(save).toHaveText('Đã lưu')
  await expect(win.getByRole('alert').filter({ hasText: 'Đã lưu một phần' })).toHaveCount(0)
  expect(await readFile(held, 'utf8')).not.toContain('Đàn Năm Sau')
  expect(await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')).toBe(set1)
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(y1)
  const l = await log()
  expect(l.match(/Lưu bản cũ vào Thùng rác/g)).toHaveLength(1) // 2028.md was copied before its first try and has not changed since
  expect(l).toContain('Lưu bản cũ vào Thùng rác: Cách đặt lịch.md, 2027.md, 2028.md')
  expect(l.match(/Sửa cách đặt lịch từ 01\/04\/2027/g)).toHaveLength(1)
  expect(await binned()).toHaveLength(3)
})

// T-452: the T-449 stop (Organ out from 01/04/2027, 2028.md held by another program, Đàn Năm Sau in its Organ column).
async function rosterHalf() {
  await roster()
  await writeRoster(vault, setupData([
    { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Organ' }, { ten: 'Chụp hình', so_nguoi: 2 }, { ten: 'Hướng dẫn chương trình' }] },
    { ten: 'Bồi linh Thứ Năm', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Chia sẻ' }] }]), { 2028: { cells: { [k('2028-01-02', 't1')]: one('Đàn Năm Sau') } } })
}
async function halfWay(win: Page) {
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await win.getByRole('navigation', { name: 'Các bước đặt lịch' }).getByRole('button', { name: /Tiết mục/ }).click()
  await win.getByRole('group', { name: 'Tiết mục của Chúa nhật' }).getByRole('button', { name: 'Organ', exact: true }).click()
  await win.locator('.roster-foot button.primary').click()
  await win.getByRole('alertdialog').getByLabel('Đổi từ ngày').fill('2027-04-01')
  await win.getByRole('alertdialog').getByRole('button', { name: 'Đổi từ ngày này' }).click()
  await chmod(join(dir(), '2028.md'), 0o444)
  await win.getByRole('alertdialog').getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(win.getByRole('alert').filter({ hasText: 'Đã lưu một phần' })).toBeVisible()
}
const free28 = () => chmod(join(dir(), '2028.md'), 0o666)
/** A name typed from outside the app (as Obsidian would) into the Organ column of the 2028 row of `dm`. */
async function typeOutside(dm: string, name: string) {
  const f = join(dir(), '2028.md'), lines = (await readFile(f, 'utf8')).split('\n')
  const model = lines.find(l => l.includes('Đàn Năm Sau'))!.split('|')[2]
  const i = lines.findIndex(l => l.startsWith('|') && l.split('|')[1].includes(dm))
  const cells = lines[i].split('|'); cells[2] = model.replace('Đàn Năm Sau', name); lines[i] = cells.join('|')
  await writeFile(f, lines.join('\n'))
}

test('check 10: after leaving a half-way save, the roster page says what 2028 cannot show and Lưu thay đổi finishes it (T-452, T-451 M1)', async () => {
  await rosterHalf()
  const win = await launch()
  await halfWay(win)
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  await win.getByRole('alertdialog').getByRole('button', { name: 'Vẫn rời đi' }).click()
  await free28()
  await win.getByRole('button', { name: 'Năm sau' }).click()
  await quarter(win, 1)
  await expect(win.getByRole('status').filter({ hasText: 'Năm 2028 còn kiểu cũ' })).toHaveText('Năm 2028 còn kiểu cũ: 1 ô đã có tên trong tệp 2028.md chưa hiện trên trang. Mở Đặt lịch rồi bấm Lưu thay đổi để làm nốt.')
  await expect(win.getByRole('alert')).toHaveCount(0) // one plain sentence, no alert
  await win.screenshot({ path: 'evidence/T-452/m1-roster-2028.png' })

  const set1 = await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8'), y27 = await readFile(join(dir(), '2027.md'), 'utf8')
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  const save = win.locator('.roster-foot button.primary')
  await expect(save).toHaveText('Lưu thay đổi')
  await expect(win.getByRole('status').filter({ hasText: 'còn kiểu cũ' })).toContainText('Năm 2028 còn kiểu cũ')
  await save.click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md. Tiếp tục?')
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(save).toHaveText('Đã lưu')
  expect(await readFile(join(dir(), '2028.md'), 'utf8')).not.toContain('Đàn Năm Sau')
  expect(await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')).toBe(set1) // the setup was already new: not written again
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(y27)
  expect(await log()).toContain('Ghi nốt lịch năm theo cách đặt lịch')
  await win.getByRole('button', { name: 'Về lịch phục vụ' }).click()
  await win.getByRole('button', { name: 'Năm sau' }).click()
  await expect(win.getByRole('status').filter({ hasText: 'còn kiểu cũ' })).toHaveCount(0)
})

test('check 10: a Xoá buổi after a half-way save writes the file left too, and only then says Đã lưu (T-452, T-451 M2)', async () => {
  await rosterHalf()
  const win = await launch()
  await halfWay(win)
  await free28()
  await win.getByRole('navigation', { name: 'Các bước đặt lịch' }).getByRole('button', { name: /Các buổi nhóm/ }).click()
  await win.locator('fieldset.roster-service').nth(1).getByRole('button', { name: 'Xoá buổi' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Xoá buổi Bồi linh Thứ Năm?' })
  await ask.getByLabel('Từ ngày').fill('2029-01-04')
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md') // no longer "Không mất ô nào"
  await ask.getByRole('button', { name: 'Xoá buổi' }).click()
  await expect(ask).toHaveCount(0)
  await expect(win.locator('.roster-foot button.primary')).toHaveText('Đã lưu')
  expect(await readFile(join(dir(), '2028.md'), 'utf8')).not.toContain('Đàn Năm Sau')
  expect(await readFile(join(dir(), '2028.md'), 'utf8')).not.toContain('Organ')
})

test('check 10: an outside edit while the retry question is open is not written over: the new count is asked first (T-452, T-451 M3)', async () => {
  await rosterHalf()
  const win = await launch()
  await halfWay(win)
  await free28()
  await typeOutside('09/01', 'Đàn Ngoài Một')
  await win.waitForTimeout(1500) // the app sees the outside change
  await win.locator('.roster-foot button.primary').click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Lưu thay đổi?' })
  await expect(ask).toContainText('Sẽ mất 2 ô đã có tên')
  await typeOutside('16/01', 'Đàn Ngoài Hai')
  await win.waitForTimeout(1500) // the app sees the file change while the question is open
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(ask).toContainText('Sẽ mất 3 ô đã có tên')
  const f = await readFile(join(dir(), '2028.md'), 'utf8')
  for (const n of ['Đàn Năm Sau', 'Đàn Ngoài Một', 'Đàn Ngoài Hai']) expect(f).toContain(n)
  await ask.getByRole('button', { name: 'Vẫn ghi' }).click()
  await expect(win.locator('.roster-foot button.primary')).toHaveText('Đã lưu')
  expect(await readFile(join(dir(), '2028.md'), 'utf8')).not.toContain('Đàn Ngoài Hai')
})

// T-454 (T-453 must-fix 1, optional 2): a delete question whose count changes after it was read is asked again, never sent.
const AGAIN = 'Tệp vừa được sửa bên ngoài ứng dụng, nên câu hỏi đã đổi. Xin đọc lại trước khi trả lời.'
async function roster2028() {
  await roster()
  await writeRoster(vault, setupData([
    { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Organ' }, { ten: 'Chụp hình', so_nguoi: 2 }, { ten: 'Hướng dẫn chương trình' }] },
    { ten: 'Bồi linh Thứ Năm', ngay: { kieu: 'tuan', thu: [4], cach: 1 }, tiet_muc: [{ ten: 'Chia sẻ' }] }]), { 2028: { cells: { [k('2028-01-02', 't1')]: one('Đàn Năm Sau') } } })
}

test('check 14: Xoá lịch năm pressed right after an outside edit sends nothing and asks again with the new count (T-454, T-453 Q6)', async () => {
  await roster2028()
  const win = await launch()
  await win.getByRole('button', { name: 'Năm sau' }).click()
  await win.getByRole('button', { name: 'Xoá lịch năm 2028' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Xoá lịch năm 2028?' })
  await expect(ask).toContainText('1 ô đã có tên của năm 2028')
  await expect(ask).not.toContainText(AGAIN)
  await typeOutside('09/01', 'Đàn Ngoài Một')
  await ask.getByRole('button', { name: 'Xoá lịch năm 2028' }).click() // at once, before the app sees the change
  await expect(ask).toContainText(AGAIN)
  await expect(ask).toContainText('2 ô đã có tên của năm 2028')
  await win.screenshot({ path: 'evidence/T-454/q6-asked-again.png' })
  expect(existsSync(join(dir(), '2028.md'))).toBe(true)
  expect(await binned()).toEqual([])
  expect(await log()).not.toContain('Xoá lịch phục vụ năm 2028')
  await win.waitForTimeout(1500) // the app sees the change too: the same count, no other question
  await expect(ask).toContainText('2 ô đã có tên của năm 2028')
  await ask.getByRole('button', { name: 'Xoá lịch năm 2028' }).click()
  await expect.poll(() => existsSync(join(dir(), '2028.md'))).toBe(false)
  expect(await readFile(join(bin, '2028.md'), 'utf8')).toContain('Đàn Ngoài Một')
  expect((await log()).match(/Xoá lịch phục vụ năm 2028/g)).toHaveLength(1)
})

test('check 14: an open Xoá buổi question whose count changes from outside is asked again; a press right after an edit writes nothing (T-454, T-453 Q4, Q5)', async () => {
  await roster2028()
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await win.getByRole('navigation', { name: 'Các bước đặt lịch' }).getByRole('button', { name: /Các buổi nhóm/ }).click()
  await win.locator('fieldset.roster-service').first().getByRole('button', { name: 'Xoá buổi' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Xoá buổi Chúa nhật?' })
  await ask.getByLabel('Từ ngày').fill('2027-04-01')
  await expect(ask).toContainText('Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md') // the pastor's own day: no "asked again"
  await expect(ask).not.toContainText(AGAIN)
  const before = await Promise.all(['Cách đặt lịch.md', '2027.md', '2028.md'].map(f => readFile(join(dir(), f), 'utf8')))
  // Q5: the app sees the outside edit while the question is open: a new question, not the old one with a new number.
  await typeOutside('09/01', 'Đàn Ngoài Một')
  await expect(ask).toContainText(AGAIN)
  await expect(ask).toContainText('Sẽ mất 2 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md')
  // Q4: pressed at once after a second edit: nothing written, nothing copied, asked again.
  await typeOutside('16/01', 'Đàn Ngoài Hai')
  await ask.getByRole('button', { name: 'Xoá buổi' }).click()
  await expect(ask).toContainText('Sẽ mất 3 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md')
  await expect(ask).toContainText(AGAIN)
  expect(await readFile(join(dir(), 'Cách đặt lịch.md'), 'utf8')).toBe(before[0])
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).toBe(before[1])
  expect(await binned()).toEqual([])
  await ask.getByRole('button', { name: 'Xoá buổi' }).click()
  await expect(ask).toHaveCount(0)
  await expect.poll(async () => (await readFile(join(dir(), '2028.md'), 'utf8')).includes('Đàn Ngoài Hai')).toBe(false)
  expect((await log()).match(/Xoá buổi Chúa nhật/g)).toHaveLength(1)
})

test('check 14: Xoá buổi asks what goes; Không xoá changes nothing; from a day, then the whole service; one log line each', async () => {
  await roster()
  const win = await launch()
  await win.getByRole('main').getByRole('button', { name: 'Đặt lịch', exact: true }).click()
  await win.getByRole('navigation', { name: 'Các bước đặt lịch' }).getByRole('button', { name: /Các buổi nhóm/ }).click()
  const before = await files()
  await win.locator('fieldset.roster-service').first().getByRole('button', { name: 'Xoá buổi' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Xoá buổi Chúa nhật?' })
  await expect(ask.getByLabel('Từ ngày')).toHaveValue('2027-03-21')
  await expect(ask).toContainText('Buổi Chúa nhật sẽ không còn trong lịch từ 21/03/2027; những ngày trước giữ nguyên. Sẽ mất 2 ô đã có tên (Chúa nhật · Organ từ 04/04, Chúa nhật · Hướng dẫn chương trình từ 11/04) trong tệp 2027.md. Tiếp tục?')
  await win.screenshot({ path: 'evidence/T-413/check14-service-ask.png' })
  await ask.getByRole('button', { name: 'Không xoá' }).click()
  expect(await files()).toEqual(before)
  expect(await binned()).toEqual([])

  await win.locator('fieldset.roster-service').first().getByRole('button', { name: 'Xoá buổi' }).click()
  await ask.getByLabel('Xoá cả những ngày đã qua').check()
  await expect(ask).toContainText('Buổi Chúa nhật sẽ không còn trong lịch, cả những ngày đã qua. Sẽ mất 4 ô đã có tên')
  await ask.getByRole('button', { name: 'Xoá buổi' }).click()
  await expect(ask).toHaveCount(0)
  await expect.poll(async () => (await readData('Cách đặt lịch.md')).phien.flatMap((v: any) => v.buoi.map((b: any) => b.ten))).toEqual(['Bồi linh Thứ Năm'])
  expect(await readFile(join(dir(), '2027.md'), 'utf8')).not.toContain('Đàn Quý Một')
  expect((await binned()).length).toBe(2)
  expect((await log()).match(/Xoá buổi Chúa nhật/g)).toHaveLength(1)
  await expect(win.locator('fieldset.roster-service')).toHaveCount(1)
})

test('check 14: Xoá lịch năm 2027 asks with what goes; Không xoá keeps the file; Xoá sends it to the Recycle Bin, one log line', async () => {
  await roster()
  const win = await launch()
  await win.getByRole('button', { name: 'Xoá lịch năm 2027' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Xoá lịch năm 2027?' })
  await expect(ask).toContainText('Tệp 2027.md sẽ vào Thùng rác của Windows: 4 ô đã có tên của năm 2027 sẽ không còn trong lịch. Cách đặt lịch và các năm khác giữ nguyên.')
  await win.screenshot({ path: 'evidence/T-413/check14-year-ask.png' })
  await ask.getByRole('button', { name: 'Không xoá' }).click()
  expect(existsSync(join(dir(), '2027.md'))).toBe(true)
  await win.getByRole('button', { name: 'Xoá lịch năm 2027' }).click()
  await ask.getByRole('button', { name: 'Xoá lịch năm 2027' }).click()
  await expect.poll(() => existsSync(join(dir(), '2027.md'))).toBe(false)
  expect(await binned()).toEqual(['2027.md'])
  expect(existsSync(join(dir(), 'Cách đặt lịch.md'))).toBe(true)
  expect((await log()).match(/Xoá lịch phục vụ năm 2027/g)).toHaveLength(1)
  await expect(win.getByRole('button', { name: 'Xoá lịch năm 2027' })).toHaveCount(0)
})
