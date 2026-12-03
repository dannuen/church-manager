// T-78 Reviewer probe tests for commits 1434627 (T-77) and 0e67038 (T-82). Fake data in the temp folder only (CONSTITUTION 13).
// Run: npx vitest run --config evidence/T-78/vitest.config.ts
// Each test states what a SAFE app does. A failing test would be the proof of a finding.
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeMany, listNotes, saveNote, createNote } from '../../src/main/writer'
import { savePrivate, readPrivate } from '../../src/main/private'
import { watchVault } from '../../src/main/watch'
import { renameItem, LISTS, defaultListFiles } from '../../src/core/lists'
import { personFileName } from '../../src/core/people'
import { birthdayDays } from '../../src/core/week'
import { serializeNote } from '../../src/core/note'
import { encodeError, plainManyError, plainError } from '../../src/shared/errors'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const rel = (i: number) => `Người/Người ${String(i).padStart(3, '0')}.md`
const person = (i: number) => `---\nho_ten: Người ${i}\ndien_thoai: "0900"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2001"\n---\nGhi chú ${i}.\n`
const tree = async () => (await readdir(dir, { recursive: true })).map(String).map(s => s.replace(/\\/g, '/').normalize('NFC')).sort()
const rec = (r: string) => listNotes(store, r.split('/')[0]).find(x => x.rel === r.normalize('NFC'))

async function church(n: number) {
  dir = await mkdtemp(join(tmpdir(), 'cm-t78-'))
  await mkdir(join(dir, 'Người')); await mkdir(join(dir, 'Danh sách'))
  for (const f of defaultListFiles()) await writeFile(join(dir, f.rel), serializeNote(null, f.data, ''), 'utf8')
  for (let i = 0; i < n; i++) await writeFile(join(dir, rel(i)), person(i))
  store = new VaultStore(dir)
  await store.load()
}
afterEach(() => rm(dir, { recursive: true, force: true }))

test('A: the bridge creates nothing outside Người/ and nothing below it', async () => {
  await church(1)
  const before = await tree()
  const nfd = (s: string) => s.normalize('NFD')
  const bad = [
    '../x.md', '../../x.md', 'Người/../x.md', 'Người/../Danh sách/x.md', 'Người/sub/x.md', 'Người/sub/../x.md',
    'Người\\x.md', 'Người/a\\b.md', '..\\x.md', 'Người\\..\\x.md',
    nfd('Người/../x.md'), nfd('Người/sub/x.md'), nfd('Người') + '/sub/x.md', 'NGƯỜI/sub/x.md', nfd('NGƯỜI/sub/x.md'), 'người/sub/x.md',
    'Người/./x.md', 'Người//x.md', './Người/sub/x.md', 'Người /sub/x.md', 'Người./sub/x.md', '/x.md', 'C:/x.md', 'Người/x.md:s.md',
    '_app/x.md', '_log/x.md', 'Người/../_app/x.md'
  ]
  const got: Record<string, string> = {}
  for (const r of bad) got[JSON.stringify(r)] = await createNote(store, r, { ho_ten: 'x' }, '', 'Thêm người x', now).then(() => 'CREATED', e => e.message)
  console.log('A:', got)
  expect(Object.values(got).filter(v => v !== 'bad_path' && v !== 'bad_name')).toEqual([])
  expect(await tree()).toEqual(before)
  // A real name typed in NFD is not refused by mistake, and lands directly in Người/.
  await createNote(store, nfd('Người/Lê Thị Mai.md'), { ho_ten: 'Lê Thị Mai' }, '', 'Thêm người Lê Thị Mai', now)
  expect((await tree()).filter(f => !before.includes(f) && !f.startsWith('_log'))).toEqual(['Người/Lê Thị Mai.md'])
})

