// T-462 (GOAL US4, check 9): a person's new name follows into the lists and the cells of every year, run on the real main writer in
// a fake vault of the temp folder. Made-up names only (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeMany, listNotes, renameNote } from '../../src/main/writer'
import { trashRoster } from '../../src/main/roster'
import { encodeError, plainManyError, manyLeft } from '../../src/shared/errors'
import { parseNote, serializeNote } from '../../src/core/note'
import { readYear } from '../../src/core/roster-file'
import { readSetup } from '../../src/core/roster'
import { suggestionsFor } from '../../src/renderer/roster-edit'
import { renamePlan, saveRename, badRosterName, ROSTER_DIR } from '../../src/renderer/roster-rename'
import { setupData } from '../roster-fake'

const A = 'Hồ Văn Mẫu', B = 'Hồ Văn Mới'
let dir: string, store: VaultStore, bin: string[]
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const put = (rel: string, text: string) => writeFile(join(dir, rel), text)
const logs = async () => { let s = ''; for (const f of await readdir(join(dir, '_log')).catch(() => [])) s += await read(`_log/${f}`); return s }
const person = (name: string, more = '') => put(`Người/${name}.md`, `---\nho_ten: ${name}\n${more}---\nGhi chú\n`)
const SETUP = `${ROSTER_DIR}/Cách đặt lịch.md`
const yearFile = (y: number, rows: string[], more = '') => put(`${ROSTER_DIR}/${y}.md`, [
  '---', 'loai: lich-phuc-vu-nam', `nam: ${y}`, 'bang:', `  - { buoi: b1, tu: ${y}-01-01, den: ${y}-12-31, cot: ["l1:t1:*", "l1:t2:*"] }`,
  more || 'may_xep: {}', 'khong_xep: []', '---', '## Chúa nhật', '', 'Chữ của Mục sư: Hồ Văn Mẫu.', '', '| Ngày | Đàn | Dâng hiến |', '| --- | :-: | --- |', ...rows, '', 'Cuối.', ''].join('\r\n'))
const cells = async (y: number) => {
  const r = readYear(parseNote(await read(`${ROSTER_DIR}/${y}.md`)), readSetup(parseNote(await read(SETUP)).data).setup!, y)
  return Object.fromEntries(Object.entries(r.cells).map(([k, v]) => [k.slice(3), v.map(s => (s.locked ? '*' : '') + s.text)]))
}
const setup = async (nguoi: unknown[]) => {
  const d = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Đàn' }, { ten: 'Dâng hiến', so_nguoi: 2 }] }], '2026-01-01') as any
  d.danh_sach = [{ id: 'd1', ten: 'Đàn', nguoi }]
  d.phien[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  await put(SETUP, serializeNote(null, d, ''))
}
const load = async () => { store = new VaultStore(dir); await store.load() }
const plan = (to = B, file = to, who = A) =>
  renamePlan(listNotes(store, ROSTER_DIR), listNotes(store, 'Người'), listNotes(store, 'Người').find(r => r.name === who)!, to, file)
const wrap = <T extends unknown[], R>(f: (...a: T) => Promise<R>) => async (...a: T) => { try { return await f(...a) } catch (e) { throw encodeError(e) } }
const api = {
  trashRoster: wrap((rels: string[], mode: 'copy', text: string) => trashRoster(store, rels, mode, text, { trash: async p => { bin.push(p); await rm(p) }, driveType: async () => 3, tmp: join(dir, '..', `${dir.split(/[\\/]/).pop()}-tmp`) })),
  saveMany: wrap((items: any[], text: string) => writeMany(store, items, text)),
}
const save = (p: ReturnType<typeof plan>, copied = {}) => {
  const r = listNotes(store, 'Người').find(x => x.name === A)!
  return saveRename(api, p, { rel: r.rel, data: { ...r.data, ho_ten: B }, body: r.body, mtimeMs: r.mtimeMs }, `Sửa người ${A}, đổi tên trong lịch phục vụ`, copied)
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t462-')); bin = []
  for (const f of ['Người', 'Roster', ROSTER_DIR]) await mkdir(join(dir, f))
  await person(A); await person('Đinh Văn Giả')
  await setup([{ nguoi: `[[${A}]]`, ten: A }, { nguoi: '[[Đinh Văn Giả]]', ten: 'Đinh Văn Giả' }])
})
afterEach(async () => { await rm(dir, { recursive: true, force: true }); await rm(`${dir}-tmp`, { recursive: true, force: true }) })

