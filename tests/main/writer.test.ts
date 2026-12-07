import { mkdtemp, mkdir, writeFile, readFile, rm, stat, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, writeMany, flushLog, renameNote, markOutsideEdits } from '../../src/main/writer'

const now = new Date(2026, 10, 27, 14, 5)
let dir: string
let store: VaultStore
const read = (rel: string) => readFile(join(dir, rel), 'utf8')

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-writer-'))
  await mkdir(join(dir, 'Người'))
  await mkdir(join(dir, 'Gia đình'))
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  await writeFile(join(dir, 'Người', 'Hỏng.md'), '---\nho_ten: [a\n---\nx\n')
  await writeFile(join(dir, 'Gia đình', 'Nhà B.md'), '---\nvo: "[[Lê Thị B]]"\nsdt: 0912345678\n---\nCó [[Lê Thị B|chị B]].\r\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test('writeNote refuses a broken note and leaves it byte-for-byte', async () => {
  const before = await readFile(join(dir, 'Người', 'Hỏng.md'))
  await expect(writeNote(store, 'Người/Hỏng.md', { ho_ten: 'X' }, 'x\n', 'Sửa X', now)).rejects.toThrow('note_has_error')
  expect((await readFile(join(dir, 'Người', 'Hỏng.md'))).equals(before)).toBe(true)
})

test('writeNote refuses a note that broke on disk after load', async () => {
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: *quan trọng*\n---\n')
  await expect(writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now)).rejects.toThrow('note_has_error')
  expect(await read('Người/Lê Thị B.md')).toBe('---\nho_ten: *quan trọng*\n---\n')
})

test('writeNote refuses to write over an edit made outside since load', async () => {
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\nghi_chu: mới\n---\n')
  await expect(writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now)).rejects.toThrow('note_changed')
  expect(await read('Người/Lê Thị B.md')).toContain('ghi_chu: mới')
})

test('writeNote with the same data returns unchanged and does not touch the file', async () => {
  const f = join(dir, 'Gia đình', 'Nhà B.md')
  const m = (await stat(f)).mtimeMs
  const n = store.get('Gia đình/Nhà B.md')!.note!
  expect(await writeNote(store, 'Gia đình/Nhà B.md', { ...n.data }, n.body, 'Sửa', now)).toBe('unchanged')
  expect((await stat(f)).mtimeMs).toBe(m)
  await expect(stat(join(dir, '_log'))).rejects.toThrow()
})

test('writeNote writes a new note, logs one line and updates the store', async () => {
  expect(await writeNote(store, 'Người/Lê Văn An.md', { ho_ten: 'Lê Văn An' }, '', 'Thêm Lê Văn An', now)).toBe('written')
  expect(await read('Người/Lê Văn An.md')).toBe('---\nho_ten: Lê Văn An\n---\n')
  expect(await read('_log/2026-11.md')).toMatch(/^- 2026-11-27 14:05 · Thêm Lê Văn An$/m)
  expect(store.get('Người/Lê Văn An.md')?.note?.data.ho_ten).toBe('Lê Văn An')
  expect(await readdir(join(dir, 'Người'))).not.toContain('Lê Văn An.md.tmp')
  expect(await store.refresh()).toEqual({ added: [], changed: [], removed: [] })
})

test('a changed copy of the data is written, even if the cached note was edited in place', async () => {
  const n = store.get('Người/Lê Thị B.md')!.note!
  n.data.ho_ten = 'Đổi' // the in-place trap from T-14 finding 4
  expect(await writeNote(store, 'Người/Lê Thị B.md', n.data, n.body, 'Sửa', now)).toBe('written')
  expect(await read('Người/Lê Thị B.md')).toBe('---\nho_ten: Đổi\n---\n')
})

test('a log text with a line break stays one line', async () => {
  await writeNote(store, 'Người/C.md', { a: 1 }, '', 'Thêm\nC', now)
  expect(await read('_log/2026-11.md')).toBe('- 2026-11-27 14:05 · Thêm C\n')
})

test('renameNote moves the file and fixes links in other notes', async () => {
  const changed = await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)
  expect(changed).toEqual(['Gia đình/Nhà B.md'])
  await expect(stat(join(dir, 'Người', 'Lê Thị B.md'))).rejects.toThrow()
  expect(await read('Người/Lê Thị Bình.md')).toBe('---\nho_ten: Lê Thị B\n---\n')
  // links renamed, the phone number and CRLF body kept
  expect(await read('Gia đình/Nhà B.md')).toBe('---\nvo: "[[Lê Thị Bình]]"\nsdt: 0912345678\n---\nCó [[Lê Thị Bình|chị B]].\r\n')
  expect(store.get('Người/Lê Thị B.md')).toBeUndefined()
  expect(store.get('Người/Lê Thị Bình.md')).toBeDefined()
  expect(await read('_log/2026-11.md')).toMatch(/^- 2026-11-27 14:05 · Đổi tên Lê Thị B → Lê Thị Bình$/m)
  expect(await store.refresh()).toEqual({ added: [], changed: [], removed: [] })
})

