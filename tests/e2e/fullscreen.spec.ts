// Full screen (CONSTITUTION 14): every page in a maximized window, from 1280 wide up to 4K. Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13). The window is maximized on this screen; the zoom factor then sets
// the page width in CSS pixels, so one PC checks every size (zoom 0.5 on a 1920 window = a 3840 page, like 4K at 100%).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { withDateTaken } from './exif'
import { sizedJpeg, viewerFit } from './viewer-fit'
import { SHAPES, setupData, writeRoster } from '../roster-fake'
import { cellKey } from '../../src/core/roster-file'

// CM_MAIN: a build outside out/ (see npm run e2e:temp).
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
// 1280: smallest window. 1920: Full HD. 2560: 4K at 150 %. 3072: 4K at 125 % (the pastor's screen). 3840: 4K at 100 %.
const WIDTHS = [1280, 1920, 2560, 3072, 3840]
const BASE = 1920
const LONG = 'Buổi nhóm cầu nguyện đặc biệt cho các gia đình trong Hội Thánh, cho công tác truyền giáo vùng cao và cho các em thiếu nhi trong kỳ nghỉ hè năm nay'

let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 200, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

type Shape = { sideScroll: boolean; left: number; right: number; width: number; maxFont: number; maxButton: number; longLine: string | null; who: string }

// What one page looks like at the current size, measured in CSS pixels inside the app's main area.
function measure(win: Page): Promise<Shape> {
  return win.evaluate(() => {
    const main = document.querySelector('main.body') as HTMLElement
    // main.body has display: contents, so the area is what the rail leaves: from its right edge to the window's.
    const railRight = document.querySelector('.rail')!.getBoundingClientRect().right
    const box = { left: railRight, right: window.innerWidth, width: window.innerWidth - railRight }
    const shown = (e: Element) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
    // Things a person sees: text, buttons, fields, pictures. Wrappers that only hold them do not count.
    const parts = [...main.querySelectorAll('*')].filter(e => shown(e) && (
      ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'svg'].includes(e.tagName) ||
      [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())))
    let who = '', left = box.right, right = box.left, maxFont = 0, maxButton = 0, longLine: string | null = null
    for (const e of parts) {
      const s = getComputedStyle(e)
      // Text is measured where the letters are, not by its box: a short line in a wide box sits on the left.
      const boxes = ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'svg'].includes(e.tagName) ? [e.getBoundingClientRect()]
        : [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent!.trim()).flatMap(n => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()] })
      for (const r of boxes) {
        if (r.width <= 0) continue
        left = Math.min(left, r.left); if (r.right > right) { right = r.right; who = e.tagName + '.' + (e.getAttribute('class') ?? '') + ' ' + (e.textContent ?? '').trim().slice(0, 20) }
        // A line of running text longer than about 100 letters is hard to read. A graph (svg) is not running text (T-205).
        if (e.tagName !== 'BUTTON' && e.tagName !== 'svg' && r.width > 50 * parseFloat(s.fontSize) && !longLine) longLine = (e.textContent ?? '').trim().slice(0, 40)
      }
      maxFont = Math.max(maxFont, parseFloat(s.fontSize))
      // A roster cell (T-411) is a table cell made a button: its height is its wrapped names, not a control grown too big.
      if (e.tagName === 'BUTTON' && !e.classList.contains('roster-cell')) maxButton = Math.max(maxButton, e.getBoundingClientRect().height)
    }
    const doc = document.scrollingElement!
    return { sideScroll: doc.scrollWidth > doc.clientWidth + 1 ,
      left: left - box.left, right: box.right - right, width: box.width, maxFont, maxButton, longLine, who }
  })
}

async function setWidth(win: Page, w: number): Promise<void> {
  await app!.evaluate(({ BrowserWindow }, w) => {
    const bw = BrowserWindow.getAllWindows()[0]
    bw.maximize()
    bw.webContents.setZoomFactor(bw.getContentSize()[0] / w)
  }, w)
  await win.waitForFunction(w => Math.abs(window.innerWidth - w) <= 2, w)
  await win.waitForTimeout(150) // container queries and the grid settle
}

