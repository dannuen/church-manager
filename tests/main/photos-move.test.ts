// Plan 9 decisions 16 and 17 (Task G): movePhotos. Only inside Ảnh & Video, never over a file (a same-name file is
// skipped), a hard link then the old name removed (the same file, so its modified time and date taken stay), one log line
// per moved file with the old and the new path; and the board note of T-359: a rel that is ambiguous, or whose real file
// is not the one listed, is refused. Fake files in a temp folder only (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, rm, readdir, readFile, appendFile, stat, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PhotoLibrary, type Photo, type PhotoEvent } from '../../src/main/photos'
import { withDateTaken } from '../e2e/exif'

let root: string, media: string, cache: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-move-'))
  media = join(root, 'Hội Thánh Giả', 'Ảnh & Video'); cache = join(root, 'Hub', 'cache', 'id', 'photos.json')
  await mkdir(media, { recursive: true })
})
afterEach(async () => { await rm(root, { recursive: true, force: true }) })

const put = async (rel: string, bytes: string | Buffer = 'x') => {
  const abs = join(media, ...rel.split('/'))
  await mkdir(join(abs, '..'), { recursive: true })
  await writeFile(abs, bytes)
}
const files = async () => (await readdir(media, { recursive: true })).map(f => f.split('\\').join('/').normalize('NFC')).sort()

async function ready() {
  const events: PhotoEvent[] = [], lines: string[] = []
  const lib = new PhotoLibrary(media, cache, e => events.push(e))
  await lib.photos()
  while (!events.some(e => e.kind === 'list')) await new Promise(r => setTimeout(r, 5))
  events.length = 0
  return { lib, events, lines, d: { log: async (l: string[]) => { lines.push(...l) } } }
}
const lastList = (events: PhotoEvent[]) => (events.filter(e => e.kind === 'list').at(-1) as { list: Photo[] } | undefined)?.list

test('into an existing album and into a new one: moved, one log line each, the list and the cache follow', async () => {
  await put('Giáng Sinh 2025/a.jpg'); await put('lẻ 1.jpg'); await put('Trại hè/b.mp4'); await put('lẻ 2.jpg')
  const { lib, events, lines, d } = await ready()
  expect(await lib.move(['lẻ 1.jpg', 'Trại hè/b.mp4'], 'Giáng Sinh 2025', d)).toEqual({
    moved: [{ from: 'lẻ 1.jpg', to: 'Giáng Sinh 2025/lẻ 1.jpg' }, { from: 'Trại hè/b.mp4', to: 'Giáng Sinh 2025/b.mp4' }], skipped: [], failed: [] })
  expect(await lib.move(['lẻ 2.jpg'], '  Lễ   Cảm Tạ ', d)).toEqual({ moved: [{ from: 'lẻ 2.jpg', to: 'Lễ Cảm Tạ/lẻ 2.jpg' }], skipped: [], failed: [] })
  expect(lines).toEqual(['Chuyển ảnh: lẻ 1.jpg → Giáng Sinh 2025/lẻ 1.jpg', 'Chuyển ảnh: Trại hè/b.mp4 → Giáng Sinh 2025/b.mp4', 'Chuyển ảnh: lẻ 2.jpg → Lễ Cảm Tạ/lẻ 2.jpg'])
  expect(await files()).toEqual(['Giáng Sinh 2025', 'Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025/b.mp4', 'Giáng Sinh 2025/lẻ 1.jpg', 'Lễ Cảm Tạ', 'Lễ Cảm Tạ/lẻ 2.jpg', 'Trại hè'])
  const list = lastList(events)!
  expect(list.map(p => [p.rel, p.album, p.name]).sort()).toEqual([
    ['Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025', 'a.jpg'], ['Giáng Sinh 2025/b.mp4', 'Giáng Sinh 2025', 'b.mp4'],
    ['Giáng Sinh 2025/lẻ 1.jpg', 'Giáng Sinh 2025', 'lẻ 1.jpg'], ['Lễ Cảm Tạ/lẻ 2.jpg', 'Lễ Cảm Tạ', 'lẻ 2.jpg']])
  expect(JSON.parse(await readFile(cache, 'utf8')).items.map((i: unknown[]) => i[0]).sort()).toEqual(list.map(p => p.rel).sort())
  lib.stop()
})

