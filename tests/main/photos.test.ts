// Plan 9 decisions 8, 9 and 11: which files are photos, their date, the scan, its cache, previews. Fake files in a temp
// folder only (CONSTITUTION 13); exifr is the real package.
import { mkdtemp, mkdir, writeFile, rm, symlink, utimes, readFile, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import exifr from 'exifr'
import { scanMedia, PhotoLibrary, photoThumb, photoView, exifDate, type Photo, type PhotoEvent } from '../../src/main/photos'
import { withDateTaken } from '../e2e/exif'
import { expectFast } from '../timing'

// The real exifr, watched: a scan of unchanged files must not read any (decision 9).
vi.mock('exifr', async importOriginal => {
  const real = (await importOriginal<typeof import('exifr')>()).default
  return { default: { ...real, parse: vi.fn((...a: Parameters<typeof real.parse>) => real.parse(...a)) } }
})
const watched = () => { const s = vi.mocked(exifr.parse); s.mockClear(); return s }

const JPEG = () => readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
let root: string, media: string, hub: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-photos-'))
  media = join(root, 'Hội Thánh Giả', 'Ảnh & Video'); hub = join(root, 'Hub', 'cache', 'id')
  await mkdir(media, { recursive: true })
})
afterEach(async () => { vi.restoreAllMocks(); await rm(root, { recursive: true, force: true }) })

const put = async (rel: string, bytes: Buffer | string, mtime?: Date) => {
  const abs = join(media, ...rel.split('/'))
  await mkdir(join(abs, '..'), { recursive: true })
  await writeFile(abs, bytes)
  if (mtime) await utimes(abs, mtime, mtime)
}
const byRel = (list: Photo[]) => Object.fromEntries(list.map(p => [p.rel, p]))

test('the date taken from EXIF, as written; no EXIF: the modified day; broken files listed with their file date', async () => {
  const jpeg = await JPEG()
  await put('Giáng Sinh 2025/tối.jpg', withDateTaken(jpeg, '2025:12:24 19:30:00'))
  await put('không ngày.jpg', jpeg, new Date(2026, 2, 8, 10, 0, 0))
  await put('ảnh hỏng.jpg', Buffer.from('not a jpeg at all'), new Date(2026, 0, 2, 3, 4, 5))
  await put('ảnh hỏng.heic', Buffer.alloc(4096, 7), new Date(2026, 0, 3, 3, 4, 5))
  await put('sai tháng.jpg', withDateTaken(jpeg, '2025:13:01 00:00:00'), new Date(2026, 0, 4, 0, 0, 0))
  await put('phim.WEBM', 'x', new Date(2026, 0, 5, 6, 7, 8))
  const list = byRel(await scanMedia(media, new Map()))
  expect(list['Giáng Sinh 2025/tối.jpg']).toMatchObject({ name: 'tối.jpg', album: 'Giáng Sinh 2025', date: '2025-12-24T19:30:00', dated: 'exif', kind: 'image' })
  expect(list['không ngày.jpg']).toMatchObject({ album: '', date: '2026-03-08T10:00:00', dated: 'file' })
  expect(list['ảnh hỏng.jpg']).toMatchObject({ date: '2026-01-02T03:04:05', dated: 'file', kind: 'image' })
  expect(list['ảnh hỏng.heic']).toMatchObject({ date: '2026-01-03T03:04:05', dated: 'file', kind: 'heic' })
  expect(list['sai tháng.jpg']).toMatchObject({ date: '2026-01-04T00:00:00', dated: 'file' })
  expect(list['phim.WEBM']).toMatchObject({ date: '2026-01-05T06:07:08', dated: 'file', kind: 'video' })
})

test('exifDate refuses impossible dates', () => {
  const now = new Date(2026, 11, 13)
  expect(exifDate('2025:12:24 19:30:00', now)).toBe('2025-12-24T19:30:00')
  for (const bad of ['2025:02:30 10:00:00', '1899:12:31 10:00:00', '2028:01:01 00:00:00', '2025:12:24 24:00:00', '0000:00:00 00:00:00', '', null, 20251224])
    expect(exifDate(bad, now)).toBeNull()
  expect(exifDate('2027:06:01 00:00:00', now)).toBe('2027-06-01T00:00:00') // next year is still allowed
})