test('renameNote refuses bad names and an existing target', async () => {
  for (const bad of ['Người/a]]b.md', 'Người/a#b.md', 'Người/a|b.md', 'Người/a\\b.md', 'Người/.md', 'Người/a[b.md', 'Người/x', '../x.md'])
    await expect(renameNote(store, 'Người/Lê Thị B.md', bad, now)).rejects.toThrow(/bad_name|bad_path/)
  await expect(renameNote(store, 'Người/Lê Thị B.md', 'Người/Hỏng.md', now)).rejects.toThrow('exists')
  expect(await read('Người/Lê Thị B.md')).toBe('---\nho_ten: Lê Thị B\n---\n')
})

test('renameNote leaves a broken note that links to the old name untouched', async () => {
  const raw = '---\nx: [[[Lê Thị B]]\n---\n'
  await writeFile(join(dir, 'Gia đình', 'Hỏng.md'), raw)
  await store.refresh()
  const changed = await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)
  expect(changed).toEqual(['Gia đình/Nhà B.md'])
  expect(await read('Gia đình/Hỏng.md')).toBe(raw)
})

test('markOutsideEdits logs only files the app did not just write', async () => {
  await writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Mới' }, '', 'Sửa Lê Thị B', now)
  await markOutsideEdits(store, ['Người/Lê Thị B.md', 'Gia đình/Nhà B.md', 'Ảnh.png', '_log/2026-11.md'], new Date(2026, 10, 27, 14, 5, 3))
  const log = await read('_log/2026-11.md')
  expect(log).toMatch(/^- 2026-11-27 14:05 · Sửa ngoài ứng dụng: \[\[Nhà B\]\]$/m)
  expect(log).not.toMatch(/ngoài ứng dụng: \[\[Lê Thị B/)
  expect(log.trim().split('\n')).toHaveLength(2)
  // T-33: own writes are told apart by mtime and size, not the clock: an unchanged file stays ours, an outside edit is logged.
  await markOutsideEdits(store, ['Người/Lê Thị B.md'], new Date(2026, 10, 27, 14, 5, 10))
  expect(await read('_log/2026-11.md')).not.toMatch(/ngoài ứng dụng: \[\[Lê Thị B/)
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Mới\nghi_chu: Obsidian\n---\n')
  await store.refresh()
  await markOutsideEdits(store, ['Người/Lê Thị B.md'], new Date(2026, 10, 27, 14, 5, 11))
  expect(await read('_log/2026-11.md')).toMatch(/Sửa ngoài ứng dụng: \[\[Lê Thị B\]\]/)
})

// T-08 (from T-25): a refused write or rename re-reads the outside edit into the store, so a later
// refresh does not list it. The outside edit must still get its log line.
test('a refused writeNote still logs the outside edit once, and refresh does not repeat it', async () => {
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\nghi_chu: mới\n---\n')
  await expect(writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now)).rejects.toThrow('note_changed')
  expect(await read('_log/2026-11.md')).toBe('- 2026-11-27 14:05 · Sửa ngoài ứng dụng: [[Lê Thị B]]\n')
  expect((await store.refresh()).changed).toEqual([])
})

test('a refused renameNote still logs the outside edit', async () => {
  await writeFile(join(dir, 'Gia đình', 'Nhà B.md'), '---\nvo: "[[Lê Thị B]]"\n---\nSửa trong Obsidian.\n')
  await expect(renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)).rejects.toThrow('note_changed')
  expect(await read('_log/2026-11.md')).toBe('- 2026-11-27 14:05 · Sửa ngoài ứng dụng: [[Nhà B]]\n')
})

// The note is on disk by the time the log is written, so a held log file must not turn the save into an error.
test('a log file that cannot be written: the save succeeds, and its line goes in later, once and in order', async () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    await mkdir(join(dir, '_log', '2026-11.md'), { recursive: true }) // a folder in its place: every read and write fails
    const n = store.get('Người/Lê Thị B.md')!.note!
    expect(await writeNote(store, 'Người/Lê Thị B.md', { ...n.data, ghi_chu: '1' }, n.body, 'Sửa một', now)).toBe('written')
    expect(await writeMany(store, [{ rel: 'Người/Lê Thị B.md', data: { ...n.data, ghi_chu: '2' }, body: n.body }], 'Sửa hai', now)).toBe(1)
    expect(await read('Người/Lê Thị B.md')).toContain('ghi_chu: "2"')
    await rm(join(dir, '_log', '2026-11.md'), { recursive: true })
    await flushLog(store)
    await flushLog(store)
    expect(await read('_log/2026-11.md')).toBe('- 2026-11-27 14:05 · Sửa một\n- 2026-11-27 14:05 · Sửa hai\n')
  } finally { quiet.mockRestore() }
})
