// GOAL check 10 (plan 9 decision 9): 20,000 photos. The first scan reports progress and never blocks the main process;
// the second open reads only the cache and has the list in under 1 s. Fake files in a temp folder (CONSTITUTION 13).
// Task F adds 100 .heic copies here (decision 9); until then all 20,000 are tiny JPEGs with EXIF dates.
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PhotoLibrary, type PhotoEvent } from '../../src/main/photos'
import { withDateTaken } from '../e2e/exif'
import { expectFast } from '../timing'

const N = 20_000
let root: string
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-photos-speed-'))
  const jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
  const media = join(root, 'Ảnh & Video')
  for (let a = 0; a < 40; a++) {
    const dir = join(media, `Album ${a + 1}`)
    await mkdir(dir, { recursive: true })
    const day = `2025:${String(1 + (a % 12)).padStart(2, '0')}:${String(1 + (a % 28)).padStart(2, '0')}`
    await Promise.all(Array.from({ length: N / 40 }, (_, i) =>
      writeFile(join(dir, `ảnh ${i}.jpg`), withDateTaken(jpeg, `${day} ${String(i % 24).padStart(2, '0')}:00:00`))))
  }
}, 180_000)
afterAll(() => rm(root, { recursive: true, force: true, maxRetries: 5 }))

test('first scan: progress every 100 files and the main process stays free; second open from the cache under 1 s', async () => {
  const media = join(root, 'Ảnh & Video'), file = join(root, 'Hub', 'cache', 'id', 'photos.json')
  let progress = 0, worstLag = 0, done!: () => void
  const finished = new Promise<void>(r => { done = r })
  const send = (e: PhotoEvent) => {
    if (e.kind === 'progress') {
      progress++
      const t = performance.now() // a 1 ms timer set during the scan must fire soon: main was not blocked
      setTimeout(() => { worstLag = Math.max(worstLag, performance.now() - t) }, 1)
    } else if (e.kind === 'list') { expect(e.list).toHaveLength(N); done() }
    else throw new Error(`scan failed: ${e.code}`)
  }
  const first = new PhotoLibrary(media, file, send)
  expect((await first.photos()).list).toBeNull()
  await finished
  await new Promise(r => setTimeout(r, 20))
  expect(progress).toBeGreaterThanOrEqual(100)
  expectFast(worstLag, 200, 'longest wait of a 1 ms timer during the first scan of 20,000 photos')

  const second = new PhotoLibrary(media, file, () => {}) // a new session: only the cache file
  const t0 = performance.now()
  const { list } = await second.photos()
  expectFast(performance.now() - t0, 1000, 'second open of 20,000 photos from the cache')
  expect(list).toHaveLength(N)
  second.stop()
}, 180_000)
