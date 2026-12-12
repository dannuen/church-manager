import { mkdtemp, mkdir, writeFile, readFile, rm, stat, chmod, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, createNote, writeMany, listNotes, checkNotePath } from '../../src/main/writer'
import { encodeError, plainError } from '../../src/shared/errors'

// A fake church vault in the temp folder (CONSTITUTION rule 13).
const now = new Date(2026, 10, 28, 9, 30)
const LOG = '_log/2026-11.md'
let dir: string
let store: VaultStore
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const logLines = () => read(LOG).then(t => t.split('\n').filter(Boolean).length, () => 0)
const AN = '---\nho_ten: Nguyễn Văn An\nghi_chu_khac: viết trong Obsidian\ngioi_tinh: nam\n---\nGhi chú chung.\n'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-bridge-'))
  await mkdir(join(dir, 'Người'))
  await writeFile(join(dir, 'Người', 'Nguyễn Văn An.md'), AN)
  await writeFile(join(dir, 'Người', 'Hỏng.md'), '---\nho_ten: [a\n---\n')
  await writeFile(join(dir, 'Người', 'ảnh.jpg'), 'x')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test('saveNote refuses paths outside the notes with bad_path', async () => {
  for (const rel of ['../x.md', '_log/2026-11.md', '_app/layout.json', 'Người/a.txt', '_LOG/x.md', '/x.md', 'Người\\x.md', 'Người/../../x.md'])
    await expect(saveNote(store, rel, { ho_ten: 'X' }, '', 'Sửa', null, now), rel).rejects.toThrow('bad_path')
  expect(await logLines()).toBe(0)
})

// On Windows a colon names an NTFS stream: the save would fail with a raw error and leave a stray file (T-67 finding 1).
test('a colon anywhere in the path gives bad_path and adds nothing to the vault', async () => {
  const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
  const before = await tree()
  for (const rel of ['Người/Mai: chị của An.md', 'Người/Nguyễn Văn An.md:x.md', 'Người:x/a.md'])
    await expect(createNote(store, rel, { ho_ten: 'Mai' }, '', 'Thêm', now), rel).rejects.toThrow('bad_path')
  await expect(saveNote(store, 'Người/Mai: chị của An.md', { ho_ten: 'Mai' }, '', 'Sửa', null, now)).rejects.toThrow('bad_path')
  expect(await tree()).toEqual(before)
})

// Windows refuses these in any file or folder name: refuse them first with bad_name, never a raw error (T-70 findings 1, 2).
const WINDOWS_BAD = ['<', '>', '"', '?', '*', '|', '\t', '\u0001', '\u001f']
test('a character Windows forbids gives bad_name before any folder is made', async () => {
  const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
  const before = await tree()
  for (const c of WINDOWS_BAD)
    for (const rel of [`Người/a${c}b.md`, `Nhóm mới/a${c}b.md`, `Nhóm${c}mới/a.md`]) {
      await expect(createNote(store, rel, { ho_ten: 'x' }, '', 'Thêm', now), JSON.stringify(rel)).rejects.toThrow('bad_name')
      await expect(saveNote(store, rel, { ho_ten: 'x' }, '', 'Sửa', null, now), JSON.stringify(rel)).rejects.toThrow('bad_name')
      await expect(writeMany(store, [{ rel, data: { ho_ten: 'x' }, body: '' }], 'Đổi', now), JSON.stringify(rel)).rejects.toThrow('bad_name')
    }
  expect(await tree()).toEqual(before)
  expect(await logLines()).toBe(0)
})

test('checkNotePath gives the NFC, normalized path', () => {
  expect(checkNotePath('Người/./Nguyễn Văn An.md')).toBe('Người/Nguyễn Văn An.md')
})

// A person create sits directly in Người/ (T-80 finding 2); `.`/`..` steps never build a create path.
test('createNote refuses a path not directly under Người/ with bad_path and leaves nothing', async () => {
  const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
  const before = await tree()
  for (const rel of ['Người/../Lê Thị Mai.md', 'Người/../Danh sách/Lê Thị Mai.md', 'Người/Lê Thị Mai/Hoa.md', 'Người/./Lê Thị Mai.md', 'người/a/b.md', 'Nhóm/../Người/X.md'])
    await expect(createNote(store, rel, { ho_ten: 'Mai' }, '', 'Thêm', now), rel).rejects.toThrow('bad_path')
  expect(await tree()).toEqual(before)
  expect(await logLines()).toBe(0)
})

