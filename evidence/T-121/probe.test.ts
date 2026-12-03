// T-121 Reviewer probes for T-107 (commit 3861696). Run:
//   npx vitest run --config evidence/T-121/vitest.config.ts
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, listNotes, renameNote, writeMany } from '../../src/main/writer'
import { movePrivate, savePrivate, readPrivate } from '../../src/main/private'
import { parseFamily, addMember, endMember, moveChiPhai } from '../../src/core/families'
import { renameItem, LISTS } from '../../src/core/lists'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string, hub: string
let store: VaultStore
const tree = async (d = dir) => (await readdir(d, { recursive: true })).map(f => String(f).replace(/\\/g, '/')).sort()
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const rec = (name: string) => listNotes(store, 'Gia đình').find(r => r.name === name)!
const logs = async () => { let s = ''; for (const f of await readdir(join(dir, '_log')).catch(() => [])) s += await read(`_log/${f}`); return s }
/** Lines of `a` not in `b` and the other way: what a save changed. */
const diff = (a: string, b: string) => {
  const A = a.split('\n'), B = b.split('\n')
  return { gone: A.filter(l => !B.includes(l)), added: B.filter(l => !A.includes(l)) }
}

// A hand-written family: CRLF, a comment, unknown keys (top and inside entries), a bare year, quoted dates, a past member.
const MESSY = [
  '---',
  'ten: Gia đình Lê Văn Cha',
  '# ghi chú của Mục sư, đừng xoá',
  'dia_chi: "3 Lý Thái Tổ"',
  'ma_so: 007',
  'chi_phai:',
  '  - ten: "[[Chi phái 1]]"',
  '    tu: 2010',
  '    ghi_chu: chuyển từ Hà Nội',
  'thanh_vien:',
  '  - nguoi: "[[Lê Văn Cha]]"',
  '    vai: Chủ hộ',
  '    tu: 2010',
  '  - nguoi: "[[Lê Thị Con]]"',
  '    vai: Con',
  "    tu: '2016-03'",
  '    la: giữ nguyên',
  '  - nguoi: "[[Lê Văn Cũ]]"',
  '    vai: Con',
  '    tu: 2011',
  '    den: 2019-06',
  'the: [a, b]',
  '---',
  'Ghi chú chung.',
  ''
].join('\r\n')
const P = (n: string) => `---\nho_ten: ${n}\n---\n`

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t121-')); hub = await mkdtemp(join(tmpdir(), 'cm-t121-hub-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Danh sách', 'Tài liệu']) await mkdir(join(dir, f))
  for (const n of ['Lê Văn Cha', 'Lê Thị Con', 'Lê Văn Cũ', 'Lê Văn Mới']) await writeFile(join(dir, 'Người', `${n}.md`), P(n))
  await writeFile(join(dir, 'Chi phái', 'Chi phái 1.md'), '---\nten: Chi phái 1\ntruong: []\n---\n')
  await writeFile(join(dir, 'Chi phái', 'Chi phái 2.md'), '---\nten: Chi phái 2\ntruong: []\n---\n')
  await writeFile(join(dir, 'Danh sách', 'Vai trò gia đình.md'), '---\nmuc:\n  - Chủ hộ\n  - Vợ\n  - Con\nan: []\n---\n')
  await writeFile(join(dir, 'Danh sách', 'Chức vụ.md'), '---\nmuc:\n  - Mục sư\nan: []\n---\n')
  await writeFile(join(dir, 'Gia đình', 'Gia đình Lê Văn Cha.md'), MESSY)
  await writeFile(join(dir, 'Gia đình', 'Gia đình B.md'), '---\nten: Gia đình B\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 2]]"\n    tu: "2020"\nthanh_vien:\n  - nguoi: "[[Lê Văn Mới]]"\n    vai: Con\n    tu: "2001"\n    den: "2005"\n  - nguoi: "[[Lê Văn Mới]]"\n    vai: Chủ hộ\n    tu: "2020"\n---\n')
  await writeFile(join(dir, 'Tài liệu', 'Ghi chép.md'), 'Thăm [[Gia đình Lê Văn Cha]], [[Gia đình/Gia đình Lê Văn Cha|nhà anh Cha]] và [[Gia đình Lê Văn Cha#Ghi chú]].\r\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(async () => { await rm(dir, { recursive: true, force: true }); await rm(hub, { recursive: true, force: true }) })

const F = 'Gia đình/Gia đình Lê Văn Cha.md'
const save = (data: Record<string, unknown>, log: string) => { const r = rec('Gia đình Lê Văn Cha'); return saveNote(store, F, data, r.body, log, r.mtimeMs, now) }

describe('write guard: one family save changes only its own lines', () => {
  test('Thêm thành viên / Rời gia đình / Đổi Chi phái on a hand-written CRLF file', async () => {
    const t0 = await read(F)
    let out: unknown
    try {
      await save(addMember(rec('Gia đình Lê Văn Cha').data, 'Lê Văn Mới', 'Cháu', '2026-11'), 'Thêm'); const t1 = await read(F)
      console.log('ADD', JSON.stringify(diff(t0, t1)))
      expect(diff(t0, t1).gone).toEqual([])
      await save(endMember(rec('Gia đình Lê Văn Cha').data, 'Lê Thị Con', '2026-11-29'), 'Rời'); const t2 = await read(F)
      console.log('LEAVE', JSON.stringify(diff(t1, t2)))
      expect(diff(t1, t2).gone).toEqual([])
      await save(moveChiPhai(rec('Gia đình Lê Văn Cha').data, 'Chi phái 2', '2026-11'), 'Đổi'); const t3 = await read(F)
      console.log('MOVE', JSON.stringify(diff(t2, t3)))
      expect(diff(t2, t3).gone).toEqual([])
      expect(t3.replace(/\r\n/g, '')).not.toContain('\n') // still CRLF everywhere
      for (const keep of ['# ghi chú của Mục sư, đừng xoá', 'ma_so: 007', 'ghi_chu: chuyển từ Hà Nội', "tu: '2016-03'", 'la: giữ nguyên', 'den: 2019-06', 'the: [a, b]', 'Ghi chú chung.']) expect(t3, keep).toContain(keep)
      console.log('FINAL\n' + t3)
      out = 'saved'
    } catch (e: any) { out = e?.message; console.log('REFUSED OR FAILED', e?.message) }
    // Either every save went through cleanly, or the guard refused and the file is as it was.
    if (out !== 'saved') expect(await read(F), String(out)).toBe(t0)
    const f = parseFamily(rec('Gia đình Lê Văn Cha'))
    console.log('MEMBERS', JSON.stringify(f.members), 'PAST', JSON.stringify(f.past), 'CP', f.chiPhai)
    if (out === 'saved') {
      expect(f.members.map(m => m.person)).toEqual(['Lê Văn Cha', 'Lê Văn Mới'])
      expect(f.past.map(m => `${m.person} ${m.since} ${m.until}`)).toEqual(['Lê Thị Con 2016-03 2026-11-29', 'Lê Văn Cũ 2011 2019-06'])
      expect(f.chiPhai).toBe('Chi phái 2')
    }
  })

  test('a full date written by hand without quotes (den: 2024-05-01) still counts as left', async () => {
    await writeFile(join(dir, 'Gia đình', 'Gia đình C.md'), '---\nten: Gia đình C\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Con\n    tu: 2020-01-15\n    den: 2024-05-01\n---\n')
    store = new VaultStore(dir); await store.load()
    const f = parseFamily(rec('Gia đình C'))
    console.log('UNQUOTED', JSON.stringify(rec('Gia đình C').data), JSON.stringify(f.members), JSON.stringify(f.past))
    expect(f.members).toEqual([])
    expect(f.past[0].until).toBe('2024-05-01')
  })

  test('odd dates the page lets through: future den, a move dated before the open entry', async () => {
    const d = rec('Gia đình B').data
    const left = parseFamily({ ...rec('Gia đình B'), data: endMember(d, 'Lê Văn Mới', '2031-01') })
    console.log('FUTURE LEAVE', JSON.stringify(left.members), JSON.stringify(left.past))
    // The closed 2001-2005 entry keeps its dates; only the open one gets den.
    expect((endMember(d, 'Lê Văn Mới', '2031-01').thanh_vien as any[])[0]).toEqual({ nguoi: '[[Lê Văn Mới]]', vai: 'Con', tu: '2001', den: '2005' })
    const moved = moveChiPhai(d, 'Chi phái 1', '2019')
    console.log('EARLY MOVE', JSON.stringify(moved.chi_phai), parseFamily({ ...rec('Gia đình B'), data: moved }).chiPhai)
    expect(parseFamily({ ...rec('Gia đình B'), data: moved }).chiPhai).toBe('Chi phái 1')
  })
})

describe('family rename (saveNote ten, then renameNote)', () => {
  const to = (n: string) => `Gia đình/${n}.md`
  test('every link follows (bare, path, heading, alias), CRLF kept, private note follows, logs hold no private text', async () => {
    await savePrivate(hub, 'abc', F, 'Bí mật QQ-417', now, '')
    const r = rec('Gia đình Lê Văn Cha')
    await saveNote(store, F, { ...r.data, ten: 'Gia đình An Lạc' }, r.body, 'Sửa gia đình [[Gia đình Lê Văn Cha]]', r.mtimeMs, now)
    await renameNote(store, F, to('Gia đình An Lạc'.normalize('NFD')), now)
    expect(await movePrivate(hub, 'abc', F, to('Gia đình An Lạc'), now)).toBe(true)
    expect(await read('Tài liệu/Ghi chép.md')).toBe('Thăm [[Gia đình An Lạc]], [[Gia đình/Gia đình An Lạc|nhà anh Cha]] và [[Gia đình An Lạc#Ghi chú]].\r\n')
    const t = await read(to('Gia đình An Lạc'))
    expect(diff(MESSY, t)).toEqual({ gone: ['ten: Gia đình Lê Văn Cha\r'], added: ['ten: Gia đình An Lạc\r'] })
    expect(await readPrivate(hub, 'abc', to('Gia đình An Lạc'))).toBe('Bí mật QQ-417')
    let all = ''
    for (const f of await tree()) all += f + await readFile(join(dir, f), 'utf8').catch(() => '')
    for (const f of await tree(join(hub, '_log'))) all += await readFile(join(hub, '_log', f), 'utf8').catch(() => '')
    expect(all).not.toContain('QQ-417')
    expect(all).not.toContain('private')
    console.log('VAULT LOG\n' + await logs())
  })

  test('main renameNote refuses a taken name: same folder, case, NFD, a Chi phái, a person, a list note', async () => {
    const before = await tree(), text = await read(F)
    for (const n of ['Gia đình B', 'GIA ĐÌNH B', 'Gia đình B'.normalize('NFD'), 'chi phái 2', 'Lê Văn Mới', 'CHỨC VỤ'])
      await expect(renameNote(store, F, to(n), now), n).rejects.toThrow('exists')
    for (const n of ['a:b', '', ' ', 'a/../b']) {
      const r = await renameNote(store, F, to(n), now).then(() => 'RENAMED', (e: any) => e.message)
      console.log(`MAIN renameNote to "${n}":`, r)
      expect(r, `"${n}"`).not.toBe('RENAMED')
    }
    expect(await tree()).toEqual(before)
    expect(await read(F)).toBe(text)
  })

  // The page's rename() (FamilyPage.svelte, the `others` check) looks at Gia đình, Chi phái and Người only,
  // saves `ten`, then calls renameNote. Replayed here call for call with a name only main refuses.
  test('PAGE REPLAY: a name main refuses after the page check passed leaves ten changed', async () => {
    const r = rec('Gia đình Lê Văn Cha'), name = 'Chức vụ'
    const pageLists = [...listNotes(store, 'Gia đình'), ...listNotes(store, 'Chi phái'), ...listNotes(store, 'Người')].filter(x => x.rel !== r.rel).map(x => x.name.toLowerCase())
    expect(pageLists).not.toContain(name.toLowerCase()) // the page check passes
    await saveNote(store, F, { ...r.data, ten: name }, r.body, 'Sửa gia đình [[Gia đình Lê Văn Cha]]', r.mtimeMs, now)
    await expect(renameNote(store, F, to(name), now)).rejects.toThrow('exists')
    console.log('AFTER REFUSED RENAME', JSON.stringify(diff(MESSY, await read(F))), await logs())
    expect(await read(F)).toBe(MESSY) // "Không có gì thay đổi" would need this
  })

  test('PAGE REPLAY: a blank new name; main takes ten: "" before renameNote refuses', async () => {
    const r = rec('Gia đình Lê Văn Cha')
    await saveNote(store, F, { ...r.data, ten: '' }, r.body, 'Sửa gia đình [[Gia đình Lê Văn Cha]]', r.mtimeMs, now)
    const res = await renameNote(store, F, to(''), now).then(() => 'RENAMED', (e: any) => e.message)
    console.log('AFTER BLANK RENAME', res, JSON.stringify(diff(MESSY, await read(F).catch(() => 'FILE GONE'))), await tree())
    expect(await read(F)).toBe(MESSY)
  })
})

describe('Vai trò gia đình rename on the Lists page (one saveMany)', () => {
  test('family files change only their vai lines (past entries too), one log line, other files untouched', async () => {
    const before: Record<string, string> = {}
    for (const f of await tree()) before[f] = await readFile(join(dir, f), 'utf8').catch(() => '')
    const notes = [...listNotes(store, 'Người'), ...listNotes(store, 'Gia đình')]
    const plan = renameItem('vai_tro', listNotes(store, 'Danh sách').find(r => r.rel === LISTS.vai_tro.rel), notes, 'Con', 'Con cái')
    expect(plan.items.map(i => i.rel)).toEqual(['Gia đình/Gia đình B.md', F, 'Danh sách/Vai trò gia đình.md'])
    expect(await writeMany(store, plan.items, plan.logText, now)).toBe(3)
    const changed: string[] = []
    for (const f of await tree()) { const t = await readFile(join(dir, f), 'utf8').catch(() => ''); if (t !== before[f]) changed.push(f) }
    expect(changed.sort()).toEqual(['Danh sách/Vai trò gia đình.md', 'Gia đình/Gia đình B.md', F, '_log', '_log/2026-11.md'].filter(x => changed.includes(x)).sort())
    expect(changed).toContain(F)
    expect(diff(MESSY, await read(F))).toEqual({ gone: ['    vai: Con\r', '    vai: Con\r'], added: ['    vai: Con cái\r', '    vai: Con cái\r'] })
    expect((await read(F)).match(/vai: Con cái\r/g)!.length).toBe(2) // the current Con and the past one
    expect(diff(before['Gia đình/Gia đình B.md'], await read('Gia đình/Gia đình B.md'))).toEqual({ gone: ['    vai: Con'], added: ['    vai: Con cái'] })
    expect((await logs()).trim().split('\n')).toEqual(['- 2026-11-29 09:30 · Đổi tên vai trò gia đình Con → Con cái'])
  })

  test('a broken family note stops nothing and is left with the old role', async () => {
    await writeFile(join(dir, 'Gia đình', 'Gia đình Hỏng.md'), '---\nten: "Gia đình Hỏng\nthanh_vien:\n  - nguoi: "[[Lê Văn Cha]]"\n    vai: Con\n---\n')
    store = new VaultStore(dir); await store.load()
    const notes = [...listNotes(store, 'Người'), ...listNotes(store, 'Gia đình')]
    const plan = renameItem('vai_tro', listNotes(store, 'Danh sách').find(r => r.rel === LISTS.vai_tro.rel), notes, 'Con', 'Con cái')
    console.log('BROKEN SKIPPED', plan.items.map(i => i.rel))
    expect(plan.items.map(i => i.rel)).not.toContain('Gia đình/Gia đình Hỏng.md')
  })
})

test('a broken family note is read-only in main too', async () => {
  const bad = '---\nten: "Gia đình Hỏng\n---\n'
  await writeFile(join(dir, 'Gia đình', 'Gia đình Hỏng.md'), bad)
  store = new VaultStore(dir); await store.load()
  const r = rec('Gia đình Hỏng')
  expect(r.error).toBeTruthy()
  await expect(saveNote(store, r.rel, { ten: 'x' }, '', 'Sửa', r.mtimeMs, now)).rejects.toThrow('note_has_error')
  expect(await read('Gia đình/Gia đình Hỏng.md')).toBe(bad)
})