test('@fullscreen every page fills a full-screen window from 1280 to 3840 wide: no side scroll, not stuck to one side, nothing blown up', async () => {
  test.setTimeout(180_000)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  const rail = win.getByRole('navigation', { name: 'Các mục' })

  // Each page and how to reach it from the start page.
  const pages: [string, () => Promise<void>][] = [
    ['Trang chủ', async () => { await rail.getByRole('button', { name: 'Trang chủ' }).click(); await expect(win.locator('.grid')).toBeVisible() }],
    ['Người', async () => { await rail.getByRole('button', { name: 'Người' }).click(); await expect(win.locator('.people-table')).toBeVisible() }],
    // Chi phái track (T-331, gop-y-1 decision 18): 20 extra Chi phái with long names, so the track must wrap onto more lines.
    ['Người, lọc Chi phái', async () => {
      const places = ['Bình Thạnh', 'Thủ Đức', 'Gò Vấp', 'Phú Nhuận', 'Tân Bình']
      for (let i = 1; i <= 20; i++) await writeFile(join(vault, 'Chi phái', `Chi phái Giáo hạt ${places[i % 5]} số ${i}.md`), `---\nten: Chi phái Giáo hạt ${places[i % 5]} số ${i}\ntruong: []\n---\n`)
      const track = win.getByRole('group', { name: 'Lọc theo Chi phái' })
      await expect(track.getByRole('button')).toHaveCount(30)
      await track.getByRole('button', { name: 'Chi phái 1', exact: true }).click()
      const h = await track.evaluate(e => ({ track: e.getBoundingClientRect().height, button: e.querySelector('button')!.getBoundingClientRect().height }))
      expect(h.track).toBeGreaterThan(2 * h.button) // wrapped
    }],
    ['Một người', async () => { await win.locator('.people-table .person-name').first().click(); await expect(win.locator('.page[data-page="person"]')).toBeVisible() }],
    ['Gia đình', async () => { await rail.getByRole('button', { name: 'Gia đình' }).click(); await expect(win.locator('.family-name').first()).toBeVisible() }],
    ['Một gia đình', async () => { await win.locator('.family-name').first().click(); await expect(win.locator('.page[data-page="family"]')).toBeVisible() }],
    ['Chi phái', async () => { await rail.getByRole('button', { name: 'Chi phái' }).click(); await expect(win.locator('.chiphai-name').first()).toBeVisible() }],
    ['Một Chi phái', async () => { await win.locator('.chiphai-name').first().click(); await expect(win.locator('.page[data-page="chiphai"]')).toBeVisible() }],
    // Thêm gia đình (T-333, gop-y-1 decision 18): the picker open on a Chi phái page, its list of a few hundred families shown.
    ['Chọn gia đình', async () => {
      await win.locator('.chiphai-actions').getByRole('button', { name: 'Thêm gia đình' }).click()
      await expect(win.getByRole('region', { name: 'Thêm gia đình' }).getByRole('checkbox').first()).toBeVisible()
    }],
    ['Ban ngành', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('region', { name: 'Thêm gia đình' })).toHaveCount(0); await rail.getByRole('button', { name: 'Ban ngành' }).click(); await expect(win.locator('.ministry-name').first()).toBeVisible() }],
    ['Một ban', async () => { await win.locator('.ministry-name').nth(1).click(); await expect(win.locator('.ministry-members')).toBeVisible() }],
    // Gợi ý trên trang ban (T-334, gop-y-1 decision 18): a gender ministry with more than 10 suggestions, Xem hết pressed.
    ['Ban có gợi ý', async () => {
      await rail.getByRole('button', { name: 'Ban ngành' }).click()
      await win.locator('.page[data-page="ministries"]').getByRole('button', { name: 'Ban Phụ nữ', exact: true }).click()
      await win.getByRole('button', { name: /^Xem hết \(\d+ người\)$/ }).click()
      expect(await win.locator('.ministry-suggest tbody tr').count()).toBeGreaterThan(10)
    }],
    ['Ban Chấp sự', async () => { await rail.getByRole('button', { name: 'Ban Chấp sự' }).click(); await expect(win.locator('.bcs-members')).toBeVisible() }],
    ['Các đời Chấp sự', async () => { await win.getByRole('button', { name: 'Các đời Chấp sự' }).click(); await expect(win.locator('.bcs-history')).toBeVisible() }],
    ['Thăm viếng', async () => { await rail.getByRole('button', { name: 'Thăm viếng' }).click(); await expect(win.locator('.care-visits tbody tr').first()).toBeVisible() }],
    ['Tài chính', async () => { await rail.getByRole('button', { name: 'Tài chính' }).click(); await expect(win.locator('.page[data-page="money"] .money-chart svg')).toBeVisible() }],
    ['Báo cáo năm', async () => { await win.getByRole('button', { name: 'Báo cáo năm' }).click(); await expect(win.locator('.page[data-page="money-report"] .money-chart svg')).toBeVisible() }],
    // The fund view (T-230): an open fund, a merged fund, and the Gộp quỹ question over the open fund.
    ['Một quỹ', async () => { await rail.getByRole('button', { name: 'Tài chính' }).click(); await win.getByRole('group', { name: 'Quỹ' }).getByRole('button', { name: 'Lễ Cảm Tạ 2026' }).click(); await expect(win.locator('section.money-fund form.money-add')).toBeVisible() }],
    ['Quỹ đã gộp', async () => {
      const funds = win.getByRole('group', { name: 'Quỹ' })
      await funds.getByRole('button', { name: /^Quỹ đã gộp/ }).click(); await funds.getByRole('button', { name: 'Giáng Sinh 2025 (đã gộp)' }).click()
      await expect(win.locator('section.money-fund .money-closed')).toBeVisible()
    }],
    ['Câu hỏi gộp quỹ', async () => {
      await win.getByRole('group', { name: 'Quỹ' }).getByRole('button', { name: 'Lễ Cảm Tạ 2026' }).click()
      await win.getByRole('button', { name: 'Gộp quỹ' }).click(); await expect(win.getByRole('alertdialog')).toBeVisible()
    }],
    // Tài liệu (T-290): cards, the table, and the Xoá question over a card.
    ['Tài liệu', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('alertdialog')).toHaveCount(0); await rail.getByRole('button', { name: 'Tài liệu' }).click(); await expect(win.locator('.doc-card').first()).toBeVisible() }],
    ['Tài liệu bảng', async () => { await win.getByRole('button', { name: 'Dạng bảng' }).click(); await expect(win.locator('.docs-table')).toBeVisible() }],
    ['Câu hỏi xoá tài liệu', async () => {
      await win.getByRole('button', { name: 'Dạng thẻ' }).click()
      // The first cards are now the fake biên bản (no Xoá, T-291): take the first card that has one.
      await win.locator('.doc-card .doc-trash').first().click(); await expect(win.getByRole('alertdialog')).toBeVisible()
    }],
    // Biên bản (T-292): the PDF beside the note, and the strong-delete question with its month box.
    ['Biên bản', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('alertdialog')).toHaveCount(0); await win.locator('.docs-bar').getByRole('button', { name: 'Biên bản' }).click(); await expect(win.locator('.bb-pdf iframe')).toBeVisible(); await expect(win.locator('#bb-summary')).toBeVisible() }],
    ['Câu hỏi xoá biên bản', async () => {
      await win.getByRole('button', { name: 'Khác' }).click(); await win.getByRole('button', { name: 'Xoá biên bản' }).click()
      await expect(win.getByRole('alertdialog').getByRole('textbox', { name: 'Gõ tháng để xác nhận' })).toBeVisible()
    }],
    // Quyết định lớn (T-293): every decision of every month, opened from the Biên bản page.
    ['Quyết định lớn', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('alertdialog')).toHaveCount(0); await win.locator('.bb-actions').getByRole('button', { name: 'Quyết định lớn' }).click(); await expect(win.locator('.dec-row').first()).toBeVisible() }],
    // Lịch sử Hội Thánh (plan 9, T-353): the film on top, then the article in a centred reading column.
    ['Lịch sử Hội Thánh', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('alertdialog')).toHaveCount(0); await rail.getByRole('button', { name: 'Lịch sử Hội Thánh' }).click(); await expect(win.locator('article.article table')).toBeVisible(); await expect(win.locator('video.hist-video')).toBeVisible() }],
    // Sửa lịch sử (T-354): the text and its live preview in two columns that fill the width.
    ['Sửa lịch sử', async () => { await win.getByRole('button', { name: 'Sửa', exact: true }).click(); await expect(win.locator('.md-editor textarea')).toBeVisible(); await expect(win.locator('.md-preview table')).toBeVisible() }],
    // Ảnh & Video (plan 9, T-356): a year of many albums as covers, one album as a grid, and the viewer over it (closed
    // with Escape by the next screen). A church with photos enough to fill a 3840 row: 16 day albums and one of 49 photos.
    ['Ảnh & Video', async () => {
      await win.keyboard.press('Escape'); await expect(win.locator('.md-editor')).toHaveCount(0)
      const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
      const media = join(vault, '..', 'Ảnh & Video')
      await mkdir(join(media, 'Tĩnh tâm mùa Thu 2026'), { recursive: true })
      for (let i = 1; i <= 48; i++) await writeFile(join(media, 'Tĩnh tâm mùa Thu 2026', `Tĩnh tâm ${i}.jpg`), withDateTaken(jpeg, `2026:09:${String(10 + (i % 3)).padStart(2, '0')} 09:${String(i).padStart(2, '0')}:00`))
      for (let d = 1; d <= 16; d++) await writeFile(join(media, `Ngày ${d}.jpg`), withDateTaken(jpeg, `2026:05:${String(d).padStart(2, '0')} 10:00:00`))
      // The album's first photo, shown by Xem ảnh: larger than a 4K window, with a name long enough for two lines (T-375).
      await writeFile(join(media, 'Tĩnh tâm mùa Thu 2026', `${LONG}.jpg`), withDateTaken(await sizedJpeg(app!, jpeg, 4000, 2667), '2026:09:09 08:00:00'))
      await rail.getByRole('button', { name: 'Ảnh & Video' }).click()
      await expect(win.getByRole('button', { name: 'Tĩnh tâm mùa Thu 2026, 49 ảnh' })).toBeVisible()
      await expect(win.locator('.photo-cover img').first()).toBeVisible()
    }],
    ['Một album', async () => { await win.getByRole('button', { name: 'Tĩnh tâm mùa Thu 2026, 49 ảnh' }).click(); await expect(win.locator('.photo-tile img').first()).toBeVisible() }],
    ['Xem ảnh', async () => { await win.locator('.photo-tile').first().click(); await expect(win.getByRole('dialog', { name: 'Xem ảnh' }).locator('img')).toBeVisible() }],
    // Xoá ảnh (T-357): choose mode with its bar and three photos ticked, then the one question for them (closed by the next
    // screen's Escape).
    ['Chọn ảnh', async () => {
      await win.keyboard.press('Escape'); await expect(win.getByRole('dialog', { name: 'Xem ảnh' })).toHaveCount(0)
      await win.getByRole('button', { name: 'Chọn', exact: true }).click()
      for (const n of [1, 2, 3]) await win.getByRole('checkbox', { name: `Tĩnh tâm ${n}.jpg` }).check()
      await expect(win.getByRole('toolbar', { name: 'Chọn ảnh' }).getByRole('status')).toHaveText('Đã chọn 3 ảnh')
    }],
    ['Câu hỏi xoá ảnh', async () => { await win.getByRole('button', { name: 'Xoá 3 ảnh' }).click(); await expect(win.getByRole('alertdialog')).toBeVisible() }],
    // Xếp vào album (T-359): the picker for the three ticked photos (closed by the next screen's Escape).
    ['Xếp vào album', async () => {
      await win.keyboard.press('Escape'); await expect(win.getByRole('alertdialog')).toHaveCount(0)
      await win.getByRole('button', { name: 'Xếp vào album' }).click(); await expect(win.getByRole('dialog', { name: 'Xếp 3 ảnh vào album' })).toBeVisible()
    }],
    ['Danh sách', async () => { await win.keyboard.press('Escape'); await expect(win.getByRole('dialog', { name: 'Xem ảnh' })).toHaveCount(0); await expect(win.getByRole('alertdialog')).toHaveCount(0); await expect(win.locator('dialog.picker')).toHaveCount(0); await rail.getByRole('button', { name: 'Danh sách' }).click(); await expect(win.locator('.page[data-page="lists"]')).toBeVisible() }],
    ['Cài đặt', async () => { await rail.getByRole('button', { name: 'Cài đặt' }).click(); await expect(win.getByRole('textbox', { name: 'Số lần thăm mỗi tuần' })).toBeEnabled() }],
  ]

  const problems = await checkPages(win, pages)
  expect(problems, problems.join('\n')).toEqual([])
})

