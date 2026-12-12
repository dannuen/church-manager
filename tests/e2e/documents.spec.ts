// Tài liệu (docs/plans/plan-8.md decisions 6 to 11, GOAL checks 1 to 5). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13); the app always ends with app.close() (CONSTITUTION 15).
// shell.openPath and shell.trashItem are replaced in main, so no program opens and the pastor's Recycle Bin stays as it is.
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const D = 'Tài liệu'
let root: string, hub: string, pkg: string, vault: string, userData: string, outside: string, bin: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData'); outside = join(root, 'ngoài'); bin = join(root, 'thùng rác')
  for (const d of [join(hub, '_app'), userData, outside, bin]) await mkdir(d, { recursive: true })
  pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  // This spec counts the Tài liệu files: it keeps one biên bản of its own, not the fake church's 33 months (T-291).
  await rm(join(vault, D, 'Biên bản'), { recursive: true }); await mkdir(join(vault, D, 'Biên bản'))
  await writeFile(join(vault, D, 'Biên bản', '2025-03 Biên bản họp BCS.pdf'), await readFile(join(vault, D, 'Lịch sinh hoạt năm 2026.pdf')))
  await writeFile(join(vault, D, 'chạy thử.exe'), 'MZ')
  await writeFile(join(outside, 'a.pdf'), '%PDF-1.4 mới')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Tài liệu' }).click()
  await expect(win.locator('.page[data-page="documents"]')).toBeVisible()
  return win
}
const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const card = (win: Page, name: string) => win.locator('.doc-card', { has: win.locator('.doc-name', { hasText: name }) })