test('whole slots of both years, links and the own list entry follow; everything else stays byte for byte', async () => {
  const nfd = A.normalize('NFD')
  await yearFile(2026, [`| 04/01 | **${A}** | *${A}*,  **${A}** , A\\, B |`, `| 11/01 (nghỉ: ${A}) | ${nfd} | ${A} nhỏ |`])
  await yearFile(2027, [`| 03/01 |**[[${A}\\|${A}]]**| **[[${A}]]**, - |`, `| 10/01 | ** ${A}, Đinh Văn Giả ** | [[Đinh Văn Giả\\|${A}]] |`, `| không ngày | ${A} nhỏ | |`])
  await load()
  const was26 = await read(`${ROSTER_DIR}/2026.md`), was27 = await read(`${ROSTER_DIR}/2027.md`), was = await read(SETUP)
  const p = plan()!
  expect(p.text).toContain(`"${A}" sẽ thành "${B}" trong danh sách người phục vụ và 6 ô lịch (năm 2026: 3 ô, năm 2027: 3 ô)`)
  expect(p.text).not.toContain('giữ nguyên')
  await save(p)
  expect(await read(`${ROSTER_DIR}/2026.md`)).toBe(was26.replace(`**${A}** | *`, `**${B}** | *`).replace(`,  **${A}** ,`, `,  **${B}** ,`).replace(`| ${nfd} |`, `| ${B} |`))
  expect(await read(`${ROSTER_DIR}/2027.md`)).toBe(was27.replace(`\\|${A}]]**|`, `\\|${B}]]**|`).replace(`** ${A}, Đ`, `** ${B}, Đ`))
  expect(await read(SETUP)).toBe(was.replace(`ten: ${A}`, `ten: ${B}`))
  expect(bin).toHaveLength(3)
  // The file rename then moves the links, also the ones with shown words inside a table cell.
  await renameNote(store, `Người/${A}.md`, `Người/${B}.md`)
  expect(await read(`${ROSTER_DIR}/2027.md`)).toContain(`|**[[${B}\\|${B}]]**| **[[${B}]]**, - |`)
  expect(await read(SETUP)).toContain(`nguoi: "[[${B}]]"`)
  const s = readSetup(parseNote(await read(SETUP)).data).setup!
  expect(suggestionsFor(s, 'b1', '2027-01-17', 'l1:t1:*', listNotes(store, 'Người')).list.map(x => x.text)).toEqual([B, 'Đinh Văn Giả'])
  const l = await logs()
  expect(l.match(/đổi tên trong lịch phục vụ/g)).toHaveLength(1)
  expect(l.match(/Lưu bản cũ vào Thùng rác: 2026\.md, 2027\.md, Cách đặt lịch\.md/g)).toHaveLength(1)
})

test('the locks stay: a machine slot stays the machine\'s, a slot typed over the machine\'s stays the pastor\'s', async () => {
  await yearFile(2027, [`| 03/01 | ${A} | ${A}, ${A} |`], `may_xep: { "2027-01-03|l1:t1:*|0": "${A}", "2027-01-03|l1:t2:*|0": "${B}", "2027-01-03|l1:t2:*|1": "Ai Đó" }`)
  await load()
  expect(await cells(2027)).toEqual({ '2027-01-03|l1:t1:*': [A], '2027-01-03|l1:t2:*': [`*${A}`, `*${A}`] })
  await save(plan())
  expect(await cells(2027)).toEqual({ '2027-01-03|l1:t1:*': [B], '2027-01-03|l1:t2:*': [`*${B}`, `*${B}`] })
})

test('a name with marks is escaped in the cell; khong_xep follows', async () => {
  await yearFile(2027, [`| 03/01 | **${A}** | |`])
  await put(`${ROSTER_DIR}/2027.md`, (await read(`${ROSTER_DIR}/2027.md`)).replace('khong_xep: []', `khong_xep: [{ ngay: 2027-01-10, nguoi: ${A} }]`))
  await load()
  await save(plan('A, *B* | <c>', A))
  expect(await cells(2027)).toEqual({ '2027-01-03|l1:t1:*': ['*A, *B* | <c>'] })
  expect((parseNote(await read(`${ROSTER_DIR}/2027.md`)).data.khong_xep as any)[0].nguoi).toBe('A, *B* | <c>')
})