// Opens each page and measures it at every width; returns the problems found (empty when all is well).
// Đặt lịch phục vụ (plan 10a, T-410): each setup step, with a long service name, five sittings per sitting, a daily service and
// single days, and the preview of the real roster. Dùng lịch này at the end, so no draft holds the window when the app closes.
test('@fullscreen Đặt lịch phục vụ: every setup step fills a full-screen window from 1280 to 3840 wide', async () => {
  test.setTimeout(170_000)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-02-10'))
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  const pages: [string, () => Promise<void>][] = [
    ['Đặt lịch bước 1', async () => {
      await rail.getByRole('button', { name: 'Lịch phục vụ' }).click()
      await win.getByRole('button', { name: 'Thêm buổi nhóm' }).click()
      for (const [ten, day] of [[LONG.slice(0, 120), '0'], ['Cầu nguyện sáng', 'daily'], ['Ngày truyền giảng', 'date']]) {
        await win.locator('#add-service').click()
        const box = win.locator('fieldset.roster-service').last()
        await box.getByLabel('Tên buổi').fill(ten)
        await box.getByLabel('Ngày nhóm').selectOption(day)
        if (day === 'date') { await box.getByLabel('Ngày nhóm mới').fill('2027-12-24'); await box.getByRole('button', { name: 'Thêm ngày' }).click() }
      }
      const first = win.locator('fieldset.roster-service').first()
      for (let i = 0; i < 4; i++) await first.getByRole('button', { name: 'Thêm một lễ' }).click()
      await expect(first.getByLabel('Tên lễ 5')).toBeVisible()
    }],
    ['Đặt lịch bước 2', async () => {
      await win.getByRole('button', { name: 'Tiếp: Tiết mục' }).click()
      const sec = win.locator('section.roster-service').first()
      await sec.getByRole('button', { name: 'Riêng từng lễ' }).click()
      for (const n of ['Hướng dẫn chương trình', 'Dâng hiến', 'Tiệc thánh']) await sec.getByRole('group', { name: 'Tiết mục của Lễ 1' }).getByRole('button', { name: n, exact: true }).click()
      for (const sec2 of await win.locator('section.roster-service').all()) await sec2.locator('.roster-chip').first().click()
      await expect(win.locator('.roster-item').first()).toBeVisible()
    }],
    ['Đặt lịch danh sách', async () => {
      // Step 4 (T-412): a 200-letter free name, Nam và nữ with a question waiting, three groups, a leave form open.
      await win.getByRole('button', { name: 'Tiếp: Danh sách' }).click()
      const item = win.locator('.roster-list-item').first()
      await item.getByLabel(/^Thêm người cho/).first().fill(LONG)
      await item.getByLabel(/^Thêm người cho/).first().press('Enter')
      await item.getByRole('button', { name: 'Nghỉ', exact: true }).first().click()
      const second = win.locator('.roster-list-item').nth(1)
      await second.getByRole('button', { name: 'Nam và nữ' }).click()
      await second.getByLabel(/^Thêm người cho/).fill('Khách Không Hồ Sơ')
      await second.getByLabel(/^Thêm người cho/).press('Enter')
      await expect(second.locator('.roster-ask')).toBeVisible()
      const third = win.locator('.roster-list-item').nth(2)
      await third.getByRole('button', { name: 'Nhóm tự đặt' }).click()
      await third.getByRole('button', { name: 'Thêm nhóm' }).click()
      await expect(third.locator('.roster-list')).toHaveCount(3)
    }],
    ['Đặt lịch xem trước', async () => {
      // A person waiting for "Nam hay nữ?" holds the other steps (T-441): answer first.
      await win.getByRole('group', { name: 'Giới tính của Khách Không Hồ Sơ' }).getByRole('button', { name: 'Nam', exact: true }).click()
      await win.getByRole('button', { name: 'Tiếp: Xem trước' }).click()
      await expect(win.locator('.roster-sheet').first()).toBeVisible()
    }],
  ]
  const problems = await checkPages(win, pages)
  for (const w of [1280, 3840]) {
    await setWidth(win, w)
    await win.screenshot({ path: `evidence/T-410/xem-truoc-${w}.png` })
  }
  await setWidth(win, BASE)
  await win.getByRole('button', { name: 'Dùng lịch này' }).click()
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  expect(problems, problems.join('\n')).toEqual([])
})

