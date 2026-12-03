// T-75 Reviewer proof tests for commit 7106bf6 (T-64). Fake data in the temp folder only (CONSTITUTION 13).
// Run: npx vitest run --config evidence/T-75/vitest.config.ts
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { mkdtemp, mkdir, writeFile, readFile, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeMany, listNotes } from '../../src/main/writer'
import { watchVault } from '../../src/main/watch'
import { renameItem, LISTS, defaultListFiles } from '../../src/core/lists'
import { serializeNote } from '../../src/core/note'
import { encodeError, plainManyError } from '../../src/shared/errors'

const now = new Date(2026, 10, 29, 9, 30)
const LOG = '_log/2026-11.md'
let dir: string
let store: VaultStore
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const logLines = () => read(LOG).then(t => t.split('\n').filter(l => l.startsWith('- ')), () => [] as string[])
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const rel = (i: number) => `Người/Người ${String(i).padStart(3, '0')}.md`
const person = (i: number) => `---\nho_ten: Người ${i}\ndien_thoai: "0900"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2001"\n---\nGhi chú ${i}.\n`

async function church(n: number) {
  dir = await mkdtemp(join(tmpdir(), 'cm-t75-'))
  await mkdir(join(dir, 'Người')); await mkdir(join(dir, 'Danh sách'))
  for (const f of defaultListFiles()) await writeFile(join(dir, f.rel), serializeNote(null, f.data, ''), 'utf8')
  for (let i = 0; i < n; i++) await writeFile(join(dir, rel(i)), person(i))
  store = new VaultStore(dir)
  await store.load()
}
// What ListsPage.rename does: the plan is built from the lists the screen holds at that moment.
const plan = () => renameItem('trang_thai', listNotes(store, 'Danh sách').find(r => r.rel === LISTS.trang_thai.rel), listNotes(store, 'Người'), 'Tín hữu', 'Tín hữu chính thức')

afterEach(() => rm(dir, { recursive: true, force: true }))

test('F1a: an Obsidian edit the watcher has already read is not written over by a rename built before it', async () => {
  await church(3)
  const p = plan() // the screen's snapshot
  const edited = person(1).replace('"0900"', '"0911222333"').replace('Ghi chú 1.', 'Ghi chú 1.\nMục sư vừa viết thêm trong Obsidian.')
  await sleep(20)
  await writeFile(join(dir, rel(1)), edited) // the edit in Obsidian
  await store.refresh() // what watch.ts does 300 ms later
  await writeMany(store, p.items, p.logText, now).catch(() => {}) // a refusal is fine
  const after = await read(rel(1))
  expect(after).toContain('0911222333')
  expect(after).toContain('Mục sư vừa viết thêm trong Obsidian.')
})

test('F1b: the same with the real watcher, an edit made WHILE a 400-person rename runs', async () => {
  await church(400)
  const stop = watchVault(store, () => {}, 300)
  try {
    const p = plan()
    const last = rel(399)
    const run = writeMany(store, p.items, p.logText, now).then(n => `written ${n}`, e => `error ${e.message}`)
    await sleep(60)
    await writeFile(join(dir, last), person(399).replace('Ghi chú 399.', 'Ghi chú 399.\nMục sư vừa viết thêm trong Obsidian.'))
    const result = await run
    await sleep(2500)
    const after = await read(last)
    console.log('F1b result:', result, '| edit kept:', after.includes('viết thêm'), '| log:', await logLines())
    expect(after).toContain('Mục sư vừa viết thêm trong Obsidian.')
  } finally { stop() }
}, 120_000)

test('F2: a rename finished with Thử lại after a part-way stop leaves ONE log line', async () => {
  await church(4)
  const p = plan()
  await chmod(join(dir, rel(2)), 0o444) // held by another program
  let err: any
  try { err = await writeMany(store, p.items, p.logText, now).catch(e => e) } finally { await chmod(join(dir, rel(2)), 0o666) }
  expect(err.message).toBe('note_locked')
  expect(plainManyError(new Error(encodeError(err).message), p.items.length).text).toMatch(/^Đã lưu một phần/)
  expect(await read(LISTS.trang_thai.rel)).toContain('- Tín hữu\n') // list file last: still the old name
  const again = plan() // Thử lại builds the plan again from the files
  expect(again.items.map(i => i.rel)).toEqual([rel(2), rel(3), LISTS.trang_thai.rel])
  await writeMany(store, again.items, again.logText, now)
  for (let i = 0; i < 4; i++) expect(await read(rel(i))).toContain('ten: Tín hữu chính thức')
  expect(await read(LISTS.trang_thai.rel)).toContain('- Tín hữu chính thức')
  expect(await logLines()).toHaveLength(1)
})

test('F3: an edit seen part-way (no watcher yet) does not make the screen say "nothing changed"', async () => {
  await church(300)
  const p = plan()
  const run = writeMany(store, p.items, p.logText, now).then(() => null, e => e)
  await sleep(60)
  await writeFile(join(dir, rel(299)), person(299).replace('Ghi chú 299.', 'Sửa ngoài.'))
  const err: any = await run
  const written = (await Promise.all(Array.from({ length: 300 }, (_, i) => read(rel(i))))).filter(t => t.includes('chính thức')).length
  console.log('F3 error:', err?.message, '| people files already renamed:', written, '| list file renamed:', (await read(LISTS.trang_thai.rel)).includes('chính thức'))
  expect(await read(rel(299))).toContain('Sửa ngoài.')
  if (err && written > 0) expect(plainManyError(new Error(encodeError(err).message), p.items.length).text).not.toMatch(/chưa thay đổi gì/)
}, 120_000)

test('F4: a list item that is not text survives a rename of another item', async () => {
  await church(0)
  await writeFile(join(dir, LISTS.chuc_vu.rel), '---\nmuc:\n  - Mục sư\n  - 2020\n  - Trưởng lão\nan: []\n---\n')
  await store.refresh()
  const listRec = listNotes(store, 'Danh sách').find(r => r.rel === LISTS.chuc_vu.rel)
  const p = renameItem('chuc_vu', listRec, [], 'Trưởng lão', 'Trưởng lão hội')
  await writeMany(store, p.items, p.logText, now)
  expect(await read(LISTS.chuc_vu.rel)).toContain('2020')
})

test('F5: core renameItem refuses an empty or a taken new name by itself', async () => {
  await church(2)
  const people = listNotes(store, 'Người'), listRec = listNotes(store, 'Danh sách').find(r => r.rel === LISTS.trang_thai.rel)
  expect(() => renameItem('trang_thai', listRec, people, 'Tín hữu', '  ')).toThrow()
  expect(() => renameItem('trang_thai', listRec, people, 'Tín hữu', 'Khách')).toThrow()
})
