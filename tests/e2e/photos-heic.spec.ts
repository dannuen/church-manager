// iPhone .heic photos (plan 9 Task F; GOAL checks 15, 11 and 10 with .heic; decision 12): the preview and the viewer show
// a .heic decoded in a worker; the .heic files stay byte for byte and nothing new appears in Ảnh & Video (the previews are
// JPEGs in the Hub cache); each sits in the year of its date taken; a broken .heic shows Không mở được; a .heic deletes
// like a .jpg (shell.trashItem replaced by a move into the test's temp folder, as photos-delete.spec.ts).
// Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); every app is closed with app.close()
// (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch, FAKE_HEIC, FAKE_HEIC_BROKEN } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, hub: string, userData: string, vault: string, media: string, bin: string, id: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData'); bin = join(root, 'bin')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData); await mkdir(bin)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault'); media = join(pkg, 'Ảnh & Video')
  id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true, maxRetries: 5 })
})

// Every file under a folder with its SHA-256.
async function prints(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const rel of await readdir(dir, { recursive: true })) {
    const buf = await readFile(join(dir, rel)).catch(() => null)
    out[rel] = buf ? createHash('sha256').update(buf).digest('hex') : ''
  }
  return out
}

async function open(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  await app.evaluate(({ shell }, bin) => {
    const fs = process.getBuiltinModule('node:fs') as typeof import('node:fs'), path = process.getBuiltinModule('node:path') as typeof import('node:path')
    shell.trashItem = (async (p: string) => { fs.renameSync(p, path.join(bin, `${Date.now()} ${path.basename(p)}`)) }) as any
  }, bin)
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ảnh & Video' }).click()
  return win
}
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth), { timeout: 20_000 }).toBeGreaterThan(0)
const today = () => { const d = new Date(); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` }
const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')

test('check 15: a .heic shows as a preview and in the viewer, in the year of its date taken; Ảnh & Video unchanged', async () => {
  const before = await prints(media)
  const win = await open()
  const years = win.getByRole('group', { name: 'Năm' })
  await years.getByRole('button', { name: '2019' }).click()
  // Both iPhone photos: one day album each, in 2019 (their EXIF dates), not in the year the files were copied.
  await expect(win.getByRole('button', { name: '20/10/2019, 1 ảnh' })).toBeVisible()
  const cover = win.getByRole('button', { name: '21/8/2019, 1 ảnh' })
  await loaded(cover.locator('img'))

  await cover.click()
  const grid = win.getByRole('list', { name: '21/8/2019' })
  const tile = grid.getByRole('button', { name: FAKE_HEIC[0] })
  await loaded(tile.locator('img'))
  await expect(tile).not.toContainText('Không mở được')
  await tile.click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.locator('.viewer-name')).toHaveText(FAKE_HEIC[0]!)
  const big = viewer.locator('img')
  await loaded(big)
  expect(await big.evaluate((i: HTMLImageElement) => Math.max(i.naturalWidth, i.naturalHeight))).toBe(2560) // the large view, not the preview
  await expect(viewer.getByText('Không mở được')).toHaveCount(0)
  await win.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  // Nothing in Ảnh & Video changed or was added; the .heic previews are JPEGs in the Hub cache.
  await app!.close(); app = null
  expect(await prints(media)).toEqual(before)
  const thumbs = await readdir(join(hub, 'cache', id, 'thumbs'))
  expect(thumbs.filter(n => /^[0-9a-f]{40}\.jpg$/.test(n)).length).toBeGreaterThanOrEqual(1)
  expect(thumbs.filter(n => /^[0-9a-f]{40}\.view\.jpg$/.test(n))).toHaveLength(1)
})

test('check 11: a broken .heic shows Không mở được in its box and in the viewer; the other photos show', async () => {
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: String(new Date().getFullYear()) }).click()
  await win.getByRole('button', { name: new RegExp(`^${today().replace(/\//g, '\\/')}, \\d+ ảnh$`) }).click()
  const day = win.getByRole('list', { name: today() })
  const broken = day.getByRole('button', { name: FAKE_HEIC_BROKEN })
  await expect(broken).toContainText('Không mở được', { timeout: 20_000 })
  await expect(broken).toHaveAccessibleName(`${FAKE_HEIC_BROKEN}, Không mở được`)
  await broken.click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await expect(viewer.locator('.viewer-name')).toHaveText(FAKE_HEIC_BROKEN)
  await expect(viewer.getByText('Không mở được')).toBeVisible({ timeout: 20_000 })
  await win.keyboard.press('Escape')
  // A good .heic in another album still shows.
  await win.getByRole('button', { name: 'Các album' }).click()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2019' }).click()
  await loaded(win.getByRole('button', { name: '20/10/2019, 1 ảnh' }).locator('img'))
})

test('check 15: a .heic deletes like a .jpg: the question names it, the Recycle Bin gets it, one log line', async () => {
  const win = await open()
  await win.getByRole('group', { name: 'Năm' }).getByRole('button', { name: '2019' }).click()
  await win.getByRole('button', { name: '20/10/2019, 1 ảnh' }).click()
  await win.getByRole('list', { name: '20/10/2019' }).getByRole('button', { name: FAKE_HEIC[1] }).click()
  const viewer = win.getByRole('dialog', { name: 'Xem ảnh' })
  await loaded(viewer.locator('img'))
  await viewer.getByRole('button', { name: 'Xoá', exact: true }).click()
  const ask = win.getByRole('alertdialog')
  await expect(ask).toContainText(`Tệp ${FAKE_HEIC[1]} sẽ được chuyển vào Thùng rác của Windows.`)
  await ask.getByRole('button', { name: 'Xoá' }).click()
  // The album's only photo: the viewer closes and the album list shows without it.
  await expect(viewer).toHaveCount(0)
  await expect(win.getByRole('group', { name: 'Năm' })).toBeVisible()
  await expect(win.getByRole('button', { name: /^20\/10\/2019,/ })).toHaveCount(0)
  expect((await readdir(media)).map(n => n.normalize('NFC'))).not.toContain(FAKE_HEIC[1])
  expect((await readdir(bin)).some(n => n.normalize('NFC').endsWith(` ${FAKE_HEIC[1]}`))).toBe(true)
  expect((await log()).match(/· Xoá ảnh: .*$/gm)).toEqual([`· Xoá ảnh: ${FAKE_HEIC[1]}`])
})