test('check 1: cards with a picture, name and date; a .docx shows its type; thumbnails only in the Hub', async () => {
  const win = await launch()
  await expect(win.locator('.doc-card')).toHaveCount(29) // 27 fake files, a biên bản, the .exe
  // Thumbnails are asked only for cards on screen: the window shows the first few, so scroll to the ones checked.
  const png = card(win, 'Hình nhà thờ.png')
  await png.scrollIntoViewIfNeeded()
  await expect(png.locator('.doc-thumb img')).toHaveAttribute('src', /^church-file:\/\/cache\/[0-9a-f]{40}\.png$/)
  expect(await png.locator('.doc-thumb img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
  await expect(png.locator('.doc-date')).toHaveText(/^\d{1,2}\/\d{1,2}\/\d{4}$/)
  await expect(card(win, 'Đơn xin Báp-têm.docx').locator('.doc-type')).toHaveText('DOCX')
  // PDFs: Windows draws the first page only when a PDF thumbnail handler is installed; otherwise the card shows PDF.
  await card(win, 'Lịch sinh hoạt năm 2026.pdf').scrollIntoViewIfNeeded()
  const pdf = card(win, 'Lịch sinh hoạt năm 2026.pdf').locator('.doc-thumb')
  await win.waitForTimeout(1500) // let the answer for this card come back before saying which one it shows
  await expect(pdf.locator('img, .doc-type')).toBeVisible()
  console.log('PDF card shows:', await pdf.locator('img').count() ? 'the first page' : await pdf.locator('.doc-type').textContent())
  // nothing written in the church folder; the pictures are in <Hub>/cache/<id>/thumbs
  const thumbs = await readdir(join(hub, 'cache')).then(ids => readdir(join(hub, 'cache', ids[0]!, 'thumbs')))
  expect(thumbs.filter(f => f.endsWith('.png')).length).toBeGreaterThan(0)
  const walk = async (d: string): Promise<string[]> => (await readdir(d, { withFileTypes: true })).flatMap(e => e.isDirectory() ? [] : [e.name]).concat(...await Promise.all((await readdir(d, { withFileTypes: true })).filter(e => e.isDirectory()).map(e => walk(join(d, e.name)))))
  expect((await walk(pkg)).filter(n => /^[0-9a-f]{40}\.png$/.test(n))).toEqual([])
  await expect(card(win, '2025-03 Biên bản họp BCS.pdf').getByRole('button', { name: /^Xoá/ })).toHaveCount(0)
})

test('check 2: table columns sort both ways, search without accents, group chips, the view is remembered', async () => {
  let win = await launch()
  await win.getByRole('button', { name: 'Dạng bảng' }).click()
  const table = win.locator('.docs-table')
  await expect(table.locator('thead th')).toHaveText(['Tên', 'Loại', 'Nhóm', 'Dung lượng', 'Ngày sửa', 'Việc'])
  const names = () => table.locator('tbody td.doc-name').allTextContents()
  const sorted = (a: string[]) => [...a].sort((x, y) => x.localeCompare(y, 'vi'))
  expect(await names()).toEqual(sorted(await names()))
  await table.getByRole('button', { name: 'Tên' }).click()
  await expect(table.locator('th').first()).toHaveAttribute('aria-sort', 'descending')
  expect(await names()).toEqual(sorted(await names()).reverse())
  await table.getByRole('button', { name: 'Dung lượng' }).click()
  await table.getByRole('button', { name: 'Dung lượng' }).click()
  await expect(table.locator('th').nth(3)).toHaveAttribute('aria-sort', 'descending')
  const sizes = await table.locator('tbody tr td:nth-child(4)').allTextContents()
  const n = (s: string) => parseFloat(s.replace(',', '.')) * (s.endsWith('MB') ? 1024 : 1)
  expect(sizes.map(n)).toEqual(sizes.map(n).sort((a, b) => b - a))
  expect(sizes.every(s => /^\d+,\d (KB|MB)$/.test(s))).toBe(true)
  await table.getByRole('button', { name: 'Ngày sửa' }).click()
  await table.getByRole('button', { name: 'Loại' }).click()
  await table.getByRole('button', { name: 'Nhóm' }).click()
  await expect(table.locator('tbody tr').first().locator('td').nth(2)).toHaveText('—')

  await win.getByRole('searchbox', { name: 'Tìm tài liệu' }).fill('bien ban')
  await expect(table.locator('tbody td.doc-name')).toHaveText(['2025-03 Biên bản họp BCS.pdf'])
  await win.getByRole('searchbox', { name: 'Tìm tài liệu' }).fill('khong co gi nhu the')
  await expect(win.getByText('Không có tệp nào khớp.')).toBeVisible()
  await win.getByRole('searchbox', { name: 'Tìm tài liệu' }).fill('')

  const groups = win.getByRole('group', { name: 'Nhóm' })
  await expect(groups.getByRole('button')).toHaveText(['Tất cả', 'Biên bản', 'Giấy tờ', 'Mẫu đơn', 'Thư gửi'])
  await groups.getByRole('button', { name: 'Thư gửi' }).click()
  await expect(table.locator('tbody tr')).toHaveCount(8)
  await expect(table.locator('tbody tr td:nth-child(3)')).toHaveText(Array(8).fill('Thư gửi'))
  await groups.getByRole('button', { name: 'Tất cả' }).click()
  await expect(table.locator('tbody tr')).toHaveCount(29)

  await app!.close(); app = null
  win = await launch()
  await expect(win.getByRole('button', { name: 'Dạng bảng' })).toHaveAttribute('aria-pressed', 'true')
  await expect(win.locator('.docs-table')).toBeVisible()
  await win.getByRole('button', { name: 'Dạng thẻ' }).click()
  await expect(win.locator('.doc-card').first()).toBeVisible()
})

test('check 3: a double click asks Windows to open that very file; a program is refused', async () => {
  const win = await launch()
  await app!.evaluate(({ shell }) => { (globalThis as any).opened = []; shell.openPath = (async (p: string) => { (globalThis as any).opened.push(p); return '' }) as any })
  await card(win, 'Lịch sinh hoạt năm 2026.pdf').locator('.doc-thumb').dblclick()
  await win.getByRole('button', { name: 'Dạng bảng' }).click()
  const row = win.locator('.docs-table tr', { hasText: 'Thư mời họp Ban Chấp sự' })
  const name = (await row.locator('td.doc-name').textContent())!
  await row.getByRole('button', { name: /^Mở/ }).press('Enter')
  await expect.poll(() => app!.evaluate(() => (globalThis as any).opened)).toEqual([join(vault, D, 'Lịch sinh hoạt năm 2026.pdf'), join(vault, D, 'Thư gửi', name)])
  await win.locator('.docs-table tr', { hasText: 'chạy thử.exe' }).dblclick()
  await expect(win.getByRole('alert')).toHaveText('Ứng dụng không mở loại tệp này để giữ an toàn cho máy tính. Nếu bạn tin tệp này, hãy mở nó trong File Explorer.')
  expect(await app!.evaluate(() => (globalThis as any).opened.length)).toBe(2)
})

// A real drag from Windows Explorer cannot be scripted; the files are given real paths through a file box, then dropped
// on the page with the same DataTransfer the page reads, so the page's own drop code and pathForFile run.
async function dropFiles(win: Page, paths: string[]) {
  await win.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'cm-drop'; i.hidden = true; document.body.append(i) })
  await win.locator('#cm-drop').setInputFiles(paths)
  await win.evaluate(() => {
    const i = document.getElementById('cm-drop') as HTMLInputElement, dt = new DataTransfer()
    for (const f of i.files!) dt.items.add(f)
    i.remove()
    const at = document.querySelector('.docs')!
    at.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }))
    at.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }))
  })
}

