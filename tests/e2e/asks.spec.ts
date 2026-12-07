// Every kind of question box (T-264, keyboard asks Goal, Done check 2): it opens with the focus on the safe choice,
// Tab and Shift+Tab go round inside it and never reach the page behind, Escape is the safe choice, and the focus
// goes back to where it was. Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

type Locator = ReturnType<Page['locator']>
const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  const vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(vault, 'Người', 'An Thử.md'), '---\nho_ten: An Thử\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n')
  await writeFile(join(vault, 'Tài chính', 'Báo cáo 2026.md'), '# Báo cáo tài chính 2026\n\nMục sư sửa tay.\n')
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true })
/** Presses Enter on `btn` from the keyboard, so the focus sits on it when the question opens. */
async function press(btn: Locator) { await btn.focus(); await btn.press('Enter') }

/**
 * The question is open. The focus starts on `safe`; Tab and Shift+Tab go round the whole box twice and every stop is
 * in the box (`body` for one step counts: nothing behind it is reachable); `act` is reached too. Escape closes it
 * (the safe choice) and the focus is back on `from`.
 */
async function roundTrip(win: Page, title: string, safe: string, act: string, from: Locator) {
  const ask = win.getByRole('alertdialog', { name: title })
  await expect(ask).toBeVisible()
  await expect(ask.getByRole('button', { name: safe, exact: true })).toBeFocused()
  const n = await ask.locator('button, input, select').count()
  for (const key of ['Tab', 'Shift+Tab']) {
    const seen: string[] = []
    for (let i = 0; i < 2 * (n + 1); i++) {
      await win.keyboard.press(key)
      const at = await win.evaluate(() => {
        const a = document.activeElement
        if (!a || a === document.body) return 'body'
        return a.closest('dialog.ask[open]') ? `in:${a.textContent?.trim() || a.tagName}` : `OUT:${a.outerHTML.slice(0, 80)}`
      })
      expect(at, `${key} press ${i + 1}`).not.toMatch(/^OUT:/)
      seen.push(at)
    }
    expect(seen, key).toContain(`in:${safe}`)
    expect(seen, key).toContain(`in:${act}`)
  }
  await win.keyboard.press('Escape')
  await expect(ask).toHaveCount(0)
  await expect(from).toBeFocused()
}

test('LeaveAsk: closing a form and leaving a page', async () => {
  const win = await start()
  await rail(win, 'Chi phái').click()
  await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  const box = win.getByRole('textbox', { name: 'Tên Chi phái' })
  await box.fill('Chi phái Mới')
  await box.press('Escape') // Escape in the form opens the question; Escape in the question must not close the form
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ chữ đã gõ', box)
  await expect(box).toHaveValue('Chi phái Mới')

  const lists = rail(win, 'Danh sách')
  await press(lists)
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ và rời đi', lists)
  await expect(box).toHaveValue('Chi phái Mới')
})

test('Frame: Bỏ thay đổi bố cục?', async () => {
  const win = await start()
  await win.getByRole('button', { name: 'Sửa bố cục' }).click()
  await win.getByRole('button', { name: 'Bỏ ô Thăm tuần này' }).click()
  const leave = win.getByRole('button', { name: 'Đổi Hội Thánh' })
  await press(leave)
  await roundTrip(win, 'Bỏ thay đổi bố cục?', 'Ở lại', 'Bỏ và rời đi', leave)
  await expect(win.locator('.tile')).toHaveCount(4)
  await expect(win.getByRole('button', { name: 'Xong' })).toBeVisible()
})

test('PeoplePage: Thêm người', async () => {
  const win = await start()
  await rail(win, 'Người').click()
  await win.getByRole('button', { name: 'Thêm người' }).click()
  const box = win.getByRole('textbox', { name: 'Họ tên', exact: true })
  await box.fill('Người Mới')
  await box.press('Escape')
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ chữ đã gõ', box)
  await expect(box).toHaveValue('Người Mới')
})

// T-273 (T-272 finding 1): opened from Huỷ, the safe choice puts the cursor back on Huỷ, not on Họ tên.
test('PeoplePage: Thêm người, box opened from Huỷ', async () => {
  const win = await start()
  await rail(win, 'Người').click()
  await win.getByRole('button', { name: 'Thêm người' }).click()
  const box = win.getByRole('textbox', { name: 'Họ tên', exact: true })
  await box.fill('Người Mới')
  const huy = win.getByRole('region', { name: 'Thêm người' }).getByRole('button', { name: 'Huỷ', exact: true })
  await huy.focus()
  await win.keyboard.press('Enter')
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ chữ đã gõ', huy)
  await expect(box).toHaveValue('Người Mới')
})

test('PersonPage: Sửa', async () => {
  const win = await start()
  await rail(win, 'Người').click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill('An Thử')
  await win.getByRole('button', { name: 'An Thử', exact: true }).click()
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  const box = win.getByLabel('Địa chỉ')
  await box.fill('12 Lê Lợi')
  await box.press('Escape')
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ chữ đã gõ', box)
  await expect(box).toHaveValue('12 Lê Lợi')
})

test('VisitForm: Ghi lần thăm', async () => {
  const win = await start()
  await rail(win, 'Thăm viếng').click()
  await win.getByRole('button', { name: 'Ghi lần thăm', exact: true }).first().click()
  const box = win.getByRole('form', { name: 'Ghi lần thăm' }).getByLabel('Ngày')
  await box.fill('2026-11-02')
  await box.press('Escape')
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ chữ đã gõ', box)
  await expect(box).toHaveValue('2026-11-02')
})

test('MoneyPage, MoneyFundView and MoneyReportPage', async () => {
  const win = await start()
  await rail(win, 'Tài chính').click()
  const note = win.getByRole('textbox', { name: 'Ghi chú tháng 1', exact: true })
  await note.fill('nháp năm')
  const people = rail(win, 'Người')
  await press(people)
  await roundTrip(win, 'Bỏ chữ chưa lưu?', 'Ở lại', 'Bỏ và rời đi', people)
  await expect(note).toHaveValue('nháp năm')
  await note.fill('')

  await win.getByRole('group', { name: 'Quỹ', exact: true }).getByRole('button', { name: 'Lễ Cảm Tạ 2026' }).click()
  const merge = win.getByRole('button', { name: 'Gộp quỹ' })
  await press(merge)
  await roundTrip(win, 'Gộp quỹ Lễ Cảm Tạ 2026?', 'Huỷ', 'Gộp quỹ', merge)
  await expect(win.locator('.money-closed')).toHaveCount(0)

  await win.getByRole('group', { name: 'Quỹ', exact: true }).getByRole('button', { name: 'Quỹ Tự trị' }).click()
  await win.getByRole('button', { name: 'Báo cáo năm' }).click()
  const save = win.getByRole('button', { name: 'Lưu báo cáo' })
  await press(save)
  await roundTrip(win, 'Thay báo cáo?', 'Huỷ', 'Thay báo cáo', save)
})
