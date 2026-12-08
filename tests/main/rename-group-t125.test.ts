// T-125 (T-121 findings 1 and 2): Đổi tên of a family or Chi phái, the page helper run on the real main writer.
// A name main refuses is refused before anything is saved; a blank name is refused; a refusal after `ten` was saved puts
// it back; typing the file's own name repairs a wrong `ten`. Fake vault in the temp folder only (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, listNotes, renameNote } from '../../src/main/writer'
import { encodeError } from '../../src/shared/errors'
import { renameGroup, moveGroupFile, type RenameApi, type Pending } from '../../src/renderer/rename-group'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const F = 'Gia đình/Gia đình Lê.md', C = 'Chi phái/Chi phái 1.md'
const FAM = '---\r\nten: Gia đình Lê\r\n# giữ dòng này\r\ndia_chi: "3 Lý Thái Tổ"\r\nchi_phai:\r\n  - ten: "[[Chi phái 1]]"\r\n    tu: 2010\r\n---\r\nGhi chú.\r\n'
const CP = '---\nten: Chi phái 1\ntruong: []\n---\n'
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const logs = async () => { let s = ''; for (const f of await readdir(join(dir, '_log')).catch(() => [])) s += await read(`_log/${f}`); return s }
const rec = (rel: string) => listNotes(store, rel.split('/')[0]).find(r => r.rel === rel)!
// The bridge as the screen sees it: errors arrive encoded (cm:<code>|notes), as from ipcMain.
const wrap = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A) => { try { return await f(...a) } catch (e) { throw encodeError(e) } }
let api: RenameApi
let pending: Pending

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t125-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Danh sách', 'Tài liệu']) await mkdir(join(dir, f))
  await writeFile(join(dir, F), FAM)
  await writeFile(join(dir, C), CP)
  await writeFile(join(dir, 'Danh sách', 'Chức vụ.md'), '---\nmuc: [Chấp sự]\n---\n')
  await writeFile(join(dir, 'Tài liệu', 'Ghi chép.md'), 'Xem [[Gia đình Lê]] và [[Chi phái 1]].\n')
  store = new VaultStore(dir)
  await store.load()
  api = {
    notes: async (folder: string) => listNotes(store, folder),
    saveNote: wrap((rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null) => saveNote(store, rel, data, body, logText, mtimeMs, now)),
    renameNote: wrap((a: string, b: string) => renameNote(store, a, b, now))
  }
  pending = {}
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test('a name only another folder uses (a list note, a document) is refused before ten is saved', async () => {
  for (const [rel, name] of [[F, 'Chức vụ'], [F, 'ghi chép'], [C, 'Chức vụ'], [C, 'Gia đình Lê']] as const) {
    const before = await read(rel)
    const res = await renameGroup(api, pending, rec(rel), name, `Sửa ${rel}`, [])
    expect(res.error?.text, name).toBe('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
    expect(await read(rel)).toBe(before)
  }
  expect(await logs()).toBe('')
  expect(pending).toEqual({})
})

test('a blank or space-only name is refused with the bad_name sentence; nothing is saved', async () => {
  for (const name of ['', '   ', '\t ']) {
    const res = await renameGroup(api, pending, rec(F), name, 'Sửa gia đình [[Gia đình Lê]]', [])
    expect(res.error?.text).toMatch(/^Tên không được có các ký tự/)
  }
  expect(await read(F)).toBe(FAM)
  expect(await logs()).toBe('')
})

test('a Chi phái known only from links is a taken name', async () => {
  const res = await renameGroup(api, pending, rec(C), 'chi phái lẻ', 'Sửa Chi phái [[Chi phái 1]]', ['Chi phái Lẻ'])
  expect(res.error?.text).toMatch(/^Đã có ghi chú tên này/)
  expect(await read(C)).toBe(CP)
})

test('main refusing after the page check passed (a note made meanwhile) puts the old ten back', async () => {
  // The page's list of notes is from before the other note was made.
  const stale = listNotes(store, '')
  await writeFile(join(dir, 'Tài liệu', 'Mới.md'), 'x\n'); await store.reread('Tài liệu/Mới.md')
  const res = await renameGroup({ ...api, notes: async f => (f === '' ? stale : listNotes(store, f)) }, pending, rec(F), 'Mới', 'Sửa gia đình [[Gia đình Lê]]', [])
  expect(res.error?.text).toBe('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
  expect(await read(F)).toBe(FAM)
  expect(pending).toEqual({})
})

test('typing the file name back repairs a ten left wrong by an earlier stop', async () => {
  await saveNote(store, F, { ...rec(F).data, ten: 'Chức vụ' }, rec(F).body, 'x', rec(F).mtimeMs, now) // what T-107 left behind
  pending[F] = { from: F, to: 'Gia đình/Chức vụ.md', error: { text: 'old', retry: false } }
  const res = await renameGroup(api, pending, rec(F), 'Gia đình Lê', 'Sửa gia đình [[Gia đình Lê]]', [])
  expect(res).toEqual({ to: F })
  expect(await read(F)).toBe(FAM)
  expect(pending).toEqual({})
})

test('a good rename saves ten, moves the file and follows the links', async () => {
  const res = await renameGroup(api, pending, rec(F), '  Gia đình Lê Mới ', 'Sửa gia đình [[Gia đình Lê]]', [])
  expect(res).toEqual({ to: 'Gia đình/Gia đình Lê Mới.md' })
  expect(await read('Gia đình/Gia đình Lê Mới.md')).toBe(FAM.replace('ten: Gia đình Lê\r', 'ten: Gia đình Lê Mới\r'))
  expect(await read('Tài liệu/Ghi chép.md')).toBe('Xem [[Gia đình Lê Mới]] và [[Chi phái 1]].\n')
})

test('main renameNote refuses an empty or space-only name with bad_name and changes nothing', async () => {
  for (const to of ['Gia đình/.md', 'Gia đình/   .md', 'Chi phái/ .md']) {
    const from = to.startsWith('Chi') ? C : F
    await expect(renameNote(store, from, to, now), to).rejects.toThrow('bad_name')
  }
  expect(await read(F)).toBe(FAM)
  expect(await read(C)).toBe(CP)
})

// T-268 (GOAL 4b): PersonPage moves its file with moveGroupFile too. It passes only renameNote and the label `Họ tên`.
test('moveGroupFile for a person: a stop keeps the Họ tên sentence under the old name, Thử lại finishes it', async () => {
  const P = 'Người/An.md', P2 = 'Người/An Mới.md'
  await writeFile(join(dir, P), '---\nho_ten: An Mới\n---\n')
  await store.load()
  const locked = { renameNote: async () => { throw new Error('cm:note_locked|Người/An.md') } }
  expect(await moveGroupFile(locked, pending, P, P, P2, 'Họ tên')).toBeInstanceOf(Error)
  expect(pending[P].error.text).toMatch(/^Đã lưu một phần\. Họ tên mới đã được lưu/)
  expect(pending[P].error.retry).toBe(true)
  expect(await moveGroupFile({ renameNote: api.renameNote }, pending, P, P, P2, 'Họ tên')).toBeNull()
  expect(pending).toEqual({})
  expect(await read(P2)).toBe('---\nho_ten: An Mới\n---\n')
})