test('check 4: dropping a.pdf twice gives a (2).pdf into the chosen group, the old file stays, one log line each; a folder is refused', async () => {
  const win = await launch()
  await win.getByRole('group', { name: 'Nhóm' }).getByRole('button', { name: 'Thư gửi' }).click()
  await dropFiles(win, [join(outside, 'a.pdf')])
  await expect(card(win, 'a.pdf')).toHaveCount(1)
  await dropFiles(win, [join(outside, 'a.pdf')])
  await expect(win.locator('.docs-status')).toHaveText('Đã chép 1 tệp vào Thư gửi: a (2).pdf.')
  await expect(card(win, 'a (2).pdf')).toHaveCount(1)
  expect(await readFile(join(vault, D, 'Thư gửi', 'a.pdf'), 'utf8')).toBe('%PDF-1.4 mới')
  expect(await readFile(join(vault, D, 'Thư gửi', 'a (2).pdf'), 'utf8')).toBe('%PDF-1.4 mới')
  const text = await log()
  expect(text).toMatch(/Thêm tài liệu: a\.pdf\r?\n/)
  expect(text).toMatch(/Thêm tài liệu: a \(2\)\.pdf\r?\n/)
  expect(text.match(/Thêm tài liệu/g)).toHaveLength(2)
  // A folder: main refuses the whole drop before copying anything (the same call the drop makes).
  const err = await win.evaluate(p => window.church.copyIn([p], 'Thư gửi').then(() => 'ok', (e: Error) => e.message), outside)
  expect(err).toMatch(/cm:drop_folder/)
  expect((await readdir(join(vault, D, 'Thư gửi'))).filter(f => f.startsWith('a'))).toEqual(['a (2).pdf', 'a.pdf'])
  // the watcher logs nothing more for the app's own copies
  await win.waitForTimeout(800)
  expect((await log()).match(/Thêm tài liệu/g)).toHaveLength(2)
  expect((await log()).match(/a \(2\)\.pdf/g)).toHaveLength(1)
})

// Thêm tệp… (plan-8 decision 8, T-303): the keyboard way in. The Windows dialog is replaced in main (the real one is the
// pastor's look); what it returns goes through copyIn with the same rules as a drag.
test('check 4: Thêm tệp… by keyboard copies exactly the picked files into the chosen group; Cancel copies nothing', async () => {
  const win = await launch()
  await app!.evaluate(({ dialog }, files) => {
    const g = globalThis as any
    g.asked = []; g.answers = [{ canceled: false, filePaths: files }, { canceled: false, filePaths: [files[0]] }, { canceled: true, filePaths: [] }]
    dialog.showOpenDialog = (async (_w: unknown, o: unknown) => { g.asked.push(o); return g.answers.shift() }) as any
  }, [join(outside, 'a.pdf'), join(outside, 'b.docx')])
  await writeFile(join(outside, 'b.docx'), 'docx mới')
  await win.getByRole('group', { name: 'Nhóm' }).getByRole('button', { name: 'Thư gửi' }).click()
  await win.getByRole('searchbox', { name: 'Tìm tài liệu' }).focus()
  const add = win.getByRole('button', { name: 'Thêm tệp…' })
  for (let i = 0; i < 3 && !(await add.evaluate(b => b === document.activeElement)); i++) await win.keyboard.press('Tab')
  await expect(add).toBeFocused()
  expect(await add.evaluate(b => getComputedStyle(b).outlineStyle)).not.toBe('none') // the focus ring shows
  await win.keyboard.press('Enter')
  await expect(win.locator('.docs-status')).toHaveText('Đã chép 2 tệp vào Thư gửi: a.pdf, b.docx.')
  await expect(add).toBeFocused()
  await win.keyboard.press('Space')
  await expect(win.locator('.docs-status')).toHaveText('Đã chép 1 tệp vào Thư gửi: a (2).pdf.')
  await win.keyboard.press('Enter') // Cancel
  await expect.poll(() => app!.evaluate(() => (globalThis as any).asked.length)).toBe(3)
  await expect(add).toBeFocused()
  expect(await app!.evaluate(() => (globalThis as any).asked[0])).toEqual({ title: 'Thêm tệp vào Tài liệu', properties: ['openFile', 'multiSelections'] })
  expect((await readdir(join(vault, D, 'Thư gửi'))).filter(f => /^(a|b)[ .]/.test(f)).sort()).toEqual(['a (2).pdf', 'a.pdf', 'b.docx'])
  expect(await readFile(join(vault, D, 'Thư gửi', 'b.docx'), 'utf8')).toBe('docx mới')
  await expect(card(win, 'a (2).pdf')).toHaveCount(1)
  const text = await log()
  expect(text.match(/Thêm tài liệu: /g)).toHaveLength(3)
  for (const n of ['a.pdf', 'b.docx', 'a (2).pdf']) expect(text).toContain(`Thêm tài liệu: ${n}`)
})

