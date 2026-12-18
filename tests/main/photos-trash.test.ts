// Plan 9 decisions 15 and 17 (Task E): trashPhotos. One file at a time, a log line after each, a failure never stops the
// rest; the Recycle Bin guard (stubbed drive type: no network drive on the test PC); the write chain and the scan's gen
// counter; and the board notes of T-357: a rel that is ambiguous, or whose real file is not the one listed, is refused.
// Fake files in a temp folder only (CONSTITUTION 13); the "Recycle Bin" is a function that moves into the temp folder.
import { mkdtemp, mkdir, writeFile, rm, readdir, rename, readFile, appendFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { PhotoLibrary, recycleOk, type Photo, type PhotoEvent } from '../../src/main/photos'

let root: string, media: string, bin: string, cache: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-trash-'))
  media = join(root, 'Hội Thánh Giả', 'Ảnh & Video'); bin = join(root, 'bin'); cache = join(root, 'Hub', 'cache', 'id', 'photos.json')
  await mkdir(media, { recursive: true }); await mkdir(bin)
})
afterEach(async () => { await rm(root, { recursive: true, force: true }) })

const put = async (rel: string, bytes = 'x') => {
  const abs = join(media, ...rel.split('/'))
  await mkdir(join(abs, '..'), { recursive: true })
  await writeFile(abs, bytes)
}
const files = async () => (await readdir(media, { recursive: true })).map(f => f.split('\\').join('/').normalize('NFC')).sort()

// A library with its first scan done; `steps` records trash and log calls in order.
async function ready(o: { fail?: string; drive?: number | null } = {}) {
  const events: PhotoEvent[] = [], steps: string[] = []
  const lib = new PhotoLibrary(media, cache, e => events.push(e))
  await lib.photos()
  while (!events.some(e => e.kind === 'list')) await new Promise(r => setTimeout(r, 5))
  events.length = 0
  const d = {
    trash: async (abs: string) => {
      steps.push(`trash ${basename(abs).normalize('NFC')}`)
      if (o.fail && basename(abs).normalize('NFC') === o.fail) throw new Error('EBUSY')
      await rename(abs, join(bin, `${steps.length}-${basename(abs)}`))
    },
    log: async (lines: string[]) => { steps.push(...lines.map(l => `log ${l}`)) },
    driveType: async () => (o.drive === undefined ? 3 : o.drive)
  }
  return { lib, events, steps, d }
}
// A Mac disk (APFS) cannot hold two names that differ only in NFC/NFD, and its drive guard reads the path, not the drive type.
const win = process.platform === 'win32'
const lastList = (events: PhotoEvent[]) => (events.filter(e => e.kind === 'list').at(-1) as { list: Photo[] } | undefined)?.list.map(p => p.rel)

test('chosen photos go to the Recycle Bin one by one, a log line after each; the list and the cache follow', async () => {
  await put('Giáng Sinh 2025/a.jpg'); await put('Giáng Sinh 2025/b.mp4'); await put('lẻ.jpg')
  const { lib, events, steps, d } = await ready()
  const r = await lib.trash(['Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025/b.mp4'], d)
  expect(r).toEqual({ done: ['Giáng Sinh 2025/a.jpg', 'Giáng Sinh 2025/b.mp4'], failed: [] })
  expect(steps).toEqual(['trash a.jpg', 'log Xoá ảnh: Giáng Sinh 2025/a.jpg', 'trash b.mp4', 'log Xoá ảnh: Giáng Sinh 2025/b.mp4'])
  expect(await files()).toEqual(['Giáng Sinh 2025', 'lẻ.jpg'])
  expect(lastList(events)).toEqual(['lẻ.jpg'])
  expect((await lib.photos()).list!.map(p => p.rel)).toEqual(['lẻ.jpg'])
  expect(JSON.parse(await readFile(cache, 'utf8')).items.map((i: unknown[]) => i[0])).toEqual(['lẻ.jpg'])
  lib.stop()
})