test('B: core refuses a name that is a path', () => {
  for (const n of ['a/b', 'a\\b', '../x', '..\\x', 'Lê Thị Mai/Hoa'.normalize('NFD'), 'x (Q7/8)'])
    expect(() => personFileName(n, 'unknown', new Set()), n).toThrow('bad_name')
  expect(personFileName('Lê Thị Mai', 'unknown', new Set())).toBe('Lê Thị Mai')
})

test('C: a save right after the app’s own write is not refused, also after the watcher has seen that write', async () => {
  await church(1)
  const stop = watchVault(store, () => {}, 300)
  try {
    const L = LISTS.chuc_vu.rel
    expect(await saveNote(store, L, { muc: ['A'], an: [] }, '', 'Thêm chức vụ A', rec(L)!.mtimeMs, now)).toBe('written')
    const m1 = rec(L)!.mtimeMs // what the screen reloads right after its save
    await sleep(1200) // the watcher reads the app's own write
    expect(rec(L)!.mtimeMs).toBe(m1)
    expect(await saveNote(store, L, { muc: ['A', 'B'], an: [] }, '', 'Thêm chức vụ B', m1, now)).toBe('written')
    // Thêm người, then a save of that new note with the copy the screen reloaded.
    await createNote(store, 'Người/Mới.md', { ho_ten: 'Mới' }, '', 'Thêm người Mới', now)
    const m2 = rec('Người/Mới.md')!.mtimeMs
    await sleep(1200)
    expect(await saveNote(store, 'Người/Mới.md', { ho_ten: 'Mới', gioi_tinh: 'Nữ' }, '', 'Sửa Mới', m2, now)).toBe('written')
    const log = await read('_log/2026-11.md')
    console.log('C log:', log)
    expect(log).not.toContain('Sửa ngoài ứng dụng')
  } finally { stop() }
}, 30_000)

test('D: a note made by Thêm người is covered: an Obsidian edit main has read is not written over', async () => {
  await church(0)
  await createNote(store, 'Người/Mới.md', { ho_ten: 'Mới' }, '', 'Thêm người Mới', now)
  const seen = rec('Người/Mới.md')!.mtimeMs
  await sleep(30)
  await writeFile(join(dir, 'Người/Mới.md'), '---\nho_ten: Mới\n---\nViết trong Obsidian.\n')
  await store.refresh()
  await expect(saveNote(store, 'Người/Mới.md', { ho_ten: 'Mới', gioi_tinh: 'Nữ' }, '', 'Sửa', seen, now)).rejects.toThrow('note_changed')
  expect(await read('Người/Mới.md')).toContain('Viết trong Obsidian.')
  // The screen saw no file (null) but one is there: refused too. A missing mtime over IPC counts as null.
  await expect(saveNote(store, 'Người/Mới.md', { ho_ten: 'x' }, '', 'Sửa', null, now)).rejects.toThrow('note_changed')
  await expect(saveNote(store, 'Người/Mới.md', { ho_ten: 'x' }, '', 'Sửa', undefined as any, now)).rejects.toThrow('note_changed')
  expect(await read('Người/Mới.md')).toContain('Viết trong Obsidian.')
})

test('E: private save refuses when the file is not the text the screen read', async () => {
  await church(0)
  const hub = join(dir, 'hub')
  await savePrivate(hub, 'c1', 'Người/A.md', 'một', now, '')
  await expect(savePrivate(hub, 'c1', 'Người/A.md', 'ba', now, '')).rejects.toThrow('note_changed') // screen saw none
  await expect(savePrivate(hub, 'c1', 'Người/A.md', 'ba', now, 'cũ')).rejects.toThrow('note_changed')
  expect(await readPrivate(hub, 'c1', 'Người/A.md')).toBe('một')
  await savePrivate(hub, 'c1', 'Người/A.md', 'hai', now, 'một')
  expect(await readPrivate(hub, 'c1', 'Người/A.md')).toBe('hai')
})