test('createNote on an existing file gives exists and leaves the file as it was', async () => {
  await expect(createNote(store, 'Người/Nguyễn Văn An.md', { ho_ten: 'Khác' }, '', 'Thêm', now)).rejects.toThrow('exists')
  expect(await read('Người/Nguyễn Văn An.md')).toBe(AN)
  expect(await logLines()).toBe(0)
})

test('createNote writes a new note and one log line', async () => {
  await createNote(store, 'Người/Lê Thị Mai.md', { ho_ten: 'Lê Thị Mai' }, '', 'Thêm [[Lê Thị Mai]]', now)
  expect(await read('Người/Lê Thị Mai.md')).toContain('ho_ten: Lê Thị Mai')
  expect(await read(LOG)).toBe('- 2026-11-28 09:30 · Thêm [[Lê Thị Mai]]\n')
})

test('saving a person keeps a key the app does not know, in its place', async () => {
  const [an] = (await listNotes(store, 'Người')).filter(r => r.name === 'Nguyễn Văn An')
  expect(await saveNote(store, an.rel, { ...an.data, ten_goi: 'An' }, an.body, 'Sửa [[Nguyễn Văn An]]', an.mtimeMs, now)).toBe('written')
  const after = (await listNotes(store, 'Người')).find(r => r.name === 'Nguyễn Văn An')!
  expect(Object.keys(after.data)).toEqual(['ho_ten', 'ghi_chu_khac', 'gioi_tinh', 'ten_goi'])
  expect(after.data.ghi_chu_khac).toBe('viết trong Obsidian')
  expect(await saveNote(store, an.rel, after.data, after.body, 'Sửa', after.mtimeMs, now)).toBe('unchanged')
})

// T-77 (T-75 finding 1): the screen sends the mtimeMs of the copy it holds; a newer file on disk is never written over.
test('saveNote refuses note_changed when the file changed after the copy the screen holds, even once main has read the edit', async () => {
  const [an] = listNotes(store, 'Người').filter(r => r.name === 'Nguyễn Văn An')
  await new Promise(r => setTimeout(r, 20))
  await writeFile(join(dir, an.rel), AN.replace('Ghi chú chung.', 'Ghi chú chung.\nViết thêm trong Obsidian.'))
  await store.refresh() // what the watcher does ~300 ms later
  await expect(saveNote(store, an.rel, { ...an.data, ten_goi: 'An' }, an.body, 'Sửa', an.mtimeMs, now)).rejects.toThrow('note_changed')
  expect(await read(an.rel)).toContain('Viết thêm trong Obsidian.')
  expect(await logLines()).toBe(0)
  // A copy without a file (null) is refused too when a file is there.
  await expect(saveNote(store, an.rel, { ho_ten: 'X' }, '', 'Sửa', null, now)).rejects.toThrow('note_changed')
})

test('a second save with the copy read after the app\'s own first save is not refused', async () => {
  const an = listNotes(store, 'Người').find(r => r.name === 'Nguyễn Văn An')!
  expect(await saveNote(store, an.rel, { ...an.data, ten_goi: 'An' }, an.body, 'Sửa', an.mtimeMs, now)).toBe('written')
  const again = listNotes(store, 'Người').find(r => r.name === 'Nguyễn Văn An')!
  expect(await saveNote(store, an.rel, { ...again.data, ten_goi: 'Anh An' }, again.body, 'Sửa', again.mtimeMs, now)).toBe('written')
  expect(await read(an.rel)).toContain('ten_goi: Anh An')
})

test('listNotes gives the .md notes in a folder as records, sorted the Vietnamese way', async () => {
  await writeFile(join(dir, 'Người', 'Đỗ Văn Bình.md'), '---\nho_ten: Đỗ Văn Bình\n---\n')
  await writeFile(join(dir, 'Người', 'Bùi Thị Cúc.md'), '---\nho_ten: Bùi Thị Cúc\n---\n')
  await store.refresh()
  const recs = await listNotes(store, 'Người')
  expect(recs.map(r => r.name)).toEqual(['Bùi Thị Cúc', 'Đỗ Văn Bình', 'Hỏng', 'Nguyễn Văn An'])
  const an = recs.find(r => r.name === 'Nguyễn Văn An')!
  expect(an).toMatchObject({ rel: 'Người/Nguyễn Văn An.md', data: { ho_ten: 'Nguyễn Văn An' }, body: 'Ghi chú chung.\n' })
  expect(an.error).toBeUndefined()
  expect(typeof an.mtimeMs).toBe('number')
  expect(recs.find(r => r.name === 'Hỏng')!.error).toBeTruthy()
})

