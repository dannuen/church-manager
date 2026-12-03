// T-128 review probes for T-110 (photo picker). Fake data in the temp folder only (CONSTITUTION rule 13).
// Run from the project folder: npx vitest run --config evidence/T-128/vitest.config.ts
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat, symlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pickPhoto } from '../../src/main/photo'
import { VaultStore } from '../../src/main/vault'
import { saveNote } from '../../src/main/writer'

let root: string, media: string
const pick = (file: string, dir = media) => pickPhoto(dir, async () => ({ canceled: false, filePaths: [file] }))
const snap = async () => {
  const out: string[] = []
  for (const f of (await readdir(root, { recursive: true })).map(String).sort()) {
    const s = await stat(join(root, f))
    out.push(`${f}|${s.size}|${s.mtimeMs}|${s.isFile() ? await readFile(join(root, f), 'hex') : 'dir'}`)
  }
  return out
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-t128-'))
  media = join(root, 'Hội Thánh Tam Dân', 'Ảnh & Video')
  await mkdir(join(media, 'Người'), { recursive: true })
  await writeFile(join(media, 'Người', 'An.jpg'), 'ảnh')
  await writeFile(join(root, 'ngoài.jpg'), 'x')
})
afterEach(() => rm(root, { recursive: true, force: true }))

test('letter case: the same folder in another letter case is still inside; the file keeps its own case', async () => {
  expect(await pick(join(media.toUpperCase(), 'Người', 'An.JPG'))).toBe('Người/An.JPG')
  expect(await pick(join(media.toLowerCase(), 'người', 'an.jpg'))).toBe('người/an.jpg')
  expect(await pick(join(media, 'Người', 'An.jpg'), media.toUpperCase())).toBe('Người/An.jpg')
})

test('NFD: an NFD photo folder or an NFD file both give an NFC path', async () => {
  const want = 'Người/Nguyễn Thị Ánh.jpg'
  for (const [dir, file] of [[media.normalize('NFD'), join(media, want)], [media, join(media, want).normalize('NFD')], [media.normalize('NFD'), join(media, want).normalize('NFD')]]) {
    const got = await pick(file, dir)
    expect(got).toBe(want)
    expect(got).toBe(got!.normalize('NFC'))
  }
})

test('outside in every shape is refused: .., not normalised .., another drive, UNC, a sibling whose name starts the same, the folder itself', async () => {
  const outside = [
    join(root, 'ngoài.jpg'),
    media + '\\Người\\..\\..\\x.jpg',
    media + '\\..\\x.jpg',
    media + '/../x.jpg',
    'Z:\\khác\\x.jpg',
    '\\\\máy\\chia\\x.jpg',
    media + ' cũ\\x.jpg', // sibling "Ảnh & Video cũ"
    media + '.jpg', // sibling file "Ảnh & Video.jpg"
    join(media, '..', 'Ảnh & Video.jpg')
  ]
  for (const f of outside) await expect(pick(f), f).rejects.toThrow('photo_outside')
  // the photo folder itself, when its name ends like an image
  const odd = join(root, 'thư mục.jpg')
  await expect(pick(odd, odd)).rejects.toThrow('photo_outside')
})

test('inside in odd shapes: ..cũ folder, a file named ..x.jpg, forward slashes, a trailing separator on the folder', async () => {
  expect(await pick(join(media, '..cũ', 'x.jpg'))).toBe('..cũ/x.jpg')
  expect(await pick(join(media, '..x.jpg'))).toBe('..x.jpg')
  expect(await pick(media.replaceAll('\\', '/') + '/Người/An.jpg')).toBe('Người/An.jpg')
  expect(await pick(join(media, 'Người', 'An.jpg'), media + '\\')).toBe('Người/An.jpg')
  expect(await pick(media + '\\Người\\..\\Người\\An.jpg')).toBe('Người/An.jpg')
})

test('the result never has a backslash, a drive or a leading ..', async () => {
  for (const f of [join(media, 'a', 'b', 'c.png'), join(media, 'Người', 'An.jpg'), join(media, '..cũ', 'x.jpg')]) {
    const got = (await pick(f))!
    expect(got).not.toMatch(/\\|^\/|^[A-Za-z]:|^\.\.(\/|$)/)
  }
})

test('not an image past the filter: null, and no error', async () => {
  for (const n of ['ghi chú.txt', 'x.jpg.txt', 'khong-duoi', 'x.lnk', 'x.exe', '.jpg.md', 'x.jpg ', 'x.jpgx'])
    expect(await pick(join(media, n)), n).toBeNull()
  // outside AND not an image: also null (the image check comes first)
  expect(await pick(join(root, 'ngoài.txt'))).toBeNull()
  for (const n of ['x.JPG', 'x.Jpeg', 'x.HEIC', 'x.txt.jpg']) expect(await pick(join(media, n)), n).toBe(n)
})

test('cancel: null whatever filePaths holds', async () => {
  expect(await pickPhoto(media, async () => ({ canceled: true, filePaths: [join(root, 'ngoài.jpg')] }))).toBeNull()
  expect(await pickPhoto(media, async () => ({ canceled: true, filePaths: [] }))).toBeNull()
  expect(await pickPhoto(media, async () => ({ canceled: false, filePaths: [] }))).toBeNull()
})