test('two people share the old name (a note, a free entry, another person\'s entry): plain cells stay and are counted, links and the own entry follow', async () => {
  const rows = [`| 03/01 | **${A}** | **[[${A}\\|${A}]]** |`, `| 10/01 | **${A}** | |`]
  const own = { nguoi: `[[${A}]]`, ten: A }
  for (const [note, entry, who] of [[true, null, 'Hồ Văn Mẫu 2'], [false, { ten: A }, 'trong danh sách phục vụ'], [false, { nguoi: '[[Đinh Văn Giả]]', ten: A }, 'trong danh sách phục vụ']] as const) {
    await setup([own, ...(entry ? [entry] : [])]); await yearFile(2027, rows); await person(A)
    if (note) await put('Người/Hồ Văn Mẫu 2.md', `---\nho_ten: ${A}\n---\n`); else await rm(join(dir, 'Người/Hồ Văn Mẫu 2.md'), { force: true })
    await load()
    const p = plan()!
    expect(p.text).toContain('danh sách người phục vụ và 1 ô lịch (năm 2027: 1 ô)')
    expect(p.text).toContain(`2 ô lịch (năm 2027: 2 ô) ghi "${A}" được giữ nguyên, vì `)
    expect(p.text).toContain(who)
    await save(p)
    expect(await cells(2027)).toEqual({ '2027-01-03|l1:t1:*': [`*${A}`], '2027-01-03|l1:t2:*': [`*[[${A}|${B}]]`], '2027-01-10|l1:t1:*': [`*${A}`] })
    const ten = (parseNote(await read(SETUP)).data.danh_sach as any)[0].nguoi.map((x: any) => x.ten)
    expect(ten).toEqual(entry ? [B, A] : [B])
  }
})

test('a list name the pastor typed differently stays; a taken new name is said; nothing to change asks nothing', async () => {
  await setup([{ nguoi: `[[${A}]]`, ten: 'Thầy Mẫu' }])
  await yearFile(2027, ['| 03/01 | **Thầy Mẫu** | |'])
  await load()
  expect(plan()).toBeNull()
  await yearFile(2027, [`| 03/01 | **Thầy Mẫu** | **${A}** |`]); await load()
  const p = plan('Đinh Văn Giả', 'Đinh Văn Giả 2')!
  expect(p.items.map(i => i.rel)).toEqual([`${ROSTER_DIR}/2027.md`])
  expect(p.text).toContain('Lưu ý: tên "Đinh Văn Giả" cũng là tên của Đinh Văn Giả')
  await rm(join(dir, SETUP)); await load()
  expect(plan()).toBeNull() // no roster
})

test('a broken file, a damaged table and a broken setup are never written, and the question says the old name stays there', async () => {
  await yearFile(2026, [`| 04/01 | **${A}** | x | y | z |`])
  await yearFile(2027, [`| 03/01 | **${A}** | |`]); await yearFile(2028, [`| 02/01 | **${A}** | |`])
  await put(`${ROSTER_DIR}/2028.md`, (await read(`${ROSTER_DIR}/2028.md`)).replace('nam: 2028', 'nam: [2028'))
  await load()
  const was = [await read(`${ROSTER_DIR}/2026.md`), await read(`${ROSTER_DIR}/2028.md`)]
  const p = plan()!
  expect(p.text).toContain('Tệp 2026.md, 2028.md có chỗ bị lỗi')
  await save(p)
  expect([await read(`${ROSTER_DIR}/2026.md`), await read(`${ROSTER_DIR}/2028.md`)]).toEqual(was)
  expect(await read(`${ROSTER_DIR}/2027.md`)).toContain(`**${B}**`)
  await person(A)
  await put(SETUP, '---\nloai: [lich\n---\n'); await yearFile(2027, [`| 03/01 | **${A}** | |`]); await load()
  expect(plan()).toMatchObject({ items: [], act: 'Vẫn lưu tên mới' })
  expect(plan()!.text).toContain('Tệp Cách đặt lịch.md bị lỗi')
})

test('a file edited outside since the question: nothing is written, no name is lost', async () => {
  await yearFile(2026, [`| 04/01 | **${A}** | |`]); await yearFile(2027, [`| 03/01 | **${A}** | |`]); await load()
  const p = plan()
  await yearFile(2027, [`| 03/01 | **${A}** | **Chữ mới** |`])
  const was = [await read(`${ROSTER_DIR}/2026.md`), await read(SETUP), await read(`Người/${A}.md`)]
  await expect(save(p)).rejects.toThrow('cm:note_changed')
  expect([await read(`${ROSTER_DIR}/2026.md`), await read(SETUP), await read(`Người/${A}.md`)]).toEqual(was)
  expect(await read(`${ROSTER_DIR}/2027.md`)).toContain('Chữ mới')
})

test('a write that stops half way says so, and the same save again finishes it with one log line and no second copy', async () => {
  await yearFile(2026, [`| 04/01 | **${A}** | |`]); await yearFile(2027, [`| 03/01 | **${A}** | |`]); await load()
  const copied = {}
  await chmod(join(dir, `${ROSTER_DIR}/2027.md`), 0o444)
  const e = await save(plan(), copied).then(() => null, x => x)
  await chmod(join(dir, `${ROSTER_DIR}/2027.md`), 0o666)
  expect(manyLeft(e)).toEqual([`${ROSTER_DIR}/2027.md`, SETUP, `Người/${A}.md`])
  expect(plainManyError(e, 4).text).toContain('Đã lưu một phần. Một chương trình khác đang mở 2027')
  expect(await read(`${ROSTER_DIR}/2026.md`)).toContain(`**${B}**`)
  expect(await read(`Người/${A}.md`)).toContain(`ho_ten: ${A}`) // the profile last: the old name is still there to finish from
  const again = plan()!
  expect(again.items.map(i => i.rel)).toEqual([`${ROSTER_DIR}/2027.md`, SETUP])
  await save(again, copied)
  expect(await read(`${ROSTER_DIR}/2027.md`)).toContain(`**${B}**`)
  expect(await read(`Người/${A}.md`)).toContain(`ho_ten: ${B}`)
  expect(bin).toHaveLength(3)
  expect((await logs()).match(/đổi tên trong lịch phục vụ/g)).toHaveLength(1)
})

