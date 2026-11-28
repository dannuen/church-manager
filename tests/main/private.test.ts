import { mkdtemp, mkdir, readFile, rm, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { privatePath, readPrivate, savePrivate, movePrivate } from '../../src/main/private'

// A fake Hub and a fake church package side by side in the temp folder (CONSTITUTION rule 13).
const now = new Date(2026, 10, 28, 9, 30)
const ID = 'church-1'
let root: string, hub: string, pkg: string

async function allText(d: string): Promise<string> {
  let out = ''
  for (const e of await readdir(d, { withFileTypes: true, recursive: true }))
    if (e.isFile()) out += await readFile(join(e.parentPath, e.name), 'utf8')
  return out
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-private-'))
  hub = join(root, 'Hub'); pkg = join(root, 'Hội Thánh Thử')
  await mkdir(join(pkg, 'Vault', 'Người'), { recursive: true })
  await writeFile(join(pkg, 'Vault', 'Người', 'Nguyễn Văn An.md'), '---\nho_ten: Nguyễn Văn An\n---\n')
  await mkdir(hub)
})
afterEach(() => rm(root, { recursive: true, force: true }))

test('savePrivate writes under <hub>/private/<id>/ and never into the package or the log text', async () => {
  await savePrivate(hub, ID, 'Người/Nguyễn Văn An.md', 'bí mật', now)
  expect(await readFile(join(hub, 'private', ID, 'Người', 'Nguyễn Văn An.md'), 'utf8')).toBe('bí mật')
  expect(await allText(pkg)).not.toContain('bí mật')
  const log = await readFile(join(hub, '_log', '2026-11.md'), 'utf8')
  expect(log).toBe('- 2026-11-28 09:30 · Sửa ghi chú riêng: Người/Nguyễn Văn An.md\n')
  expect(log).not.toContain('bí mật')
  expect(await readdir(join(hub, 'private', ID, 'Người'))).toEqual(['Nguyễn Văn An.md']) // no temp file left
})

test('readPrivate gives the saved text, or empty text when there is none', async () => {
  expect(await readPrivate(hub, ID, 'Người/Nguyễn Văn An.md')).toBe('')
  await savePrivate(hub, ID, 'Người/Nguyễn Văn An.md', 'dòng 1\ndòng 2', now)
  expect(await readPrivate(hub, ID, 'Người/Nguyễn Văn An.md')).toBe('dòng 1\ndòng 2')
  await savePrivate(hub, ID, 'Người/Nguyễn Văn An.md', '', now) // empty text: an empty file, nothing deleted
  expect(await readPrivate(hub, ID, 'Người/Nguyễn Văn An.md')).toBe('')
})

test('privatePath refuses paths that leave the private folder, and bad church ids', () => {
  for (const rel of ['../x', '../x.md', '/x.md', 'C:/x.md', 'Người\\x.md', 'Người/../../x.md', '_log/x.md'])
    expect(() => privatePath(hub, ID, rel), rel).toThrow('bad_path')
  for (const id of ['..', '../x', 'a/b', ''])
    expect(() => privatePath(hub, id, 'Người/a.md'), id).toThrow('bad_path')
  expect(privatePath(hub, ID, 'Người/Nguye\u0302\u0303n Văn An.md')).toBe(join(hub, 'private', ID, 'Người', 'Nguyễn Văn An.md'))
})

// The same names the vault refuses (T-70 finding 3): no raw error, no Hub folder named `Người ` or `Người.`.
test('savePrivate refuses Windows-forbidden characters and a folder ending in a space or dot, and makes no folder', async () => {
  for (const c of ['<', '>', '"', '?', '*', '|', '\t', '\u0001'])
    for (const rel of [`Người/a${c}b.md`, `Người${c}x/a.md`])
      await expect(savePrivate(hub, ID, rel, 'x', now), JSON.stringify(rel)).rejects.toThrow('bad_name')
  for (const rel of ['Người /a.md', 'Người./a.md'])
    await expect(savePrivate(hub, ID, rel, 'x', now), rel).rejects.toThrow('bad_path')
  expect(await readdir(hub)).toEqual([])
})

test('movePrivate follows a rename, logs it, and never overwrites', async () => {
  await savePrivate(hub, ID, 'Người/Lê Thị Mai.md', 'riêng', now)
  expect(await movePrivate(hub, ID, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md', now)).toBe(true)
  expect(await readPrivate(hub, ID, 'Người/Lê Thị Mai Anh.md')).toBe('riêng')
  expect(await readPrivate(hub, ID, 'Người/Lê Thị Mai.md')).toBe('')
  expect(await readFile(join(hub, '_log', '2026-11.md'), 'utf8')).toContain('- 2026-11-28 09:30 · Đổi tên ghi chú riêng: Người/Lê Thị Mai.md → Người/Lê Thị Mai Anh.md\n')
  // nothing to move
  expect(await movePrivate(hub, ID, 'Người/Không có.md', 'Người/X.md', now)).toBe(false)
  // a private file already at the new place stays
  await savePrivate(hub, ID, 'Người/B.md', 'của B', now)
  await savePrivate(hub, ID, 'Người/C.md', 'của C', now)
  expect(await movePrivate(hub, ID, 'Người/B.md', 'Người/C.md', now)).toBe(false)
  expect(await readPrivate(hub, ID, 'Người/B.md')).toBe('của B')
  expect(await readPrivate(hub, ID, 'Người/C.md')).toBe('của C')
})

// T-77: the screen sends the text it read; a private note edited outside since then is never written over.
test('savePrivate refuses note_changed when the file is not the text the screen read', async () => {
  const rel = 'Người/Nguyễn Văn An.md'
  await savePrivate(hub, ID, rel, 'bản đầu', now, '')
  await writeFile(join(hub, 'private', ID, 'Người', 'Nguyễn Văn An.md'), 'bản đầu\nviết thêm ngoài ứng dụng')
  await expect(savePrivate(hub, ID, rel, 'bản đầu sửa', now, 'bản đầu')).rejects.toThrow('note_changed')
  expect(await readPrivate(hub, ID, rel)).toBe('bản đầu\nviết thêm ngoài ứng dụng')
  await expect(savePrivate(hub, ID, 'Người/Mới.md', 'x', now, 'không phải trống')).rejects.toThrow('note_changed')
  await savePrivate(hub, ID, rel, 'bản mới', now, 'bản đầu\nviết thêm ngoài ứng dụng')
  expect(await readPrivate(hub, ID, rel)).toBe('bản mới')
})
