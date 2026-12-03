// T-131 Reviewer probes for T-130 (a890cc7), on the real main writer. Run from the project folder:
//   npx vitest run --config evidence/T-131/vitest.config.ts
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, listNotes, renameNote, writeMany } from '../../src/main/writer'
import { parseFamily, moveChiPhai, addMember, endMember, openSince, familyGroups } from '../../src/core/families'
import { gatherChiPhai, setLeader } from '../../src/core/chiphai'
import { renameItem } from '../../src/core/lists'
import { parseNote } from '../../src/core/note'

const now = new Date(2026, 11, 3, 9, 30)
let dir: string, store: VaultStore
const C = 'Chi phái/Chi phái 1.md', F = 'Gia đình/Gia đình Lê.md'
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const logs = async () => { let s = ''; for (const f of await readdir(join(dir, '_log')).catch(() => [])) s += await read(`_log/${f}`); return s }
const rec = (rel: string) => listNotes(store, rel.split('/')[0]).find(r => r.rel === rel)!
const data = async (rel: string) => parseNote(await read(rel)).data as Record<string, any>
/** The file without the lines of one top-level key (the key line and the indented lines under it). */
const without = (text: string, key: string) => {
  const out: string[] = []; let skip = false
  for (const l of text.split(/(?<=\n)/)) {
    if (/^\S/.test(l)) skip = l.startsWith(key + ':')
    if (!skip) out.push(l)
  }
  return out.join('')
}
const crlfOnly = (s: string) => !/(^|[^\r])\n/.test(s)

async function setup(files: Record<string, string>) {
  dir = await mkdtemp(join(tmpdir(), 'cm-t131-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Danh sách', 'Tài liệu']) await mkdir(join(dir, f))
  const all: Record<string, string> = { 'Chi phái/Chi phái 2.md': '---\nten: Chi phái 2\ntruong: []\n---\n',
    'Người/An.md': '---\nho_ten: An\n---\n', 'Người/Bình.md': '---\nho_ten: Bình\n---\n', 'Người/Chi.md': '---\nho_ten: Chi\n---\n',
    'Danh sách/Vai trò gia đình.md': '---\nmuc: [Chủ hộ, Con]\n---\n', ...files }
  for (const [rel, text] of Object.entries(all)) await writeFile(join(dir, rel), text)
  store = new VaultStore(dir); await store.load()
}
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

// A Chi phái note written by hand: CRLF, a comment line, unknown fields before and after `truong`.
const cp = (truong: string) => `---\r\nten: Chi phái 1\r\n# ghi chú tay\r\nmau: "đỏ"\r\n${truong.replace(/\n/g, '\r\n')}\r\nso: 007\r\n---\r\nThân bài.\r\n`
const fam = (chiPhai: string, thanhVien: string) => `---\r\nten: Gia đình Lê\r\n# giữ dòng này\r\nkhoa_la: 007\r\ndia_chi: "3 Lý Thái Tổ"\r\n${chiPhai.replace(/\n/g, '\r\n')}\r\nla: [1, 2]\r\n${thanhVien.replace(/\n/g, '\r\n')}\r\ncuoi: 0012\r\n---\r\nGhi chú.\r\n`