test('the picked file is not touched: same tree, sizes, times and bytes after every kind of pick', async () => {
  const before = await snap()
  await pick(join(media, 'Người', 'An.jpg'))
  await pick(join(root, 'ngoài.jpg')).catch(() => {})
  await pick(join(media, 'không có.jpg'))
  await pickPhoto(media, async () => ({ canceled: true, filePaths: [] }))
  expect(await snap()).toEqual(before)
})

test('photo.ts imports no file-system code', async () => {
  const src = await readFile(join(process.cwd(), 'src', 'main', 'photo.ts'), 'utf8')
  expect(src.match(/from '([^']+)'/g)).toEqual(["from 'node:path'", "from 'electron'"])
  expect(src).toMatch(/import type \{ OpenDialogOptions \} from 'electron'/)
  expect(src).not.toMatch(/\bfs\b|readFile|copyFile|rename|unlink|rm\(|shell\./)
})

// RECORDED, not a failure: a junction inside the photo folder that points outside it. The check is on the text of the path (PLAN decision 12).
test('RECORD junction inside the photo folder pointing outside: the path is given as inside', async () => {
  const away = join(root, 'chỗ khác')
  await mkdir(away)
  await writeFile(join(away, 'x.jpg'), 'x')
  await symlink(away, join(media, 'nối'), 'junction')
  expect(existsSync(join(media, 'nối', 'x.jpg'))).toBe(true)
  expect(await pick(join(media, 'nối', 'x.jpg'))).toBe('nối/x.jpg')
})

// RECORDED: the photo folder itself reached through a junction, the dialog answering with the real path.
test('RECORD the photo folder is a junction and the dialog answers the real path: refused as outside', async () => {
  const link = join(root, 'ảnh nối')
  await symlink(media, link, 'junction')
  await expect(pick(join(media, 'Người', 'An.jpg'), link)).rejects.toThrow('photo_outside')
  expect(await pick(join(link, 'Người', 'An.jpg'), link)).toBe('Người/An.jpg')
})

// RECORDED: a file whose name on disk is NFD. The path given is NFC (PLAN decision 12), which is another name on NTFS.
test('RECORD a file stored with an NFD name: the NFC path given does not open it on this disk', async () => {
  const nfd = 'Ánh.jpg'.normalize('NFD')
  await writeFile(join(media, nfd), 'x')
  const got = (await pick(join(media, nfd)))!
  expect(got).toBe('Ánh.jpg'.normalize('NFC'))
  console.log('T-128 NFD on disk: NFC path exists =', existsSync(join(media, got)), '; NFD path exists =', existsSync(join(media, nfd)))
})

// A letter whose lower case is longer (İ, U+0130) in the folder path: Node compares lower-cased paths.
test('a folder path with İ (lower case is two code units) still gives the right path', async () => {
  const dir = join(root, 'İİİ Hội Thánh', 'Ảnh & Video')
  expect(await pick(join(dir, 'Người', 'An.jpg'), dir)).toBe('Người/An.jpg')
  await expect(pick(join(root, 'İİİ Hội Thánh', 'x.jpg'), dir)).rejects.toThrow('photo_outside')
})

// A typed path goes through the normal save and its write guard; every other line stays byte for byte.
test('a typed or picked anh is saved through saveNote and only the anh line changes (CRLF, quotes, comments, unknown keys kept)', async () => {
  const vault = join(root, 'Vault')
  await mkdir(join(vault, 'Người'), { recursive: true })
  const old = [
    '---', 'ho_ten:   "Nguyễn Văn An"', '# ghi chú của mục sư', 'dien_thoai:', '  - nhan: Nhà', '    so: 0901234567', "la_khac: 'giữ nguyên'   # chú thích",
    'anh: cũ.jpg', 'ngay_sinh: 1985-03', 'trang_thai:', '  - {ten: Tín hữu, tu: 2015}', '', 'cuoi: 007', '---', 'Ghi chú chung.', ''
  ].join('\r\n')
  const rel = 'Người/Nguyễn Văn An.md'
  await writeFile(join(vault, rel), old)
  const store = new VaultStore(vault)
  await store.load()
  const f = store.get(rel)!
  for (const typed of ['Người/Bạn tự gõ.jpg', '..\\..\\ngoài.jpg', 'C:\\x.jpg', '']) {
    const cur = store.get(rel)!
    expect(await saveNote(store, rel, { ...cur.note!.data, anh: typed }, cur.note!.body, 'Sửa người Nguyễn Văn An', cur.mtimeMs)).toBe('written')
    const now = (await readFile(join(vault, rel), 'utf8')).split('\r\n'), was = old.split('\r\n')
    expect(now.length).toBe(was.length)
    now.forEach((l, i) => { if (i !== 7) expect(l, `line ${i}`).toBe(was[i]); else expect(l.startsWith('anh:')).toBe(true) })
    console.log('T-128 typed anh', JSON.stringify(typed), '-> line', JSON.stringify(now[7]))
  }
  expect(f).toBeTruthy()
  // the same value again writes nothing
  const cur = store.get(rel)!
  expect(await saveNote(store, rel, { ...cur.note!.data }, cur.note!.body, 'Sửa', cur.mtimeMs)).toBe('unchanged')
})
