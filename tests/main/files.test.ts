import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveChurchFile } from '../../src/main/files'
import { fileUrl } from '../../src/shared/file-url'
import { openPackage, mediaInside } from '../../src/main/package'

// A fake church in the temp folder (CONSTITUTION 13); docs/plans/plan-8.md decision 1.
let root: string, vault: string, media: string, cache: string
const roots = () => ({ vault, media, cache })
const NAME = 'Thư mời họp Ban Chấp sự 2026.pdf'

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-files-'))
  const church = join(root, 'Hội Thánh Tam Dân')
  vault = join(church, 'Vault'); media = join(church, 'Ảnh & Video'); cache = join(root, 'Hub', 'cache', 'id', 'thumbs')
  await mkdir(join(vault, 'Tài liệu', 'Thư gửi'), { recursive: true })
  await mkdir(join(vault, 'Người'), { recursive: true })
  await mkdir(join(vault, '.git'), { recursive: true })
  await mkdir(join(media, 'Người'), { recursive: true })
  await mkdir(cache, { recursive: true })
  await mkdir(join(root, 'ngoài'), { recursive: true })
  await writeFile(join(vault, 'Tài liệu', 'Thư gửi', NAME), '%PDF-1.4')
  await writeFile(join(vault, 'Tài liệu', 'trang.html'), '<script>')
  await writeFile(join(vault, 'Tài liệu', 'hình.svg'), '<svg/>')
  await writeFile(join(vault, 'Tài liệu', 'tạm.png.tmp'), 'x')
  await writeFile(join(vault, 'Người', 'ảnh.png'), 'x')
  await writeFile(join(vault, '.git', 'x.png'), 'x')
  await writeFile(join(vault, 'x.png'), 'x')
  await writeFile(join(media, 'Người', 'Nguyễn Văn An.jpg'), 'x')
  await writeFile(join(root, 'ngoài', 'bí mật.pdf'), 'x')
  await writeFile(join(cache, 'a'.repeat(40) + '.png'), 'x')
  await writeFile(join(cache, 'khác.png'), 'x')
  await symlink(join(root, 'ngoài'), join(vault, 'Tài liệu', 'link'), 'junction')
})
afterEach(() => rm(root, { recursive: true, force: true }))

