// T-133 Reviewer probes for T-132 (commit cb0a8ae), in the real Electron window. Fake data in the system temp folder only.
//   npx playwright test --config evidence/T-133/playwright.config.ts
// CM_MAIN = path of a built out/main/index.js of the commit (default: out/ in the current folder).
// Tests named "FINDING" assert the SAFE behaviour, so they FAIL while the problem is there.
import { test, expect, _electron, type ElectronApplication, type Page, type Locator } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, rename, stat } from 'node:fs/promises'
import { spawn, type ChildProcess } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const SHOTS = join(__dirname, 'shots')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

const CHANGED = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
const crlf = (s: string) => s.replace(/\n/g, '\r\n')
const P = (name: string, body = '') => `---\nho_ten: ${name}\nngay_sinh: 1980\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2010"\n---\n${body}`
// CRLF, an unknown key with a comment, and a body: nothing of this may change unless the pastor changed it.
const CP0 = crlf(`---\nten: Chi phái Tay\nmau: xanh   # ghi tay\ntruong:\n  - nguoi: "[[Lê Văn Cha]]"\n    tu: "2018"\n---\nDòng một.\n`)
const FAM0 = crlf(`---\nten: Gia đình Lê Văn Cha\nla: giữ   # ghi tay\ndia_chi: 3 Lý Thái Tổ\nchi_phai:\n  - ten: "[[Chi phái Tay]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Chủ hộ\n    tu: "2015"\n  - nguoi: "[[Lê Thị Ba]]"\n    vai: Vợ\n    tu: "2015"\n    den: "2020"\n---\nGhi chú cũ.\n`)
let cpFile: string, famFile: string, perFile: string

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t133-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(SHOTS, { recursive: true })
  const pkg = await makeFakeChurch(hub, { people: 30, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  for (const n of ['Lê Văn Cha', 'Lê Văn Mới', 'Lê Thị Ba']) await writeFile(join(vault, 'Người', `${n}.md`), P(n))
  perFile = join(vault, 'Người', 'Lê Thị Mai.md'); await writeFile(perFile, P('Lê Thị Mai', 'Ghi chú chung của Mai.\n'))
  await writeFile(join(vault, 'Người', 'Hỏng Thử.md'), `---\nho_ten: "Hỏng Thử\n---\n`)
  cpFile = join(vault, 'Chi phái', 'Chi phái Tay.md'); await writeFile(cpFile, CP0)
  famFile = join(vault, 'Gia đình', 'Gia đình Lê Văn Cha.md'); await writeFile(famFile, FAM0)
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
async function openCp(win: Page, name = 'Chi phái Tay') {
  await rail(win, 'Chi phái')
  await win.locator('.chiphai-table tbody tr').getByRole('button', { name, exact: true }).click()
  await expect(win.locator('.chiphai-title')).toHaveText(name)
  return win.locator('.page[data-page="chiphai"]')
}
async function openFamily(win: Page, name = 'Gia đình Lê Văn Cha') {
  await rail(win, 'Gia đình')
  await win.getByRole('searchbox', { name: 'Tìm gia đình' }).fill(name)
  await win.locator('.families-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  return win.locator('.page[data-page="family"]')
}
const logText = async () => {
  let s = ''
  for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) s += await readFile(join(vault, '_log', f), 'utf8')
  return s
}
const read = (f: string) => readFile(f, 'utf8')
const head = (s: string) => s.slice(0, s.indexOf('---', 4) + 3) // the frontmatter block, bytes as they are
const say = (...a: unknown[]) => console.log('T133', ...a)
const wait = (win: Page, ms: number) => (ms ? win.waitForTimeout(ms) : Promise.resolve())

/** Presses Lưu until the form closes (at most 4 times); returns the alert seen after each press and the file after each press. */
async function saveUntilClosed(win: Page, form: Locator, file: string) {
  const alerts: string[] = [], files: string[] = []
  for (let i = 0; i < 4; i++) {
    await form.getByRole('button', { name: 'Lưu' }).click()
    await win.waitForTimeout(700)
    files.push(await read(file))
    if (!(await form.count())) { alerts.push('(closed)'); break }
    alerts.push(await form.getByRole('alert').first().textContent().catch(() => '(no alert)') ?? '')
  }
  return { alerts, files }
}

// ---------- 1. Chi phái, Sửa ghi chú: outside edit of the same field and of another field, at 3 s, 300 ms and 0 ms ----------
const WAITS = [3000, 300, 0]
const cpOutside: Record<string, (s: string) => string> = {
  'same field (a body line added)': s => s + 'Dòng thêm ngoài Ắ.\r\n',
  'other field (mau changed)': s => s.replace('mau: xanh   # ghi tay', 'mau: đỏ   # ghi tay')
}
for (const [kind, edit] of Object.entries(cpOutside)) for (const ms of WAITS) {
  test(`1 Chi phái Sửa ghi chú, outside edit of ${kind}, ${ms} ms before Lưu`, async () => {
    const win = await start(); const page = await openCp(win)
    await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
    const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
    await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng hai gõ.')
    const outside = edit(await read(cpFile)), log0 = await logText()
    await writeFile(cpFile, outside); await wait(win, ms)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toHaveText(CHANGED)
    expect(await read(cpFile), 'first Lưu wrote nothing').toBe(outside)
    await expect(form.getByLabel('Ghi chú chung')).toHaveValue('Gõ trong ứng dụng.\nDòng hai gõ.')
    expect((await logText()).replace(log0, '')).not.toContain('Sửa Chi phái')
    const r = await saveUntilClosed(win, form, cpFile)
    const end = await read(cpFile)
    say(`cp | ${kind} | ${ms} ms | extra presses to save: ${r.alerts.length} | alerts: ${JSON.stringify(r.alerts)}`)
    expect(head(end), 'frontmatter bytes (CRLF, unknown key, comment) are the outside copy').toBe(head(outside))
    expect(end.slice(head(end).length), 'the body is the typed text, two lines, CRLF').toBe('\r\nGõ trong ứng dụng.\r\nDòng hai gõ.')
    expect(end.replace(/\r\n/g, '')).not.toContain('\n') // still CRLF only
  })
}

// ---------- 2. Family, Sửa ----------
const famCases: { name: string; type: (f: Locator) => Promise<void>; edit: (s: string) => string; check: (end: string, outside: string) => void }[] = [
  { name: 'notes typed, outside adds a body line (same field)', type: f => f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng hai gõ.'), edit: s => s + 'Dòng thêm ngoài Ắ.\r\n',
    check: (end, out) => { expect(head(end)).toBe(head(out)); expect(end.slice(head(end).length)).toBe('\r\nGõ trong ứng dụng.\r\nDòng hai gõ.') } },
  { name: 'notes typed, outside changes dia_chi (other field)', type: f => f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.\nDòng hai gõ.'), edit: s => s.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài'),
    check: (end, out) => { expect(head(end)).toBe(head(out)); expect(end).toContain('dia_chi: 7 Đường Ngoài') } },
  { name: 'address typed, outside adds a body line (other field)', type: f => f.getByLabel('Địa chỉ').fill('9 Pasteur'), edit: s => s + 'Dòng thêm ngoài Ắ.\r\n',
    check: (end, out) => { expect(end).toBe(out.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 9 Pasteur')) } },
  { name: 'address typed, outside changes dia_chi (same field)', type: f => f.getByLabel('Địa chỉ').fill('9 Pasteur'), edit: s => s.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài'),
    check: (end, out) => { expect(end).toBe(out.replace('dia_chi: 7 Đường Ngoài', 'dia_chi: 9 Pasteur')) } },
  { name: 'nothing typed, outside changes dia_chi and the body (untouched boxes)', type: async () => {}, edit: s => s.replace('dia_chi: 3 Lý Thái Tổ', 'dia_chi: 7 Đường Ngoài') + 'Dòng thêm ngoài Ắ.\r\n',
    check: (end, out) => { expect(end, 'an untouched form writes nothing stale').toBe(out) } }
]
for (const c of famCases) for (const ms of WAITS) {
  test(`2 Family Sửa, ${c.name}, ${ms} ms before Lưu`, async () => {
    const win = await start(); const page = await openFamily(win)
    await page.getByRole('button', { name: 'Sửa', exact: true }).click()
    const form = page.getByRole('region', { name: 'Sửa gia đình' })
    const box = { note: await form.getByLabel('Ghi chú chung').inputValue(), addr: await form.getByLabel('Địa chỉ').inputValue() }
    await c.type(form)
    const typed = { note: await form.getByLabel('Ghi chú chung').inputValue(), addr: await form.getByLabel('Địa chỉ').inputValue() }
    const outside = c.edit(await read(famFile)), log0 = await logText()
    await writeFile(famFile, outside); await wait(win, ms)
    await form.getByRole('button', { name: 'Lưu' }).click()
    await expect(form.getByRole('alert')).toHaveText(CHANGED)
    expect(await read(famFile), 'first Lưu wrote nothing').toBe(outside)
    expect({ note: await form.getByLabel('Ghi chú chung').inputValue(), addr: await form.getByLabel('Địa chỉ').inputValue() }, 'typed text kept').toEqual(typed)
    expect((await logText()).replace(log0, '')).not.toContain('Sửa gia đình')
    const r = await saveUntilClosed(win, form, famFile)
    const end = await read(famFile)
    say(`fam | ${c.name} | ${ms} ms | boxes at open ${JSON.stringify(box)} | presses after the refusal: ${r.alerts.length} ${JSON.stringify(r.alerts)} | log has Sửa gia đình: ${(await logText()).replace(log0, '').includes('Sửa gia đình')}`)
    c.check(end, outside)
    expect(end.replace(/\r\n/g, '')).not.toContain('\n')
    expect(end).toContain('la: giữ   # ghi tay'); expect(end).toContain('den: "2020"')
  })
}

// ---------- 3. Form opened before the page has read an outside edit (stale at open) ----------
test('3 outside edit, then the form is opened at once (page not yet refreshed), Lưu 3 s later: Chi phái and family', async () => {
  const win = await start(); const page = await openCp(win)
  const outside = (await read(cpFile)) + 'Dòng thêm ngoài Ắ.\r\n'
  await writeFile(cpFile, outside)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  const atOpen = await form.getByLabel('Ghi chú chung').inputValue()
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(700)
  const after = await read(cpFile)
  say(`stale-at-open cp | box at open ${JSON.stringify(atOpen)} | alert: ${await form.getByRole('alert').textContent().catch(() => '(none)')} | outside line kept: ${after.includes('Dòng thêm ngoài Ắ.')}`)
  // Safe either way: the box showed the outside line (so the pastor saw it), or the save is refused.
  expect(atOpen.includes('Dòng thêm ngoài Ắ.') || after === outside).toBe(true)

  const fpage = await openFamily(win)
  const fout = (await read(famFile)) + 'Dòng thêm ngoài Ắ.\r\n'
  await writeFile(famFile, fout)
  await fpage.getByRole('button', { name: 'Sửa', exact: true }).click()
  const f = fpage.getByRole('region', { name: 'Sửa gia đình' })
  const fOpen = await f.getByLabel('Ghi chú chung').inputValue()
  await f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await win.waitForTimeout(3000)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await win.waitForTimeout(700)
  const fafter = await read(famFile)
  say(`stale-at-open fam | box at open ${JSON.stringify(fOpen)} | alert: ${await f.getByRole('alert').textContent().catch(() => '(none)')} | outside line kept: ${fafter.includes('Dòng thêm ngoài Ắ.')}`)
  expect(fOpen.includes('Dòng thêm ngoài Ắ.') || fafter === fout).toBe(true)
})

// ---------- 4. Outside save by replace (write a temp file, rename over), as sync tools do ----------
test('4 outside save by rename-over while the form is open: Chi phái and family keep the typed text and refuse', async () => {
  const win = await start(); const page = await openCp(win)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const outside = (await read(cpFile)) + 'Dòng thêm ngoài Ắ.\r\n'
  await writeFile(cpFile + '.sync', outside); await rename(cpFile + '.sync', cpFile)
  await win.waitForTimeout(2000)
  say(`replace cp | form still there: ${await form.count()} | typed kept: ${await form.getByLabel('Ghi chú chung').inputValue().catch(() => '(gone)')}`)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  expect(await read(cpFile)).toBe(outside)

  const fpage = await openFamily(win)
  await fpage.getByRole('button', { name: 'Sửa', exact: true }).click()
  const f = fpage.getByRole('region', { name: 'Sửa gia đình' })
  await f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const fout = (await read(famFile)) + 'Dòng thêm ngoài Ắ.\r\n'
  await writeFile(famFile + '.sync', fout); await rename(famFile + '.sync', famFile)
  await win.waitForTimeout(2000)
  const typed = await f.getByLabel('Ghi chú chung').inputValue().catch(() => '(gone)')
  say(`replace fam | form still there: ${await f.count()} | typed kept: ${typed}`)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText(CHANGED)
  expect(await read(famFile)).toBe(fout)
  expect(typed).toBe('Gõ trong ứng dụng.')
})

// ---------- 5. Note deleted outside while the form is open ----------
test('5 note deleted outside while the form is open: nothing is created again; what happens to the typed text', async () => {
  const win = await start(); const page = await openCp(win)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await rm(cpFile); await win.waitForTimeout(2000)
  const there = await form.count()
  say(`deleted cp | form still there: ${there} | typed: ${there ? await form.getByLabel('Ghi chú chung').inputValue() : '(gone)'}`)
  if (there) {
    await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(700)
    say(`deleted cp | after Lưu: form ${await form.count()}, alert: ${await page.getByRole('alert').first().textContent().catch(() => '(no alert)')}, page says: ${(await page.locator('.chiphai-nonote').textContent().catch(() => '')) ?? ''}`)
  }
  expect(await stat(cpFile).then(() => true, () => false), 'a deleted note is not made again').toBe(false)
  // The note comes back (sync puts it back, with other text): the open form must still refuse.
  const back = CP0 + 'Bản mới ngoài.\r\n'
  await writeFile(cpFile, back); await win.waitForTimeout(2000)
  if (await form.count()) {
    say(`deleted cp | note back | typed: ${await form.getByLabel('Ghi chú chung').inputValue()}`)
    await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(700)
    say(`deleted cp | note back | alert after Lưu: ${await form.getByRole('alert').textContent().catch(() => '(none)')}`)
  }
  expect(await read(cpFile), 'the note that came back is not written over at the first Lưu').toBe(back)

  const fpage = await openFamily(win)
  await fpage.getByRole('button', { name: 'Sửa', exact: true }).click()
  const f = fpage.getByRole('region', { name: 'Sửa gia đình' })
  await f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await rm(famFile); await win.waitForTimeout(2000)
  say(`deleted fam | form still there: ${await f.count()} | page text: ${(await fpage.textContent())?.slice(0, 120)}`)
  expect(await stat(famFile).then(() => true, () => false)).toBe(false)
  const fback = FAM0 + 'Bản mới ngoài.\r\n'
  await writeFile(famFile, fback); await win.waitForTimeout(2000)
  if (await f.count()) {
    say(`deleted fam | note back | notes box: ${JSON.stringify(await f.getByLabel('Ghi chú chung').inputValue())}`)
    await f.getByLabel('Địa chỉ').fill('9 Pasteur')
    await f.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(700)
    say(`deleted fam | note back | alert after Lưu: ${await f.getByRole('alert').textContent().catch(() => '(none)')}`)
  }
  expect(await read(famFile)).toBe(fback)
})

// ---------- 6. Note made broken outside while the form is open, then repaired ----------
test('6 note made broken outside while the form is open, then repaired with new text: no write, and the typed text', async () => {
  const win = await start(); const page = await openCp(win)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  const broken = CP0.replace('ten: Chi phái Tay', 'ten: "Chi phái Tay')
  await writeFile(cpFile, broken); await win.waitForTimeout(2000)
  say(`broken cp | form: ${await form.count()} | Lưu buttons: ${await page.getByRole('button', { name: 'Lưu' }).count()} | alert: ${await page.getByRole('alert').first().textContent().catch(() => '(none)')}`)
  expect(await page.getByRole('button', { name: 'Lưu' }).count(), 'a broken note has no Lưu').toBe(0)
  expect(await read(cpFile)).toBe(broken)
  const fixed = CP0 + 'Sửa lại ngoài.\r\n'
  await writeFile(cpFile, fixed); await win.waitForTimeout(2000)
  const typed = (await form.count()) ? await form.getByLabel('Ghi chú chung').inputValue() : '(form gone)'
  say(`broken cp | repaired | form: ${await form.count()} | typed: ${JSON.stringify(typed)}`)
  if (await form.count()) {
    await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(700)
    say(`broken cp | repaired | alert after Lưu: ${await form.getByRole('alert').textContent().catch(() => '(none)')}`)
  }
  expect(await read(cpFile), 'first Lưu after the repair wrote nothing').toBe(fixed)

  const fpage = await openFamily(win)
  await fpage.getByRole('button', { name: 'Sửa', exact: true }).click()
  const f = fpage.getByRole('region', { name: 'Sửa gia đình' })
  await f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await f.getByLabel('Địa chỉ').fill('9 Pasteur')
  const fbroken = FAM0.replace('ten: Gia đình Lê Văn Cha', 'ten: "Gia đình Lê Văn Cha')
  await writeFile(famFile, fbroken); await win.waitForTimeout(2000)
  say(`broken fam | form: ${await f.count()} | Lưu buttons: ${await fpage.getByRole('button', { name: 'Lưu' }).count()}`)
  expect(await fpage.getByRole('button', { name: 'Lưu' }).count()).toBe(0)
  const ffixed = FAM0 + 'Sửa lại ngoài.\r\n'
  await writeFile(famFile, ffixed); await win.waitForTimeout(2000)
  const boxes = (await f.count()) ? { note: await f.getByLabel('Ghi chú chung').inputValue(), addr: await f.getByLabel('Địa chỉ').inputValue() } : null
  say(`broken fam | repaired | form: ${await f.count()} | boxes now: ${JSON.stringify(boxes)} (typed was "Gõ trong ứng dụng." and "9 Pasteur")`)
  if (await f.count()) {
    await f.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(700)
    say(`broken fam | repaired | alert after Lưu: ${await f.getByRole('alert').textContent().catch(() => '(none)')}`)
  }
  expect(await read(famFile)).toBe(ffixed)
})

// ---------- 7. FINDING candidate: the first Lưu fails for another reason (file held by another program) ----------
function lock(file: string): Promise<ChildProcess> {
  return new Promise((ok, bad) => {
    const ps = spawn('powershell', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:T133_LOCK,'Open','ReadWrite','None'); Write-Output locked; Start-Sleep 120"], { env: { ...process.env, T133_LOCK: file } })
    ps.stdout.on('data', d => { if (String(d).includes('locked')) ok(ps) })
    ps.on('error', bad); ps.on('exit', c => bad(new Error('lock process ended: ' + c)))
  })
}
const unlock = (ps: ChildProcess) => new Promise<void>(ok => { ps.removeAllListeners('exit'); ps.on('exit', () => ok()); ps.kill() })
for (const which of ['Chi phái', 'family'] as const) {
  test(`7 FINDING ${which}: outside edit, then the first Lưu fails because another program holds the file, then Lưu again must still warn`, async () => {
    const win = await start()
    const file = which === 'family' ? famFile : cpFile
    let form: Locator, shown: Locator
    if (which === 'family') {
      const page = await openFamily(win); await page.getByRole('button', { name: 'Sửa', exact: true }).click()
      form = page.getByRole('region', { name: 'Sửa gia đình' }); shown = page.locator('.family-body')
    } else {
      const page = await openCp(win); await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
      form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' }); shown = page.locator('.chiphai-body')
    }
    await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
    const outside = (await read(file)) + 'Dòng thêm ngoài Ắ.\r\n'
    await writeFile(file, outside)
    await expect(shown).toContainText('Dòng thêm ngoài Ắ.') // the page has read the outside edit
    await win.waitForTimeout(1000)
    const ps = await lock(file)
    let a1 = '', a2 = ''
    try {
      await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1200)
      a1 = (await form.count()) ? await form.getByRole('alert').first().textContent().catch(() => '(no alert)') ?? '' : '(form gone)'
    } finally { await unlock(ps) }
    await win.waitForTimeout(1500)
    say(`lock ${which} | alert after the first Lưu (file held): ${a1} | form: ${await form.count()}`)
    if (await form.count()) {
      await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1200)
      a2 = (await form.count()) ? await form.getByRole('alert').first().textContent().catch(() => '(no alert)') ?? '' : '(form closed, saved)'
    }
    const end = await read(file)
    say(`lock ${which} | after the second Lưu: ${a2} | outside line still in the file: ${end.includes('Dòng thêm ngoài Ắ.')} | the outside-edit warning was ever shown: ${a1 === CHANGED || a2 === CHANGED}`)
    // Safe: the outside line is still there, or the pastor was told about the outside edit before it was replaced.
    expect(end.includes('Dòng thêm ngoài Ắ.') || a1 === CHANGED || a2 === CHANGED, 'the outside line was replaced and the outside-edit warning never showed').toBe(true)
  })
}

// ---------- 8. FINDING (Orchestrator extra 3): the person page form ----------
for (const ms of [3000, 0]) {
  test(`8 FINDING person page Sửa: notes typed, the same notes edited outside ${ms} ms before Lưu`, async () => {
    const win = await start()
    await rail(win, 'Người')
    await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
    await win.getByRole('searchbox', { name: 'Tìm người' }).fill('le thi mai')
    await win.locator('.people-table').getByRole('button', { name: 'Lê Thị Mai', exact: true }).click()
    await expect(win.getByRole('heading', { name: 'Lê Thị Mai', exact: true })).toBeVisible()
    await win.getByRole('button', { name: 'Sửa', exact: true }).click()
    const form = win.getByRole('region', { name: 'Sửa thông tin' })
    await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
    const outside = (await read(perFile)) + 'Dòng thêm ngoài Ắ.\n'
    await writeFile(perFile, outside); await wait(win, ms)
    await form.getByRole('button', { name: 'Lưu' }).click(); await win.waitForTimeout(1000)
    const end = await read(perFile)
    const alert = (await form.count()) ? await win.getByRole('alert').first().textContent({ timeout: 2000 }).catch(() => '(no alert)') : '(form closed, saved)'
    say(`person | ${ms} ms | after ONE Lưu: ${alert} | outside line still in the file: ${end.includes('Dòng thêm ngoài Ắ.')} | file now: ${JSON.stringify(end.slice(end.lastIndexOf('---') + 4))}`)
    expect(end, 'one Lưu, no warning: the outside line must still be in the file').toContain('Dòng thêm ngoài Ắ.')
  })
}

// ---------- 9. Pickers and the blank Thêm Chi phái name (optional items a, b) ----------
test('9 a broken-note person is in none of the three pickers; a typed broken name is refused; blank Thêm Chi phái says Hãy gõ tên.', async () => {
  const win = await start()
  await rail(win, 'Chi phái')
  await win.getByRole('button', { name: 'Thêm Chi phái' }).click()
  const add = win.getByRole('form', { name: 'Thêm Chi phái' })
  for (const v of ['', '   ', '\t']) {
    await add.getByLabel('Tên Chi phái').fill(v)
    await add.getByRole('button', { name: 'Lưu' }).click()
    await expect(add.getByRole('alert')).toHaveText('Hãy gõ tên.')
  }
  await add.getByRole('button', { name: 'Huỷ' }).click()
  const before = (await readdir(join(vault, 'Chi phái'))).sort()
  const page = await openCp(win)
  await page.getByRole('button', { name: 'Đổi Trưởng Chi phái' }).click()
  await expect(page.locator('#chiphai-people option[value="Lê Văn Mới"]')).toHaveCount(1)
  await expect(page.locator('#chiphai-people option[value="Hỏng Thử"]')).toHaveCount(0)
  await page.getByLabel('Trưởng mới').fill('Hỏng Thử')
  await page.getByRole('form', { name: 'Đổi Trưởng Chi phái' }).getByRole('button', { name: 'Lưu' }).click()
  say(`picker Trưởng mới | typed broken name: ${await page.getByRole('alert').first().textContent()}`)
  expect(await read(cpFile)).toBe(CP0)
  await page.getByRole('button', { name: 'Huỷ' }).click()

  const fpage = await openFamily(win)
  await fpage.getByRole('button', { name: 'Thêm thành viên' }).click()
  await expect(fpage.locator('#family-people option[value="Lê Văn Mới"]')).toHaveCount(1)
  await expect(fpage.locator('#family-people option[value="Hỏng Thử"]')).toHaveCount(0)
  const addForm = fpage.getByRole('form', { name: 'Thêm thành viên' })
  await addForm.getByLabel('Người').fill('Hỏng Thử')
  await addForm.getByRole('button', { name: 'Lưu' }).click()
  say(`picker Thêm thành viên | typed broken name: ${await addForm.getByRole('alert').first().textContent()}`)
  expect(await read(famFile)).toBe(FAM0)

  await rail(win, 'Gia đình')
  await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  const nf = win.getByRole('region', { name: 'Lập gia đình mới' })
  await expect(nf.locator('#family-form-people option[value="Lê Văn Mới"]')).toHaveCount(1)
  await expect(nf.locator('#family-form-people option[value="Hỏng Thử"]')).toHaveCount(0)
  await nf.getByLabel('Tên gia đình').fill('Gia đình Thử Hỏng')
  await nf.getByLabel('Chi phái').selectOption('Chi phái Tay')
  await nf.getByLabel('Thành viên đầu tiên').fill('Hỏng Thử')
  await win.waitForTimeout(500)
  if (await nf.getByRole('button', { name: 'Lưu' }).isEnabled()) await nf.getByRole('button', { name: 'Lưu' }).click()
  say(`picker first member | typed broken name: Lưu enabled ${await nf.getByRole('button', { name: 'Lưu' }).isEnabled()}, alert: ${await nf.getByRole('alert').first().textContent().catch(() => '(none)')}`)
  await win.waitForTimeout(500)
  expect(await stat(join(vault, 'Gia đình', 'Gia đình Thử Hỏng.md')).then(() => true, () => false)).toBe(false)
  expect((await readdir(join(vault, 'Chi phái'))).sort()).toEqual(before)
})

// ---------- 10. Orchestrator extra 1: is the outside text in view while the form is open, after the refusal? ----------
test('10 after the refusal: where the outside text is on the screen (a Chi phái with 12 families, a family with 8 members)', async () => {
  const fam = (i: number) => crlf(`---\nten: Gia đình Thử ${i}\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái Tay]]"\n    tu: "2018"\nthanh_vien:\n  - nguoi: "[[Lê Văn Mới]]"\n    vai: Chủ hộ\n    tu: "2018"\n---\n`)
  for (let i = 1; i <= 12; i++) await writeFile(join(vault, 'Gia đình', `Gia đình Thử ${i}.md`), fam(i))
  const people = (await readdir(join(vault, 'Người'))).filter(f => f.endsWith('.md') && !f.startsWith('Hỏng') && !f.startsWith('Lê ')).slice(0, 7).map(f => f.slice(0, -3))
  await writeFile(famFile, FAM0.replace('  - nguoi: "[[Lê Thị Ba]]"', people.map(p => `  - nguoi: "[[${p}]]"\r\n    vai: Con\r\n    tu: "2016"\r\n`).join('') + '  - nguoi: "[[Lê Thị Ba]]"'))
  const win = await start()
  const where = (sel: string) => win.evaluate(s => {
    const el = document.querySelector(s), r = el?.getBoundingClientRect()
    return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), windowHeight: window.innerHeight, inView: r.top < window.innerHeight && r.bottom > 0 } : null
  }, sel)
  const size = await win.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }))

  const page = await openCp(win)
  await page.getByRole('button', { name: 'Sửa ghi chú' }).click()
  const form = page.getByRole('form', { name: 'Sửa ghi chú Chi phái' })
  await form.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(cpFile, (await read(cpFile)) + 'Dòng thêm ngoài Ắ.\r\n'); await win.waitForTimeout(3000)
  await form.getByRole('button', { name: 'Lưu' }).click()
  await expect(form.getByRole('alert')).toHaveText(CHANGED)
  say(`view cp | window ${JSON.stringify(size)} | outside text (.chiphai-body): ${JSON.stringify(await where('.chiphai-body'))} | the box: ${JSON.stringify(await where('.chiphai-form textarea'))}`)
  await win.screenshot({ path: join(SHOTS, '10-chiphai-after-refusal.png') })

  const fpage = await openFamily(win)
  await fpage.getByRole('button', { name: 'Sửa', exact: true }).click()
  const f = fpage.getByRole('region', { name: 'Sửa gia đình' })
  await f.getByLabel('Ghi chú chung').fill('Gõ trong ứng dụng.')
  await writeFile(famFile, (await read(famFile)) + 'Dòng thêm ngoài Ắ.\r\n'); await win.waitForTimeout(3000)
  await f.getByRole('button', { name: 'Lưu' }).click()
  await expect(f.getByRole('alert')).toHaveText(CHANGED)
  say(`view fam | outside text (.family-body): ${JSON.stringify(await where('.family-body'))} | the box: ${JSON.stringify(await where('.family-form textarea'))}`)
  await win.screenshot({ path: join(SHOTS, '10-family-after-refusal.png') })
})
