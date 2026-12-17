// GOAL check 10 (plan 9 decision 9): 20,000 photos. The first scan reports progress and never blocks the main process;
// the second open reads only the cache and has the list in under 1 s. Fake files in a temp folder (CONSTITUTION 13).
// 19,900 tiny JPEGs with EXIF dates and 100 copies of the smaller iPhone .heic fixture (decision 9, Task F): the scan reads
// their dates with exifr and decodes none.
import { mkdtemp, mkdir, writeFile, rm, readFile, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { PhotoLibrary, type PhotoEvent } from '../../src/main/photos'
import { withDateTaken } from '../e2e/exif'
import { expectFast } from '../timing'

const N = 20_000, HEIC = 100
let root: string
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-photos-speed-'))
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  const media = join(root, 'Ảnh & Video')
  for (let a = 0; a < 40; a++) {
    const dir = join(media, `Album ${a + 1}`)
    await mkdir(dir, { recursive: true })
    const day = `2025:${String(1 + (a % 12)).padStart(2, '0')}:${String(1 + (a % 28)).padStart(2, '0')}`
    await Promise.all(Array.from({ length: a === 0 ? N / 40 - HEIC : N / 40 }, (_, i) =>
      writeFile(join(dir, `ảnh ${i}.jpg`), withDateTaken(jpeg, `${day} ${String(i % 24).padStart(2, '0')}:00:00`))))
  }
  const iphone = join(media, 'iPhone')
  await mkdir(iphone)
  for (let i = 0; i < HEIC; i++) await copyFile(join('tests', 'fixtures', 'heic', 'heic-iphone7.heic'), join(iphone, `IMG_${i}.heic`))
}, 180_000)
// 20,000 files take more than vitest's 10 s hook limit to delete on a busy disk (T-384: timed out in 3 of 5 runs and left
// the folder behind), so this hook gets the same 180 s as the one that made them.
afterAll(() => root ? rm(root, { recursive: true, force: true, maxRetries: 10 }) : undefined, 180_000)

test('first scan: progress every 100 files and the main process stays free; second open from the cache under 1 s', async () => {
  const media = join(root, 'Ảnh & Video'), file = join(root, 'Hub', 'cache', 'id', 'photos.json')
  let progress = 0, done!: () => void
  const finished = new Promise<void>(r => { done = r })
  const send = (e: PhotoEvent) => {
    if (e.kind === 'progress') progress++
    else if (e.kind === 'list') {
      expect(e.list).toHaveLength(N)
      const heic = e.list.filter(p => p.kind === 'heic')
      expect(heic).toHaveLength(HEIC)
      expect(heic.every(p => p.date === '2019-10-20T18:34:30' && p.dated === 'exif')).toBe(true)
      done()
    }
    else throw new Error(`scan failed: ${e.code}`)
  }
  // The event loop is watched for the whole scan, from photos() to the list event (review T-367). The pause itself is
  // proven in photos-pause.test.ts: on a real disk the I/O waits keep the loop free with or without it.
  const h = monitorEventLoopDelay({ resolution: 1 })
  h.enable()
  const first = new PhotoLibrary(media, file, send)
  expect((await first.photos()).list).toBeNull()
  await finished
  await new Promise(r => setTimeout(r, 20))
  h.disable()
  expect(progress).toBeGreaterThanOrEqual(100)
  expectFast(h.max / 1e6, 200, 'longest event loop delay during the first scan of 20,000 photos')

  const second = new PhotoLibrary(media, file, () => {}) // a new session: only the cache file
  const t0 = performance.now()
  const { list } = await second.photos()
  expectFast(performance.now() - t0, 1000, 'second open of 20,000 photos from the cache')
  expect(list).toHaveLength(N)
  second.stop()
}, 180_000)
