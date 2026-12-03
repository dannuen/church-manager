// T-154 review probe: hand-edited duplicates (same person twice in a position; same term name in a sub-folder).
import { test, expect, _electron, type ElectronApplication } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = resolve(__dirname, '../../out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null
const pad = (n: number) => String(n).padStart(2, '0')
const now = new Date()
const addMonths = (k: number) => { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t154-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 0, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })


const term = (members: string) => `---
tu: "${addMonths(-5)}"
den: "${addMonths(10)}"
thanh_vien:
${members}---
`
const one = (p: string, v: string) => `  - nguoi: "[[${p}]]"
    vi_tri: ${v}
`
async function launch() {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const errs: string[] = []
  win.on('pageerror', e => errs.push(String(e))); win.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await expect(win.locator('.grid')).toBeVisible()
  return { win, errs }
}

test('A: the same person written twice as Thư ký: the dashboard tile still shows the term', async () => {
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ đôi.md'), term(one('An Một', 'Thư ký') + one('An Một', 'Thư ký') + one('Ba Hai', 'Thủ quỹ')))
  const { win, errs } = await launch()
  await win.waitForTimeout(1500)
  console.log('A TILE:', (await win.locator('.bcs-tile').innerText()).split(String.fromCharCode(10)).join(' | '), 'ERRORS:', JSON.stringify(errs))
  await expect(win.locator('.bcs-tile')).toContainText('Nhiệm kỳ đôi')
  await expect(win.locator('.bcs-tile')).toContainText('Ba Hai')
  expect(errs).toEqual([])
})

test('B: a copy of a term in a sub-folder (same file name): Các đời Chấp sự still opens', async () => {
  const raw = term(one('An Một', 'Thư ký') + one('Ba Hai', 'Thủ quỹ'))
  await writeFile(join(vault, 'Ban Chấp sự', 'Nhiệm kỳ đôi.md'), raw)
  await mkdir(join(vault, 'Ban Chấp sự', 'cũ'))
  await writeFile(join(vault, 'Ban Chấp sự', 'cũ', 'Nhiệm kỳ đôi.md'), raw)
  const { win, errs } = await launch()
  await win.getByRole('navigation', { name: 'Các mục' }).getByText('Ban Chấp sự').click()
  await win.getByRole('button', { name: 'Các đời Chấp sự' }).click()
  await win.waitForTimeout(1500)
  console.log('B ROWS:', await win.locator('.bcs-history tbody tr').count(), 'ERRORS:', JSON.stringify(errs))
  await expect(win.locator('.bcs-history tbody tr')).toHaveCount(2)
  expect(errs).toEqual([])
})