async function checkPages(win: Page, pages: [string, () => Promise<void>][]): Promise<string[]> {
  const problems: string[] = []
  for (const [name, open] of pages) {
    await setWidth(win, BASE)
    await open()
    const base = await measure(win)
    for (const w of WIDTHS) {
      await setWidth(win, w)
      const s = w === BASE ? base : await measure(win)
      await win.screenshot({ path: `test-results/fullscreen/${name}-${w}.png` })
      const at = `${name} at ${w} wide`
      if (process.env.FS_DEBUG) console.log(at, Math.round(s.left), Math.round(s.right), Math.round(s.width), s.who)
      if (s.sideScroll) problems.push(`${at}: scrolls sideways`)
      // Stuck to one side: a big empty band on the right only (a centred column is fine).
      if (s.right > 0.25 * s.width && s.right > s.left + 0.15 * s.width)
        problems.push(`${at}: stuck to the left, ${Math.round(s.right)} of ${Math.round(s.width)} px empty on the right`)
      // Blown up: text or buttons more than 1.5 times their Full HD size.
      if (s.maxFont > 1.5 * base.maxFont) problems.push(`${at}: biggest text ${s.maxFont}px, ${base.maxFont}px at ${BASE}`)
      if (s.maxButton > 1.5 * base.maxButton) problems.push(`${at}: tallest button ${Math.round(s.maxButton)}px, ${Math.round(base.maxButton)}px at ${BASE}`)
      if (s.longLine) problems.push(`${at}: a line of text is too long to read ("${s.longLine}…")`)
      // Xem ảnh (T-375): the whole photo, the name and the buttons inside the window, nothing scrolls; the name on two lines.
      if (name === 'Xem ảnh') {
        for (const p of await viewerFit(win)) problems.push(`${name}: ${p}`)
        const lines = await win.locator('dialog.viewer .viewer-name').evaluate(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))
        if (w === 1280 && lines < 2) problems.push(`${at}: the long name is on ${lines} line, not two`)
      }
    }
    // A 200-letter word with no spaces (someone pasted a link or held a key) added to every piece of text on the page
    // must wrap, not push anything past the window or make a box scroll sideways. The word is taken off again after.
    await setWidth(win, BASE)
    const spill = await win.evaluate(() => {
      const word = 'X'.repeat(200)
      const main = document.querySelector('main.body')!
      const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
      const texts: Text[] = []
      // Left out: column and field labels (th, dt), buttons and menus, and text the design keeps on one line on
      // purpose (white-space: nowrap, usually with an ellipsis).
      while (walk.nextNode()) {
        const t = walk.currentNode as Text, p = t.parentElement!
        if (t.data.trim() && !p.closest('th, dt, button, select, option, script, style') && getComputedStyle(p).whiteSpace !== 'nowrap') texts.push(t)
      }
      for (const t of texts) t.data += word
      const out: string[] = []
      for (const e of main.querySelectorAll<HTMLElement>('*')) {
        const s = getComputedStyle(e)
        if (/(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) out.push(`${e.tagName}.${e.className} scrolls sideways`)
      }
      for (const t of texts) {
        const g = document.createRange(); g.selectNodeContents(t)
        if ([...g.getClientRects()].some(r => r.width > 0 && r.right > window.innerWidth + 1)) out.push(`${t.parentElement!.tagName}.${t.parentElement!.className} runs past the window`)
      }
      for (const t of texts) t.data = t.data.slice(0, -word.length) // the next page may reuse this text
      return [...new Set(out)].slice(0, 5)
    })
    for (const p of spill) problems.push(`${name} with a 200-letter word: ${p}`)
  }
  await setWidth(win, BASE)
  return problems
}