describe('1 truong: every single form keeps its entry and its dates through Đổi Trưởng Chi phái (twice); nothing else in the file changes', () => {
  const forms: [string, string, string | null, Record<string, unknown>][] = [
    // [name, yaml, leader the page shows, the entry the file must still hold after the save (without den)]
    ['one link', 'truong: "[[An]]"', 'An', { nguoi: '[[An]]' }],
    ['one link, single quotes', "truong: '[[An]]'", 'An', { nguoi: '[[An]]' }],
    ['one link with alias', 'truong: "[[An|anh An]]"', 'An', { nguoi: '[[An|anh An]]' }],
    ['one block map with dates and an unknown key', 'truong:\n  nguoi: "[[An]]"\n  tu: 2015\n  ly_do: bầu lại', 'An', { nguoi: '[[An]]', tu: 2015, ly_do: 'bầu lại' }],
    ['one flow map', 'truong: { nguoi: "[[An]]", tu: "2015-03" }', 'An', { nguoi: '[[An]]', tu: '2015-03' }],
    ['plain text, no link', 'truong: An', 'An', { nguoi: 'An' }],
    ['a number', 'truong: 7', '7', { nguoi: 7 }],
  ]
  for (const [name, yaml, leader, kept] of forms) test(name, async () => {
    const before = cp(yaml)
    await setup({ [C]: before })
    const r = rec(C)
    expect(r.error).toBeUndefined()
    const g = gatherChiPhai([r], [])[0]
    expect(g.cp.leader, 'shown as the current Trưởng').toBe(leader)
    expect(await saveNote(store, C, setLeader(r.data, 'Bình', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs, now)).toBe('written')
    const after = await read(C)
    expect((await data(C)).truong).toEqual([{ ...kept, den: '2026-11' }, { nguoi: '[[Bình]]', tu: '2026-11' }])
    expect(without(after, 'truong'), 'every other line byte for byte').toBe(without(before, 'truong'))
    expect(crlfOnly(after), 'CRLF kept').toBe(true)
    // A second change: the first entry and its dates stay as they are.
    const r2 = rec(C)
    await saveNote(store, C, setLeader(r2.data, 'Chi', '2027-01'), r2.body, 'Đổi Trưởng', r2.mtimeMs, now)
    expect((await data(C)).truong).toEqual([{ ...kept, den: '2026-11' }, { nguoi: '[[Bình]]', tu: '2026-11', den: '2027-01' }, { nguoi: '[[Chi]]', tu: '2027-01' }])
    expect(without(await read(C), 'truong')).toBe(without(before, 'truong'))
    const again = gatherChiPhai([rec(C)], [])[0].cp
    expect(again.leader).toBe('Chi')
    expect(again.leaders.length).toBe(3)
    expect((await logs()).trim().split('\n').length).toBe(2)
  })
})

test('2 truong empty (`truong:`, `truong: ""`, `truong: []`, no key): no Trưởng shown, the save writes only the new one, other lines stay', async () => {
  for (const yaml of ['truong:', 'truong: ""', 'truong: "  "', 'truong: []', 'x_khac: 1']) {
    const before = cp(yaml)
    await setup({ [C]: before })
    const r = rec(C)
    expect(gatherChiPhai([r], [])[0].cp.leader, yaml).toBeNull()
    expect(openSince(r.data, 'truong')).toBe('')
    await saveNote(store, C, setLeader(r.data, 'Bình', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs, now)
    expect((await data(C)).truong, yaml).toEqual([{ nguoi: '[[Bình]]', tu: '2026-11' }])
    expect(without(await read(C), 'truong'), yaml).toBe(without(before, 'truong'))
    await rm(dir, { recursive: true, force: true })
  }
  await setup({})
})

test('3 an inline comment on the hand-written line: what happens to it (printed, not asserted)', async () => {
  for (const yaml of ['truong: "[[An]]" # trưởng đầu tiên', 'truong:\n  nguoi: "[[An]]" # người sáng lập\n  tu: 2015']) {
    await setup({ [C]: cp(yaml) })
    const r = rec(C)
    await saveNote(store, C, setLeader(r.data, 'Bình', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs, now)
    console.log('T131-COMMENT before:', JSON.stringify(yaml), '\nafter:\n' + (await read(C)))
    await rm(dir, { recursive: true, force: true })
  }
  await setup({})
})

describe('4 chi_phai: every single form shows as the family\'s Chi phái and is kept, with dates, by Đổi Chi phái', () => {
  const TV = 'thanh_vien:\n  - nguoi: "[[An]]"\n    vai: Chủ hộ'
  const forms: [string, string, string | null, Record<string, unknown>][] = [
    ['one link', 'chi_phai: "[[Chi phái 1]]"', 'Chi phái 1', { ten: '[[Chi phái 1]]' }],
    ['one block map with dates and an unknown key', 'chi_phai:\n  ten: "[[Chi phái 1]]"\n  tu: 2019\n  la: x', 'Chi phái 1', { ten: '[[Chi phái 1]]', tu: 2019, la: 'x' }],
    ['plain text', 'chi_phai: Chi phái 1', 'Chi phái 1', { ten: 'Chi phái 1' }],
    ['a number', 'chi_phai: 3', '3', { ten: 3 }],
  ]
  for (const [name, yaml, shown, kept] of forms) test(name, async () => {
    const before = fam(yaml, TV)
    await setup({ [F]: before, [C]: cp('truong: []') })
    const r = rec(F)
    expect(parseFamily(r).chiPhai).toBe(shown)
    await saveNote(store, F, moveChiPhai(r.data, 'Chi phái 2', '2026-11'), r.body, 'Đổi Chi phái', r.mtimeMs, now)
    const after = await read(F)
    expect((await data(F)).chi_phai).toEqual([{ ...kept, den: '2026-11' }, { ten: '[[Chi phái 2]]', tu: '2026-11' }])
    expect(without(after, 'chi_phai')).toBe(without(before, 'chi_phai'))
    expect(crlfOnly(after)).toBe(true)
    expect(parseFamily(rec(F)).chiPhai).toBe('Chi phái 2')
  })
  test('empty values: no Chi phái shown; the save writes only the new one', async () => {
    for (const yaml of ['chi_phai:', 'chi_phai: ""', 'chi_phai: []']) {
      const before = fam(yaml, TV)
      await setup({ [F]: before })
      const r = rec(F)
      expect(parseFamily(r).chiPhai, yaml).toBeNull()
      await saveNote(store, F, moveChiPhai(r.data, 'Chi phái 2', '2026-11'), r.body, 'Đổi Chi phái', r.mtimeMs, now)
      expect((await data(F)).chi_phai).toEqual([{ ten: '[[Chi phái 2]]', tu: '2026-11' }])
      expect(without(await read(F), 'chi_phai')).toBe(without(before, 'chi_phai'))
      await rm(dir, { recursive: true, force: true })
    }
    await setup({})
  })
})

describe('5 thanh_vien: every single form shows as a current member and is kept, with dates, by Thêm thành viên and Rời gia đình', () => {
  const CPL = 'chi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: 2010'
  const forms: [string, string, string, Record<string, unknown>][] = [
    ['one link', 'thanh_vien: "[[An]]"', 'An', { nguoi: '[[An]]' }],
    ['one block map with dates and an unknown key', 'thanh_vien:\n  nguoi: "[[An]]"\n  vai: Chủ hộ\n  tu: "2018"\n  la: 05', 'An', { nguoi: '[[An]]', vai: 'Chủ hộ', tu: '2018', la: 5 }],
    ['plain text', 'thanh_vien: An', 'An', { nguoi: 'An' }],
    ['a number', 'thanh_vien: 7', '7', { nguoi: 7 }],
  ]
  for (const [name, yaml, who, kept] of forms) test(name, async () => {
    const before = fam(CPL, yaml)
    await setup({ [F]: before })
    const r = rec(F)
    const f = parseFamily(r)
    expect(f.members.map(m => m.person)).toEqual([who])
    expect(f.ended).toBe(false)
    // Thêm thành viên
    await saveNote(store, F, addMember(r.data, 'Bình', 'Con', '2026-11'), r.body, 'Thêm', r.mtimeMs, now)
    expect((await data(F)).thanh_vien).toEqual([kept, { nguoi: '[[Bình]]', vai: 'Con', tu: '2026-11' }])
    expect(without(await read(F), 'thanh_vien')).toBe(without(before, 'thanh_vien'))
    // Rời gia đình of the hand-written member
    const r2 = rec(F)
    await saveNote(store, F, endMember(r2.data, who, '2026-12'), r2.body, 'Rời', r2.mtimeMs, now)
    const after = await read(F)
    expect((await data(F)).thanh_vien).toEqual([{ ...kept, den: '2026-12' }, { nguoi: '[[Bình]]', vai: 'Con', tu: '2026-11' }])
    expect(without(after, 'thanh_vien')).toBe(without(before, 'thanh_vien'))
    expect(crlfOnly(after)).toBe(true)
    const f2 = parseFamily(rec(F))
    expect(f2.members.map(m => m.person)).toEqual(['Bình'])
    expect(f2.past.map(m => [m.person, m.until])).toEqual([[who, '2026-12']])
  })
  test('Rời gia đình first, on the untouched single form (link and map): the entry is closed, not dropped', async () => {
    for (const [yaml, kept] of [['thanh_vien: "[[An]]"', { nguoi: '[[An]]' }], ['thanh_vien:\n  nguoi: "[[An]]"\n  tu: "2018"', { nguoi: '[[An]]', tu: '2018' }]] as const) {
      const before = fam(CPL, yaml)
      await setup({ [F]: before })
      const r = rec(F)
      await saveNote(store, F, endMember(r.data, 'An', '2026-12'), r.body, 'Rời', r.mtimeMs, now)
      expect((await data(F)).thanh_vien).toEqual([{ ...kept, den: '2026-12' }])
      expect(without(await read(F), 'thanh_vien')).toBe(without(before, 'thanh_vien'))
      expect(parseFamily(rec(F)).ended).toBe(true)
      await rm(dir, { recursive: true, force: true })
    }
    await setup({})
  })
  test('Rời gia đình of somebody else: a single-form file is not rewritten', async () => {
    const before = fam(CPL, 'thanh_vien: "[[An]]"')
    await setup({ [F]: before })
    const r = rec(F)
    expect(await saveNote(store, F, endMember(r.data, 'Bình', '2026-12'), r.body, 'Rời', r.mtimeMs, now)).toBe('unchanged')
    expect(await read(F)).toBe(before)
    expect(await logs()).toBe('')
  })
})

test('6 renames keep a single-form entry: Chi phái rename follows a one-link chi_phai; person rename follows a one-link truong and thanh_vien; Vai trò rename', async () => {
  const famText = fam('chi_phai: "[[Chi phái 1]]"', 'thanh_vien: "[[An]]"')
  const cpText = cp('truong: "[[An]]"')
  await setup({ [F]: famText, [C]: cpText })
  await renameNote(store, C, 'Chi phái/Chi phái Một.md', now)
  expect(await read(F)).toBe(famText.replace('[[Chi phái 1]]', '[[Chi phái Một]]'))
  await renameNote(store, 'Người/An.md', 'Người/An Lớn.md', now)
  expect(await read(F)).toBe(famText.replace('[[Chi phái 1]]', '[[Chi phái Một]]').replace('[[An]]', '[[An Lớn]]'))
  expect(await read('Chi phái/Chi phái Một.md')).toBe(cpText.replace('[[An]]', '[[An Lớn]]'))
  expect(parseFamily(rec(F))).toMatchObject({ chiPhai: 'Chi phái Một', members: [{ person: 'An Lớn' }] })
  // Vai trò rename on a one-map thanh_vien, through the real writer.
  await rm(dir, { recursive: true, force: true })
  const one = fam('chi_phai: "[[Chi phái 1]]"', 'thanh_vien:\n  nguoi: "[[An]]"\n  vai: Con\n  tu: "2018"')
  await setup({ [F]: one })
  const plan = renameItem('vai_tro', listNotes(store, 'Danh sách').find(x => x.name === 'Vai trò gia đình'), listNotes(store, 'Gia đình'), 'Con', 'Con cái')
  await writeMany(store, plan.items, plan.logText, now)
  expect((await data(F)).thanh_vien).toEqual([{ nguoi: '[[An]]', vai: 'Con cái', tu: '2018' }])
  expect(without(await read(F), 'thanh_vien')).toBe(without(one, 'thanh_vien'))
  // A one-link thanh_vien has no role: the Vai trò rename does not touch the family file.
  await rm(dir, { recursive: true, force: true })
  await setup({ [F]: famText })
  const p2 = renameItem('vai_tro', listNotes(store, 'Danh sách').find(x => x.name === 'Vai trò gia đình'), listNotes(store, 'Gia đình'), 'Con', 'Con cái')
  expect(p2.items.some(i => i.rel === F)).toBe(false)
})

// Orchestrator's extra (1): bare strings INSIDE a real list. Is the entry lost from the file by any save?
describe('7 a bare link inside a real list (what Obsidian\'s List property writes)', () => {
  test('truong: ["[[An]]"] then Đổi Trưởng Chi phái (twice): the bare item stays in the file', async () => {
    for (const yaml of ['truong:\n  - "[[An]]"', 'truong: ["[[An]]"]', 'truong: [[An]]', 'truong:\n  - "[[An]]"\n  - nguoi: "[[Bình]]"\n    tu: 2020']) {
      const before = cp(yaml)
      await setup({ [C]: before })
      const r = rec(C)
      const shown = gatherChiPhai([r], [])[0].cp
      await saveNote(store, C, setLeader(r.data, 'Chi', '2026-11'), r.body, 'Đổi Trưởng', r.mtimeMs, now)
      const r2 = rec(C)
      await saveNote(store, C, setLeader(r2.data, 'Bình', '2027-01'), r2.body, 'Đổi Trưởng', r2.mtimeMs, now)
      const t = (await data(C)).truong as unknown[]
      const after = gatherChiPhai([rec(C)], [])[0].cp
      console.log('T131-BARE truong', JSON.stringify(yaml), '| shown before:', shown.leader, '| leaders before:', shown.leaders.length, '| file after 2 saves:', JSON.stringify(t), '| leaders shown after:', JSON.stringify(after.leaders.map(l => l.person)))
      expect(JSON.stringify(t[0]), yaml).toBe(JSON.stringify((r.data.truong as unknown[])[0])) // still the first item, as it was
      expect(await read(C), yaml).toContain('An')
      expect(without(await read(C), 'truong')).toBe(without(before, 'truong'))
      await rm(dir, { recursive: true, force: true })
    }
    await setup({})
  })
  test('chi_phai and thanh_vien lists of bare links: Đổi Chi phái, Thêm thành viên, Rời gia đình, Vai trò rename keep every bare item', async () => {
    const before = fam('chi_phai:\n  - "[[Chi phái 1]]"', 'thanh_vien:\n  - "[[An]]"\n  - "[[Bình]]"\n  - nguoi: "[[Chi]]"\n    vai: Con')
    await setup({ [F]: before, [C]: cp('truong: []') })
    let r = rec(F)
    const f = parseFamily(r)
    console.log('T131-BARE family shows chiPhai:', f.chiPhai, '| members:', JSON.stringify(f.members.map(m => m.person)), '| ended:', f.ended)
    await saveNote(store, F, moveChiPhai(r.data, 'Chi phái 2', '2026-11'), r.body, 'Đổi Chi phái', r.mtimeMs, now); r = rec(F)
    await saveNote(store, F, addMember(r.data, 'An', 'Con', '2026-11'), r.body, 'Thêm', r.mtimeMs, now); r = rec(F)
    await saveNote(store, F, endMember(r.data, 'Chi', '2026-12'), r.body, 'Rời', r.mtimeMs, now)
    const plan = renameItem('vai_tro', listNotes(store, 'Danh sách').find(x => x.name === 'Vai trò gia đình'), listNotes(store, 'Gia đình'), 'Con', 'Con cái')
    await writeMany(store, plan.items, plan.logText, now)
    const d = await data(F)
    console.log('T131-BARE family file after 4 saves:\n' + (await read(F)))
    expect(d.chi_phai).toEqual(['[[Chi phái 1]]', { ten: '[[Chi phái 2]]', tu: '2026-11' }])
    expect(d.thanh_vien).toEqual(['[[An]]', '[[Bình]]', { nguoi: '[[Chi]]', vai: 'Con cái', den: '2026-12' }, { nguoi: '[[An]]', vai: 'Con cái', tu: '2026-11' }])
    expect(without(without(await read(F), 'chi_phai'), 'thanh_vien')).toBe(without(without(before, 'chi_phai'), 'thanh_vien'))
  })
  test('a family whose members are all bare links: where the screens put it (printed)', async () => {
    await setup({ [F]: fam('chi_phai:\n  - "[[Chi phái 1]]"', 'thanh_vien:\n  - "[[An]]"'), [C]: cp('truong: []') })
    const g = familyGroups(listNotes(store, 'Gia đình'), [])
    console.log('T131-BARE all-bare family: current', g.current.length, 'old', g.old.length, 'broken', g.broken.length)
    expect(g.old.length + g.current.length).toBe(1)
  })
})

test('8 odd single values: a text with two links, an empty map, true (printed; the text must stay in the file)', async () => {
  for (const yaml of ['thanh_vien: "[[An]], [[Bình]]"', 'thanh_vien: {}', 'thanh_vien: true']) {
    const before = fam('chi_phai: []', yaml)
    await setup({ [F]: before })
    const r = rec(F), f = parseFamily(r)
    await saveNote(store, F, addMember(r.data, 'Chi', 'Con', '2026-11'), r.body, 'Thêm', r.mtimeMs, now)
    const tv = (await data(F)).thanh_vien as unknown[]
    console.log('T131-ODD', JSON.stringify(yaml), '| members shown:', JSON.stringify(f.members), '| after Thêm:', JSON.stringify(tv))
    expect(tv.length).toBe(2)
    if (yaml.includes('Bình')) expect(await read(F)).toContain('[[An]], [[Bình]]')
    await rm(dir, { recursive: true, force: true })
  }
  await setup({})
})
