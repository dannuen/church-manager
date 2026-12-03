// T-126 Reviewer probes for T-125 (3155cca) and T-109 (001a712), on the real main writer. Run from the project folder:
//   npx vitest run --config evidence/T-126/vitest.config.ts
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, createNote, listNotes, renameNote } from '../../src/main/writer'
import { encodeError } from '../../src/shared/errors'
import { renameGroup, moveGroupFile, type RenameApi, type Pending } from '../../src/renderer/rename-group'
import { parseFamily, familyGroups, endsBefore, openSince } from '../../src/core/families'
import { gatherChiPhai, setLeader } from '../../src/core/chiphai'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import { makeFakeChurch } from '../../scripts/fake-church'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string, store: VaultStore, api: RenameApi, pending: Pending
const F = 'Gia đình/Gia đình Lê.md', F2 = 'Gia đình/Gia đình Cũ.md', C = 'Chi phái/Chi phái 1.md'
const FAM = '---\r\nten: Gia đình Lê\r\n# giữ dòng này\r\nkhoa_la: 007\r\ndia_chi: "3 Lý Thái Tổ"\r\nchi_phai:\r\n  - ten: "[[Chi phái 2]]"\r\n    tu: 2001\r\n    den: "2010"\r\n    la: x\r\n  - ten: "[[Chi phái 1]]"\r\n    tu: 2010\r\nthanh_vien:\r\n  - nguoi: "[[An]]"\r\n    vai: Chủ hộ\r\n---\r\nGhi chú.\r\n'
const FAM2 = '---\nten: Gia đình Cũ\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: "1999"\n    den: "2005"\n  - ten: "[[Chi phái 2]]"\n    tu: "2005"\nthanh_vien:\n  - nguoi: "[[Bình]]"\n    vai: Chủ hộ\n---\n'
const CP = '---\r\nten: Chi phái 1\r\n# ghi chú tay\r\nmau: "đỏ"\r\ntruong:\r\n  - nguoi: "[[An]]"\r\n    tu: 2015\r\n    den: "2020"\r\n    ly_do: chuyển đi\r\n  - nguoi: "[[Bình]]"\r\n    tu: 2020\r\nso: 007\r\n---\r\nGhi chú Chi phái.\r\n'
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const logs = async () => { let s = ''; for (const f of await readdir(join(dir, '_log')).catch(() => [])) s += await read(`_log/${f}`); return s }
const rec = (rel: string) => listNotes(store, rel.split('/')[0]).find(r => r.rel === rel)!
const wrap = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A) => { try { return await f(...a) } catch (e) { throw encodeError(e) } }
const save = wrap((rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null) => saveNote(store, rel, data, body, logText, mtimeMs, now))
const changed = (a: string, b: string) => { const x = a.split('\n'), y = new Set(b.split('\n')); const z = new Set(x); return { gone: x.filter(l => !y.has(l)), added: b.split('\n').filter(l => !z.has(l)) } }

async function setup(extra: Record<string, string> = {}) {
  dir = await mkdtemp(join(tmpdir(), 'cm-t126-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Danh sách', 'Tài liệu']) await mkdir(join(dir, f))
  const files: Record<string, string> = { [F]: FAM, [F2]: FAM2, [C]: CP, 'Chi phái/Chi phái 2.md': '---\nten: Chi phái 2\ntruong: []\n---\n',
    'Người/An.md': '---\nho_ten: An\n---\n', 'Người/Bình.md': '---\nho_ten: Bình\n---\n', 'Người/Chi.md': '---\nho_ten: Chi\n---\n',
    'Danh sách/Chức vụ.md': '---\nmuc: [Chấp sự]\n---\n', 'Tài liệu/Ghi chép.md': 'Xem [[Gia đình Lê]] và [[Chi phái 1]] và [[Chi phái 1|nhóm một]].\n', ...extra }
  for (const [rel, text] of Object.entries(files)) await writeFile(join(dir, rel), text)
  store = new VaultStore(dir); await store.load()
  api = { notes: async (folder: string) => listNotes(store, folder), saveNote: save, renameNote: wrap((a: string, b: string) => renameNote(store, a, b, now)) }
  pending = {}
}
afterEach(async () => { for (const f of ['Tài liệu/Ghi chép.md', F, F2]) await chmod(join(dir, f), 0o666).catch(() => {}); await rm(dir, { recursive: true, force: true }) })

