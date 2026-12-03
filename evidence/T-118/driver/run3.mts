import { setup, launch, openFamilies, shot, rec, R, EV, readdir, readFile, writeFile, join } from './common.mts'
const { vault, userData } = await setup()
const { app, win, log } = await launch(userData, { width: 1280, height: 900 })
await win.waitForTimeout(1500)
await openFamilies(win)
const fdir = join(vault, 'Gia đình')
const files = async () => (await readdir(fdir)).filter(f => f.endsWith('.md'))
const BS = String.fromCharCode(92)
const form = win.getByRole('region', { name: 'Lập gia đình mới' })
const save = form.getByRole('button', { name: 'Lưu' })
const people = (await readdir(join(vault, 'Người'))).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3))
const P1 = people[0], P2 = people[1]
const count = () => win.locator('.families-count').innerText()
async function open(chi = 'Chi phái 2', member = P1) {
  if (!(await form.count())) await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
  await form.getByLabel('Chi phái').selectOption(chi)
  await form.getByLabel('Thành viên đầu tiên').fill(member)
}
async function attempt(n: string, tag: string, member = P1, chi = 'Chi phái 2') {
  await open(chi, member)
  await form.getByLabel('Tên gia đình').fill(n)
  const dis = await save.isDisabled()
  const f0 = await files()
  if (!dis) { await save.click(); await win.waitForTimeout(600) }
  const alert = await form.getByRole('alert').first().innerText({ timeout: 300 }).catch(() => '')
  const f1 = await files()
  rec(`[${tag}] name=${JSON.stringify(n.slice(0,45))} dis=${dis} alert="${alert.slice(0, 100)}" newfiles=${JSON.stringify(f1.filter(f => !f0.includes(f)))} formOpen=${await form.count()}`)
}
for (const [n, t] of [['Gia' + BS + 'đình', 'backslash'], ['Gia?đình', 'question'], ['Gia"đình', 'quote'], ['Gia^đình', 'caret'], ['Gia|đình', 'pipe'], ['Gia<đình>', 'angle'], ['NUL', 'NUL'], ['com1', 'com1'], ['.', 'single dot'], ['Gia đình ' + 'Ư'.repeat(112), '121 chars'], ['Gia đình ' + 'Ư'.repeat(111), '120 chars boundary']] as const) await attempt(n, t)
// cleanup state: close form
await win.keyboard.press('Escape'); await win.waitForTimeout(200)
rec('after Escape form open=' + await form.count() + ' ; files now: ' + (await files()).length)
// B/C NFD and case of existing name
const base = 'Gia đình Thử Một'
await attempt(base, 'create base')
rec('count after create: ' + await count())
const content = await readFile(join(fdir, base + '.md'), 'utf8'); rec('file content:\n' + content)
await attempt(base.normalize('NFD'), 'NFD same name')
await attempt(base.toUpperCase(), 'UPPER same name')
await attempt(base.toLowerCase(), 'lower same name')
await attempt(base + ' ', 'trailing space same name')
await attempt('Chi phái 3', 'same as Chi phái')
await attempt(P2, 'same as a person name')
// NFD typed new name that is new
await attempt('Gia đình Nguyễn Văn Ê'.normalize('NFD'), 'NFD new name')
rec('files with NFD vs NFC: ' + JSON.stringify((await files()).filter(f => f.includes('Nguy')).map(f => [f, f === f.normalize('NFC')])))
// Person added twice: P1 is first member of 2 families
await attempt('Gia đình Trùng Người', 'same member P1 in 2nd family', P1)
rec('count: ' + await count())
// first member not in list
await attempt('Gia đình Người Lạ', 'unknown first member', 'Không Có Ai Tên Vậy')
await win.keyboard.press('Escape'); await win.waitForTimeout(200)
// double click Lưu
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
await form.getByLabel('Tên gia đình').fill('Gia đình Bấm Đúp'); await form.getByLabel('Chi phái').selectOption('Chi phái 1'); await form.getByLabel('Thành viên đầu tiên').fill(P2)
const logBefore = (await readdir(join(vault, '_log')).catch(() => [])).length
await save.dblclick()
await win.waitForTimeout(900)
let lg = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [] as string[])) lg += await readFile(join(vault, '_log', f), 'utf8')
rec('dblclick: files named Bấm Đúp=' + (await files()).filter(f => f.includes('Bấm Đúp')).length + ', log lines for it=' + (lg.match(/Bấm Đúp/g) || []).length + ', formOpen=' + await form.count() + ', alert=' + await form.getByRole('alert').count())
await shot(win, '20-after-dblclick')
// Escape with typed text
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
await form.getByLabel('Tên gia đình').fill('Chữ đã gõ rất dài sẽ mất')
await win.keyboard.press('Escape'); await win.waitForTimeout(300)
rec('Escape with typed text: formOpen=' + await form.count() + ' dialog/prompt text=' + await win.getByText('Bỏ chữ').count())
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
rec('reopen: name value=' + JSON.stringify(await form.getByLabel('Tên gia đình').inputValue()))
await form.getByLabel('Tên gia đình').fill('Chữ khác'); await form.getByRole('button', { name: 'Huỷ' }).click(); await win.waitForTimeout(300)
rec('Huỷ with typed text: formOpen=' + await form.count() + ' prompt=' + await win.getByText('Bỏ chữ').count())
// Reload mid-flow
await win.getByRole('button', { name: 'Lập gia đình mới' }).click()
await form.getByLabel('Tên gia đình').fill('Giữa chừng')
await win.reload(); await win.waitForTimeout(1500)
rec('after reload: page=' + await win.locator('.page').first().getAttribute('data-page') + ' formOpen=' + await form.count() + ' count=' + await win.locator('.families-count').innerText().catch(() => 'n/a'))
await shot(win, '21-after-reload')
// Back / forward
const back = win.getByRole('button', { name: 'Quay lại' })
rec('Quay lại visible=' + await back.count())
rec('LOG: ' + JSON.stringify(log))
await app.close()
await writeFile(EV + '/run3-notes.txt', R.join('\n'))