describe('writeMany', () => {
  const N = 300
  const rels = Array.from({ length: N }, (_, i) => `Người/Người ${String(i).padStart(3, '0')}.md`)
  beforeEach(async () => {
    for (const rel of rels) await writeFile(join(dir, rel), '---\nho_ten: x\ntrang_thai: Tín hữu\n---\n')
    await store.refresh()
  })

  test('300 files: returns 300 and writes exactly one log line', async () => {
    const before = await logLines()
    const n = await writeMany(store, rels.map(rel => ({ rel, data: { ho_ten: 'x', trang_thai: 'Tín hữu chính thức' }, body: '' })), 'Đổi tên trạng thái Tín hữu → Tín hữu chính thức', now)
    expect(n).toBe(N)
    expect(await logLines()).toBe(before + 1)
    expect(await read(rels[123])).toContain('Tín hữu chính thức')
    expect(await read('Người/Nguyễn Văn An.md')).toBe(AN) // not a target: untouched
  }, 30_000) // 300 real files (GOAL: 300 people): ~1.5 s alone, over 5 s when other test files share the disk (T-70 finding 4)

  test('one broken target: note_has_error and no file changed', async () => {
    const items = [...rels, 'Người/Hỏng.md'].map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' }))
    const before = await Promise.all(rels.map(r => stat(join(dir, r)).then(s => s.mtimeMs)))
    await expect(writeMany(store, items, 'Đổi', now)).rejects.toThrow('note_has_error')
    expect(await Promise.all(rels.map(r => stat(join(dir, r)).then(s => s.mtimeMs)))).toEqual(before)
    expect(await read(rels[0])).toContain('ho_ten: x')
    expect(await logLines()).toBe(0)
  })

  test('a target changed outside the app: note_changed and no file changed', async () => {
    await writeFile(join(dir, rels[5]), '---\nho_ten: sửa ngoài\n---\n')
    await expect(writeMany(store, rels.map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' })), 'Đổi', now)).rejects.toThrow('note_changed')
    expect(await read(rels[0])).toContain('ho_ten: x')
  })

  // gop-y-1 decision 6: the first pass names the changed note first, then every other note of the batch in order (nothing written).
  test('a target changed outside the app in the first pass: note_changed names that note first and every rel, writes nothing', async () => {
    const five = rels.slice(0, 5)
    await writeFile(join(dir, five[3]), '---\nho_ten: sửa ngoài\n---\n')
    const err: any = await writeMany(store, five.map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' })), 'Đổi', now).catch(e => e)
    expect(err.message).toBe('note_changed')
    expect(err.notes).toEqual([five[3], five[0], five[1], five[2], five[4]])
    for (const r of five) expect(await read(r)).not.toContain('ho_ten: y')
    expect(await read(five[3])).toContain('sửa ngoài')
    expect(await logLines()).toBe(1) // only the outside-edit line main writes when it sees the edit
  })

  test('a bad path among the targets: bad_path and no file changed', async () => {
    await expect(writeMany(store, [{ rel: rels[0], data: { ho_ten: 'y' }, body: '' }, { rel: '_app/x.md', data: {}, body: '' }], 'Đổi', now)).rejects.toThrow('bad_path')
    expect(await read(rels[0])).toContain('ho_ten: x')
  })

  // Windows only: there a held or read-only file cannot be replaced; a Mac replaces it, so the case does not exist.
  test.skipIf(process.platform !== 'win32')('a locked file part-way: note_locked names the notes left, one log line, and the same call again finishes', async () => {
    const four = rels.slice(0, 4), items = four.map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' }))
    await chmod(join(dir, four[2]), 0o444) // read-only: the rename fails with EPERM on Windows
    try {
      const err: any = await writeMany(store, items, 'Đổi', now).catch(e => e)
      expect(err.message).toBe('note_locked')
      expect(err.notes).toEqual([four[2], four[3]])
      expect(await Promise.all(four.map(r => read(r).then(t => t.includes('ho_ten: y'))))).toEqual([true, true, false, false])
      expect(await logLines()).toBe(1)
    } finally { await chmod(join(dir, four[2]), 0o666) }
    expect(await writeMany(store, items, 'Đổi', now)).toBe(2)
    expect(await logLines()).toBe(1) // finished with Thử lại: still one line for the one change (T-75 finding 3)
    expect(await writeMany(store, items.map(i => ({ ...i, data: { ho_ten: 'z' } })), 'Đổi', now)).toBe(4)
    expect(await logLines()).toBe(2) // a later, finished change logs again
  })

  // T-179 finding 2: every visit to one person has the same log text. A part-way stop, then a DIFFERENT batch with the
  // same text (another visit, its own new file last) is not "the same batch again" and logs its own line.
  test.skipIf(process.platform !== 'win32')('after a part-way stop, a different batch with the same log text still writes its line (T-181)', async () => {
    const items = [rels[0], rels[1]].map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' }))
    await chmod(join(dir, rels[1]), 0o444)
    try { expect((await writeMany(store, items, 'Ghi lần thăm [[An]]', now).catch(e => e)).message).toBe('note_locked') }
    finally { await chmod(join(dir, rels[1]), 0o666) }
    expect(await logLines()).toBe(1)
    expect(await writeMany(store, [{ rel: rels[2], data: { ho_ten: 'y' }, body: '' }], 'Ghi lần thăm [[An]]', now)).toBe(1)
    expect(await logLines()).toBe(2)
    // The stopped batch resent with what is left, its last note still last (ListsPage rename): no second line for it.
    expect(await writeMany(store, [items[1]], 'Ghi lần thăm [[An]]', now)).toBe(1)
    expect(await logLines()).toBe(2)
  })

  test('a target edited outside after the screen read it, already seen by main: note_changed and no file changed (T-75 F1a)', async () => {
    const recs = listNotes(store, 'Người').filter(r => rels.includes(r.rel))
    await new Promise(r => setTimeout(r, 20))
    await writeFile(join(dir, rels[7]), '---\nho_ten: x\ntrang_thai: Tín hữu\n---\nViết trong Obsidian.\n')
    await store.refresh()
    const items = recs.map(r => ({ rel: r.rel, data: { ...r.data, trang_thai: 'Khác' }, body: r.body, mtimeMs: r.mtimeMs }))
    await expect(writeMany(store, items, 'Đổi', now)).rejects.toThrow('note_changed')
    expect(await read(rels[7])).toContain('Viết trong Obsidian.')
    expect(await read(rels[0])).toContain('trang_thai: Tín hữu\n')
    expect(await logLines()).toBe(0)
  })

  test('an edit that lands while the batch runs is not written over (T-75 F1b)', async () => {
    const recs = listNotes(store, 'Người').filter(r => rels.includes(r.rel))
    const items = recs.map(r => ({ rel: r.rel, data: { ...r.data, trang_thai: 'Khác' }, body: r.body, mtimeMs: r.mtimeMs }))
    const last = items[items.length - 1].rel
    const run = writeMany(store, items, 'Đổi', now).catch(e => e)
    await new Promise(r => setTimeout(r, 30))
    await writeFile(join(dir, last), '---\nho_ten: x\ntrang_thai: Tín hữu\n---\nViết trong Obsidian.\n')
    await store.refresh() // the watcher catching up mid-batch
    await run
    expect(await read(last)).toContain('Viết trong Obsidian.')
  }, 30_000)

  // Same file twice: the first write changes its mtime, so the second item is "changed since read" after 1 file was written.
  test('an outside edit seen after part of the batch was written: note_changed names the notes left, the saved file stays', async () => {
    const r = listNotes(store, 'Người').find(x => x.rel === rels[0])!
    const items = [{ rel: rels[0], data: { ho_ten: 'y' }, body: '', mtimeMs: r.mtimeMs }, { rel: rels[0], data: { ho_ten: 'z' }, body: '', mtimeMs: r.mtimeMs }]
    const err: any = await writeMany(store, items, 'Đổi', now).catch(e => e)
    expect(err.message).toBe('note_changed')
    expect(err.notes).toEqual([rels[0]])
    expect(await read(rels[0])).toContain('ho_ten: y')
    expect(await logLines()).toBe(1)
  })

  // gop-y-1 decision 6 changed this: the note is named, and as many notes as were sent (the screen reads "nothing saved" from that).
  test('an outside edit before anything was written: note_changed names every note sent (nothing saved)', async () => {
    const items = [{ rel: rels[0], data: { ho_ten: 'y' }, body: '', mtimeMs: 1 }]
    const err: any = await writeMany(store, items, 'Đổi', now).catch(e => e)
    expect(err.message).toBe('note_changed')
    expect(err.notes).toEqual([rels[0]])
  })

  test('nothing to change: 0 and no log line', async () => {
    expect(await writeMany(store, rels.map(rel => ({ rel, data: { ho_ten: 'x', trang_thai: 'Tín hữu' }, body: '' })), 'Đổi', now)).toBe(0)
    expect(await logLines()).toBe(0)
  })
})

test('a new note that already exists shows the new-note sentence', () => {
  const e = new Error(`Error invoking remote method 'church:createNote': Error: ${encodeError(new Error('exists')).message}`)
  expect(plainError(e, 'create').text).toBe('Đã có một ghi chú tên này. Hãy thêm năm sinh hoặc một chữ ngắn để phân biệt.')
  expect(plainError(e, 'note').text).toBe('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
})

// T-81 findings 2-3 (T-87): the bridge create refuses odd person names too, with the codes the Thêm người page explains.
test('createNote refuses dot names, Windows names, a dot at the end and over-long person names, and leaves nothing', async () => {
  const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
  const before = await tree()
  for (const rel of ['Người/..md', 'Người/...md', 'Người/CON.md', 'Người/nul.md', 'Người/COM1.md', 'Người/Lê Thị Mai..md', 'Người/Lê Thị Mai .md'])
    await expect(createNote(store, rel, { ho_ten: 'x' }, '', 'Thêm', now), rel).rejects.toThrow('bad_name')
  await expect(createNote(store, `Người/${'x'.repeat(430)}.md`, { ho_ten: 'x' }, '', 'Thêm', now)).rejects.toThrow('too_long')
  expect(await tree()).toEqual(before)
  expect(await logLines()).toBe(0)
})

test('the create sentences say which characters a name cannot hold, and that a name is too long', () => {
  const bad = plainError(encodeError(new Error('bad_name')), 'create').text
  for (const c of [':', '*', '?', 'CON', 'dấu chấm']) expect(bad).toContain(c)
  expect(bad).not.toContain('thư mục')
  expect(plainError(encodeError(new Error('too_long')), 'create').text).toContain('quá dài')
})

// docs/plans/plan-4.md decision 9 (T-106): a family or Chi phái directly in its folder follows the person-name rules.
test('createNote checks a family or Chi phái name like a person name and leaves nothing', async () => {
  const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
  const before = await tree()
  for (const rel of ['Gia đình/CON.md', 'Chi phái/lpt1.md', 'Gia đình/Gia đình An..md'])
    await expect(createNote(store, rel, { ten: 'x' }, '', 'Lập', now), rel).rejects.toThrow('bad_name')
  await expect(createNote(store, `Gia đình/${'Nguyễn '.repeat(20).trim()}.md`, { ten: 'x' }, '', 'Lập', now)).rejects.toThrow('too_long')
  expect(await tree()).toEqual(before)
  await createNote(store, 'Gia đình/Gia đình Lê Thị Mai.md', { ten: 'Gia đình Lê Thị Mai' }, '', 'Lập gia đình: [[Gia đình Lê Thị Mai]]', now)
  await expect(createNote(store, 'Gia đình/Gia đình Lê Thị Mai.md', { ten: 'Khác' }, '', 'Lập', now)).rejects.toThrow('exists')
  expect(plainError(encodeError(new Error('exists')), 'group').text).toBe('Đã có một gia đình hoặc Chi phái tên này. Hãy đặt tên khác, ví dụ thêm tên đường hoặc một chữ ngắn để phân biệt. Không có gì bị ghi đè.')
  expect(plainError(encodeError(new Error('too_long')), 'group').text).toBe('Tên quá dài. Tên chỉ được dài tối đa 120 chữ cái. Hãy rút ngắn rồi bấm Lưu lại.')
  expect(await logLines()).toBe(1)
})