test('G: the part-way sentence shows only when some files were saved (real mid-batch edit, no watcher)', async () => {
  await church(300)
  const p = renameItem('trang_thai', rec(LISTS.trang_thai.rel), listNotes(store, 'Người'), 'Tín hữu', 'Tín hữu chính thức')
  const run = writeMany(store, p.items, p.logText, now).then(() => null, e => e)
  // Wait until a file in the middle is written: the batch is past its first check. Main's cache is asked, not the disk:
  // reading a file while the app renames over it makes Windows refuse the app's write (note_locked), which is not this test.
  let over = false
  run.then(() => { over = true })
  while (!over && !store.get(rel(150))!.note!.raw.includes('chính thức')) await sleep(1)
  await writeFile(join(dir, rel(299)), person(299).replace('Ghi chú 299.', 'Sửa ngoài.'))
  const err: any = await run
  const saved = (await Promise.all([...Array(300)].map((_, i) => read(rel(i))))).filter(t => t.includes('chính thức')).length
  const text = err ? plainManyError(new Error(encodeError(err).message), p.items.length).text : '(no error)'
  console.log('G: saved', saved, '| error', err?.message, '| notes', err?.notes?.length, '| text:', text)
  expect(await read(rel(299))).toContain('Sửa ngoài.')
  expect(err?.message, 'this run did not reach the part-way state; run again').toBe('note_changed')
  expect(saved).toBeGreaterThan(0)
  if (err && saved > 0) { expect(text).toMatch(/^Đã lưu một phần/); expect(text).toContain('Người 299'); expect(text).not.toContain('chưa thay đổi gì') }
  if (err && saved === 0) expect(text).toContain('chưa thay đổi gì')
  // Nothing saved: the old sentence, never "Đã lưu một phần".
  const stale: any = await writeMany(store, [{ rel: rel(0), data: { ho_ten: 'y' }, body: '', mtimeMs: 1 }, { rel: rel(1), data: { ho_ten: 'y' }, body: '', mtimeMs: 1 }], 'Đổi', now).catch(e => e)
  expect(plainManyError(new Error(encodeError(stale).message), 2).text).toBe(plainError(new Error('cm:note_changed'), 'note').text)
  expect(plainManyError(new Error(encodeError(stale).message), 2).text).toContain('chưa thay đổi gì')
  // No raw error text reaches the screen.
  expect(encodeError(err ?? stale).message).toMatch(/^cm:note_changed/)
}, 60_000)

test('H: 29 February: once on the 28 February week in a year without one, once in a leap year', () => {
  const daysWith = (year: number) => {
    const out: string[] = []
    for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = new Date(year, d.getMonth(), d.getDate() + 1))
      if (birthdayDays(d).has('02-29')) out.push(`${d.getMonth() + 1}-${d.getDate()}`)
    return out
  }
  console.log('H:', { 2027: daysWith(2027), 2028: daysWith(2028), 2026: daysWith(2026), 2100: daysWith(2100) })
  expect(daysWith(2027)).toEqual(['2-22', '2-23', '2-24', '2-25', '2-26', '2-27', '2-28']) // Monday 22 to Sunday 28 February 2027
  expect(daysWith(2028)).toEqual(['2-28', '2-29', '3-1', '3-2', '3-3', '3-4', '3-5']) // the one week that holds 29 February 2028
  expect(daysWith(2026)).toEqual(['2-23', '2-24', '2-25', '2-26', '2-27', '2-28', '3-1'])
  expect(daysWith(2100)).toHaveLength(7) // 2100 has no 29 February
  // 28 February birthdays are not affected, and the set holds 7 or 8 entries, never a doubled day.
  expect(birthdayDays(new Date(2027, 1, 28)).size).toBe(8)
  expect(birthdayDays(new Date(2028, 1, 28)).size).toBe(7)
  expect(birthdayDays(new Date(2028, 1, 27)).has('02-29')).toBe(false) // Sunday 27 Feb 2028: the week before
})
