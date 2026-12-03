// T-140 Tester probe for T-138 (7184d75), real Electron window, 1,000-person fake church in the system temp folder.
// probe2: pastor flow, long note, Lưu at the bottom edge.
//   CM_MAIN=<built main/index.js> npx playwright test --config evidence/T-140/probe.config.ts
import { test, expect, _electron, type ElectronApplication, type Page, type Locator } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN!
const SHOTS = join(__dirname, 'shots')
let root: string, hub: string, id: string, userData: string, vault: string, app: ElectronApplication | null = null
const OLD = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
const AGAIN = 'Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
const SENT = `${OLD} ${AGAIN}`
const P = (name: string, body = '') => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n${body}`
const PER0 = `---\nho_ten: Lê Thị Mai\nmau: xanh   # ghi tay\ndia_chi: 3 Lý Thái Tổ\ntrang_thai:\n  - ten: Khách\n    tu: "2012"\n    den: "2015"\n  - ten: Tín hữu\n    tu: "2015"\nmoc:\n  - loai: Báp-têm\n    ngay: "2016"\n---\nGhi chú chung của Mai.\n`
const CP0 = `---\nten: Chi phái Tay\nmau: xanh   # ghi tay\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2018"\n---\nDòng một.\n`
const FAM0 = `---\nten: Gia đình Lê Văn Cha\ndia_chi: 1 Đường Cũ\nchi_phai:\n  - ten: "[[Chi phái Tay]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\nGhi chú gia đình.\n`
let perFile: string, cpFile: string, famFile: string

test.beforeAll(async () => { await mkdir(SHOTS, { recursive: true }) })
test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t140-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 1000, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha'))
  perFile = join(vault, 'Người', 'Lê Thị Mai.md'); await writeFile(perFile, PER0)
  cpFile = join(vault, 'Chi phái', 'Chi phái Tay.md'); await writeFile(cpFile, CP0)
  famFile = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'); await writeFile(famFile, FAM0)
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

async function start(size: { w: number; h: number } | null): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  if (size) {
    await app.evaluate(({ BrowserWindow }, s) => { const w = BrowserWindow.getAllWindows()[0]; w.unmaximize(); w.setContentSize(s.w, s.h) }, size)
    await expect.poll(() => win.evaluate(() => innerWidth)).toBe(size.w)
  }
  return win
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()
const read = (f: string) => readFile(f, 'utf8')
const say = (...a: unknown[]) => console.log('T140', ...a)
const shot = (win: Page, name: string) => win.screenshot({ path: join(SHOTS, `${name}.png`) })
const rect = (l: Locator) => l.evaluate((el: Element) => {
  const r = el.getBoundingClientRect()
  const mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  const cs = getComputedStyle(el)
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, vh: innerHeight, onTop: !!mid && (el === mid || el.contains(mid)), clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1, overflow: cs.overflow, color: cs.color }
})
const inView = (r: any) => r.top >= 0 && r.left >= 0 && r.bottom <= r.vh && r.right <= r.vw

