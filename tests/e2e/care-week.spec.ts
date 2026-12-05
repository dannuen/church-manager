// Thăm tuần này: the live dashboard tile (plan 6 Task 4, T-176; GOAL check 5; docs/plans/plan-6.md decisions 9–12).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13). Dates come from the real today (decision 12).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { weekOf } from '../../src/core/week'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const day = (k: number) => { const d = new Date(); d.setDate(d.getDate() + k); return iso(d) }
const TODAY = day(0)
const nextMonday = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return iso(d) }
const AN = 'Nguyễn Văn An', BINH = 'Trần Thị Bình', CUONG = 'Lê Văn Cường', DUNG = 'Phạm Văn Dũng'
const person = (name: string, extra = '') => `---\nho_ten: ${name}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n${extra}---\n`
const visitFile = (ngay: string, tham: string) => `---\nngay: "${ngay}"\ntham: "[[${tham}]]"\nnguoi_di: []\nloai: Tại nhà\n---\n`

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  // Order: Bình (flagged Bệnh), Dũng (never visited), Cường (visited 60 days ago), An (30 days ago).
  await writeFile(join(vault, 'Người', `${AN}.md`), person(AN))
  await writeFile(join(vault, 'Người', `${BINH}.md`), person(BINH, `can_tham:\n  ly_do: Bệnh\n  tu: "${day(-3)}"\n`))
  await writeFile(join(vault, 'Người', `${CUONG}.md`), person(CUONG))
  await writeFile(join(vault, 'Người', `${DUNG}.md`), person(DUNG))
  await mkdir(join(vault, 'Thăm viếng'), { recursive: true })
  await writeFile(join(vault, 'Thăm viếng', `${day(-30)} ${AN}.md`), visitFile(day(-30), AN))
  await writeFile(join(vault, 'Thăm viếng', `${day(-60)} ${CUONG}.md`), visitFile(day(-60), CUONG))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(...extra: string[]): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`, ...extra] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const tile = (win: Page) => win.locator('.tile[data-module="care-week"]')
const rows = (win: Page) => tile(win).locator('.care-week-list li')
const settingsFile = async () => JSON.parse(await readFile(join(hub, '_app', 'settings', `${id}.json`), 'utf8'))

test('0/2 with the flagged name first; Ghi lần thăm makes it 1/2; Để tuần sau swaps in the next name; next Monday starts at 0/2', async () => {
  const win = await launch()
  // The tile opens the Thăm viếng page; the rail has only Thăm viếng, not the tile's title.
  const rail = win.getByRole('navigation', { name: 'Các mục' })
  await expect(rail.getByRole('button', { name: 'Thăm tuần này' })).toHaveCount(0)
  await expect(rail.getByRole('button', { name: 'Thăm viếng' })).toHaveCount(1)
  await expect(tile(win).locator('.tile-title')).toHaveText('Thăm tuần này')

  // perWeek 2 (default): 0/2, Bình (with her reason) then Dũng.
  await expect(tile(win).locator('.care-week-count')).toHaveText('0/2')
  await expect(rows(win)).toHaveCount(2)
  await expect(rows(win).nth(0)).toContainText(BINH)
  await expect(rows(win).nth(0)).toContainText('Bệnh')
  await expect(rows(win).nth(1)).toContainText(DUNG)
  // The default tile is 1×1: the first row and its buttons are inside the tile.
  await expect(tile(win).getByRole('button', { name: `Ghi lần thăm: ${BINH}` })).toBeInViewport()
  await win.screenshot({ path: 'test-results/evidence/T-176/tile-0-of-2.png' })

  // Ghi lần thăm beside Bình: the visit form for her; Lưu, Xong goes back to the dashboard.
  await tile(win).getByRole('button', { name: `Ghi lần thăm: ${BINH}` }).click()
  const form = win.getByRole('form', { name: 'Ghi lần thăm' })
  await expect(form.getByLabel('Thăm ai')).toHaveValue(BINH)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(win.getByText('Đã ghi lần thăm.')).toBeVisible()
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(win.locator('.grid')).toBeVisible()
  await expect(tile(win).locator('.care-week-count')).toHaveText('1/2')
  await expect(rows(win)).toHaveCount(1)
  await expect(rows(win).nth(0)).toContainText(DUNG)
  await expect(tile(win)).not.toContainText(BINH)

  // Để tuần sau on Dũng: Cường takes his place at once, and the Hub file keeps the skip for this week only.
  await tile(win).getByRole('button', { name: `Để tuần sau: ${DUNG}` }).click()
  await expect(rows(win)).toHaveCount(1)
  await expect(rows(win).nth(0)).toContainText(CUONG)
  await expect.poll(async () => (await settingsFile()).care?.skipped).toEqual({ [DUNG]: weekOf(new Date()).key })
  await win.screenshot({ path: 'test-results/evidence/T-176/tile-after-skip.png' })

  // The week turns over (the screens' clock is moved to next Monday): 0/2 without a restart; Dũng comes back.
  await win.evaluate(d => (window as unknown as { __setToday(d: string): void }).__setToday(d), nextMonday())
  await expect(tile(win).locator('.care-week-count')).toHaveText('0/2')
  await expect(rows(win)).toHaveCount(2)
  await expect(rows(win).nth(0)).toContainText(DUNG)
  await expect(rows(win).nth(1)).toContainText(CUONG)

  // Xem tất cả opens the Thăm viếng page.
  await tile(win).getByRole('button', { name: 'Xem tất cả' }).click()
  await expect(win.locator('.page[data-page="care"] h2')).toHaveText('Thăm viếng')
})

test('Đủ số lần thăm, an empty pool, and Gia đình mode counts the family', async () => {
  // perWeek 1 and An visited today: the target is met.
  await mkdir(join(hub, '_app', 'settings'), { recursive: true })
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ care: { perWeek: 1, mode: 'nguoi', skipped: {} } }))
  await writeFile(join(vault, 'Thăm viếng', `${TODAY} ${AN}.md`), visitFile(TODAY, AN))
  let win = await launch()
  await expect(tile(win).locator('.care-week-count')).toHaveText('1/1')
  await expect(tile(win)).toContainText('Đã đủ số lần thăm tuần này.')
  await expect(rows(win)).toHaveCount(0)
  await app!.close(); app = null

  // Family mode: An and Bình in one family; the family is one item and borrows Bình's flag with its source.
  const FAM = 'Gia đình Nguyễn Văn An'
  await writeFile(join(vault, 'Gia đình', `${FAM}.md`), `---\nten: ${FAM}\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "2010"\nthanh_vien:\n  - nguoi: "[[${AN}]]"\n    vai: Chủ hộ\n    tu: "2010"\n  - nguoi: "[[${BINH}]]"\n    vai: Vợ\n    tu: "2010"\n---\n`)
  await writeFile(join(hub, '_app', 'settings', `${id}.json`), JSON.stringify({ care: { perWeek: 3, mode: 'gia_dinh' } }))
  await rm(join(vault, 'Thăm viếng', `${TODAY} ${AN}.md`))
  win = await launch()
  await expect(tile(win).locator('.care-week-count')).toHaveText('0/3')
  await expect(rows(win).nth(0)).toContainText(FAM)
  await expect(rows(win).nth(0)).toContainText(`Bệnh (${BINH})`)
  await rows(win).nth(0).getByRole('button', { name: FAM, exact: true }).click()
  await expect(win.locator('.page[data-page="family"]')).toBeVisible()
  await app!.close(); app = null

  // Nobody in the pool.
  for (const n of [AN, BINH, CUONG, DUNG]) await rm(join(vault, 'Người', `${n}.md`))
  win = await launch()
  await expect(tile(win)).toContainText('Chưa có ai để thăm.')
})

// T-190 (T-189 findings 1, 3, 4): nothing on the tile hides Xem tất cả or the first row's buttons, at 1280 to 3840 and as 2×1;
// after Để tuần sau by keyboard the focus stays in the tile.
const uncovered = (win: Page) => tile(win).evaluate(t => {
  const hit = (x: Element) => {
    const rg = document.createRange(); rg.selectNodeContents(x); const q = rg.getBoundingClientRect()
    const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)
    return top === x || x.contains(top) ? 'visible' : `covered by ${(top as Element)?.className ?? top?.tagName}`
  }
  const [a, b] = [...t.querySelectorAll('.care-week-list li:first-child .care-week-actions button')]
  // T-195 (T-194 finding 5): the progress line keeps clear of the painted band (or of the cover beside it).
  const band = [...t.querySelectorAll('.hero-art')].find(e => getComputedStyle(e).display !== 'none')!.getBoundingClientRect()
  const p = t.querySelector('.care-week-count')!.getBoundingClientRect()
  const clear = p.left >= band.right || p.top >= band.bottom + 6 ? 'clear' : `${Math.round(p.top - band.bottom)}px below the band`
  return { seeAll: hit(t.querySelector('.see-all')!), ghi: hit(a), later: hit(b), progress: clear }
})
const all = { seeAll: 'visible', ghi: 'visible', later: 'visible', progress: 'clear' }
async function size(win: Page, w: number, h: number) {
  await app!.evaluate(({ BrowserWindow }, s) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(s[0], s[1]) }, [w, h])
  await win.setViewportSize({ width: w, height: h })
  await win.waitForFunction(w => Math.abs(window.innerWidth - w) <= 2, w)
  await win.waitForTimeout(200) // container queries settle
}

// T-200 (T-199 finding 1): at 1280 × 680 the progress line keeps clear of the band whatever the Windows display scale.
test('at 1280 × 680 the progress line keeps clear of the band at display scale 100, 125, 150 and 200 %', async () => {
  for (const f of [1, 1.25, 1.5, 2]) {
    const win = await launch(`--force-device-scale-factor=${f}`)
    await size(win, 1280, 680)
    expect({ f, ...(await uncovered(win)) }).toEqual({ f, ...all })
    await app!.close(); app = null
  }
})

test('Xem tất cả and the first row buttons show at every full-screen width, 2×1 too; focus stays in the tile after Để tuần sau', async () => {
  const win = await launch()
  for (const [w, h] of [[1280, 680], [1280, 720], [1920, 1000], [2560, 1360], [3072, 1650], [3840, 2080]]) {
    await size(win, w, h)
    expect({ w, h, ...(await uncovered(win)) }).toEqual({ w, h, ...all })
    if (w === 3840) await win.screenshot({ path: 'test-results/evidence/T-190/tile-3840.png' })
  }
  await size(win, 1920, 1000)
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Tuần này' }).click() // frees the cell on its right
  await tile(win).getByRole('button', { name: 'Cỡ 2×1 cho ô Thăm tuần này' }).click()
  await win.getByRole('button', { name: 'Xong' }).click()
  await expect(tile(win)).toHaveAttribute('data-w', '2')
  expect(await uncovered(win)).toEqual(all)
  await win.screenshot({ path: 'test-results/evidence/T-190/tile-2x1-1920.png' })

  // Keyboard: Enter on Để tuần sau for Bình; Dũng moves up and the focus lands on his Để tuần sau.
  await tile(win).getByRole('button', { name: `Để tuần sau: ${BINH}` }).focus()
  await win.keyboard.press('Enter')
  await expect(rows(win).nth(0)).toContainText(DUNG)
  await expect(tile(win).getByRole('button', { name: `Để tuần sau: ${DUNG}` })).toBeFocused()
  // The last name skipped: the focus goes to the next row there, or to Xem tất cả when none is left.
  await win.keyboard.press('Enter')
  await expect(tile(win).locator(':focus')).toHaveCount(1)
})