test('names the roster files cannot hold', () => {
  expect(['-', '—', 'x'.repeat(121)].map(badRosterName)).toEqual([true, true, true])
  expect(['- An', 'Ân', 'x'.repeat(120)].map(badRosterName)).toEqual([false, false, false])
})

// T-465: "-", "—" and "–" in a cell are the empty-on-purpose mark, never this person's name.
describe.each(['-', '—', '–'])('an old name that is only "%s"', dash => {
  const marks = ['| 04/01 | - | —, **–** |', '| 11/01 | **-** | **Đinh Văn Giả**, - |', '| không ngày | - | — |']
  const years = async () => Object.fromEntries(await Promise.all([2026, 2027].map(async y => [y, await read(`${ROSTER_DIR}/${y}.md`)] as const)))
  const khong = async (y: number) => put(`${ROSTER_DIR}/${y}.md`, (await read(`${ROSTER_DIR}/${y}.md`)).replace('khong_xep: []', `khong_xep: [{ ngay: ${y}-01-10, nguoi: "${dash}" }]`))

  test.each([
    ['Tên gọi', `ho_ten: ${A}\nten_goi: "${dash}"`, { ho_ten: A }, A],
    ['Họ tên', `ho_ten: "${dash}"`, { ho_ten: B }, B],
  ])('as %s: no year file changes, nothing is asked, the person is saved', async (_field, front, data, to) => {
    await put(`Người/${A}.md`, `---\n${front}\n---\nGhi chú\n`)
    for (const y of [2026, 2027]) { await yearFile(y, marks); await khong(y) }
    await load()
    const was = await years(), wasSetup = await read(SETUP), p = plan(to, A)
    const r = listNotes(store, 'Người').find(x => x.name === A)!
    await saveRename(api, p, { rel: r.rel, data, body: r.body, mtimeMs: r.mtimeMs }, 'Sửa người', {})
    expect(await years()).toEqual(was)
    expect(await read(SETUP)).toBe(wasSetup)
    expect(p).toBeNull()
    expect(bin).toEqual([])
    expect(parseNote(await read(`Người/${A}.md`)).data).toEqual(data)
  })

  test('links to the person and their own list entry still follow; only the link cell is counted', async () => {
    await put(`Người/${A}.md`, `---\nho_ten: "${dash}"\n---\n`)
    await setup([{ nguoi: `[[${A}]]`, ten: dash }, { ten: dash }])
    await yearFile(2026, marks); await yearFile(2027, [...marks, `| 18/01 | **[[${A}\\|${dash}]]** | - |`]); await load()
    const was = await years(), p = plan(B, A)!
    expect(p.text).toContain('danh sách người phục vụ và 1 ô lịch (năm 2027: 1 ô)')
    expect(p.text).not.toContain('được giữ nguyên')
    await saveRename(api, p, { rel: `Người/${A}.md`, data: { ho_ten: B }, body: '', mtimeMs: listNotes(store, 'Người').find(x => x.name === A)!.mtimeMs }, 'Sửa người', {})
    expect(await years()).toEqual({ 2026: was[2026], 2027: was[2027].replace(`\\|${dash}]]`, `\\|${B}]]`) })
    expect((parseNote(await read(SETUP)).data.danh_sach as any)[0].nguoi.map((x: any) => x.ten)).toEqual([B, dash])
  })

  test('a broken year file or setup is not said to hold the name', async () => {
    await put(`Người/${A}.md`, `---\nho_ten: "${dash}"\n---\n`)
    await yearFile(2027, marks)
    await put(`${ROSTER_DIR}/2027.md`, (await read(`${ROSTER_DIR}/2027.md`)).replace('nam: 2027', 'nam: [2027')); await load()
    expect(plan(B, A)).toBeNull()
    await yearFile(2027, marks); await put(SETUP, '---\nloai: [lich\n---\n'); await load()
    expect(plan(B, A)).toBeNull()
  })
})

test('an old name over 120 letters matches no plain cell either', async () => {
  const long = 'x'.repeat(121)
  await person(A, `ten_goi: ${long}\n`); await yearFile(2027, [`| 03/01 | **${long}** | |`]); await load()
  expect(plan(A, A)).toBeNull()
})
