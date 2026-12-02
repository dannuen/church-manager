// T-130 (T-126 finding 1): a truong, chi_phai or thanh_vien written by hand in Obsidian as one link or one map, not a list,
// is read as a one-entry list and kept on every save; it is never dropped. Moved from evidence/T-126/probe.test.ts test 8.
import { gatherChiPhai, setLeader } from '../../src/core/chiphai'
import { parseFamily, moveChiPhai, addMember, endMember, openSince } from '../../src/core/families'
import { renameItem } from '../../src/core/lists'
import { parseNote, serializeNote } from '../../src/core/note'
import type { NoteRec } from '../../src/core/records'

const rec = (folder: string, name: string, text: string): NoteRec => {
  const n = parseNote(text)
  return { rel: `${folder}/${name}.md`, name, data: n.data as Record<string, unknown>, body: n.body, mtimeMs: 0 }
}
const leaderOf = (r: NoteRec) => gatherChiPhai([r], [])[0].cp

test('truong as one link: shown as the current Trưởng; Đổi Trưởng closes it and keeps it', () => {
  const text = '---\nten: Chi phái Tay\ntruong: "[[Lê Văn Cha]]"\n---\n'
  const r = rec('Chi phái', 'Chi phái Tay', text)
  expect(leaderOf(r).leader).toBe('Lê Văn Cha')
  const out = setLeader(r.data, 'Lê Văn Mới', '2026-11')
  expect(out.truong).toEqual([{ nguoi: '[[Lê Văn Cha]]', den: '2026-11' }, { nguoi: '[[Lê Văn Mới]]', tu: '2026-11' }])
  const saved = serializeNote(parseNote(text), out, r.body)
  expect(saved).toContain('Lê Văn Cha')
  const again = rec('Chi phái', 'Chi phái Tay', saved)
  expect(leaderOf(again).leader).toBe('Lê Văn Mới')
  expect(leaderOf(again).leaders).toEqual([{ person: 'Lê Văn Cha', until: '2026-11' }, { person: 'Lê Văn Mới', since: '2026-11' }])
})

test('truong as one map: its dates are kept; openSince reads its tu', () => {
  const r = rec('Chi phái', 'C', '---\nten: C\ntruong:\n  nguoi: "[[An]]"\n  tu: 2015\n---\n')
  expect(leaderOf(r)).toMatchObject({ leader: 'An', leaders: [{ person: 'An', since: '2015' }] })
  expect(openSince(r.data, 'truong')).toBe('2015')
  expect(setLeader(r.data, 'Chi', '2026-11').truong).toEqual([{ nguoi: '[[An]]', tu: 2015, den: '2026-11' }, { nguoi: '[[Chi]]', tu: '2026-11' }])
})

test('truong as plain text or another scalar is kept as an entry, never dropped', () => {
  for (const v of ['Lê Văn Cha', 7, true]) {
    const out = setLeader({ ten: 'C', truong: v }, 'Mới', '2026-11')
    expect((out.truong as unknown[])[0]).toEqual({ nguoi: v, den: '2026-11' })
  }
  // Missing, null or blank: nothing to keep.
  for (const v of [undefined, null, '', '  ']) expect(setLeader({ ten: 'C', truong: v }, 'Mới', '2026-11').truong).toEqual([{ nguoi: '[[Mới]]', tu: '2026-11' }])
})

test('chi_phai as one link or one map: the family shows it, Đổi Chi phái closes it and keeps it', () => {
  const a = rec('Gia đình', 'G', '---\nten: G\nchi_phai: "[[Chi phái 3]]"\nthanh_vien: []\n---\n')
  expect(parseFamily(a).chiPhai).toBe('Chi phái 3')
  expect(moveChiPhai(a.data, 'Chi phái 4', '2026-11').chi_phai).toEqual([{ ten: '[[Chi phái 3]]', den: '2026-11' }, { ten: '[[Chi phái 4]]', tu: '2026-11' }])
  const b = rec('Gia đình', 'G', '---\nten: G\nchi_phai:\n  ten: "[[Chi phái 3]]"\n  tu: "2019"\n---\n')
  expect(parseFamily(b).chiPhai).toBe('Chi phái 3')
  expect(openSince(b.data, 'chi_phai')).toBe('2019')
  expect(moveChiPhai(b.data, 'Chi phái 4', '2026-11').chi_phai).toEqual([{ ten: '[[Chi phái 3]]', tu: '2019', den: '2026-11' }, { ten: '[[Chi phái 4]]', tu: '2026-11' }])
})

test('thanh_vien as one link or one map: shown as a member; Thêm thành viên and Rời gia đình keep it', () => {
  const a = rec('Gia đình', 'G', '---\nten: G\nthanh_vien: "[[Tô Văn Một]]"\n---\n')
  expect(parseFamily(a)).toMatchObject({ members: [{ person: 'Tô Văn Một', role: '' }], ended: false })
  expect(addMember(a.data, 'Tô Thị Hai', 'Con', '2026-11').thanh_vien).toEqual([{ nguoi: '[[Tô Văn Một]]' }, { nguoi: '[[Tô Thị Hai]]', vai: 'Con', tu: '2026-11' }])
  expect(endMember(a.data, 'Tô Văn Một', '2026-11').thanh_vien).toEqual([{ nguoi: '[[Tô Văn Một]]', den: '2026-11' }])
  const b = rec('Gia đình', 'G', '---\nten: G\nthanh_vien:\n  nguoi: "[[Tô Văn Một]]"\n  vai: Chủ hộ\n  tu: "2018"\n---\n')
  expect(parseFamily(b).members).toEqual([{ person: 'Tô Văn Một', role: 'Chủ hộ', since: '2018' }])
  expect(addMember(b.data, 'Tô Thị Hai', 'Con', '2026-11').thanh_vien).toEqual([{ nguoi: '[[Tô Văn Một]]', vai: 'Chủ hộ', tu: '2018' }, { nguoi: '[[Tô Thị Hai]]', vai: 'Con', tu: '2026-11' }])
})

test('renaming a Vai trò gia đình item also renames it in a one-map thanh_vien', () => {
  const fam = rec('Gia đình', 'G', '---\nten: G\nthanh_vien:\n  nguoi: "[[A]]"\n  vai: Con\n---\n')
  const plan = renameItem('vai_tro', undefined, [fam], 'Con', 'Con cái')
  const item = plan.items.find(i => i.rel === fam.rel)
  expect(item?.data.thanh_vien).toEqual([{ nguoi: '[[A]]', vai: 'Con cái' }])
})