test('1 Chi phái good rename: links in families (old entries too), a document and an alias follow; only link lines and ten change; tu/den, unknown fields, CRLF kept', async () => {
  await setup()
  const res = await renameGroup(api, pending, rec(C), '  Chi phái Một ', 'Sửa Chi phái [[Chi phái 1]]', [])
  expect(res).toEqual({ to: 'Chi phái/Chi phái Một.md' })
  expect(pending).toEqual({})
  expect(changed(FAM, await read(F))).toEqual({ gone: ['  - ten: "[[Chi phái 1]]"\r'], added: ['  - ten: "[[Chi phái Một]]"\r'] })
  expect(changed(FAM2, await read(F2))).toEqual({ gone: ['  - ten: "[[Chi phái 1]]"'], added: ['  - ten: "[[Chi phái Một]]"'] })
  expect(changed(CP, await read('Chi phái/Chi phái Một.md'))).toEqual({ gone: ['ten: Chi phái 1\r'], added: ['ten: Chi phái Một\r'] })
  expect(await read('Tài liệu/Ghi chép.md')).toBe('Xem [[Gia đình Lê]] và [[Chi phái Một]] và [[Chi phái Một|nhóm một]].\n')
  const fams = listNotes(store, 'Gia đình').map(parseFamily)
  const g = gatherChiPhai(listNotes(store, 'Chi phái'), fams)
  expect(g.map(x => [x.cp.name, x.families.length, x.people.length, !!x.cp.rec])).toEqual([['Chi phái 2', 1, 1, true], ['Chi phái Một', 1, 1, true]])
})

test('2 family good rename: links follow, only the ten line changes', async () => {
  await setup()
  const res = await renameGroup(api, pending, rec(F), 'Gia đình Lê Văn', 'Sửa gia đình [[Gia đình Lê]]', [])
  expect(res.to).toBe('Gia đình/Gia đình Lê Văn.md')
  expect(changed(FAM, await read('Gia đình/Gia đình Lê Văn.md'))).toEqual({ gone: ['ten: Gia đình Lê\r'], added: ['ten: Gia đình Lê Văn\r'] })
  expect(await read('Tài liệu/Ghi chép.md')).toContain('[[Gia đình Lê Văn]]')
})

test('3 refused names save nothing: blank, a name any note uses (any folder, other case, NFD), a link-only Chi phái, bad characters', async () => {
  await setup()
  for (const rel of [F, C]) {
    for (const name of ['', '  ', 'Chức vụ', 'chức vụ', 'GHI CHÉP', 'An', 'Chi phái 2'.normalize('NFD'), 'Gia đình Cũ', 'Chi phái 9', 'a:b', 'a/b', 'a\\b', 'CON', 'x.', '[[x]]']) {
      const before = await read(rel)
      const res = await renameGroup(api, pending, rec(rel), name, 'Sửa', ['Chi phái 9'])
      expect(res.error, `${rel} <- ${JSON.stringify(name)}`).toBeTruthy()
      expect(res.to).toBeUndefined()
      expect(await read(rel), name).toBe(before)
    }
  }
  expect(pending).toEqual({})
  expect(await logs()).toBe('')
})