test('other files, hidden names, .tmp files and junctions are not listed', async () => {
  const jpeg = await JPEG()
  await put('a.jpg', jpeg)
  await put('ghi chú.txt', 'x'); await put('Thumbs.db', 'x'); await put('IMG_1.AAE', 'x')
  await put('.hidden.jpg', jpeg); await put('.ẩn/b.jpg', jpeg); await put('c.jpg.tmp', jpeg)
  const outside = join(root, 'ngoài'); await mkdir(outside); await writeFile(join(outside, 'd.jpg'), jpeg)
  await symlink(outside, join(media, 'nối'), 'junction')
  expect((await scanMedia(media, new Map())).map(p => p.rel)).toEqual(['a.jpg'])
})

test('a second scan of 2,000 unchanged files reads no file contents and takes under 300 ms; a changed file is read again', async () => {
  const jpeg = withDateTaken(await JPEG(), '2024:07:01 08:00:00')
  await mkdir(join(media, 'Trại hè 2024'))
  await Promise.all(Array.from({ length: 2000 }, (_, i) => writeFile(join(media, 'Trại hè 2024', `${String(i).padStart(4, '0')}.jpg`), jpeg)))
  const progress: number[] = []
  const first = await scanMedia(media, new Map(), { progress: n => progress.push(n) })
  expect(first).toHaveLength(2000)
  expect(progress).toEqual(Array.from({ length: 20 }, (_, i) => (i + 1) * 100))
  const spy = watched()
  const known = new Map(first.map(p => [p.rel, p]))
  const t = performance.now()
  const second = await scanMedia(media, known)
  expectFast(performance.now() - t, 300, 'second scan of 2,000 unchanged photos')
  expect(spy).not.toHaveBeenCalled()
  expect(second).toEqual(first)
  await put('Trại hè 2024/0007.jpg', withDateTaken(await JPEG(), '2024:07:02 09:00:00'))
  const third = byRel(await scanMedia(media, known))
  expect(spy).toHaveBeenCalledTimes(1)
  expect(third['Trại hè 2024/0007.jpg']!.date).toBe('2024-07-02T09:00:00')
}, 120_000) // writing 2,000 files is slow when the whole suite shares the PC

const events = () => {
  const seen: PhotoEvent[] = []
  let wake = () => {}
  const send = (e: PhotoEvent) => { seen.push(e); wake() }
  const next = (kind: PhotoEvent['kind']) => new Promise<PhotoEvent>(res => {
    const look = () => { const e = seen.find(x => x.kind === kind); if (e) { seen.splice(seen.indexOf(e), 1); res(e) } else wake = look }
    look()
  })
  return { send, next, seen }
}

test('the library: no cache gives null at once and scans; the list is cached in the Hub; a new session opens from the cache', async () => {
  const jpeg = await JPEG()
  await put('Giáng Sinh 2025/a.jpg', withDateTaken(jpeg, '2025:12:24 19:30:00'))
  await put('Giáng Sinh 2025/b.jpg', withDateTaken(jpeg, '2025:12:24 20:00:00'))
  const file = join(hub, 'photos.json')
  const ev = events()
  const lib = new PhotoLibrary(media, file, ev.send)
  expect(await lib.photos()).toEqual({ list: null, scanning: true, failed: false })
  const done = await ev.next('list')
  expect(done.kind === 'list' && done.list.map(p => p.rel)).toEqual(['Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025/b.jpg'])
  expect(await lib.photos()).toEqual({ list: (done as any).list, scanning: false, failed: false }) // later calls start nothing
  const saved = JSON.parse(await readFile(file, 'utf8'))
  expect(saved).toMatchObject({ v: 1, items: [['Giáng Sinh 2025/a.jpg', expect.any(Number), expect.any(Number), '2025-12-24T19:30:00', 'exif'], expect.any(Array)] })
  expect(await readdir(hub)).toEqual(['photos.json']) // no temp file left; nothing written in Ảnh & Video
  expect((await readdir(media, { recursive: true })).sort()).toEqual(['Giáng Sinh 2025', join('Giáng Sinh 2025', 'a.jpg'), join('Giáng Sinh 2025', 'b.jpg')])

  const spy = watched()
  const ev2 = events()
  const lib2 = new PhotoLibrary(media, file, ev2.send)
  const again = await lib2.photos()
  expect(again.list!.map(p => [p.rel, p.date])).toEqual([['Giáng Sinh 2025/a.jpg', '2025-12-24T19:30:00'], ['Giáng Sinh 2025/b.jpg', '2025-12-24T20:00:00']])
  expect(again.scanning).toBe(true)
  await ev2.next('list')
  expect(spy).not.toHaveBeenCalled() // the check scan found nothing changed
  lib.stop(); lib2.stop()
})

