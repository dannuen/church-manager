// T-95 Reviewer probes in the real window for 82da517 (T-94). Fake data in a temp folder only (CONSTITUTION 13).
// Run (after `npm run build`): npx playwright test --config evidence/T-95/playwright.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve('out/main/index.js')
let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
const file = (name: string) => join(vault, 'Người', name)
const raw = (name: string) => readFile(file(name), 'utf8')
const logText = () => { const d = new Date(); return readFile(join(vault, '_log', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '') }

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t95-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  return app.firstWindow()
}
async function openPerson(win: Page, name: string, search: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}
const alertText = async (win: Page) => (await win.getByRole('alert').count()) ? (await win.getByRole('alert').first().innerText()).replace(/\s+/g, ' ') : '(no alert)'

// W1, W2: an ordinary hand-typed person file; the pastor changes only Tên gọi.
const HAND: [name: string, yaml: string][] = [
  ['W1 an empty slot typed as "ngay_sinh: " (colon, one space), as a template leaves it', 'ho_ten: Võ Thị Neo\nten_goi: Neo\nngay_sinh: \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
  ['W2 a tags list not indented under its key', 'ho_ten: Võ Thị Neo\nten_goi: Neo\ntags:\n- nguoi\n- tin-huu\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
  ['W2b one line that ends with two spaces', 'ho_ten: Võ Thị Neo\nten_goi: Neo\ndia_chi: 12 Lê Lợi  \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
]
for (const [name, yaml] of HAND) test(`${name}: changing Tên gọi is saved, and only that line changes`, async () => {
  const before = `---\n${yaml}---\nThân bài.\n`
  await writeFile(file('Võ Thị Neo.md'), before)
  const win = await launch()
  await openPerson(win, 'Võ Thị Neo', 'vo thi neo')
  await expect(win.locator('.alert')).toHaveCount(0) // the page shows no warning: the file is a good file
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByLabel('Tên gọi').fill('Bé Neo')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await win.waitForTimeout(1500)
  const said = await alertText(win), after = await raw('Võ Thị Neo.md')
  const kept = (await win.getByLabel('Tên gọi').count()) ? await win.getByLabel('Tên gọi').inputValue() : '(form closed)'
  console.log(`[${name}]\n  the page said: ${said}\n  typed text still in the box: ${kept}\n  file unchanged: ${after === before}\n  log has the person: ${(await logText()).includes('Võ Thị Neo')}`)
  expect.soft(said, 'an ordinary save must not be refused').toBe('(no alert)')
  expect.soft(after).toBe(before.replace('ten_goi: Neo', 'ten_goi: Bé Neo'))
})

// W3: a list rename is one batch. One person file among them is hand-typed (a line ends with spaces).
test('W3 Lists: rename Tín hữu while ONE person file has a line that ends with spaces: the rename works, or the page names the file', async () => {
  const before = '---\nho_ten: Võ Thị Neo\ndia_chi: 12 Lê Lợi  \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n'
  await writeFile(file('Võ Thị Neo.md'), before)
  const people = join(vault, 'Người'), snap = new Map<string, string>()
  for (const f of await readdir(people)) snap.set(f, await readFile(join(people, f), 'utf8'))
  const win = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  await win.getByRole('button', { name: 'Đổi tên Tín hữu', exact: true }).click()
  const box = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' })
  await box.fill('Tín hữu chính thức')
  await box.press('Enter')
  await win.waitForTimeout(3000)
  const said = await alertText(win)
  let changed = 0
  for (const [f, t] of snap) if (await readFile(join(people, f), 'utf8') !== t) changed++
  const typed = (await box.count()) ? await box.inputValue() : '(box closed)'
  console.log(`[W3]\n  the page said: ${said}\n  typed name still in the box: ${typed}\n  person files changed: ${changed} of ${snap.size}\n  list file changed: ${!(await readFile(join(vault, 'Danh sách', 'Trạng thái.md'), 'utf8')).includes('- Tín hữu\n')}\n  log: ${JSON.stringify(await logText())}`)
  if (said !== '(no alert)') {
    expect(changed, 'a refused batch writes nothing').toBe(0)
    expect(typed, 'the typed name is kept').toBe('Tín hữu chính thức')
    expect.soft(said, 'the page must say WHICH note stops the rename (there are hundreds)').toContain('Võ Thị Neo')
  }
})

// W4: delete a phone line and type a new one. The new phone must not get the deleted phone's comment.
test('W4 delete a phone line and type a new one: the deleted phone\'s comment does not land on the new phone', async () => {
  const before = '---\nho_ten: Võ Thị Neo\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: "0901 111 111" # của mẹ\n    ghi: mẹ\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
  await writeFile(file('Võ Thị Neo.md'), before)
  const win = await launch()
  await openPerson(win, 'Võ Thị Neo', 'vo thi neo')
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await expect(win.getByLabel('Điện thoại')).toHaveValue('Di động: 0901 111 111\nNhà: 0282 222 222')
  await win.getByLabel('Điện thoại').fill('Cô Tư: 0933 333 333\nNhà: 0282 222 222')
  await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  await win.waitForTimeout(1500)
  const after = await raw('Võ Thị Neo.md')
  console.log(`[W4] the page said: ${await alertText(win)}\nfile after:\n${after}`)
  expect.soft(after, 'hidden key of the deleted phone is gone').not.toContain('ghi: mẹ')
  expect.soft(after, '"old number, do not call" must not sit on the new phone').not.toContain('Cô Tư # số cũ, đừng gọi')
  expect.soft(after, '"mother\'s" must not sit on the new number').not.toContain('"0933 333 333" # của mẹ')
})