// Lịch phục vụ (plan 10a, T-409): the blank page, a 2-column roster, a 12-column one with a daily service and a 200-letter
// name, and Theo tuần. The roster files are written while the app is open; the page reads them again within 2 s.
test('@fullscreen Lịch phục vụ fills a full-screen window from 1280 to 3840 wide', async () => {
  test.setTimeout(150_000)
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-02-10'))
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  const NAME = ('Nguyễn Hoàng Bảo Ngọc Thiên Ân ' .repeat(7)).slice(0, 200).trim()
  const twelve = [{ ten: 'Thờ phượng', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ ten: 'Lễ 1', gio: '07:00' }, { ten: 'Lễ 2', gio: '09:30' }],
    tiet_muc: ['Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát', 'Hát dẫn', 'Chia sẻ', 'Đàn'].map(ten => ({ ten })) }, ...SHAPES['Cầu nguyện hàng ngày']]
  const pages: [string, () => Promise<void>][] = [
    ['Lịch phục vụ trống', async () => { await rail.getByRole('button', { name: 'Lịch phục vụ' }).click(); await expect(win.getByRole('button', { name: 'Thêm buổi nhóm' })).toBeVisible() }],
    ['Lịch phục vụ 2 cột', async () => {
      await writeRoster(vault, setupData(SHAPES['Tối giản']), { 2027: { cells: { [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [{ text: 'Trần Minh Khang', locked: true }] } } })
      await expect(win.locator('.roster-table')).toBeVisible()
    }],
    ['Lịch phục vụ 12 cột', async () => {
      await writeRoster(vault, setupData(twelve), { 2027: { cells: { [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [{ text: NAME, locked: true }] } } })
      await expect(win.locator('.roster-table thead tr:last-child th')).toHaveCount(12)
      await expect(win.locator('.roster-day').first()).toBeVisible()
    }],
    ['Lịch phục vụ theo tuần', async () => { await win.getByRole('button', { name: 'Theo tuần' }).click(); await expect(win.locator('.roster-week').first()).toBeVisible() }],
    // The cell box (T-411), opened on the 200-letter name, beside its cell.
    ['Lịch phục vụ ô đang sửa', async () => {
      if (!(await win.locator('dialog.roster-box').count())) {
        await win.getByRole('button', { name: 'Theo buổi' }).click()
        await win.locator(`[data-cell="${cellKey('b1', '2027-01-03', 'l1:t1:*')}"]`).click()
      }
      await expect(win.locator('dialog.roster-box')).toBeVisible()
    }],
  ]
  const problems = await checkPages(win, pages)
  for (const w of [1280, 3840]) { await setWidth(win, w); await win.locator('dialog.roster-box').screenshot({ path: `evidence/T-411/o-dang-sua-${w}.png` }) }
  await win.keyboard.press('Escape')
  // The delete question (T-413, T-417), then closed again for the shots below.
  problems.push(...await checkPages(win, [['Lịch phục vụ câu hỏi xoá', async () => {
    await win.getByRole('button', { name: 'Xoá lịch năm 2027' }).click()
    await expect(win.getByRole('alertdialog')).toBeVisible()
  }]]))
  await win.keyboard.press('Escape')
  await expect(win.getByRole('alertdialog')).toHaveCount(0)
  for (const w of [1280, 3840]) {
    await setWidth(win, w)
    await win.getByRole('button', { name: 'Theo buổi' }).click()
    await win.locator('.roster-sheet').first().screenshot({ path: `evidence/T-409/12-cot-${w}.png` })
    await win.locator('.roster-sheet').nth(1).screenshot({ path: `evidence/T-409/hang-ngay-${w}.png` })
    // A wide table scrolls inside its own frame at the smallest width; the page never does.
    if (w === 1280) expect(await win.evaluate(() => document.scrollingElement!.scrollWidth <= document.scrollingElement!.clientWidth + 1)).toBe(true)
  }
  expect(problems, problems.join('\n')).toEqual([])
})