test('a cache for another media folder, another version or broken JSON is ignored', async () => {
  const file = join(hub, 'photos.json')
  await mkdir(hub, { recursive: true })
  for (const text of ['{', JSON.stringify({ v: 1, media: join(root, 'khác'), items: [['x.jpg', 1, 1, '2020-01-01T00:00:00', 'file']] }),
    JSON.stringify({ v: 2, media, items: [] })]) {
    await writeFile(file, text)
    const lib = new PhotoLibrary(media, file, () => {})
    expect((await lib.photos()).list).toBeNull()
    lib.stop()
  }
})

test('Quét lại while a scan runs starts nothing; a scan error keeps the old list; a stopped library sends nothing', async () => {
  await put('a.jpg', await JPEG())
  const ev = events()
  const lib = new PhotoLibrary(media, null, ev.send) // no Hub: memory only
  await lib.photos()
  await lib.rescan() // the first scan is still running
  await ev.next('list')
  await new Promise(r => setTimeout(r, 50))
  expect(ev.seen.filter(e => e.kind === 'list')).toHaveLength(0)
  const before = (await lib.photos()).list
  await rm(media, { recursive: true })
  await lib.rescan()
  expect(await ev.next('error')).toEqual({ kind: 'error', code: 'PHOTO_SCAN' })
  expect((await lib.photos()).list).toBe(before)
  // A page opened again after the failed scan still learns it failed (review T-371); a good scan clears it.
  expect((await lib.photos()).failed).toBe(true)
  await mkdir(media); await put('b.jpg', await JPEG())
  await lib.rescan()
  await ev.next('list')
  expect((await lib.photos()).failed).toBe(false)
  await rm(media, { recursive: true })

  await mkdir(media); await put('b.jpg', await JPEG())
  const quiet = events()
  const lib2 = new PhotoLibrary(media, null, quiet.send)
  await lib2.photos(); lib2.stop()
  await new Promise(r => setTimeout(r, 100))
  expect(quiet.seen).toEqual([])
})

test('photoView: the media address of an image or video; refused paths and other files are refused', async () => {
  await put('Giáng Sinh 2025/a b.jpg', await JPEG()); await put('ghi chú.txt', 'x'); await put('phim.webm', 'x')
  expect(await photoView(media, 'Giáng Sinh 2025/a b.jpg')).toBe('church-file://media/Gi%C3%A1ng%20Sinh%202025/a%20b.jpg')
  expect(await photoView(media, 'phim.webm')).toBe('church-file://media/phim.webm')
  for (const bad of ['../x.jpg', 'ghi chú.txt', '.hidden.jpg', 42]) await expect(photoView(media, bad)).rejects.toThrow('bad_path')
  await expect(photoView(media, 'không có.jpg')).rejects.toThrow('not_found')
})