test('4 main refuses after ten was saved (a note made between the check and the rename): old ten is back byte for byte, file not moved', async () => {
  await setup()
  // The page check sees an older list: the document "Mới" is hidden from notes('') but is in main.
  await writeFile(join(dir, 'Tài liệu', 'Mới.md'), 'x\n'); await store.load()
  const racy: RenameApi = { ...api, notes: async f => (await api.notes(f)).filter(x => f !== '' || x.name !== 'Mới') }
  for (const [rel, text] of [[F, FAM], [C, CP]] as const) {
    const res = await renameGroup(racy, pending, rec(rel), 'Mới', 'Sửa X', [])
    expect(res.error?.text).toBe('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
    expect(await read(rel)).toBe(text)
  }
  expect(pending).toEqual({})
  console.log('RESTORE LOG LINES\n' + await logs())
})

test('5 part-way stop (a linking note is read-only): ten is new, file not moved, Thử lại finishes; typing the file name instead repairs ten', async () => {
  await setup()
  await chmod(join(dir, 'Tài liệu/Ghi chép.md'), 0o444)
  const res = await renameGroup(api, pending, rec(C), 'Chi phái Một', 'Sửa Chi phái [[Chi phái 1]]', [])
  expect(res).toEqual({})
  console.log('PART-WAY', JSON.stringify(pending))
  expect(pending[C]?.error.retry).toBe(true)
  expect(await read(C)).toContain('ten: Chi phái Một')
  expect((await readdir(join(dir, 'Chi phái'))).sort()).toEqual(['Chi phái 1.md', 'Chi phái 2.md'])
  expect(await read(F)).toBe(FAM) // no family touched yet
  // Way A: typing the file's own name repairs ten and clears the sentence.
  const rep = await renameGroup(api, pending, rec(C), 'Chi phái 1', 'Sửa Chi phái [[Chi phái 1]]', [])
  expect(rep).toEqual({ to: C }); expect(pending).toEqual({})
  expect(await read(C)).toBe(CP)
  // Way B: stop again, unlock, Thử lại.
  expect(await renameGroup(api, pending, rec(C), 'Chi phái Một', 'Sửa', [])).toEqual({})
  await chmod(join(dir, 'Tài liệu/Ghi chép.md'), 0o666)
  expect(await moveGroupFile(api, pending, C, pending[C].from, pending[C].to)).toBeNull()
  expect(pending).toEqual({})
  expect(await read(F)).toContain('[[Chi phái Một]]')
  expect(await read('Tài liệu/Ghi chép.md')).toContain('[[Chi phái Một|nhóm một]]')
})

test('6 a ten that differs from the file name: typing the file name repairs it; case-only and NFD-typed names', async () => {
  await setup({ [C]: CP.replace('ten: Chi phái 1', 'ten: Sai Tên') })
  expect(await renameGroup(api, pending, rec(C), 'Chi phái 1'.normalize('NFD'), 'Sửa', [])).toEqual({ to: C })
  expect(await read(C)).toBe(CP)
  const res = await renameGroup(api, pending, rec(C), 'chi phái 1', 'Sửa', [])
  console.log('CASE-ONLY', JSON.stringify(res), await readdir(join(dir, 'Chi phái')), JSON.stringify(pending))
  console.log('CASE-ONLY family link line:', (await read(F)).split('\n').filter(l => /hi phái 1/.test(l)))
})

test('7 Đổi Trưởng Chi phái and Sửa ghi chú through saveNote: old entry closed, tu/den/unknown fields/comment/CRLF kept', async () => {
  await setup()
  const r = rec(C)
  expect(openSince(r.data, 'truong')).toBe('2020')
  expect(await save(C, setLeader(r.data, 'Chi', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs)).toBe('written')
  const after = await read(C)
  expect(changed(CP, after)).toEqual({ gone: [], added: ['    den: 2026-11\r', '  - nguoi: "[[Chi]]"\r', '    tu: 2026-11\r'] })
  expect(after.includes('\r\n') && !/[^\r]\n/.test(after)).toBe(true)
  const r2 = rec(C)
  await save(C, r2.data, 'Dòng mới\nhai', 'Sửa Chi phái', r2.mtimeMs)
  const a2 = await read(C)
  expect(a2.slice(0, a2.indexOf('---\r\n', 5))).toBe(after.slice(0, after.indexOf('---\r\n', 5)))
  // An unchanged body from a textarea (LF) is not a write.
  const r3 = rec(C)
  expect(await save(C, r3.data, r3.body.replace(/\r\n/g, '\n'), 'Sửa Chi phái', r3.mtimeMs)).toBe('unchanged')
  // A stale copy is refused.
  await expect(save(C, r2.data, 'x', 'Sửa', r2.mtimeMs)).rejects.toThrow(/note_changed/)
})

test('8 a hand-written truong that is not a list: what does Đổi Trưởng Chi phái save?', async () => {
  for (const hand of ['truong: "[[An]]"', 'truong:\n  nguoi: "[[An]]"\n  tu: 2015']) {
    await setup({ [C]: `---\nten: Chi phái 1\n${hand}\n---\n` })
    const r = rec(C)
    const g = gatherChiPhai([r], [])[0]
    console.log('HAND', JSON.stringify(hand), 'page shows leader:', g.cp.leader, 'error:', r.error)
    let out = ''
    try { out = String(await save(C, setLeader(r.data, 'Chi', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs)) } catch (e) { out = (e as Error).message }
    console.log('SAVE ->', out, '\nFILE NOW\n' + await read(C))
    await rm(dir, { recursive: true, force: true })
  }
  await setup()
})

test('9 broken Chi phái YAML and link-only Chi phái: listed, counted, read-only; Tạo ghi chú keeps a taken name', async () => {
  await setup({ [C]: '---\nten: [Chi phái 1\ntruong: x: y\n---\n', 'Gia đình/Gia đình Chín.md': '---\nten: Gia đình Chín\nchi_phai:\n  - ten: "[[Chi phái 9]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[Chi]]"\n    vai: Chủ hộ\n  - nguoi: "[[An]]"\n    vai: Con\n    den: 2024\n---\n' })
  const r = rec(C)
  expect(r.error).toBeTruthy()
  const g = gatherChiPhai(listNotes(store, 'Chi phái'), listNotes(store, 'Gia đình').filter(x => !x.error).map(parseFamily))
  console.log('GATHER', JSON.stringify(g.map(x => [x.cp.name, x.families.length, x.people, !!x.cp.rec, x.cp.leader])))
  expect(g.find(x => x.cp.name === 'Chi phái 1')!.families.length).toBe(1)
  expect(g.find(x => x.cp.name === 'Chi phái 9')).toMatchObject({ people: ['Chi'] })
  expect(g.find(x => x.cp.name === 'Chi phái 9')!.cp.rec).toBeUndefined()
  await expect(save(C, { ten: 'x' }, '', 'Sửa', r.mtimeMs)).rejects.toThrow(/note_has_error/)
  await expect(wrap(() => createNote(store, 'Chi phái/chi phái 2.md', { ten: 'chi phái 2', truong: [] }, '', 'Thêm', now))()).rejects.toThrow(/exists/)
  await createNote(store, 'Chi phái/Chi phái 9.md', { ten: 'Chi phái 9', truong: [] }, '', 'Thêm Chi phái: [[Chi phái 9]]', now)
  expect(await read('Chi phái/Chi phái 9.md')).toBe('---\nten: Chi phái 9\ntruong: []\n---\n')
})

test('10 dates: endsBefore at the shared precision', () => {
  const T = (u: string, s: string) => endsBefore(u, s)
  expect([T('2019', '2020'), T('2020', '2020-05'), T('2020-04', '2020-05-10'), T('2020-05', '2020-05-10'), T('2020-05-09', '2020-05-10'), T('2020-05-10', '2020-05-10'), T('2021', '2020-05'), T('?', '2020'), T('2019', ''), T('2019', 'x')])
    .toEqual([true, false, true, false, true, false, false, false, false, false])
  expect(openSince({ truong: [{ nguoi: 'a', tu: 2019 }, { nguoi: 'b', tu: '2021-03', den: null }, { nguoi: 'c', tu: 2020, den: 2022 }] }, 'truong')).toBe('2021-03')
  expect(openSince({ truong: 'x' }, 'truong')).toBe('')
})

test('11 the 1,000-person fake church: Chi phái counts match the families list; time of notes("") and of a Chi phái rename in main', async () => {
  await setup()
  const hub = await mkdtemp(join(tmpdir(), 'cm-t126-big-'))
  try {
    const vault = join(await makeFakeChurch(hub, { people: 1000, name: 'Lớn' }), 'Vault')
    const big = new VaultStore(vault); await big.load()
    const famRecs = listNotes(big, 'Gia đình'), status = readStatusLists(listNotes(big, 'Danh sách').find(r => r.name === 'Trạng thái'))
    const people = listNotes(big, 'Người').map(r => parsePerson(r, status))
    const groups = familyGroups(famRecs, people)
    const g = gatherChiPhai(listNotes(big, 'Chi phái'), famRecs.filter(r => !r.error).map(parseFamily))
    const sumF = g.reduce((n, x) => n + x.families.length, 0), noCp = groups.current.filter(f => !f.chiPhai).length
    const cur = new Set(groups.current.flatMap(f => f.members.map(m => m.person)))
    const inCp = new Set(g.flatMap(x => x.people))
    console.log('BIG', { chiPhai: g.length, current: groups.current.length, old: groups.old.length, sumF, noCp, currentMembers: cur.size, peopleInChiPhai: inCp.size, sumPeople: g.reduce((n, x) => n + x.people.length, 0) })
    expect(sumF + noCp).toBe(groups.current.length)
    expect(inCp.size).toBe(new Set(groups.current.filter(f => f.chiPhai).flatMap(f => f.members.map(m => m.person))).size)
    for (const x of g) for (const f of x.families) expect(f.ended).toBe(false)
    const t: number[] = []
    for (let i = 0; i < 5; i++) { const a = performance.now(); const all = listNotes(big, ''); JSON.stringify(all); t.push(performance.now() - a) }
    console.log('notes("") list + JSON in main, ms:', t.map(x => Math.round(x)), 'notes:', listNotes(big, '').length)
    const bapi: RenameApi = { notes: async f => listNotes(big, f), saveNote: wrap((rel: string, data: Record<string, unknown>, body: string, logText: string, m: number | null) => saveNote(big, rel, data, body, logText, m)), renameNote: wrap((a: string, b: string) => renameNote(big, a, b)) }
    const cp = listNotes(big, 'Chi phái').find(r => r.name === 'Chi phái 3')!
    const a = performance.now()
    const res = await renameGroup(bapi, {}, cp, 'Chi phái Ba', 'Sửa Chi phái [[Chi phái 3]]', [])
    console.log('Chi phái rename in main (no window), ms:', Math.round(performance.now() - a), res, 'families now in it:', gatherChiPhai(listNotes(big, 'Chi phái'), listNotes(big, 'Gia đình').map(parseFamily)).find(x => x.cp.name === 'Chi phái Ba')?.families.length)
  } finally { await rm(hub, { recursive: true, force: true }) }
})
