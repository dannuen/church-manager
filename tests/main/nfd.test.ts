// Review T-367 must-fix 1 (from evidence/T-367/nfd.probe.ts): a name stored on disk in NFD (a zip made on a Mac, some phones
// and cloud drives write Vietnamese names this way) is listed by the scan with an NFC rel; photoView, photoThumb and
// church-file://media/ must find the file too. Windows keeps NFC and NFD names apart. Fake files in a temp folder only.
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanMedia, photoThumb, photoView } from '../../src/main/photos'
import { resolveChurchFile, mediaPath } from '../../src/main/files'

let base: string, media: string, jpeg: Buffer
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'cm-nfd-')); media = join(base, 'Ảnh & Video')
  jpeg = await readFile(join('tests', 'fixtures', 'media', 'nha-tho-1995.jpg'))
})
afterEach(() => rm(base, { recursive: true, force: true }))

const put = async (parts: string[], bytes: Buffer | string) => {
  await mkdir(join(media, ...parts.slice(0, -1)), { recursive: true })
  await writeFile(join(media, ...parts), bytes)
}
const nfd = (s: string) => s.normalize('NFD'), nfc = (s: string) => s.normalize('NFC')
const open = async (rel: string) => {
  const url = await photoView(media, rel)
  return { url, file: await resolveChurchFile({ vault: base, media, cache: null }, url) }
}

test('a photo with an NFD name on disk can be opened after the scan lists it', async () => {
  await put([nfd('Trại hè'), nfd('Lễ Báp-têm.jpg')], jpeg)
  const [p] = await scanMedia(media, new Map())
  expect(p!.rel).toBe('Trại hè/Lễ Báp-têm.jpg'.normalize('NFC')) // listed
  expect(nfc((await open(p!.rel)).file!)).toBe(nfc(join(media, 'Trại hè', 'Lễ Báp-têm.jpg'))) // a Mac may hand back either form
  expect(await photoThumb(media, p!.rel, join(base, 'thumbs'), async () => new Uint8Array([1]))).toMatch(/^church-file:\/\/cache\//)
})

test('an NFD folder with an NFC file, and an NFC folder with an NFD file, open by their NFC rel', async () => {
  await put([nfd('Giáng Sinh'), 'tối.jpg'], jpeg)
  await put(['Phục Sinh', nfd('sáng sớm.jpg')], jpeg)
  const rels = (await scanMedia(media, new Map())).map(p => p.rel)
  expect(rels).toEqual(['Giáng Sinh/tối.jpg', 'Phục Sinh/sáng sớm.jpg'])
  expect(nfc(await mediaPath(media, 'Giáng Sinh/tối.jpg'))).toBe(nfc(join(media, 'Giáng Sinh', 'tối.jpg')))
  expect(nfc(await mediaPath(media, 'Phục Sinh/sáng sớm.jpg'))).toBe(nfc(join(media, 'Phục Sinh', 'sáng sớm.jpg')))
  for (const r of rels) expect((await open(r)).file).not.toBeNull()
})

// A Mac disk (APFS) cannot hold both forms of one name, so this case exists only on Windows.
test.skipIf(process.platform !== 'win32')('a name that exists in both NFC and NFD opens the exact (NFC) file; two other forms of one name are never guessed', async () => {
  await put(['Lễ.jpg'], 'nfc'); await put([nfd('Lễ.jpg')], 'nfd')
  expect(await readFile(await mediaPath(media, 'Lễ.jpg'), 'utf8')).toBe('nfc')
  expect(await readFile((await open('Lễ.jpg')).file!, 'utf8')).toBe('nfc')
  // No NFC file, but two different files that fold to it: NFD, and 'ệ' as 'ê' + combining dot below (half decomposed).
  const half = 'Tiệc.jpg'
  expect(half.normalize('NFC')).toBe('Tiệc.jpg'); expect(half).not.toBe(nfd('Tiệc.jpg'))
  await put([nfd('Tiệc.jpg')], 'a'); await put([half], 'b')
  await expect(mediaPath(media, 'Tiệc.jpg')).rejects.toThrow('not_found')
  expect(await resolveChurchFile({ vault: base, media, cache: null }, 'church-file://media/Ti%E1%BB%87c.jpg')).toBeNull()
})

test('the NFD lookup keeps every refusal: a missing name, a folder, a path out of the media folder', async () => {
  await put([nfd('Ảnh cũ'), 'a.jpg'], jpeg)
  await expect(mediaPath(media, 'Ảnh mới/a.jpg')).rejects.toThrow('not_found')
  await mkdir(join(media, nfd('Thư mục.jpg')))
  await expect(mediaPath(media, 'Thư mục.jpg')).rejects.toThrow('bad_path') // a folder is never a photo
  for (const bad of ['../Ảnh cũ/a.jpg', 'Ảnh cũ/../../x.jpg', '.Ảnh cũ/a.jpg']) await expect(mediaPath(media, bad)).rejects.toThrow('bad_path')
})