test('a file the Recycle Bin refuses stays and is named; the rest still go', async () => {
  await put('a.jpg'); await put('b.jpg'); await put('c.jpg')
  const { lib, events, steps, d } = await ready({ fail: 'b.jpg' })
  const r = await lib.trash(['a.jpg', 'b.jpg', 'c.jpg'], d)
  expect(r).toEqual({ done: ['a.jpg', 'c.jpg'], failed: [{ rel: 'b.jpg', code: 'trash_failed' }] })
  expect(steps.filter(s => s.startsWith('log'))).toEqual(['log Xoá ảnh: a.jpg', 'log Xoá ảnh: c.jpg'])
  expect(await files()).toEqual(['b.jpg'])
  expect(lastList(events)).toEqual(['b.jpg'])
  lib.stop()
})

test('a missing file, a ../ path, a changed file and a file not in the list are refused, nothing else touched', async () => {
  await put('a.jpg'); await put('b.jpg'); await put('c.jpg')
  const { lib, steps, d } = await ready()
  await rm(join(media, 'a.jpg'))
  await appendFile(join(media, 'b.jpg'), 'more') // changed since the list was made: not the photo the pastor saw
  await put('mới.jpg') // on disk but not in the list the screen shows
  const r = await lib.trash(['a.jpg', '../ngoài.jpg', 'b.jpg', 'mới.jpg', 'c.jpg'], d)
  expect(r.done).toEqual(['c.jpg'])
  expect(r.failed).toEqual([{ rel: 'a.jpg', code: 'not_found' }, { rel: '../ngoài.jpg', code: 'bad_path' }, { rel: 'b.jpg', code: 'photo_changed' }, { rel: 'mới.jpg', code: 'photo_changed' }])
  expect(steps).toEqual(['trash c.jpg', 'log Xoá ảnh: c.jpg'])
  expect(await files()).toEqual(['b.jpg', 'mới.jpg'])
  lib.stop()
})

test.skipIf(!win)('two files that fold to one name, or a listed NFD name beside another file differing only by letter case: refused (T-370)', async () => {
  const nfc = 'Ảnh.jpg', nfd = nfc.normalize('NFD')
  await writeFile(join(media, nfc), 'one'); await writeFile(join(media, nfd), 'two') // both rels are 'Ảnh.jpg'
  await mkdir(join(media, 'B')); await writeFile(join(media, 'B', 'Ảnh lễ.jpg'.normalize('NFD')), 'nfd'); await writeFile(join(media, 'B', 'ảnh lễ.jpg'), 'nfc')
  const { lib, steps, d } = await ready()
  const r = await lib.trash(['Ảnh.jpg', 'B/Ảnh lễ.jpg'], d)
  expect(r).toEqual({ done: [], failed: [{ rel: 'Ảnh.jpg', code: 'photo_ambiguous' }, { rel: 'B/Ảnh lễ.jpg', code: 'photo_changed' }] })
  expect(steps).toEqual([])
  expect((await readdir(media, { recursive: true })).length).toBe(5)
  // The lower-case one is its own photo and goes as asked.
  expect(await lib.trash(['B/ảnh lễ.jpg'], d)).toEqual({ done: ['B/ảnh lễ.jpg'], failed: [] })
  expect((await readdir(join(media, 'B'))).map(n => n.normalize('NFC'))).toEqual(['Ảnh lễ.jpg'])
  lib.stop()
})

test('an NFD name alone is deleted by its listed (NFC) rel', async () => {
  await writeFile(join(media, 'Lễ Phục Sinh.jpg'.normalize('NFD')), 'x')
  const { lib, steps, d } = await ready()
  expect(await lib.trash(['Lễ Phục Sinh.jpg'], d)).toEqual({ done: ['Lễ Phục Sinh.jpg'], failed: [] })
  expect(steps).toEqual(['trash Lễ Phục Sinh.jpg', 'log Xoá ảnh: Lễ Phục Sinh.jpg'])
  expect(await files()).toEqual([])
  lib.stop()
})