type Kind = 'person' | 'family' | 'chiphai'
async function open(win: Page, kind: Kind): Promise<{ form: Locator; file: string; typed: Locator; outsideSame: () => Promise<string>; outsideDiff: () => Promise<string> }> {
  if (kind === 'person') {
    await rail(win, 'Người')
    await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
    await win.getByRole('searchbox', { name: 'Tìm người' }).fill('Lê Thị Mai')
    await win.locator('.people-table').getByRole('button', { name: 'Lê Thị Mai', exact: true }).click()
    await expect(win.getByRole('heading', { name: 'Lê Thị Mai', exact: true })).toBeVisible()
    await win.getByRole('button', { name: 'Sửa', exact: true }).click()
    const form = win.getByRole('region', { name: 'Sửa thông tin' })
    return { form, file: perFile, typed: form.getByLabel('Ghi chú chung'),
      outsideSame: async () => { await writeFile(perFile, PER0.replace('Ghi chú chung của Mai.', 'Ghi chú chung của Mai. CHỮ NGOÀI CÙNG Ô.')); return 'CHỮ NGOÀI CÙNG Ô' },
      outsideDiff: async () => { await writeFile(perFile, PER0.replace('3 Lý Thái Tổ', '99 ĐỊA CHỈ NGOÀI')); return '99 ĐỊA CHỈ NGOÀI' } }
  }
  if (kind === 'family') {
    await rail(win, 'Gia đình')
    await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill('Gia đình Lê Văn Cha')
    await win.locator('.families-table').getByRole('button', { name: 'Gia đình Lê Văn Cha', exact: true }).click()
    await expect(win.getByRole('heading', { name: 'Gia đình Lê Văn Cha', exact: true })).toBeVisible()
    const page = win.locator('.page[data-page="family"]')
    await page.getByRole('button', { name: 'Sửa', exact: true }).click()
    const form = page.getByRole('region', { name: 'Sửa gia đình' })
    return { form, file: famFile, typed: form.getByLabel('Ghi chú chung'),
      outsideSame: async () => { await writeFile(famFile, FAM0.replace('Ghi chú gia đình.', 'Ghi chú gia đình. CHỮ NGOÀI CÙNG Ô.')); return 'CHỮ NGOÀI CÙNG Ô' },
      outsideDiff: async () => { await writeFile(famFile, FAM0.replace('1 Đường Cũ', '77 ĐỊA CHỈ NGOÀI')); return '77 ĐỊA CHỈ NGOÀI' } }
  }
  await rail(win, 'Chi phái')
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name: 'Chi phái Tay', exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tay')
  const page = win.locator('.page[data-page="chiphai"]')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  return { form, file: cpFile, typed: form.getByLabel('Ghi chú chung'),
    outsideSame: async () => { await writeFile(cpFile, CP0.replace('Dòng một.', 'Dòng một. CHỮ NGOÀI CÙNG Ô.')); return 'CHỮ NGOÀI CÙNG Ô' },
    outsideDiff: async () => { await writeFile(cpFile, CP0.replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay NGOÀI')); return 'mau: đỏ   # ghi tay NGOÀI' } }
}


test('pastor flow: long note, Lưu at the bottom edge, outside edit to another field then the same field, then second Lưu', async () => {
  const long = Array.from({ length: 70 }, (_, i) => `Dòng ghi chú số ${i + 1} của Mai.`).join('\n') + '\n'
  await writeFile(perFile, PER0.replace('Ghi chú chung của Mai.\n', long))
  const win = await start(null)
  const { form, typed } = await open(win, 'person')
  const TYPED = 'Chữ mục sư vừa gõ ở cuối ghi chú.'
  await typed.fill((await typed.inputValue()) + TYPED)
  const luBtn = form.getByRole('button', { name: 'Lưu', exact: true })
  // put Lưu at the very bottom edge of the window, like a pastor who scrolled down to the button
  await win.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent?.trim() === 'Lưu')!
    for (const el of document.querySelectorAll<HTMLElement>('*')) {
      if (el.scrollHeight > el.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(el).overflowY)) { el.scrollTop += b.getBoundingClientRect().bottom - innerHeight + 4; break }
    }
  })
  const lr0 = await rect(luBtn); say('LUU before press', JSON.stringify(lr0))
  await shot(win, 'flow-1-typed-luu-at-bottom')
  await writeFile(perFile, (await read(perFile)).replace('3 Lý Thái Tổ', '99 ĐỊA CHỈ NGOÀI')); await win.waitForTimeout(2500)
  await luBtn.click()
  const alert = form.getByRole('alert')
  await expect(alert).toHaveText(SENT)
  const a1 = await rect(alert); say('1st press (other field) ALERT', JSON.stringify(a1), 'LUU', JSON.stringify(await rect(luBtn)), 'alerts on page', await win.getByRole('alert').count())
  await shot(win, 'flow-2-first-press-other-field')
  expect(inView(a1) && a1.onTop && !a1.clipped).toBe(true)
  // second outside edit, same field (the note)
  await writeFile(perFile, (await read(perFile)).replace('Dòng ghi chú số 70 của Mai.', 'Dòng ghi chú số 70 của Mai. CHỮ NGOÀI CÙNG Ô.')); await win.waitForTimeout(2500)
  await luBtn.click(); await win.waitForTimeout(600)
  const a2 = await rect(alert); say('2nd press (same field) ALERT', JSON.stringify(a2), 'alerts on page', await win.getByRole('alert').count(), 'text', await alert.textContent())
  await shot(win, 'flow-3-second-press-same-field')
  expect(inView(a2) && a2.onTop && !a2.clipped).toBe(true)
  const mid = await read(perFile); expect(mid).toContain('CHỮ NGOÀI CÙNG Ô'); expect(mid).not.toContain(TYPED)
  expect(await typed.inputValue()).toContain(TYPED)
  // keyboard: Enter on Lưu
  await luBtn.focus(); await win.keyboard.press('Enter')
  await expect(form).toHaveCount(0, { timeout: 8000 })
  const fin = await read(perFile); say('FINAL FILE\n' + fin.slice(0, 700) + '\n...\n' + fin.slice(-260))
  expect(fin).toContain(TYPED); expect(fin).not.toContain('CHỮ NGOÀI CÙNG Ô')
  expect(fin, 'other-field outside edit kept').toContain('99 ĐỊA CHỈ NGOÀI'); expect(fin).toContain('# ghi tay')
  await shot(win, 'flow-4-after-second-luu')
  expect(await win.getByRole('alert').count()).toBe(0)
})
