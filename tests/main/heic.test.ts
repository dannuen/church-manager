// Plan 9 decision 12: .heic decoded in worker threads into previews and viewer files in the Hub cache. The real worker
// (src/main/heic-worker.ts run by plain Node) and the real fixtures; fake media folder in a temp folder (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, rm, readdir, readFile, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { shrinkToBgra } from '../../src/main/heic-worker'
import { HeicPool, photoThumb, photoView } from '../../src/main/photos'
import { checkSize, MAX_PIXELS } from '../../src/main/heic-worker'

const WORKER = resolve('src/main/heic-worker.ts')
const FIX = (f: string) => join('tests', 'fixtures', 'heic', f)
const sha = async (f: string) => createHash('sha256').update(await readFile(f)).digest('hex')

let root: string, media: string, thumbs: string
const pools: HeicPool[] = []
const pool = (path = WORKER, size?: number) => { const p = new HeicPool(path, size); pools.push(p); return p }
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-heic-'))
  media = join(root, 'Ảnh & Video'); thumbs = join(root, 'Hub', 'cache', 'id', 'thumbs')
  await mkdir(media, { recursive: true })
})
afterEach(async () => { for (const p of pools.splice(0)) p.close(); await rm(root, { recursive: true, force: true }) })

test('shrinkToBgra: the mean of each block, in BGRA order; a small picture is not made larger', () => {
  // 2 × 1: red and blue, shrunk to 1 × 1 → purple, as B, G, R, A.
  const rgba = new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255])
  expect(shrinkToBgra(rgba, 2, 1, 1)).toEqual({ width: 1, height: 1, pixels: new Uint8Array([128, 0, 128, 255]) })
  const same = shrinkToBgra(rgba, 2, 1, 320)
  expect([same.width, same.height]).toEqual([2, 1])
  expect([...same.pixels]).toEqual([0, 0, 255, 255, 255, 0, 0, 255])
})

test('HeicPool: an iPhone .heic decodes in a worker to the longer side asked; a broken one fails and the pool goes on', async () => {
  const p = pool()
  const a = await p.decode(resolve(FIX('heic-iphone7.heic')), 320)
  expect(Math.max(a.width, a.height)).toBe(320)
  expect(a.pixels.length).toBe(a.width * a.height * 4)
  const broken = join(root, 'hỏng.heic')
  await writeFile(broken, (await readFile(FIX('heic-iphone7.heic'))).subarray(0, 4096))
  await expect(p.decode(broken, 320)).rejects.toThrow()
  const b = await p.decode(resolve(FIX('heic-iphone.heic')), 100)
  expect(Math.max(b.width, b.height)).toBe(100)
}, 60_000)

test('HeicPool: a worker that dies fails its job, and a new worker takes the next one', async () => {
  const dies = join(root, 'dies.mjs')
  // Dies on the first job it gets; answers the second (a stand-in for a crash inside libheif).
  await writeFile(dies, `import { parentPort } from 'node:worker_threads'
import { existsSync, writeFileSync } from 'node:fs'
const flag = ${JSON.stringify(join(root, 'died'))}
parentPort.on('message', m => { if (!existsSync(flag)) { writeFileSync(flag, ''); process.exit(1) } parentPort.postMessage({ id: m.id, width: 1, height: 1, pixels: new Uint8Array(4) }) })`)
  const p = pool(dies, 1)
  await expect(p.decode('x', 1)).rejects.toThrow('worker died')
  await expect(p.decode('x', 1)).resolves.toMatchObject({ width: 1, height: 1 })
})