test('no Recycle Bin (network or removable drive, or a \\\\ path): nothing is touched', async () => {
  await put('a.jpg')
  for (const drive of win ? [4, 2] : []) {
    const { lib, steps, d } = await ready({ drive })
    await expect(lib.trash(['a.jpg'], d)).rejects.toThrow('no_recycle')
    expect(steps).toEqual([])
    lib.stop()
  }
  expect(await files()).toEqual(['a.jpg'])
  // The guard itself (fail closed, T-380): a UNC path never asks the drive; only a local fixed disk (3) passes; an answer
  // that cannot be read is null (refused by the caller).
  const ask = vi.fn(async () => 3)
  expect(await recycleOk('\\\\server\\share\\Ảnh & Video', ask)).toBe(false)
  expect(ask).not.toHaveBeenCalled()
  expect(await recycleOk('F:\\Hội Thánh\\Ảnh & Video', async l => (l === 'F' ? 4 : 3))).toBe(false)
  expect(await recycleOk('F:\\x', async () => 5)).toBe(false) // a CD drive or any other type
  expect(await recycleOk('F:\\Hội Thánh\\Ảnh & Video', async () => null)).toBe(null)
  expect(await recycleOk('F:\\x', async () => { throw new Error('spawn powershell ENOENT') })).toBe(null)
  expect(await recycleOk('C:\\x', async () => 3)).toBe(true)
  // A Mac: the startup disk has a Trash; an external or network drive under /Volumes is refused; another system: unknown.
  expect(await recycleOk('/Users/an/Hội Thánh/Ảnh & Video', ask, 'darwin')).toBe(true)
  expect(await recycleOk('/Volumes/USB/Hội Thánh/Ảnh & Video', ask, 'darwin')).toBe(false)
  expect(await recycleOk('/home/an/Ảnh & Video', ask, 'linux')).toBe(null)
  expect(ask).not.toHaveBeenCalled()
})

test.skipIf(!win)('T-380: a drive type that cannot be read refuses the whole call and is asked again next time; then a local answer deletes', async () => {
  await put('a.jpg'); await put('b.jpg')
  let answer: number | null | 'throw' = null, asked = 0
  const { lib, steps, d } = await ready()
  d.driveType = async () => { asked++; if (answer === 'throw') throw new Error('spawn powershell ENOENT'); return answer }
  await expect(lib.trash(['a.jpg', 'b.jpg'], d)).rejects.toThrow('no_recycle')
  answer = 'throw'
  await expect(lib.trash(['a.jpg'], d)).rejects.toThrow('no_recycle')
  expect(steps).toEqual([]); expect(await files()).toEqual(['a.jpg', 'b.jpg'])
  answer = 3
  expect(await lib.trash(['a.jpg'], d)).toEqual({ done: ['a.jpg'], failed: [] })
  expect(asked).toBe(3) // neither unreadable answer was kept
  answer = 4 // a readable answer is kept for the session
  expect(await lib.trash(['b.jpg'], d)).toEqual({ done: ['b.jpg'], failed: [] })
  expect(asked).toBe(3)
  lib.stop()
})

test.skipIf(!win)('T-380: a twin rel beside other photos: the twin is photo_ambiguous and untouched, the rest go', async () => {
  const nfc = 'Ảnh.jpg'
  await writeFile(join(media, nfc), 'one'); await writeFile(join(media, nfc.normalize('NFD')), 'two'); await put('b.jpg')
  const { lib, steps, d } = await ready()
  // What AlbumPage sends after Chọn tất cả: each rel once.
  const rels = [...new Set((await lib.photos()).list!.map(p => p.rel))]
  expect(rels.sort()).toEqual(['b.jpg', 'Ảnh.jpg'])
  expect(await lib.trash(rels, d)).toEqual({ done: ['b.jpg'], failed: [{ rel: 'Ảnh.jpg', code: 'photo_ambiguous' }] })
  expect(steps).toEqual(['trash b.jpg', 'log Xoá ảnh: b.jpg'])
  expect((await readdir(media)).length).toBe(2)
  lib.stop()
})