test('the moved photo keeps its modified time and its date taken, so it stays in its year', async () => {
  const jpeg = withDateTaken(await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg')), '2023:05:01 10:00:00')
  await put('cũ.jpg', jpeg)
  const before = await stat(join(media, 'cũ.jpg'))
  const { lib, events, d } = await ready()
  await lib.move(['cũ.jpg'], 'Kỷ niệm', d)
  const after = await stat(join(media, 'Kỷ niệm', 'cũ.jpg'))
  expect(after.mtimeMs).toBe(before.mtimeMs)
  expect(await readFile(join(media, 'Kỷ niệm', 'cũ.jpg'))).toEqual(jpeg)
  expect(lastList(events)![0]).toMatchObject({ rel: 'Kỷ niệm/cũ.jpg', date: '2023-05-01T10:00:00', dated: 'exif' })
  // A new scan (as after Quét lại) reads the same date from the file itself.
  void lib.rescan()
  while ((await lib.photos()).scanning) await new Promise(r => setTimeout(r, 5))
  expect((await lib.photos()).list![0]).toMatchObject({ rel: 'Kỷ niệm/cũ.jpg', date: '2023-05-01T10:00:00' })
  lib.stop()
})

test('a same-name file in the album (letter case ignored) is skipped; both files unchanged; the rest still move', async () => {
  await put('Album/A.JPG', 'in album'); await put('a.jpg', 'loose'); await put('c.jpg', 'c')
  const { lib, lines, d } = await ready()
  expect(await lib.move(['a.jpg', 'c.jpg'], 'Album', d)).toEqual({ moved: [{ from: 'c.jpg', to: 'Album/c.jpg' }], skipped: ['a.jpg'], failed: [] })
  expect(await readFile(join(media, 'Album', 'A.JPG'), 'utf8')).toBe('in album')
  expect(await readFile(join(media, 'a.jpg'), 'utf8')).toBe('loose')
  expect(lines).toEqual(['Chuyển ảnh: c.jpg → Album/c.jpg'])
  lib.stop()
})

test('two same-name files from two folders into one album: the first moves, the second is skipped', async () => {
  await put('X/ảnh.jpg', 'one'); await put('Y/ảnh.jpg', 'two')
  const { lib, d } = await ready()
  expect(await lib.move(['X/ảnh.jpg', 'Y/ảnh.jpg'], 'Gộp', d)).toEqual({ moved: [{ from: 'X/ảnh.jpg', to: 'Gộp/ảnh.jpg' }], skipped: ['Y/ảnh.jpg'], failed: [] })
  expect(await readFile(join(media, 'Gộp', 'ảnh.jpg'), 'utf8')).toBe('one')
  expect(await readFile(join(media, 'Y', 'ảnh.jpg'), 'utf8')).toBe('two')
  lib.stop()
})

test('an existing folder is found whatever the letter case and keeps its own name; a photo already in it is left alone', async () => {
  await put('Giáng Sinh 2025/a.jpg'); await put('b.jpg')
  const { lib, lines, d } = await ready()
  expect(await lib.move(['b.jpg', 'Giáng Sinh 2025/a.jpg'], 'giáng sinh 2025', d)).toEqual({ moved: [{ from: 'b.jpg', to: 'Giáng Sinh 2025/b.jpg' }], skipped: [], failed: [] })
  expect(lines).toEqual(['Chuyển ảnh: b.jpg → Giáng Sinh 2025/b.jpg'])
  expect(await files()).toEqual(['Giáng Sinh 2025', 'Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025/b.jpg'])
  lib.stop()
})

test('a bad album name creates nothing and moves nothing', async () => {
  await put('a.jpg')
  const { lib, lines, d } = await ready()
  for (const bad of ['a/b', 'CON', 'x.', '', '..', 'a:b', 7])
    await expect(lib.move(['a.jpg'], bad as string, d), String(bad)).rejects.toThrow('bad_album')
  expect(await files()).toEqual(['a.jpg']); expect(lines).toEqual([])
  lib.stop()
})

test.skipIf(process.platform !== 'win32')('a ../ rel, a missing file, a changed file, a file not in the list and a twin rel are refused, untouched', async () => {
  await put('a.jpg'); await put('b.jpg'); await put('c.jpg')
  const nfc = 'Ảnh.jpg'
  await writeFile(join(media, nfc), 'one'); await writeFile(join(media, nfc.normalize('NFD')), 'two') // both rels are 'Ảnh.jpg'
  const { lib, lines, d } = await ready()
  await rm(join(media, 'a.jpg'))
  await appendFile(join(media, 'b.jpg'), 'more')
  await put('mới.jpg')
  const r = await lib.move(['../ngoài.jpg', 'a.jpg', 'b.jpg', 'mới.jpg', 'Ảnh.jpg', 'c.jpg'], 'Album', d)
  expect(r.moved).toEqual([{ from: 'c.jpg', to: 'Album/c.jpg' }])
  expect(r.failed).toEqual([{ rel: '../ngoài.jpg', code: 'bad_path' }, { rel: 'a.jpg', code: 'not_found' }, { rel: 'b.jpg', code: 'photo_changed' },
    { rel: 'mới.jpg', code: 'photo_changed' }, { rel: 'Ảnh.jpg', code: 'photo_ambiguous' }])
  expect(lines).toEqual(['Chuyển ảnh: c.jpg → Album/c.jpg'])
  expect((await readdir(media)).length).toBe(5) // b.jpg, mới.jpg, two Ảnh.jpg, Album
  lib.stop()
})

test('bad input is refused before anything: not a list, a duplicate, not text, more than 20,000', async () => {
  await put('a.jpg')
  const { lib, d } = await ready()
  for (const bad of ['a.jpg', ['a.jpg', 'a.jpg'], [1], Array.from({ length: 20001 }, (_, i) => `${i}.jpg`)])
    await expect(lib.move(bad as unknown, 'Album', d)).rejects.toThrow('bad_path')
  expect(await files()).toEqual(['a.jpg'])
  lib.stop()
})

test('an album folder that is a junction to somewhere else: nothing is moved there', async () => {
  const outside = join(root, 'ngoài'); await mkdir(outside)
  await symlink(outside, join(media, 'Ra ngoài'), 'junction')
  await put('a.jpg')
  const { lib, d } = await ready()
  await expect(lib.move(['a.jpg'], 'Ra ngoài', d)).rejects.toThrow('bad_path')
  expect(await readdir(outside)).toEqual([])
  expect(await readFile(join(media, 'a.jpg'), 'utf8')).toBe('x')
  lib.stop()
})

test('the old name cannot be removed (held open): the new link is taken back, the file stays; a link the drive refuses fails too', async () => {
  await put('a.jpg'); await put('b.jpg'); await put('c.jpg')
  const { lib, lines, d } = await ready()
  const { link, unlink } = await import('node:fs/promises')
  const r = await lib.move(['a.jpg', 'b.jpg', 'c.jpg'], 'Album', {
    ...d,
    link: async (s: string, t: string) => { if (s.endsWith('b.jpg')) throw Object.assign(new Error('no links here'), { code: 'EPERM' }); await link(s, t) },
    unlink: async (p: string) => { if (p.endsWith(join(media, 'a.jpg'))) throw Object.assign(new Error('busy'), { code: 'EBUSY' }); await unlink(p) }
  })
  expect(r).toEqual({ moved: [{ from: 'c.jpg', to: 'Album/c.jpg' }], skipped: [], failed: [{ rel: 'a.jpg', code: 'move_failed' }, { rel: 'b.jpg', code: 'move_failed' }] })
  expect(await files()).toEqual(['Album', 'Album/c.jpg', 'a.jpg', 'b.jpg'])
  expect(lines).toEqual(['Chuyển ảnh: c.jpg → Album/c.jpg'])
  lib.stop()
})

test('decision 17: a scan running while photos move never shows them twice or in their old place', async () => {
  for (let i = 0; i < 400; i++) await put(`Trại hè/${String(i).padStart(3, '0')}.jpg`)
  const { lib, events, d } = await ready()
  void lib.rescan()
  const r = await lib.move(['Trại hè/000.jpg', 'Trại hè/399.jpg'], 'Chọn lọc', d)
  expect(r.moved).toHaveLength(2)
  while ((await lib.photos()).scanning) await new Promise(res => setTimeout(res, 5))
  const final = lastList(events)!.map(p => p.rel)
  expect(final).toHaveLength(400)
  expect(final).toContain('Chọn lọc/000.jpg')
  expect(final).not.toContain('Trại hè/000.jpg')
  expect(final).not.toContain('Trại hè/399.jpg')
  lib.stop()
})

test('a move and a delete at once run one after the other through one chain', async () => {
  await put('a.jpg'); await put('b.jpg')
  const { lib } = await ready()
  const steps: string[] = []
  const [m, t] = await Promise.all([
    lib.move(['a.jpg'], 'Album', { log: async l => { steps.push(...l) } }),
    lib.trash(['a.jpg', 'b.jpg'], { trash: async p => { steps.push(`trash ${p.split(/[\\/]/).at(-1)}`); await rm(p) }, log: async l => { steps.push(...l) }, driveType: async () => 3 })
  ])
  expect(m.moved).toHaveLength(1)
  expect(t).toEqual({ done: ['b.jpg'], failed: [{ rel: 'a.jpg', code: 'not_found' }] })
  expect(steps).toEqual(['Chuyển ảnh: a.jpg → Album/a.jpg', 'trash b.jpg', 'Xoá ảnh: b.jpg'])
  lib.stop()
})
