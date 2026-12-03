// T-137 Reviewer probes for T-136 (commit 3413091), in the real Electron window. Fake data in the system temp folder only.
//   CM_MAIN=<built out/main/index.js> npx playwright test --config evidence/T-137/playwright.config.ts
// Tests named "FINDING" assert the SAFE behaviour, so they FAIL while the problem is there.
import { test, expect, _electron, type ElectronApplication, type Page, type Locator } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../../scripts/fake-church'
import { lock, unlock } from '../../../tests/e2e/lock'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, id: string, userData: string, vault: string, app: ElectronApplication | null = null

const CHANGED = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
// T-139 port: on the edit forms the sentence has one more sentence and sits in the form (T-138).
const EDITED = CHANGED + ' Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
const formAlert = (win: Page) => win.getByRole('region', { name: 'Sửa thông tin' }).getByRole('alert')
const crlf = (s: string) => s.replace(/\n/g, '\r\n')
// CRLF, an unknown key with a comment, a status history and a milestone: nothing of this may change unless the pastor changed it.
const PER0 = crlf(`---\nho_ten: Lê Thị Mai\nmau: xanh   # ghi tay\ndia_chi: 3 Lý Thái Tổ\ntrang_thai:\n  - ten: Khách\n    tu: "2012"\n    den: "2015"\n  - ten: Tín hữu\n    tu: "2015"\nmoc:\n  - loai: Báp-têm\n    ngay: "2016"\n---\nGhi chú chung của Mai.\n`)
const FRIEND0 = crlf(`---\nho_ten: Phan Văn Bạn\nmau: xanh   # ghi tay\ntrang_thai:\n  - ten: Thân hữu\n    tu: "2024"\nnguoi_phu_trach: "[[Lê Văn Cha]]"\n---\nGhi chú của Bạn.\n`)
const CP0 = crlf(`---\nten: Chi phái Tay\nmau: xanh   # ghi tay\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2018"\n---\nDòng một.\n`)
const P = (name: string, body = '') => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n${body}`
let perFile: string, friendFile: string, linkFile: string, cpFile: string

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t139-h137-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await writeFile(join(vault, 'Người', 'Lê Văn Cha.md'), P('Lê Văn Cha'))
  perFile = join(vault, 'Người', 'Lê Thị Mai.md'); await writeFile(perFile, PER0)
  friendFile = join(vault, 'Người', 'Phan Văn Bạn.md'); await writeFile(friendFile, FRIEND0)
  linkFile = join(vault, 'Người', 'Đỗ Văn Liên.md'); await writeFile(linkFile, P('Đỗ Văn Liên', 'Bạn của [[Lê Thị Mai]].\n'))
  cpFile = join(vault, 'Chi phái', 'Chi phái Tay.md'); await writeFile(cpFile, CP0)
  await writeFile(join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'), `---\nten: Gia đình Lê Văn Cha\nchi_phai:\n  - ten: "[[Chi phái Tay]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2015"\n---\n`)
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function start(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
const rail = (win: Page, name: string) => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name, exact: true }).click()
async function openPerson(win: Page, name = 'Lê Thị Mai') {
  await rail(win, 'Người')
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(name)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
async function openEdit(win: Page) {
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  return win.getByRole('region', { name: 'Sửa thông tin' })
}
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
const read = (f: string) => readFile(f, 'utf8')
const say = (...a: unknown[]) => console.log('T137', ...a)
const wait = (win: Page, ms: number) => (ms ? win.waitForTimeout(ms) : Promise.resolve())
const pageAlert = (win: Page) => win.locator('section.person > [role=alert]')
const lu = (form: Locator) => form.getByRole('button', { name: 'Lưu', exact: true })
const WAITS = [3000, 300, 0]

/** Presses Lưu until the form closes (at most 4 times); the alert seen after each press. */
async function saveUntilClosed(win: Page, form: Locator) {
  const alerts: string[] = []
  for (let i = 0; i < 4; i++) {
    await lu(form).click()
    await win.waitForTimeout(800)
    if (!(await form.count())) { alerts.push('(closed)'); break }
    alerts.push(await formAlert(win).first().textContent().catch(() => '(no alert)') ?? '')
  }
  return alerts
}

// ---------- 1. Person Sửa: refused once, typed text kept, second Lưu changes only the typed field ----------
type Case = { name: string; type: (f: Locator) => Promise<void>; edit: (s: string) => string; expected: (outside: string) => string }
const BODY_LINE = 'Dòng thêm ngoài Ắ.\r\n'
const cases: Case[] = [
  { name: 'notes typed, outside adds a body line (same field)', type: f => f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng hai gõ.'), edit: s => s + BODY_LINE,
    expected: o => o.slice(0, o.lastIndexOf('---\r\n') + 5) + 'Gõ trong ứng dụng.\r\nDòng hai gõ.' },
  { name: 'notes typed, outside changes mau and dia_chi (other fields)', type: f => f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng hai gõ.'), edit: s => s.replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay').replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài'),
    expected: o => o.slice(0, o.lastIndexOf('---\r\n') + 5) + 'Gõ trong ứng dụng.\r\nDòng hai gõ.' },
  { name: 'address typed, outside adds a body line and a milestone (other fields)', type: f => f.getByLabel('Địa chỉ').fill('9 Pasteur'), edit: s => s.replace('    ngay: "2016"\r\n', '    ngay: "2016"\r\n  - loai: Tiệc Thánh   # ngoài\r\n    ngay: "2017"\r\n') + BODY_LINE,
    expected: o => o.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 9 Pasteur') },
  { name: 'address typed, outside changes dia_chi (same field)', type: f => f.getByLabel('Địa chỉ').fill('9 Pasteur'), edit: s => s.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài'),
    expected: o => o.replace('dia_chi: 7 Đường Ngoài', 'dia_chi: 9 Pasteur') },
  { name: 'nothing typed, outside changes dia_chi and the body (untouched boxes)', type: async () => {}, edit: s => s.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài') + BODY_LINE,
    expected: o => o },
  { name: 'photo path typed, outside adds a body line and changes mau', type: f => f.getByLabel('Ảnh (tệp trong thư mục ảnh)').fill('Người/Lê Thị Mai.jpg'), edit: s => s.replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay') + BODY_LINE,
    expected: o => o.replace('\r\n---\r\nGhi', '\r\nanh: Người/Lê Thị Mai.jpg\r\n---\r\nGhi') }
]
for (const c of cases) for (const ms of WAITS) {
  test(`1 Person Sửa, ${c.name}, ${ms} ms before Lưu`, async () => {
    const win = await start(); await openPerson(win)
    const form = await openEdit(win)
    await c.type(form)
    const typed = { note: await form.getByLabel('Ghi chú chung').inputValue(), addr: await form.getByLabel('Địa chỉ').inputValue(), anh: await form.getByLabel('Ảnh (tệp trong thư mục ảnh)').inputValue() }
    const outside = c.edit(await read(perFile)), log0 = await logText()
    await writeFile(perFile, outside); await wait(win, ms)
    await lu(form).click()
    await expect(formAlert(win)).toHaveText(EDITED)
    expect(await read(perFile), 'first Lưu wrote nothing').toBe(outside)
    expect({ note: await form.getByLabel('Ghi chú chung').inputValue(), addr: await form.getByLabel('Địa chỉ').inputValue(), anh: await form.getByLabel('Ảnh (tệp trong thư mục ảnh)').inputValue() }, 'typed text kept').toEqual(typed)
    expect((await logText()).replace(log0, '')).not.toContain('Sửa người')
    const alerts = await saveUntilClosed(win, form)
    const end = await read(perFile)
    say(`person Sửa | ${c.name} | ${ms} ms | extra presses to save: ${alerts.length} | ${JSON.stringify(alerts)}`)
    if (end !== c.expected(outside)) say('END FILE', JSON.stringify(end), 'EXPECTED', JSON.stringify(c.expected(outside)))
    expect(end, 'only the typed field changed; the rest is the outside copy, byte for byte').toBe(c.expected(outside))
  })
}

// ---------- 2. Status changed inside Sửa (the select), outside edit of history and body ----------
for (const ms of WAITS) test(`2 Person Sửa, status select changed, outside adds a body line and a milestone, ${ms} ms before Lưu`, async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  const sel = form.locator('label:has(> span:text-is("Trạng thái")) select')
  await sel.selectOption('Nghỉ nhóm')
  const picked = await sel.inputValue()
  const outside = (await read(perFile)).replace('    ngay: "2016"\r\n', '    ngay: "2016"\r\n  - loai: Tiệc Thánh   # ngoài\r\n    ngay: "2017"\r\n') + BODY_LINE
  await writeFile(perFile, outside); await wait(win, ms)
  await lu(form).click()
  await expect(formAlert(win)).toHaveText(EDITED)
  expect(await read(perFile)).toBe(outside)
  const alerts = await saveUntilClosed(win, form)
  const end = await read(perFile)
  const missing = outside.split('\r\n').filter(l => !end.split('\r\n').includes(l))
  say(`person Sửa status -> ${picked} | ${ms} ms | ${JSON.stringify(alerts)} | outside lines missing from the file: ${JSON.stringify(missing)}`)
  expect(missing, 'every outside line is still in the file').toEqual([])
  expect(end.replace(/\r\n/g, '')).not.toContain('\n')
  if (picked !== 'Tín hữu') expect(end).toContain(`ten: ${picked}`)
})

// ---------- 3. Extra 2: Đổi trạng thái, Thêm mốc, Tin Chúa with an outside edit in the window ----------
const outsideAll = (s: string) => s.replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay') + BODY_LINE
type Action = { name: string; person: string; file: () => string; open: (win: Page) => Promise<Locator>; fill: (f: Locator) => Promise<void>; added: string }
const actions: Action[] = [
  { name: 'Đổi trạng thái', person: 'Lê Thị Mai', file: () => perFile, added: 'ten: Nghỉ nhóm',
    open: async win => { await win.getByRole('button', { name: 'Đổi trạng thái' }).click(); return win.getByRole('form', { name: 'Đổi trạng thái' }) },
    fill: async f => { const sel = f.getByLabel('Trạng thái mới'); const opts = await sel.locator('option').allTextContents(); say('status options', JSON.stringify(opts)); await sel.selectOption('Nghỉ nhóm') } },
  { name: 'Thêm mốc', person: 'Lê Thị Mai', file: () => perFile, added: 'loai: Dâng con',
    open: async win => { await win.getByRole('button', { name: 'Thêm mốc' }).click(); return win.getByRole('form', { name: 'Thêm mốc' }) },
    fill: async f => { await f.getByLabel('Loại mốc').fill('Dâng con'); await f.getByLabel('Ngày', { exact: true }).fill('2020') } },
  { name: 'Tin Chúa', person: 'Phan Văn Bạn', file: () => friendFile, added: 'loai: Tin Chúa',
    open: async win => { await win.getByRole('button', { name: 'Tin Chúa' }).click(); return win.getByRole('form', { name: 'Tin Chúa' }) },
    fill: async () => {} }
]
for (const a of actions) for (const ms of WAITS) for (const when of ['after the form opened', 'before the form opened']) {
  test(`3 ${a.name}: outside edit (mau changed, body line added) ${when}, ${ms} ms before Lưu`, async () => {
    const win = await start(); await openPerson(win, a.person)
    const file = a.file()
    const outside = outsideAll(await read(file))
    let form: Locator
    if (when === 'before the form opened') { await writeFile(file, outside); await wait(win, ms); form = await a.open(win); await a.fill(form) }
    else { form = await a.open(win); await a.fill(form); await writeFile(file, outside); await wait(win, ms) }
    const alerts: string[] = []
    for (let i = 0; i < 4; i++) {
      await form.getByRole('button', { name: 'Lưu' }).click()
      await win.waitForTimeout(800)
      const now = await read(file)
      expect(now, `press ${i + 1}: the outside body line is in the file`).toContain('Dòng thêm ngoài Ắ.')
      expect(now, `press ${i + 1}: the outside mau value and its comment are in the file`).toContain('mau: đỏ   # ghi tay')
      if (!(await form.count())) { alerts.push('(closed)'); break }
      alerts.push(await pageAlert(win).first().textContent().catch(() => '(no alert)') ?? '')
      { const t = alerts[alerts.length - 1]; if (t.startsWith('Ghi chú vừa được sửa')) expect(t, 'T-139: Đổi trạng thái, Thêm mốc and Tin Chúa keep the old sentence').toBe(CHANGED) }
    }
    const end = await read(file)
    const missing = outside.split('\r\n').filter(l => !end.split('\r\n').includes(l))
    say(`${a.name} | ${when} | ${ms} ms | ${JSON.stringify(alerts)} | outside lines missing: ${JSON.stringify(missing)} | saved: ${end.includes(a.added)}`)
    expect(missing, 'every outside line is still in the file').toEqual([])
    expect(end.replace(/\r\n/g, ''), 'CRLF only').not.toContain('\n')
    expect(end, 'the action was saved in the end').toContain(a.added)
  })
}

// ---------- 4. Extra 1: a stopped rename (the form stays open after its own successful save) ----------
async function stoppedRename(win: Page) {
  await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await form.getByLabel('Ghi chú chung').fill('Gõ một.')
  const ps = await lock(linkFile) // a note that links to Mai is held: the content is saved, the rename is refused before the move
  try {
    await lu(form).click()
    await expect(pageAlert(win)).toContainText('một chương trình khác đang mở Đỗ Văn Liên')
  } finally { await unlock(ps) }
  await expect(form).toHaveCount(1)
  const saved = await read(perFile)
  expect(saved).toContain('ho_ten: Lê Thị Mai Anh')
  expect(saved).toContain('Gõ một.')
  return form
}
test('4a stopped rename, no outside edit: Lưu again is not refused and finishes', async () => {
  const win = await start(); const form = await stoppedRename(win)
  await win.waitForTimeout(1000)
  const alerts = await saveUntilClosed(win, form)
  say(`stopped rename, no outside edit | ${JSON.stringify(alerts)} | files: ${JSON.stringify((await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))}`)
  expect(alerts[0], 'no false outside-edit warning').not.toBe(EDITED)
  expect(await readdir(join(vault, 'Người'))).toContain('Lê Thị Mai Anh.md')
})
for (const ms of WAITS) for (const retype of [false, true]) {
  test(`4b stopped rename, then an outside edit ${ms} ms before the second Lưu${retype ? ', notes typed again' : ', nothing more typed'}`, async () => {
    const win = await start(); const form = await stoppedRename(win)
    await win.waitForTimeout(1000)
    const outside = (await read(perFile)).replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay') + '\r\n' + BODY_LINE
    await writeFile(perFile, outside)
    if (retype) await form.getByLabel('Ghi chú chung').fill('Gõ hai.')
    await wait(win, ms)
    await lu(form).click()
    await win.waitForTimeout(800)
    const after1 = await read(perFile).catch(() => '(file moved)')
    const alert1 = (await form.count()) ? await formAlert(win).first().textContent().catch(() => '(no alert)') : '(closed)'
    say(`stopped rename + outside edit | ${ms} ms | retype ${retype} | after ONE Lưu: ${alert1} | file is the outside copy: ${after1 === outside}`)
    expect(alert1, 'the second Lưu is refused with the outside-edit sentence').toBe(EDITED)
    expect(after1, 'the refused Lưu wrote nothing').toBe(outside)
  })
}
// The same, with the outside edit made WHILE the first Lưu (save + stopped rename) runs: is it re-based past?
test('4c outside edit made during the first Lưu (between its save and its stopped rename): the next Lưu is refused', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  await form.getByLabel('Ghi chú chung').fill('Gõ một.')
  const ps = await lock(linkFile)
  let outside = ''
  try {
    await lu(form).click()
    // as soon as the app's own write is on disk, write the outside edit (the rename is still being refused / the list read again)
    await expect.poll(async () => (await read(perFile)).includes('Gõ một.'), { intervals: [1], timeout: 5000 }).toBe(true)
    outside = (await read(perFile)) + '\r\n' + BODY_LINE
    await writeFile(perFile, outside)
    await expect(pageAlert(win)).toContainText('một chương trình khác đang mở Đỗ Văn Liên')
  } finally { await unlock(ps) }
  await win.waitForTimeout(3000)
  await lu(form).click()
  await win.waitForTimeout(800)
  const after = await read(perFile).catch(async () => read(join(vault, 'Người', 'Lê Thị Mai Anh.md')))
  const alert1 = (await form.count()) ? await formAlert(win).first().textContent().catch(() => '(no alert)') : '(closed)'
  say(`outside edit during the first Lưu | after the second Lưu: ${alert1} | outside line in the file: ${after.includes('Dòng thêm ngoài Ắ.')}`)
  expect(after, 'FINDING if this fails: the outside line was replaced without the outside-edit warning').toContain('Dòng thêm ngoài Ắ.')
})

// ---------- 5. Another error first (not a held file): the next Lưu is still refused ----------
test('5a Person Sửa: outside edit, first Lưu fails on an empty name, name typed back: the next Lưu is refused with the outside-edit sentence', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const outside = (await read(perFile)) + BODY_LINE
  await writeFile(perFile, outside); await win.waitForTimeout(3000)
  await form.getByLabel('Họ tên').fill('')
  await lu(form).click()
  await expect(formAlert(win)).toHaveText('Hãy gõ họ tên.')
  await form.getByLabel('Họ tên').fill('Lê Thị Mai')
  await lu(form).click()
  await expect(formAlert(win)).toHaveText(EDITED)
  expect(await read(perFile)).toBe(outside)
})
test('5b Person Sửa: held file first (CRLF note), then refused, then saves only the typed field', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Địa chỉ').fill('9 Pasteur')
  const outside = (await read(perFile)).replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay') + BODY_LINE
  await writeFile(perFile, outside); await win.waitForTimeout(3000)
  const ps = await lock(perFile)
  try { await lu(form).click(); await expect(formAlert(win)).toHaveText(/^Không làm được việc này/) } finally { await unlock(ps) }
  await expect(form.getByLabel('Địa chỉ')).toHaveValue('9 Pasteur')
  await lu(form).click()
  await expect(formAlert(win)).toHaveText(EDITED)
  expect(await read(perFile)).toBe(outside)
  await lu(form).click()
  await expect(form).toHaveCount(0)
  expect(await read(perFile)).toBe(outside.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 9 Pasteur'))
})
test('5c Person Sửa: two held-file failures in a row, then a second outside edit: still refused before any save', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(perFile, (await read(perFile)) + BODY_LINE); await win.waitForTimeout(1500)
  for (let i = 0; i < 2; i++) {
    const ps = await lock(perFile)
    try { await lu(form).click(); await expect(formAlert(win)).toHaveText(/^Không làm được việc này/) } finally { await unlock(ps) }
  }
  await lu(form).click()
  await expect(formAlert(win)).toHaveText(EDITED) // base is now the copy with the first outside line
  const outside2 = (await read(perFile)) + 'Dòng hai ngoài.\r\n'
  await writeFile(perFile, outside2) // a second outside edit after the warning, 0 ms before the next Lưu
  await lu(form).click()
  await expect(formAlert(win)).toHaveText(EDITED)
  expect(await read(perFile)).toBe(outside2)
})
test('5d Person Sửa: note made broken outside, then repaired with a new line: the next Lưu never drops the line without the warning', async () => {
  const win = await start(); await openPerson(win)
  const form = await openEdit(win)
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const good = (await read(perFile)) + BODY_LINE
  await writeFile(perFile, good.replace('ho_ten: Lê Thị Mai', 'ho_ten: [Lê Thị Mai')); await win.waitForTimeout(1500)
  say('person broken outside | form on screen:', await form.count(), '| Lưu buttons:', await win.getByRole('button', { name: 'Lưu', exact: true }).count())
  await writeFile(perFile, good); await win.waitForTimeout(1500)
  const n = await form.count()
  say('person repaired | form on screen:', n, '| notes box:', n ? JSON.stringify(await form.getByLabel('Ghi chú chung').inputValue()) : '-')
  if (n) {
    await form.getByLabel('Ghi chú chung').fill('Gõ lại.')
    await lu(form).click(); await win.waitForTimeout(800)
    const a = (await form.count()) ? await formAlert(win).first().textContent().catch(() => '(no alert)') : '(closed)'
    say('person repaired | after ONE Lưu:', a, '| outside line in file:', (await read(perFile)).includes('Dòng thêm ngoài Ắ.'))
    if (a !== EDITED) expect(await read(perFile)).toContain('Dòng thêm ngoài Ắ.')
  }
})

// ---------- 6. Private note: outside edit, a held file first, then refused ----------
test('6 private note: outside edit in the Hub, first Lưu fails on a held file, the next Lưu is refused and shows the Hub copy', async () => {
  const priv = join(hub, 'private', id, 'Người', 'Lê Thị Mai.md')
  await mkdir(join(hub, 'private', id, 'Người'), { recursive: true })
  await writeFile(priv, 'bản đầu')
  const win = await start(); await openPerson(win)
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('bản đầu')
  await win.getByLabel('Ghi chú riêng').fill('chữ của tôi')
  await writeFile(priv, 'sửa bên ngoài'); await win.waitForTimeout(3000)
  const ps = await lock(priv)
  try {
    await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
    await expect(win.locator('.private-note').getByRole('alert')).toBeVisible()
    say('private note, held file | alert:', await win.locator('.private-note').getByRole('alert').textContent())
  } finally { await unlock(ps) }
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(win.locator('.private-note').getByRole('alert')).toContainText('Ghi chú vừa được sửa bên ngoài ứng dụng.')
  expect(await read(priv)).toBe('sửa bên ngoài')
  await expect(win.getByLabel('Ghi chú riêng')).toHaveValue('chữ của tôi')
  await expect(win.locator('.private-newer')).toHaveText('sửa bên ngoài')
  await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect.poll(() => read(priv)).toBe('chữ của tôi')
})

// ---------- 7. Extra 3: Chi phái note deleted while Sửa ghi chú is open: never made again ----------
for (const ms of WAITS) test(`7 Chi phái note deleted outside ${ms} ms before Lưu while Sửa ghi chú is open: three presses make no file`, async () => {
  const win = await start()
  await rail(win, 'Chi phái')
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name: 'Chi phái Tay', exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText('Chi phái Tay')
  const page = win.locator('.page[data-page="chiphai"]')
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const log0 = await logText()
  await rm(cpFile); await wait(win, ms)
  const alerts: string[] = []
  for (let i = 0; i < 3; i++) {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await win.waitForTimeout(800)
    expect(await readdir(join(vault, 'Chi phái')), `press ${i + 1}: no file made`).not.toContain('Chi phái Tay.md')
    alerts.push((await form.count()) ? await form.getByRole('alert').first().textContent().catch(() => '(no alert)') ?? '' : '(closed)')
  }
  say(`cp deleted | ${ms} ms | ${JSON.stringify(alerts)} | typed text: ${(await form.count()) ? JSON.stringify(await form.getByLabel('Ghi chú chung').inputValue()) : '(form gone)'}`)
  expect(alerts.every(a => a !== '(closed)' && a !== '(no alert)'), 'every press says something and keeps the form').toBe(true)
  await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.')
  expect((await logText()).replace(log0, '')).not.toContain('Sửa Chi phái')
  // The note comes back (sync): the first Lưu is refused, the outside copy stays.
  await writeFile(cpFile, CP0.replace('Dòng một.', 'Bản trở lại.')); await win.waitForTimeout(1500)
  if (await form.count()) {
    await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(800)
    const a = (await form.count()) ? await form.getByRole('alert').first().textContent().catch(() => '(no alert)') : '(closed)'
    say(`cp deleted then back | ${ms} ms | after ONE Lưu: ${a} | file keeps the returned copy: ${(await read(cpFile)).includes('Bản trở lại.')}`)
    expect(a).toBe(EDITED)
    expect(await read(cpFile)).toBe(CP0.replace('Dòng một.', 'Bản trở lại.'))
  }
})
