// The Biên bản page (docs/plans/plan-8.md decisions 14 and 15; GOAL checks 8, 9, 10, 12). Run `npm run build` first.
// The photo dialog and shell.trashItem are replaced in main (as person.spec.ts and documents.spec.ts do), so no Windows dialog
// opens and the pastor's Recycle Bin stays as it is. Fake church in a temp folder (CONSTITUTION 13); app.close() always (15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const BB = join('Tài liệu', 'Biên bản')
const file = (m: string, ext: string) => join(vault, BB, `${m} Biên bản họp BCS.${ext}`)
let root: string, vault: string, userData: string, outside: string, bin: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData'); outside = join(root, 'ảnh'); bin = join(root, 'thùng rác')
  for (const d of [join(hub, '_app'), userData, outside, bin]) await mkdir(d, { recursive: true })
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' }).click()
  await win.locator('.docs-bar').getByRole('button', { name: 'Biên bản' }).click()
  await expect(win.locator('.bb-month h3')).toBeVisible()
  return win
}
const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const month = (win: Page) => win.locator('.bb-month h3')

test('check 9: newest month first, the PDF beside the note; ◀ ▶, ← → and the year strip move; Alt+← comes back', async () => {
  const win = await open()
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await expect(win.getByRole('button', { name: 'Tháng sau' })).toBeDisabled()
  const frame = win.locator('.bb-pdf iframe')
  await expect(frame).toHaveAttribute('title', 'Biên bản tháng 11/2026')
  expect(await frame.getAttribute('src')).toMatch(/^church-file:\/\/vault\//)
  await expect(win.locator('#bb-summary')).not.toHaveValue('')
  await win.getByRole('button', { name: 'Tháng trước' }).click()
  await expect(month(win)).toHaveText('Tháng 10/2026')
  await win.locator('body').click({ position: { x: 5, y: 5 } }) // focus out of any button
  await win.keyboard.press('ArrowLeft')
  await expect(month(win)).toHaveText('Tháng 9/2026')
  await win.keyboard.press('ArrowRight')
  await expect(month(win)).toHaveText('Tháng 10/2026')
  const years = win.getByRole('group', { name: 'Năm' })
  await expect(years.getByRole('button')).toHaveText(['2024', '2025', '2026'])
  await years.getByRole('button', { name: '2024' }).click()
  await expect(month(win)).toHaveText('Tháng 12/2024')
  await expect(years.getByRole('button', { name: '2024' })).toHaveAttribute('aria-pressed', 'true')
  await win.locator('#bb-summary').focus()
  await win.keyboard.press('ArrowLeft') // inside a text box the arrow moves the caret, not the month
  await expect(month(win)).toHaveText('Tháng 12/2024')
  await win.locator('#bb-summary').blur()
  await win.keyboard.press('Alt+ArrowLeft')
  await expect(month(win)).toHaveText('Tháng 10/2026')
})

test('check 9: Lưu ghi chú changes only the edited section, byte for byte elsewhere, one log line', async () => {
  const win = await open()
  const before = await readFile(file('2026-11', 'md'), 'utf8')
  await win.locator('#bb-summary').fill('Họp đủ 7 Chấp sự; cầu nguyện cho Tết.')
  await win.getByRole('button', { name: 'Lưu ghi chú' }).click()
  await expect(win.getByRole('status').filter({ hasText: 'Đã lưu.' })).toBeVisible()
  const after = await readFile(file('2026-11', 'md'), 'utf8')
  const tail = (s: string) => s.slice(s.indexOf('## Quyết định'))
  expect(tail(after)).toBe(tail(before))
  expect(after).toContain('## Tóm tắt\nHọp đủ 7 Chấp sự; cầu nguyện cho Tết.\n\n## Quyết định')
  await expect.poll(async () => (await log()).match(/Sửa ghi chú biên bản 2026-11/g)?.length ?? 0).toBe(1)
  await expect(win.getByRole('button', { name: 'Lưu ghi chú' })).toBeDisabled()
})

test('check 10: a PDF without its note and a note without its PDF say so; Thêm ghi chú and Thêm bản PDF fill the half', async () => {
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2025' }).click()
  for (let i = 0; i < 6; i++) { await win.getByRole('button', { name: 'Tháng trước' }).click() } // 12 → 6 (2025-08 exists)
  await expect(month(win)).toHaveText('Tháng 6/2025')
  await expect(win.locator('.bb-note')).toContainText('Chưa có ghi chú')
  await win.getByRole('button', { name: 'Thêm ghi chú' }).click()
  await expect(win.locator('#bb-summary')).toBeVisible()
  expect(await readFile(file('2025-06', 'md'), 'utf8')).toBe('---\nthang: 2025-06\n---\n## Tóm tắt\n\n## Quyết định\n\n## Việc cần làm\n')
  await expect.poll(async () => (await log()).match(/Thêm ghi chú biên bản 2025-06/g)?.length ?? 0).toBe(1)

  for (let i = 0; i < 3; i++) await win.getByRole('button', { name: 'Tháng sau' }).click()
  await expect(month(win)).toHaveText('Tháng 9/2025')
  await expect(win.locator('.bb-pdf')).toContainText('Chưa có bản PDF')
  await win.getByRole('button', { name: 'Thêm bản PDF' }).click()
  const form = win.getByRole('form', { name: 'Thêm biên bản' })
  await expect(form.getByRole('textbox', { name: 'Tháng' })).toHaveValue('2025-09')
  await expect(form.getByRole('textbox', { name: 'Tháng' })).toHaveAttribute('readonly', '')
})

test('check 8: Thêm biên bản from photos in the order chosen; ▲ ▼ Bỏ; the new month shows; a month that exists keeps the form', async () => {
  const win = await open()
  const png = await app!.evaluate(({ nativeImage }) => {
    const px = Buffer.alloc(40 * 60 * 4, 200)
    return nativeImage.createFromBitmap(px, { width: 40, height: 60 }).toPNG().toString('base64')
  })
  const paths = ['trang 1.png', 'trang 2.png', 'trang 3.png'].map(n => join(outside, n))
  for (const p of paths) await writeFile(p, Buffer.from(png, 'base64'))
  await app!.evaluate(({ dialog }, a) => {
    const g = globalThis as any; g.answers = a
    dialog.showOpenDialog = (async () => g.answers.shift()) as any
  }, [{ canceled: false, filePaths: paths }, { canceled: true, filePaths: [] }])
  await win.evaluate(() => window.__setToday!('2026-12-12')) // the form's default month comes from the clock
  await win.getByRole('button', { name: 'Thêm biên bản' }).click()
  const form = win.getByRole('form', { name: 'Thêm biên bản' })
  await expect(form.getByRole('textbox', { name: 'Tháng' })).toHaveValue('2026-12') // this month (the fake church has none yet)
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
  await expect(form.getByRole('alert')).toContainText('Chọn ảnh…')
  await form.getByRole('button', { name: 'Chọn ảnh…' }).click()
  const rows = form.locator('.bb-photo-name')
  await expect(rows).toHaveText(['1. trang 1.png', '2. trang 2.png', '3. trang 3.png'])
  await form.getByRole('button', { name: 'Đưa trang 1.png xuống' }).focus()
  await win.keyboard.press('Enter')
  await form.getByRole('button', { name: 'Bỏ trang 3.png' }).click()
  await expect(rows).toHaveText(['1. trang 2.png', '2. trang 1.png'])
  await form.getByRole('button', { name: 'Chọn ảnh…' }).click() // cancel adds nothing
  await expect(rows).toHaveCount(2)
  await form.getByRole('textbox', { name: 'Tháng' }).fill('2026-11') // exists: the sentence, the form stays
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
  await expect(form.getByRole('alert')).toContainText('Tháng này đã có biên bản')
  await form.getByRole('textbox', { name: 'Tháng' }).fill('2026-13')
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
  await expect(form.getByRole('alert')).toContainText('ví dụ 2025-01')
  await form.getByRole('textbox', { name: 'Tháng' }).fill('2026-12')
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
  await expect(month(win)).toHaveText('Tháng 12/2026', { timeout: 20000 })
  await expect(form).toHaveCount(0)
  await expect(win.locator('.bb-pdf iframe')).toHaveAttribute('title', 'Biên bản tháng 12/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('') // the empty note made with it shows at once
  const pdf = await readFile(file('2026-12', 'pdf'))
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(2)
  await expect.poll(async () => (await log()).match(/Thêm biên bản 2026-12/g)?.length ?? 0).toBe(1)
})

test('check 12: no Xoá on the page; Khác ▸ Xoá biên bản asks to type the month; both files to the bin, one log line', async () => {
  const win = await open()
  await app!.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    ;(globalThis as any).binned = []
    shell.trashItem = (async (p: string) => { (globalThis as any).binned.push(p); fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  }, bin)
  await expect(win.locator('.bb').getByRole('button', { name: /^Xoá/ })).toHaveCount(0)
  const more = win.getByRole('button', { name: 'Khác' })
  await more.focus(); await win.keyboard.press('Enter')
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await win.keyboard.press('Tab')
  await expect(win.getByRole('button', { name: 'Xoá biên bản' })).toBeFocused()
  await win.keyboard.press('Escape') // closes the menu, the focus back on Khác
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toBeFocused()
  await more.click()
  await win.getByRole('button', { name: 'Xoá biên bản' }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Xoá biên bản tháng 11/2026?')
  await expect(ask).toContainText('Cả bản PDF và ghi chú của tháng này sẽ được chuyển vào Thùng rác của Windows. Gõ 2026-11 để xác nhận.')
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  const act = ask.getByRole('button', { name: 'Xoá biên bản' }), box = ask.getByRole('textbox', { name: 'Gõ tháng để xác nhận' })
  await expect(act).toBeDisabled()
  await win.keyboard.press('Shift+Tab') // the box is reachable by keyboard
  await expect(box).toBeFocused()
  await win.keyboard.type('2026-1')
  await expect(act).toBeDisabled()
  await win.keyboard.press('Escape') // Huỷ: nothing moves
  await expect(ask).toHaveCount(0)
  expect(await app!.evaluate(() => (globalThis as any).binned)).toEqual([])
  await more.click(); await win.getByRole('button', { name: 'Xoá biên bản' }).click()
  await box.fill('2026-11')
  await expect(act).toBeEnabled()
  await act.click()
  await expect(month(win)).toHaveText('Tháng 10/2026')
  await expect(win.getByRole('status').filter({ hasText: 'Đã chuyển biên bản tháng 11/2026 vào Thùng rác.' })).toBeVisible()
  expect((await app!.evaluate(() => (globalThis as any).binned as string[])).sort()).toEqual([file('2026-11', 'md'), file('2026-11', 'pdf')])
  expect((await readdir(bin)).sort()).toEqual(['2026-11 Biên bản họp BCS.md', '2026-11 Biên bản họp BCS.pdf'])
  await expect.poll(async () => (await log()).match(/Xoá biên bản 2026-11/g)?.length ?? 0).toBe(1)
  await expect(win.getByRole('group', { name: 'Năm' }).getByRole('button')).toHaveText(['2024', '2025', '2026'])
})

const stubBin = () => app!.evaluate(({ shell, dialog }, bin) => {
  const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
  shell.trashItem = (async (p: string) => { fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  dialog.showMessageBoxSync = (() => 1) as any // never hang app.close() on the "Bỏ thay đổi chưa lưu?" box if text is left typed
}, bin)

test('check 9 (T-308 finding 1): text typed for a month and not saved never shows in, or is saved into, the month shown after a delete', async () => {
  const win = await open()
  await stubBin()
  const oct = await readFile(file('2026-10', 'md'), 'utf8')
  await win.locator('#bb-summary').fill('CHỮ GÕ CHO THÁNG 11, CHƯA LƯU')
  await win.getByRole('button', { name: 'Khác' }).click()
  await win.getByRole('button', { name: 'Xoá biên bản' }).click()
  const ask = win.getByRole('alertdialog')
  await ask.getByRole('textbox', { name: 'Gõ tháng để xác nhận' }).fill('2026-11')
  await ask.getByRole('button', { name: 'Xoá biên bản' }).click()
  await expect(month(win)).toHaveText('Tháng 10/2026')
  const summary = oct.slice(oct.indexOf('## Tóm tắt\n') + 11, oct.indexOf('\n\n## Quyết định'))
  await expect(win.locator('#bb-summary')).toHaveValue(summary)
  await expect(win.getByRole('button', { name: 'Lưu ghi chú' })).toBeDisabled()
  await win.waitForTimeout(500)
  expect(await readFile(file('2026-10', 'md'), 'utf8')).toBe(oct)
  expect(await log()).not.toContain('Sửa ghi chú biên bản 2026-10')
})

test('keyboard (T-308 findings 2, 3): Escape closes Khác from Khác, Tab out closes it; the focus stays on a control', async () => {
  const win = await open()
  const more = win.getByRole('button', { name: 'Khác' })
  await more.focus(); await win.keyboard.press('Enter')
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await win.keyboard.press('Escape') // the focus still on Khác
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toBeFocused()
  await win.keyboard.press('Enter')
  await win.keyboard.press('Tab') // to Xoá biên bản
  await win.keyboard.press('Tab') // out of the menu, into the PDF frame
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  // The PDF frame takes the focus late now and then and takes it back from the .focus() below, so the Enter went into the
  // PDF (T-318 proof, evidence/T-318/cold-tabfast.txt). Press Enter only once ◀ has kept the focus for a moment (T-319).
  const prev = win.getByRole('button', { name: 'Tháng trước' })
  await expect(async () => { await prev.focus(); await win.waitForTimeout(500); await expect(prev).toBeFocused({ timeout: 1 }) }).toPass()
  await win.keyboard.press('Enter')
  await expect(month(win)).toHaveText('Tháng 10/2026')
  await expect(win.getByRole('button', { name: 'Tháng trước' })).toBeFocused()
  await win.getByRole('button', { name: 'Tháng sau' }).focus()
  await win.keyboard.press('Enter')
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await expect(win.getByRole('button', { name: 'Tháng trước' })).toBeFocused() // Tháng sau is off at the newest month

  await more.click(); await win.getByRole('button', { name: 'Xoá biên bản' }).focus()
  await win.keyboard.press('Enter')
  await expect(win.getByRole('alertdialog')).toBeVisible()
  await win.keyboard.press('Enter') // Huỷ has the focus
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  await expect(more).toBeFocused()

  await win.getByRole('button', { name: 'Thêm biên bản' }).focus()
  await win.keyboard.press('Enter')
  const form = win.getByRole('form', { name: 'Thêm biên bản' })
  await expect(form.getByRole('textbox', { name: 'Tháng' })).toBeFocused()
  await win.locator('body').click({ position: { x: 5, y: 5 } }) // the focus out of the form: Escape still closes it
  await win.keyboard.press('Escape')
  await expect(form).toHaveCount(0)
  await expect(win.getByRole('button', { name: 'Thêm biên bản' })).toBeFocused()
})

test('check 9 (T-311 finding 1): typed text on the page opened without a month: Thêm biên bản for a later month asks first; Ở lại keeps month and text', async () => {
  const win = await open() // from Tài liệu: no month in the page arg, the newest month shows
  await stubBin()
  const nov = await readFile(file('2026-11', 'md'), 'utf8')
  const png = await app!.evaluate(({ nativeImage }) => nativeImage.createFromBitmap(Buffer.alloc(40 * 60 * 4, 200), { width: 40, height: 60 }).toPNG().toString('base64'))
  const photo = join(outside, 'trang 1.png'); await writeFile(photo, Buffer.from(png, 'base64'))
  await app!.evaluate(({ dialog }, p) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as any }, photo)
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await win.locator('#bb-summary').fill('GÕ CHO THÁNG 11, CHƯA LƯU')
  await win.getByRole('button', { name: 'Thêm biên bản' }).click()
  const form = win.getByRole('form', { name: 'Thêm biên bản' })
  await form.getByRole('textbox', { name: 'Tháng' }).fill('2026-12')
  await form.getByRole('button', { name: 'Chọn ảnh…' }).click()
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
  const ask = win.getByRole('alertdialog').filter({ hasText: 'Bỏ chữ chưa lưu?' })
  await expect(ask).toBeVisible({ timeout: 20000 })
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await ask.getByRole('button', { name: 'Ở lại' }).click()
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ CHO THÁNG 11, CHƯA LƯU')
  await expect(win.getByRole('button', { name: 'Tháng sau' })).toBeEnabled() // the new month is there, one step on
  await win.getByRole('button', { name: 'Tháng sau' }).click() // asks again; this time the text goes
  await ask.getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(month(win)).toHaveText('Tháng 12/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('')
  await expect(win.getByRole('button', { name: 'Lưu ghi chú' })).toBeDisabled()
  expect(await readFile(file('2026-11', 'md'), 'utf8')).toBe(nov)
  expect(await readFile(file('2026-12', 'md'), 'utf8')).not.toContain('GÕ CHO THÁNG 11')
})

test('check 9 (T-311 finding 2): a later month written from outside does not move the page; typed text stays with its month and saves there', async () => {
  const win = await open()
  await stubBin()
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await win.locator('#bb-summary').fill('GÕ CHO THÁNG 11, CHƯA LƯU')
  const dec = '---\nthang: 2026-12\n---\n## Tóm tắt\nViết trong Obsidian\n\n## Quyết định\n\n## Việc cần làm\n'
  await writeFile(file('2026-12', 'md'), dec)
  await expect(win.getByRole('button', { name: 'Tháng sau' })).toBeEnabled({ timeout: 20000 }) // the page saw the new month
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ CHO THÁNG 11, CHƯA LƯU')
  await win.getByRole('button', { name: 'Lưu ghi chú' }).click()
  await expect(win.getByRole('status').filter({ hasText: 'Đã lưu.' })).toBeVisible()
  expect(await readFile(file('2026-11', 'md'), 'utf8')).toContain('## Tóm tắt\nGÕ CHO THÁNG 11, CHƯA LƯU\n')
  expect(await readFile(file('2026-12', 'md'), 'utf8')).toBe(dec)
})

// ---- T-315 (T-314 findings 1 to 3): the month the page wants is always the month it shows ----
const ASK = (win: Page) => win.getByRole('alertdialog').filter({ hasText: 'Bỏ chữ chưa lưu?' })
async function trashShown(win: Page, m: string) {
  await win.getByRole('button', { name: 'Khác' }).click()
  await win.getByRole('button', { name: 'Xoá biên bản' }).click()
  const ask = win.getByRole('alertdialog')
  await ask.getByRole('textbox', { name: 'Gõ tháng để xác nhận' }).fill(m)
  await ask.getByRole('button', { name: 'Xoá biên bản' }).click()
  await expect(win.getByRole('status').filter({ hasText: 'vào Thùng rác.' })).toBeVisible()
}
async function stubPhoto() {
  const png = await app!.evaluate(({ nativeImage }) => nativeImage.createFromBitmap(Buffer.alloc(40 * 60 * 4, 200), { width: 40, height: 60 }).toPNG().toString('base64'))
  const photo = join(outside, 'trang 1.png'); await writeFile(photo, Buffer.from(png, 'base64'))
  await app!.evaluate(({ dialog }, p) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as any }, photo)
}
async function addMonth(win: Page, m: string) {
  await win.getByRole('button', { name: 'Thêm biên bản' }).click()
  const form = win.getByRole('form', { name: 'Thêm biên bản' })
  await form.getByRole('textbox', { name: 'Tháng' }).fill(m)
  await form.getByRole('button', { name: 'Chọn ảnh…' }).click()
  await form.getByRole('button', { name: 'Tạo biên bản' }).click()
}
// The typed text goes before app.close() (CONSTITUTION 15: no unsaved text left in a test app).
async function dropTyped(win: Page) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' }).click()
  await ASK(win).getByRole('button', { name: 'Bỏ và rời đi' }).click()
  await expect(win.locator('.bb')).toHaveCount(0)
}

for (const fromArg of [true, false]) {
  test(`check 9 (T-314 finding 1, case E2${fromArg ? '' : ', no month in the arg'}): delete a month, type in the month shown, add the deleted month again: asks; Ở lại keeps month and text`, async () => {
    const win = await open()
    await stubBin(); await stubPhoto()
    if (fromArg) { await win.getByRole('button', { name: 'Tháng trước' }).click(); await expect(month(win)).toHaveText('Tháng 10/2026') }
    const gone = fromArg ? '2026-10' : '2026-11', left = fromArg ? 'Tháng 9/2026' : 'Tháng 10/2026'
    await trashShown(win, gone)
    await expect(month(win)).toHaveText(left)
    await win.locator('#bb-summary').fill('GÕ E2, CHƯA LƯU')
    await addMonth(win, gone)
    await expect(ASK(win)).toBeVisible({ timeout: 20000 })
    await ASK(win).getByRole('button', { name: 'Ở lại' }).click()
    await expect(month(win)).toHaveText(left)
    await expect(win.locator('#bb-summary')).toHaveValue('GÕ E2, CHƯA LƯU')
    await expect(win.getByRole('button', { name: 'Lưu ghi chú' })).toBeEnabled()
    await dropTyped(win)
  })
}

test('check 9 (T-314 finding 1, case E): delete a month, type in the month shown, the deleted files come back from outside: the page stays, the text stays', async () => {
  const win = await open()
  await stubBin()
  await trashShown(win, '2026-11')
  await expect(month(win)).toHaveText('Tháng 10/2026')
  await win.locator('#bb-summary').fill('GÕ E CHO THÁNG 10, CHƯA LƯU')
  const { rename } = await import('node:fs/promises')
  for (const ext of ['pdf', 'md']) await rename(join(bin, `2026-11 Biên bản họp BCS.${ext}`), file('2026-11', ext)) // restored from the bin
  await expect(win.getByRole('button', { name: 'Tháng sau' })).toBeEnabled({ timeout: 20000 })
  await expect(month(win)).toHaveText('Tháng 10/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ E CHO THÁNG 10, CHƯA LƯU')
  await expect(ASK(win)).toHaveCount(0)
  await dropTyped(win)
})

test('check 9 (T-314 finding 2): the month shown is removed from outside while typing: a plain notice, the typed text kept to copy', async () => {
  const win = await open()
  await win.locator('#bb-summary').fill('GÕ G CHO THÁNG 11')
  const { rename } = await import('node:fs/promises')
  for (const ext of ['pdf', 'md']) await rename(file('2026-11', ext), join(outside, `2026-11.${ext}`))
  const kept = win.locator('.bb-kept')
  await expect(kept).toContainText('không còn', { timeout: 20000 })
  await expect(kept.getByRole('textbox', { name: 'Tóm tắt' })).toHaveValue('GÕ G CHO THÁNG 11')
  await expect(win.getByRole('heading', { name: 'Tháng 10/2026' })).toHaveCount(0) // not moved under the text
  for (const ext of ['pdf', 'md']) await rename(join(outside, `2026-11.${ext}`), file('2026-11', ext)) // back again (a sync tool)
  await expect(month(win)).toHaveText('Tháng 11/2026', { timeout: 20000 })
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ G CHO THÁNG 11')
  await dropTyped(win)
})

test('check 9 (T-314 finding 3): no question for a move that stays on the month: own year, Thêm bản PDF; real moves ask (◀, ←, year, rail)', async () => {
  const win = await open() // no month in the arg
  await stubBin(); await stubPhoto()
  const { rename } = await import('node:fs/promises')
  await rename(file('2026-11', 'pdf'), join(outside, 'cũ.pdf')) // November now has only its note
  await expect(win.locator('.bb-pdf')).toContainText('Chưa có bản PDF', { timeout: 20000 })
  await win.locator('#bb-summary').fill('GÕ F')
  const years = win.getByRole('group', { name: 'Năm' })
  await years.getByRole('button', { name: '2026' }).click()
  await win.waitForTimeout(300)
  await expect(ASK(win)).toHaveCount(0)
  await win.getByRole('button', { name: 'Thêm bản PDF' }).click()
  await win.getByRole('form', { name: 'Thêm biên bản' }).getByRole('button', { name: 'Chọn ảnh…' }).click()
  await win.getByRole('button', { name: 'Tạo biên bản' }).click()
  await expect(win.locator('.bb-pdf iframe')).toHaveAttribute('title', 'Biên bản tháng 11/2026', { timeout: 20000 })
  await expect(ASK(win)).toHaveCount(0)
  await expect(month(win)).toHaveText('Tháng 11/2026')
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ F')
  const stay = async () => {
    await expect(ASK(win)).toBeVisible()
    await ASK(win).getByRole('button', { name: 'Ở lại' }).click()
    await expect(month(win)).toHaveText('Tháng 11/2026')
    await expect(win.locator('#bb-summary')).toHaveValue('GÕ F')
  }
  await win.getByRole('button', { name: 'Tháng trước' }).click(); await stay()
  await win.locator('body').click({ position: { x: 5, y: 5 } }); await win.keyboard.press('ArrowLeft'); await stay()
  await years.getByRole('button', { name: '2025' }).click(); await stay()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' }).click(); await stay()
  await dropTyped(win)
})

// ---- T-317 (T-316 findings 1 to 3): a re-read after a change from outside keeps the page body, the boxes and the focus ----
test('check 9 (T-316 finding 1): another month written from outside while typing: the caret stays in the box, the next keys land', async () => {
  const win = await open()
  const box = win.locator('#bb-summary')
  await box.click(); await win.keyboard.press('Control+End')
  await win.keyboard.type(' MỘT')
  const nov = await readFile(file('2026-11', 'md'), 'utf8')
  await writeFile(file('2023-03', 'md'), nov.replace(/2026-11/g, '2023-03'))
  await expect(win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2023' })).toBeVisible({ timeout: 20000 }) // the page re-read
  await win.waitForTimeout(500)
  await win.keyboard.type(' HAI')
  await expect(box).toHaveValue(/ MỘT HAI$/)
  await expect(win.getByText('Đang đọc…')).toHaveCount(0)
  await dropTyped(win)
})

test('keyboard (T-316 finding 2): Lưu ghi chú by Enter leaves the focus in the text box, not on the page body', async () => {
  const win = await open()
  await win.locator('#bb-todo').fill('Gọi điện cho ông Tư')
  await win.locator('#bb-todo').press('Tab')
  await expect(win.getByRole('button', { name: 'Lưu ghi chú' })).toBeFocused()
  await win.keyboard.press('Enter')
  await expect(win.getByRole('status').filter({ hasText: 'Đã lưu.' })).toBeVisible()
  await win.waitForTimeout(1500) // the re-read after the save
  await expect(win.locator('#bb-todo')).toBeFocused()
})

test('check 9 (T-316 finding 3): the note shown made unreadable from outside while typing: the plain error and the typed text, both shown', async () => {
  const win = await open()
  const cur = await readFile(file('2026-11', 'md'), 'utf8')
  await win.locator('#bb-summary').fill('GÕ N, CHƯA LƯU')
  await writeFile(file('2026-11', 'md'), '---\nten: [oops\n---\n' + cur.split('---').slice(2).join('---'))
  const note = win.locator('.bb-note')
  await expect(note.getByRole('alert').first()).toBeVisible({ timeout: 20000 })
  await expect(note.getByRole('textbox', { name: 'Tóm tắt' })).toHaveValue('GÕ N, CHƯA LƯU')
  await expect(note).not.toContainText('không còn trong thư mục') // the note is there, only unreadable
  await writeFile(file('2026-11', 'md'), cur) // repaired: the typed text is back in the box
  await expect(win.locator('#bb-summary')).toHaveValue('GÕ N, CHƯA LƯU', { timeout: 20000 })
  await dropTyped(win)
})