test('.heic preview and viewer file: made once into the Hub cache as .jpg / .view.jpg; the .heic stays byte for byte; nothing new in Ảnh & Video', async () => {
  await copyFile(FIX('heic-iphone.heic'), join(media, 'iphone.heic'))
  const before = await sha(join(media, 'iphone.heic'))
  const make = vi.fn(async (_abs: string, kind: string) => (kind === 'heic' ? new Uint8Array([1, 2, 3]) : null))
  const thumb = await photoThumb(media, 'iphone.heic', thumbs, make)
  expect(thumb).toMatch(/^church-file:\/\/cache\/[0-9a-f]{40}\.jpg$/)
  expect(await photoThumb(media, 'iphone.heic', thumbs, make)).toBe(thumb)
  expect(make).toHaveBeenCalledTimes(1)

  const view = vi.fn(async () => new Uint8Array([4, 5]))
  const url = await photoView(media, 'iphone.heic', thumbs, view)
  expect(url).toMatch(/^church-file:\/\/cache\/[0-9a-f]{40}\.view\.jpg$/)
  expect(url.slice(0, -'.view.jpg'.length)).toBe(thumb!.slice(0, -'.jpg'.length)) // the same photo, two sizes
  expect(await photoView(media, 'iphone.heic', thumbs, view)).toBe(url)
  expect(view).toHaveBeenCalledTimes(1)
  expect((await readdir(thumbs)).sort()).toEqual([thumb!.split('/').at(-1), url.split('/').at(-1)].sort())

  expect(await readdir(media)).toEqual(['iphone.heic'])
  expect(await sha(join(media, 'iphone.heic'))).toBe(before)
})

test('a .heic that cannot be decoded: no preview (not tried again) and the viewer says photo_unreadable', async () => {
  await writeFile(join(media, 'hỏng.heic'), 'not a heic')
  const make = vi.fn(async () => null)
  expect(await photoThumb(media, 'hỏng.heic', thumbs, make)).toBeNull()
  expect(await photoThumb(media, 'hỏng.heic', thumbs, make)).toBeNull()
  expect(make).toHaveBeenCalledTimes(1)
  await expect(photoView(media, 'hỏng.heic', thumbs, async () => null)).rejects.toThrow('photo_unreadable')
  await expect(photoView(media, 'hỏng.heic', thumbs, async () => { throw new Error('boom') })).rejects.toThrow('photo_unreadable')
  await expect(photoView(media, 'hỏng.heic', null, async () => new Uint8Array([1]))).rejects.toThrow('photo_unreadable') // no Hub
  expect(await readdir(media)).toEqual(['hỏng.heic'])
})

test('a good .heic whose decode is cut off by close() (church opened again) is not remembered as broken (review T-390 finding 1)', async () => {
  await copyFile(FIX('heic-iphone7.heic'), join(media, 'a.heic'))
  let p = pool()
  // The shape of heicJpeg in src/main/index.ts: the pool's error goes through; the JPEG step is replaced by 3 bytes.
  const make = async (abs: string) => { await p.decode(abs, 320); return new Uint8Array([1, 2, 3]) }
  const first = photoThumb(media, 'a.heic', thumbs, make)
  await new Promise(r => setTimeout(r, 100))
  p.close() // what openChurch does while this decode runs
  expect(await first).toBeNull()
  p = pool() // heicPool ??= new HeicPool(...) on the next job
  expect(await photoThumb(media, 'a.heic', thumbs, make)).toMatch(/\.jpg$/)
}, 60_000)

test('HeicPool: a decode that never answers is given up after the time limit; the next photo still decodes (review T-390 finding 2)', async () => {
  const stuck = join(root, 'stuck.mjs')
  await writeFile(stuck, `import { parentPort } from 'node:worker_threads'
parentPort.on('message', m => { if (m.abs === 'bad') { for (;;) {} } parentPort.postMessage({ id: m.id, width: 1, height: 1, pixels: new Uint8Array(4) }) })`)
  const p = new HeicPool(stuck, 1, 1000); pools.push(p)
  const bad = p.decode('bad', 320), good = p.decode('good', 320)
  await expect(bad).rejects.toThrow('timeout')
  await expect(good).resolves.toMatchObject({ width: 1, height: 1 })
}, 20_000)

test('checkSize: a picture over MAX_PIXELS is refused before any memory is asked for (review T-390 finding 3)', () => {
  expect(MAX_PIXELS).toBe(100_000_000)
  expect(() => checkSize(8064, 6048)).not.toThrow() // a 48 MP iPhone photo
  expect(() => checkSize(10_000, 10_000)).not.toThrow() // exactly the limit
  expect(() => checkSize(10_000, 10_001)).toThrow('too large')
  expect(() => checkSize(32768, 32768)).toThrow('too large')
})