test('photoThumb: made once into the Hub cache under a media name; no preview is remembered and not tried again', async () => {
  await put('a.jpg', await JPEG()); await put('hỏng.jpg', 'x')
  const thumbs = join(hub, 'thumbs')
  const make = vi.fn(async (abs: string) => (abs.endsWith('a.jpg') ? new Uint8Array([1, 2, 3]) : null))
  const url = await photoThumb(media, 'a.jpg', thumbs, make)
  expect(url).toMatch(/^church-file:\/\/cache\/[0-9a-f]{40}\.png$/)
  const [name] = await readdir(thumbs)
  expect(url).toBe(`church-file://cache/${name}`)
  expect(await photoThumb(media, 'a.jpg', thumbs, make)).toBe(url)
  expect(await photoThumb(media, 'hỏng.jpg', thumbs, make)).toBeNull()
  expect(await photoThumb(media, 'hỏng.jpg', thumbs, make)).toBeNull()
  expect(make).toHaveBeenCalledTimes(2) // once for each file
  expect(await photoThumb(media, 'a.jpg', null, make)).toBeNull() // no Hub: no preview
  await expect(photoThumb(media, '../a.jpg', thumbs, make)).rejects.toThrow('bad_path')
  expect((await stat(join(media, 'a.jpg'))).isFile()).toBe(true)
  expect(await readdir(media)).toEqual(['a.jpg', 'hỏng.jpg'])
})

// ---- Review T-367 optional items 2 to 4 ----

test.skipIf(process.platform !== 'win32')('a subfolder that cannot be read is skipped; the rest of the album is listed (icacls deny on a fake folder)', async () => {
  const jpeg = await JPEG(), who = process.env.USERNAME!
  await put('a.jpg', jpeg); await put('Album khoá/b.jpg', jpeg); await put('Album mở/c.jpg', jpeg)
  const locked = join(media, 'Album khoá')
  execFileSync('icacls', [locked, '/deny', `${who}:(RD)`])
  try {
    expect((await scanMedia(media, new Map())).map(p => p.rel)).toEqual(['Album mở/c.jpg', 'a.jpg'])
  } finally { execFileSync('icacls', [locked, '/remove:d', who]) }
})

test('a hand-changed photos.json (a date that is not one, a path part that is empty, . or ..) is thrown away', async () => {
  await put('Album/a.jpg', withDateTaken(await JPEG(), '2025:12:24 19:30:00'))
  const file = join(hub, 'photos.json'), ev = events()
  const lib = new PhotoLibrary(media, file, ev.send)
  await lib.photos(); await ev.next('list'); lib.stop()
  const good = JSON.parse(await readFile(file, 'utf8'))
  const opened = async (change: (it: unknown[]) => void) => {
    const c = structuredClone(good); change(c.items[0]); await writeFile(file, JSON.stringify(c))
    const l = new PhotoLibrary(media, file, () => {}); const { list } = await l.photos(); l.stop(); return list
  }
  expect(await opened(() => {})).toHaveLength(1) // unchanged: the cache is used
  for (const date of ['<b>không phải ngày</b>', '2025-12-24', '2025-12-24T19:30:00Z', ' 2025-12-24T19:30:00'])
    expect(await opened(it => { it[3] = date })).toBeNull()
  for (const rel of ['../../x.jpg', 'Album/./a.jpg', 'Album//a.jpg', '/a.jpg', 'Album/..'])
    expect(await opened(it => { it[0] = rel })).toBeNull()
})

test('photoView and photoThumb refuse a photo reached through a junction inside the media folder', async () => {
  const outside = join(root, 'ngoài'); await mkdir(outside); await writeFile(join(outside, 'd.jpg'), await JPEG())
  await symlink(outside, join(media, 'nối'), 'junction')
  const make = vi.fn(async () => new Uint8Array([1]))
  await expect(photoView(media, 'nối/d.jpg')).rejects.toThrow('bad_path')
  await expect(photoThumb(media, 'nối/d.jpg', join(hub, 'thumbs'), make)).rejects.toThrow('bad_path')
  expect(make).not.toHaveBeenCalled()
})

test('Quét lại while a scan runs starts no second scan: each new file is read once', async () => {
  const jpeg = await JPEG()
  await Promise.all(Array.from({ length: 50 }, (_, i) => put(`Album/${i}.jpg`, jpeg)))
  const spy = watched(), ev = events()
  const lib = new PhotoLibrary(media, null, ev.send)
  await lib.photos()
  await lib.rescan(); await lib.rescan() // the first scan is still running
  await ev.next('list')
  await new Promise(r => setTimeout(r, 200))
  expect(spy).toHaveBeenCalledTimes(50)
  expect(ev.seen.filter(e => e.kind === 'list')).toHaveLength(0)
  lib.stop()
})