test('a Vietnamese name with spaces round-trips through fileUrl', async () => {
  const url = fileUrl('vault', `Tài liệu/Thư gửi/${NAME}`)
  expect(url).toMatch(/^church-file:\/\/vault\/T%C3%A0i%20li%E1%BB%87u\//)
  expect(await resolveChurchFile(roots(), url)).toBe(join(vault, 'Tài liệu', 'Thư gửi', NAME))
  // A decomposed (NFD) name still finds the NFC file.
  expect(await resolveChurchFile(roots(), fileUrl('vault', `Tài liệu/Thư gửi/${NAME}`.normalize('NFD')))).toBe(join(vault, 'Tài liệu', 'Thư gửi', NAME))
})

test('media and cache files are served from their own roots', async () => {
  expect(await resolveChurchFile(roots(), fileUrl('media', 'Người/Nguyễn Văn An.jpg'))).toBe(join(media, 'Người', 'Nguyễn Văn An.jpg'))
  expect(await resolveChurchFile(roots(), fileUrl('cache', 'a'.repeat(40) + '.png'))).toBe(join(cache, 'a'.repeat(40) + '.png'))
  expect(await resolveChurchFile({ vault, media: null, cache: null }, fileUrl('media', 'Người/Nguyễn Văn An.jpg'))).toBeNull()
  expect(await resolveChurchFile({ vault, media: null, cache: null }, fileUrl('cache', 'a'.repeat(40) + '.png'))).toBeNull()
})

test('photo previews (.jpg, .view.jpg) are served from the cache; the scan list and other names are not (plan 9 decision 7)', async () => {
  for (const n of ['b'.repeat(40) + '.jpg', 'c'.repeat(40) + '.view.jpg', 'photos.json', 'd'.repeat(40) + '.json', 'e'.repeat(39) + '.jpg']) await writeFile(join(cache, n), 'x')
  expect(await resolveChurchFile(roots(), fileUrl('cache', 'b'.repeat(40) + '.jpg'))).toBe(join(cache, 'b'.repeat(40) + '.jpg'))
  expect(await resolveChurchFile(roots(), fileUrl('cache', 'c'.repeat(40) + '.view.jpg'))).toBe(join(cache, 'c'.repeat(40) + '.view.jpg'))
  for (const n of ['photos.json', 'd'.repeat(40) + '.json', 'e'.repeat(39) + '.jpg']) expect(await resolveChurchFile(roots(), fileUrl('cache', n))).toBeNull()
})

test.each([
  ['dot dot', 'church-file://vault/../x.png'],
  ['escaped dot dot', 'church-file://vault/%2e%2e/x.png'],
  ['escaped backslash', 'church-file://vault/..%5C..%5Cx.png'],
  ['escaped slash', 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/%2F..%2Fx.png'],
  ['escaped dot dot backslash', 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/%2e%2e%5cx.png'],
  ['media climbing out', 'church-file://media/../../ngo%C3%A0i/b%C3%AD%20m%E1%BA%ADt.pdf'],
  ['a .git part', 'church-file://vault/.git/x.png'],
  ['outside Tài liệu', fileUrl('vault', 'Người/ảnh.png')],
  ['an html file', fileUrl('vault', 'Tài liệu/trang.html')],
  ['an svg file', fileUrl('vault', 'Tài liệu/hình.svg')],
  ['a .tmp file', fileUrl('vault', 'Tài liệu/tạm.png.tmp')],
  ['a junction out of the vault', fileUrl('vault', 'Tài liệu/link/bí mật.pdf')],
  ['a missing file', fileUrl('vault', 'Tài liệu/không có.pdf')],
  ['a bad escape', 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/%E0%A4%A.pdf'],
  ['a colon', 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/C%3A.pdf'],
  ['another host', 'church-file://hub/x.png'],
  ['a cache name that is not a hash', fileUrl('cache', 'khác.png')]
])('%s gives null', async (_what, url) => {
  expect(await resolveChurchFile(roots(), url)).toBeNull()
})

test('mediaInside: the default folder is inside, a folder outside is not', async () => {
  const pkgDir = join(root, 'Hội Thánh Tam Dân')
  await mkdir(join(vault, '_app'), { recursive: true })
  const set = (m: string) => writeFile(join(vault, '_app', 'church.json'), JSON.stringify({ id: 'id', name: 'Tam Dân', media: m }))
  await set('../Ảnh & Video')
  expect(await mediaInside(await openPackage(pkgDir))).toBe(true)
  await set('../../ngoài')
  expect(await mediaInside(await openPackage(pkgDir))).toBe(false)
  await set('../Chưa có')
  expect(await mediaInside(await openPackage(pkgDir))).toBe(true)
  // A junction inside the church folder that points out of it.
  await symlink(join(root, 'ngoài'), join(pkgDir, 'Ảnh link'), 'junction')
  await set('../Ảnh link')
  expect(await mediaInside(await openPackage(pkgDir))).toBe(false)
  await set('../Ảnh link/con')
  expect(await mediaInside(await openPackage(pkgDir))).toBe(false)
})

// Plan 9 decision 7: videos in the media root (not the vault), and Range for seeking.
test('a .webm in media serves 200, and a Range request 206 with the right bytes; the vault serves no video', async () => {
  const { serveChurchFile } = await import('../../src/main/files')
  const bytes = Buffer.from('0123456789abcdef')
  await writeFile(join(media, 'Người', 'phim.webm'), bytes)
  await writeFile(join(vault, 'Tài liệu', 'phim.webm'), bytes)
  await writeFile(join(media, 'Người', 'trang.html'), '<script>')
  await writeFile(join(media, 'Người', 'ảnh.heic'), 'x')
  const url = fileUrl('media', 'Người/phim.webm')
  const all = await serveChurchFile(roots(), new Request(url))
  expect(all.status).toBe(200)
  expect(all.headers.get('Content-Type')).toBe('video/webm')
  expect(all.headers.get('Accept-Ranges')).toBe('bytes')
  expect(Buffer.from(await all.arrayBuffer())).toEqual(bytes)
  const part = await serveChurchFile(roots(), new Request(url, { headers: { Range: 'bytes=2-5' } }))
  expect(part.status).toBe(206)
  expect(part.headers.get('Content-Range')).toBe('bytes 2-5/16')
  expect(Buffer.from(await part.arrayBuffer()).toString()).toBe('2345')
  const tail = await serveChurchFile(roots(), new Request(url, { headers: { Range: 'bytes=10-' } }))
  expect(tail.status).toBe(206)
  expect(Buffer.from(await tail.arrayBuffer()).toString()).toBe('abcdef')
  expect((await serveChurchFile(roots(), new Request(url, { headers: { Range: 'bytes=16-20' } }))).status).toBe(416)
  for (const ext of ['mp4', 'm4v', 'mov']) {
    await writeFile(join(media, 'Người', `p.${ext}`), 'x')
    expect(await resolveChurchFile(roots(), fileUrl('media', `Người/p.${ext}`))).toBe(join(media, 'Người', `p.${ext}`))
  }
  expect(await resolveChurchFile(roots(), fileUrl('vault', 'Tài liệu/phim.webm'))).toBeNull()
  expect(await resolveChurchFile(roots(), fileUrl('media', 'Người/ảnh.heic'))).toBeNull()
  expect(await resolveChurchFile(roots(), fileUrl('media', 'Người/trang.html'))).toBeNull()
})

// T-361 finding 3: real x.mp4 files wait where a traversal out of media would land, so these can fail if the guard breaks.
test('a video beside the media folder, in the vault, in the cache or behind a junction is never served', async () => {
  const { serveChurchFile } = await import('../../src/main/files')
  const church = join(root, 'Hội Thánh Tam Dân')
  for (const dir of [root, church, join(root, 'ngoài'), vault, join(vault, 'Tài liệu'), cache]) await writeFile(join(dir, 'x.mp4'), 'OUT')
  await symlink(join(root, 'ngoài'), join(media, 'lối ra'), 'junction')
  await writeFile(join(media, 'Người', 'x.mp4'), 'IN')
  expect(await resolveChurchFile(roots(), 'church-file://media/Ng%C6%B0%E1%BB%9Di/x.mp4')).toBe(join(media, 'Người', 'x.mp4'))
  for (const url of [
    'church-file://media/Ng%C6%B0%E1%BB%9Di/../../x.mp4', 'church-file://media/%2e%2e/x.mp4', 'church-file://media/%2E%2E/%2e%2e/x.mp4',
    'church-file://media/..%2fx.mp4', 'church-file://media/..%5cx.mp4', 'church-file://media/..%5c..%5cx.mp4', 'church-file://media/%252e%252e/x.mp4',
    'church-file://media/l%E1%BB%91i%20ra/x.mp4', 'church-file://media/C%3A/x.mp4', 'church-file://vault/x.mp4',
    'church-file://vault/T%C3%A0i%20li%E1%BB%87u/x.mp4', 'church-file://cache/x.mp4'
  ]) {
    expect(await resolveChurchFile(roots(), url), url).toBeNull()
    const r = await serveChurchFile(roots(), new Request(url))
    expect(r.status, url).toBe(404)
    expect((await r.arrayBuffer()).byteLength, url).toBe(0)
  }
})
