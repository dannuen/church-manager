// T-140 Tester probe for T-138 (7184d75), real Electron window, 1,000-person fake church in the system temp folder.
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

for (const size of [null, { w: 1200, h: 900 }] as const) for (const kind of ['person', 'family', 'chiphai'] as Kind[]) for (const which of ['same', 'diff'] as const) {
  const tag = `${kind}-${which}-${size ? size.w + 'x' + size.h : 'default'}`
  test(`${tag}: warning next to Lưu, whole sentence, second Lưu saves typed text`, async () => {
    const win = await start(size)
    const { form, file, typed, outsideSame, outsideDiff } = await open(win, kind)
    const TYPED = `Chữ mục sư gõ ${tag} ắ ế ộ.`
    await typed.fill(TYPED)
    await shot(win, `${tag}-1-typed`)
    const before = await read(file)
    const marker = await (which === 'same' ? outsideSame() : outsideDiff())
    await win.waitForTimeout(1500)
    const luBtn = form.getByRole('button', { name: 'Lưu', exact: true })
    await luBtn.scrollIntoViewIfNeeded()
    await luBtn.click()
    const alert = form.getByRole('alert')
    await expect(alert).toHaveText(SENT)
    const ar = await rect(alert), lr = await rect(luBtn)
    say(tag, 'ALERT', JSON.stringify(ar), '| LUU', JSON.stringify(lr), '| alerts on page:', await win.getByRole('alert').count(), '| text:', await alert.textContent())
    await shot(win, `${tag}-2-after-first-luu`)
    expect(inView(ar), 'sentence fully inside the window with no scrolling').toBe(true)
    expect(ar.onTop, 'nothing covers it').toBe(true)
    expect(ar.clipped, 'whole sentence readable, not cut').toBe(false)
    expect(inView(lr), 'Lưu in view too').toBe(true)
    expect(await typed.inputValue(), 'typed text stays in the box').toBe(TYPED)
    const afterFirst = await read(file)
    expect(afterFirst, 'first Lưu changed nothing on disk').toContain(marker)
    expect(afterFirst).not.toContain(TYPED)
    // second Lưu
    await luBtn.click()
    await expect(form).toHaveCount(0, { timeout: 8000 })
    const after = await read(file)
    say(tag, 'FILE AFTER 2nd LUU:\n' + after)
    expect(after, 'typed text saved').toContain(TYPED)
    if (which === 'same') expect(after, 'outside text in the same field is replaced, as the sentence says').not.toContain(marker)
    else expect(after, 'outside edit in a different field is kept').toContain(marker)
    expect(after, 'hand-written comment kept').toMatch(kind === 'family' ? /Đường|ĐỊA CHỈ/ : /# ghi tay/)
    await shot(win, `${tag}-3-after-second-luu`)
    void before
  })
}
