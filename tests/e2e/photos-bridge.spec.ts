// Plan 9 Task C (GOAL checks 9, 10 and 12, the parts without a page): the photo bridge in the built app. The scan finds the
// fake church's albums with their EXIF dates, the list and the previews go only to the Hub cache, and no file in Ảnh & Video
// is added, changed or removed (SHA-256 of every file before and after). The page itself comes in Task D.
// Run `npm run build` first. Fake church in a temp folder only (CONSTITUTION 13); the app is closed with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch, FAKE_PHOTO_NO_EXIF, FAKE_VIDEO } from '../../scripts/fake-church'
import type { Photo, PhotoEvent } from '../../src/shared/api'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, app: ElectronApplication | null = null
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

// Every file under a folder with its SHA-256.
async function prints(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const rel of await readdir(dir, { recursive: true })) {
    const buf = await readFile(join(dir, rel)).catch(() => null) // a folder
    if (buf) out[rel] = createHash('sha256').update(buf).digest('hex')
  }
  return out
}

test('photos: the albums from the scan, the list and previews only in the Hub cache, Ảnh & Video unchanged', async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  const media = join(pkg, 'Ảnh & Video')
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const before = await prints(media)

  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  const first = await win.evaluate(() => new Promise<{ start: { list: Photo[] | null; scanning: boolean; failed: boolean }; events: PhotoEvent[] }>(res => {
    const events: PhotoEvent[] = []
    const off = window.church.onPhotos(e => { events.push(e); if (e.kind !== 'progress') { off(); res({ start, events }) } })
    let start: { list: Photo[] | null; scanning: boolean; failed: boolean }
    void window.church.photos().then(s => { start = s })
  }))
  expect(first.start).toEqual({ list: null, scanning: true, failed: false }) // no cache yet
  const done = first.events.at(-1)!
  expect(done.kind).toBe('list')
  const list = (done as { list: Photo[] }).list
  const by = Object.fromEntries(list.map(p => [p.rel, p]))
  expect(list.filter(p => p.album === 'Giáng Sinh 2025').map(p => [p.date, p.dated])).toEqual([['2025-12-24T20:15:00', 'exif'], ['2025-12-24T19:30:00', 'exif']]) // by rel: Ca đoàn…, Lễ Giáng Sinh…
  expect(by[FAKE_PHOTO_NO_EXIF]).toMatchObject({ date: '2026-03-08T10:00:00', dated: 'file' })
  expect(by[FAKE_VIDEO]).toMatchObject({ kind: 'video' })

  // Later calls answer from memory; Quét lại runs a check scan; previews and the viewer address.
  const after = await win.evaluate(async rels => {
    const again = await window.church.photos()
    const relist = new Promise<PhotoEvent>(res => { const off = window.church.onPhotos(e => { if (e.kind !== 'progress') { off(); res(e) } }) })
    await window.church.rescanPhotos()
    const rescan = await relist
    const thumbs = await Promise.all(rels.map(r => window.church.photoThumb(r)))
    const view = await window.church.photoView(rels[0]!)
    const bad = await window.church.photoView('../x.jpg').then(() => 'ok', (e: Error) => e.message)
    return { scanning: again.scanning, n: again.list?.length, rescan: rescan.kind, thumbs, view, bad }
  }, ['Giáng Sinh 2025/Lễ Giáng Sinh tối 24.jpg', FAKE_VIDEO])
  expect(after).toMatchObject({ scanning: false, n: list.length, rescan: 'list' })
  expect(after.thumbs[0]).toMatch(/^church-file:\/\/cache\/[0-9a-f]{40}\.png$/)
  expect(after.view).toBe('church-file://media/Gi%C3%A1ng%20Sinh%202025/L%E1%BB%85%20Gi%C3%A1ng%20Sinh%20t%E1%BB%91i%2024.jpg')
  expect(after.bad).not.toBe('ok')

  // The list and the previews are in the Hub cache; Ảnh & Video is byte for byte the same.
  const cache = join(hub, 'cache', id)
  const saved = JSON.parse(await readFile(join(cache, 'photos.json'), 'utf8'))
  expect(saved.items).toHaveLength(list.length)
  expect((await readdir(join(cache, 'thumbs'))).some(n => /^[0-9a-f]{40}\.png$/.test(n))).toBe(true)
  expect(await prints(media)).toEqual(before)

  // A new session opens from the cache at once.
  await app.close(); app = null
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win2 = await app.firstWindow()
  await expect(win2.locator('.grid')).toBeVisible()
  const reopened = await win2.evaluate(async () => { const t = performance.now(); const s = await window.church.photos(); return { n: s.list?.length, ms: performance.now() - t } })
  expect(reopened.n).toBe(list.length)
  expect(reopened.ms).toBeLessThan(1000)
  await win2.waitForTimeout(500) // let its check scan end before the app closes
  expect(await prints(media)).toEqual(before)
})