test('check 5: a biên bản card says where it is deleted; Xoá stands apart from Mở and is not filled', async () => {
  const win = await launch()
  const bb = card(win, '2025-03 Biên bản họp BCS.pdf')
  await bb.scrollIntoViewIfNeeded()
  await expect(bb.locator('.doc-bb-hint')).toHaveText('Xoá ở trang Biên bản')
  const c = card(win, 'Thư cảm ơn ân nhân.pdf')
  const [mo, xoa] = [c.getByRole('button', { name: /^Mở/ }), c.getByRole('button', { name: /^Xoá/ })]
  const gap = (await xoa.boundingBox())!.x - ((await mo.boundingBox())!.x + (await mo.boundingBox())!.width)
  expect(gap).toBeGreaterThan(24)
  const bg = (l: typeof mo) => l.evaluate(b => getComputedStyle(b).backgroundColor)
  expect(await bg(xoa)).toBe('rgba(0, 0, 0, 0)')
  // T-328: Mở is the primary pill, solid --accent (#b55433) with --on-accent (#fff8f1) text, in cards and table
  const accent = async (l: typeof mo) => expect(await l.evaluate(b => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color])).toEqual(['rgb(181, 84, 51)', 'rgb(255, 248, 241)'])
  await accent(mo)
  await win.getByRole('button', { name: 'Dạng bảng' }).click()
  const row = win.locator('.docs-table tr', { hasText: 'Thư cảm ơn ân nhân' })
  await accent(row.getByRole('button', { name: /^Mở/ }))
  expect(await bg(row.getByRole('button', { name: /^Xoá/ }))).toBe('rgba(0, 0, 0, 0)')
  await win.getByRole('button', { name: 'Dạng thẻ' }).click()
})

test('check 5: Xoá asks with the file name; Huỷ keeps it; Xoá moves it to the bin, it leaves the page, one log line', async () => {
  const win = await launch()
  await app!.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    ;(globalThis as any).binned = []
    shell.trashItem = (async (p: string) => { (globalThis as any).binned.push(p); fs.renameSync(p, path.join(bin, path.basename(p))) }) as any
  }, bin)
  const name = 'Thư cảm ơn ân nhân.pdf', file = join(vault, D, 'Thư gửi', name)
  await card(win, name).getByRole('button', { name: `Xoá ${name}` }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText('Xoá tài liệu?')
  await expect(ask).toContainText(`Tệp ${name} sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần.`)
  await expect(ask.getByRole('button', { name: 'Huỷ' })).toBeFocused()
  await ask.getByRole('button', { name: 'Huỷ' }).click()
  await expect(ask).toHaveCount(0)
  expect((await stat(file)).isFile()).toBe(true)
  await card(win, name).getByRole('button', { name: `Xoá ${name}` }).click()
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await card(win, name).getByRole('button', { name: `Xoá ${name}` }).click()
  await ask.getByRole('button', { name: 'Xoá' }).click()
  await expect(card(win, name)).toHaveCount(0)
  await expect(win.locator('.docs-status')).toHaveText(`Đã chuyển ${name} vào Thùng rác.`)
  expect(await app!.evaluate(() => (globalThis as any).binned)).toEqual([file])
  await expect(stat(file)).rejects.toThrow()
  expect((await stat(join(bin, name))).isFile()).toBe(true)
  expect((await log()).match(/Xoá tài liệu: Thư gửi\/Thư cảm ơn ân nhân\.pdf\r?\n/g)).toHaveLength(1)
})

test('an empty Tài liệu says so', async () => {
  await rm(join(vault, D), { recursive: true }); await mkdir(join(vault, D))
  const win = await launch()
  await expect(win.getByText('Chưa có tài liệu nào. Hãy kéo tệp vào đây.')).toBeVisible()
})