// Nhập lịch có sẵn (plan 10a, T-415): the file list, then the preview of a file with two days in one row and of the old
// tool's export (its separate table asks where it goes), with the table to be written open.
test('@fullscreen Nhập lịch có sẵn fills a full-screen window from 1280 to 3840 wide', async () => {
  test.setTimeout(150_000)
  await mkdir(join(vault, 'Roster'), { recursive: true })
  for (const f of ['hai-ngay-mot-hang.md', 'xuat-cong-cu-cu.md']) await writeFile(join(vault, 'Roster', f), await readFile(join('tests', 'fixtures', 'roster', f)))
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.evaluate(() => window.__setToday!('2027-02-10'))
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  const pages: [string, () => Promise<void>][] = [
    ['Nhập lịch chọn tệp', async () => {
      await rail.getByRole('button', { name: 'Lịch phục vụ' }).click()
      await win.getByRole('button', { name: 'Nhập lịch có sẵn' }).click()
      await expect(win.locator('.import-file')).toHaveCount(2)
    }],
    ['Nhập lịch xem trước', async () => {
      await win.locator('.import-file', { hasText: 'hai-ngay-mot-hang' }).click()
      await expect(win.locator('section.roster-service')).toHaveCount(2)
      for (const d of await win.locator('details.import-sheet summary').all()) await d.click()
    }],
    ['Nhập lịch bảng riêng', async () => {
      await win.getByRole('button', { name: 'Chọn tệp khác' }).click()
      await win.locator('.import-file', { hasText: 'xuat-cong-cu-cu' }).click()
      await expect(win.locator('fieldset.import-ask')).toBeVisible()
    }],
  ]
  const problems = await checkPages(win, pages)
  for (const w of [1280, 3840]) { await setWidth(win, w); await win.screenshot({ path: `evidence/T-415/xem-truoc-${w}.png`, fullPage: true }) }
  expect(problems, problems.join('\n')).toEqual([])
})