test('bad input is refused before anything: not a list, a duplicate, not text, more than 20,000', async () => {
  await put('a.jpg')
  const { lib, steps, d } = await ready()
  for (const bad of ['a.jpg', ['a.jpg', 'a.jpg'], ['Ảnh.jpg', 'Ảnh.jpg'.normalize('NFD')], [1], Array.from({ length: 20001 }, (_, i) => `${i}.jpg`)])
    await expect(lib.trash(bad as unknown, d)).rejects.toThrow('bad_path')
  expect(steps).toEqual([])
  lib.stop()
})

test('decision 17: a scan running while a photo is deleted never brings it back', async () => {
  for (let i = 0; i < 400; i++) await put(`Trại hè/${String(i).padStart(3, '0')}.jpg`)
  const { lib, events, d } = await ready()
  void lib.rescan()
  expect((await lib.photos()).scanning).toBe(true)
  const r = await lib.trash(['Trại hè/000.jpg', 'Trại hè/399.jpg'], d)
  expect(r.done).toHaveLength(2)
  while ((await lib.photos()).scanning) await new Promise(res => setTimeout(res, 5))
  const final = lastList(events)!
  expect(final).toHaveLength(398)
  expect(final).not.toContain('Trại hè/000.jpg')
  expect(final).not.toContain('Trại hè/399.jpg')
  expect((await lib.photos()).list).toHaveLength(398)
  lib.stop()
})

// Review T-378 finding 3 (its probe, evidence/T-378/trash.probe.ts): a scan that ended while a delete finished sent its own
// older list once. 160 deletes, each started 0 to 7 ms into a rescan: no list sent after a delete may hold a deleted photo.
test('T-380: a delete racing a rescan, 160 rounds: no list event after the delete holds a deleted photo; the cache matches the disk', async () => {
  for (let i = 0; i < 300; i++) await put(`Trại hè/${String(i).padStart(3, '0')}.jpg`)
  const { lib, events, d } = await ready()
  const gone: string[] = []
  let stale = 0
  for (let round = 0; round < 160; round++) {
    const rel = `Trại hè/${String(round).padStart(3, '0')}.jpg`
    events.length = 0
    void lib.rescan()
    await new Promise(r => setTimeout(r, round % 8))
    let mark = 0 // how many events had gone out when the file left the disk
    const r = await lib.trash([rel], { ...d, trash: async abs => { await d.trash(abs); mark = events.length } })
    expect(r.done).toEqual([rel]); gone.push(rel)
    while ((await lib.photos()).scanning) await new Promise(res => setTimeout(res, 2))
    await new Promise(res => setTimeout(res, 5))
    const lists = events.slice(mark).filter(e => e.kind === 'list') as { list: Photo[] }[]
    if (lists.some(l => l.list.some(p => gone.includes(p.rel)))) stale++
    expect(lists.at(-1)!.list).toHaveLength(300 - gone.length)
  }
  expect(stale).toBe(0)
  await new Promise(res => setTimeout(res, 50))
  const cached = JSON.parse(await readFile(cache, 'utf8')).items.map((i: unknown[]) => i[0]).sort()
  expect(cached).toEqual((await files()).filter(f => f.endsWith('.jpg')))
  lib.stop()
}, 120_000)

test('two delete calls at once run one after the other through one chain', async () => {
  await put('a.jpg'); await put('b.jpg')
  const { lib, steps, d } = await ready()
  const [r1, r2] = await Promise.all([lib.trash(['a.jpg'], d), lib.trash(['a.jpg', 'b.jpg'], d)])
  expect(r1).toEqual({ done: ['a.jpg'], failed: [] })
  expect(r2).toEqual({ done: ['b.jpg'], failed: [{ rel: 'a.jpg', code: 'not_found' }] })
  expect(steps).toEqual(['trash a.jpg', 'log Xoá ảnh: a.jpg', 'trash b.jpg', 'log Xoá ảnh: b.jpg'])
  lib.stop()
})
