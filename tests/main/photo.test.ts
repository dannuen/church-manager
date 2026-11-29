import { mkdtemp, mkdir, writeFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pickPhoto } from '../../src/main/photo'
import { encodeError, plainError } from '../../src/shared/errors'

// A fake church photo folder in the temp folder (CONSTITUTION rule 13).
let root: string, media: string
const tree = async () => (await readdir(root, { recursive: true })).map(String).sort()
const answer = (filePaths: string[], canceled = false) => async (o: any) => { seen = o; return { canceled, filePaths } }
let seen: any

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-photo-'))
  media = join(root, 'Hội Thánh Tam Dân', 'Ảnh & Video')
  await mkdir(join(media, 'Người'), { recursive: true })
  await writeFile(join(media, 'Người', 'Nguyễn Văn An.jpg'), 'x')
  await writeFile(join(root, 'ngoài.png'), 'x')
  await writeFile(join(media, 'ghi chú.txt'), 'x')
  seen = null
})
afterEach(() => rm(root, { recursive: true, force: true }))

test('the dialog starts in the photo folder and shows only images', async () => {
  await pickPhoto(media, answer([], true))
  expect(seen.defaultPath).toBe(media)
  expect(seen.properties).toEqual(['openFile'])
  expect(seen.filters).toEqual([{ name: 'Ảnh', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic'] }])
})

test('a file inside gives its path from the photo folder, with / and in NFC', async () => {
  const before = await tree()
  expect(await pickPhoto(media, answer([join(media, 'Người', 'Nguyễn Văn An.jpg').normalize('NFD')]))).toBe('Người/Nguyễn Văn An.jpg')
  expect(await pickPhoto(media, answer([join(media, 'A.PNG')]))).toBe('A.PNG')
  expect(await tree()).toEqual(before) // nothing copied, moved or deleted
})

test('a file outside the photo folder is refused with photo_outside', async () => {
  const before = await tree()
  for (const f of [join(root, 'ngoài.png'), join(media, '..', 'x.jpg'), join(media, '..', '..', 'x.jpg'), 'Z:\\khác\\x.jpg'])
    await expect(pickPhoto(media, answer([f])), f).rejects.toThrow('photo_outside')
  expect(await tree()).toEqual(before)
  // A folder whose name starts with two dots is still inside.
  expect(await pickPhoto(media, answer([join(media, '..cũ', 'x.jpg')]))).toBe('..cũ/x.jpg')
})

test('photo_outside reaches the screen as its plain sentence', async () => {
  const e = await pickPhoto(media, answer([join(root, 'ngoài.png')])).catch(x => x)
  expect(plainError(encodeError(e)).text).toBe('Ảnh này không nằm trong thư mục Ảnh & Video của Hội Thánh, nên ứng dụng chưa điền vào. Hãy chép ảnh vào thư mục đó rồi bấm Chọn ảnh… lần nữa. Ứng dụng không chép, không chuyển và không xoá tệp nào.')
})

test('cancel and a non-image file give null (nothing is filled in)', async () => {
  expect(await pickPhoto(media, answer([], true))).toBeNull()
  expect(await pickPhoto(media, answer([join(media, 'x.jpg')], true))).toBeNull()
  expect(await pickPhoto(media, answer([]))).toBeNull()
  expect(await pickPhoto(media, answer([join(media, 'ghi chú.txt')]))).toBeNull()
})
