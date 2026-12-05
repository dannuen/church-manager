// Editing a term (plan 5 Task 3b, T-146; docs/plans/plan-5.md decisions 13, 14, 18; GOAL checks 6 and 9). The saves are built from the
// raw `thanh_vien` entries: every entry the pastor did not touch stays the same value in the same place (T-154 optional 1).
import { addDeacon, setPosition, removeDeacon, renamedTerm, inTerm } from '../../src/core/bcs'
import { parseNote, serializeNote } from '../../src/core/note'

const e = (p: string, v?: string, more: Record<string, unknown> = {}) => ({ nguoi: `[[${p}]]`, ...(v ? { vi_tri: v } : {}), ...more })

test('addDeacon into an empty term', () => {
  expect(addDeacon({ ten: 'T', tu: '2025-01', den: '2027-01' }, 'An', 'Thư ký')).toEqual({
    data: { ten: 'T', tu: '2025-01', den: '2027-01', thanh_vien: [{ nguoi: '[[An]]', vi_tri: 'Thư ký' }] }, displaced: null })
})

test('addDeacon as a held Thư ký: the old holder becomes Ủy viên, every other entry the same object', () => {
  const bare = '[[Chi]]', b = e('Bình', 'Thủ quỹ', { ghi: 'x' }), a = e('An', 'Thư ký', { ghi: 'y' })
  const { data, displaced } = addDeacon({ thanh_vien: [bare, a, b, 42] }, 'Dũng', 'Thư ký')
  const tv = data.thanh_vien as unknown[]
  expect(displaced).toBe('An')
  expect(tv).toEqual([bare, { ...a, vi_tri: 'Ủy viên' }, b, 42, e('Dũng', 'Thư ký')])
  expect(tv[0]).toBe(bare); expect(tv[2]).toBe(b); expect(tv[3]).toBe(42)
})

test('setPosition to a held Thư ký makes the old holder Ủy viên; nothing else moves', () => {
  const bare = '[[Chi]]', a = e('An', 'Thư ký'), b = e('Bình', undefined, { ghi: 1 }), c = e('Cường', 'Thủ quỹ')
  const { data, displaced } = setPosition({ k: 1, thanh_vien: [a, bare, b, c] }, 'Bình', 'Thư ký')
  const tv = data.thanh_vien as unknown[]
  expect(displaced).toBe('An')
  expect(tv).toEqual([{ ...a, vi_tri: 'Ủy viên' }, bare, { ...b, vi_tri: 'Thư ký' }, c])
  expect(tv[1]).toBe(bare); expect(tv[3]).toBe(c); expect(data.k).toBe(1)
})

test('setPosition to Ủy viên displaces nobody', () => {
  const r = setPosition({ thanh_vien: [e('An', 'Thư ký'), e('Bình', 'Ủy viên')] }, 'An', 'Ủy viên')
  expect(r.displaced).toBeNull()
  expect(r.data.thanh_vien).toEqual([e('An', 'Ủy viên'), e('Bình', 'Ủy viên')])
})

// T-158 finding 1: a person removed in Obsidian while the form was open must not cost the Thư ký their position.
test('setPosition for a person no longer in the term changes nothing and displaces nobody', () => {
  const data = { thanh_vien: [e('Bình', 'Thư ký')] }
  expect(setPosition(data, 'An', 'Thư ký')).toEqual({ data, displaced: null })
})

test('removeDeacon drops only that person; every other entry is the same object, in the same order', () => {
  const bare = '[[Chi]]', a = e('An', 'Thư ký'), b = e('Bình'), junk = { ghi: 'không có nguoi' }
  const data = removeDeacon({ thanh_vien: [bare, a, junk, b] }, 'An')
  const tv = data.thanh_vien as unknown[]
  expect(tv).toEqual([bare, junk, b])
  expect(tv[0]).toBe(bare); expect(tv[1]).toBe(junk); expect(tv[2]).toBe(b)
})

test('a hand-written single link or map is kept as a one-entry list', () => {
  expect(addDeacon({ thanh_vien: '[[An]]' }, 'Bình', 'Ủy viên').data.thanh_vien).toEqual([{ nguoi: '[[An]]' }, e('Bình', 'Ủy viên')])
  const m = e('An', 'Thư ký', { x: 1 })
  expect(addDeacon({ thanh_vien: m }, 'Bình', 'Ủy viên').data.thanh_vien).toEqual([m, e('Bình', 'Ủy viên')])
})

test('inTerm sees a plain link inside the list too (NFC and NFD the same)', () => {
  const d = { thanh_vien: ['[[An]]', e('Bình')] }
  expect(inTerm(d, 'An')).toBe(true)
  expect(inTerm(d, 'Bình'.normalize('NFD'))).toBe(true)
  expect(inTerm(d, 'Chi')).toBe(false)
})

test('renamedTerm: an app-made name follows a year change; a month-only change keeps the name; a hand-made name gives null', () => {
  expect(renamedTerm('Nhiệm kỳ 2025-2027', '', '2025-01', '2027-01', '2026-01', '2028-01')).toBe('Nhiệm kỳ 2026-2028')
  expect(renamedTerm('Nhiệm kỳ 2025-2027', 'Nhiệm kỳ 2025-2027', '2025-01', '2027-01', '2025-03', '2027-03')).toBe('Nhiệm kỳ 2025-2027')
  expect(renamedTerm('Nhiệm kỳ này', 'Nhiệm kỳ này', '2025-01', '2027-01', '2026-01', '2028-01')).toBeNull()
})

test('renamedTerm: a stuck rename (old file name, new ten and months) still counts as app-named (plan 6 decision 16c)', () => {
  // The file a part-way stop leaves: name 2025-2027, but ten and months already 2026-2028.
  expect(renamedTerm('Nhiệm kỳ 2025-2027', 'Nhiệm kỳ 2026-2028', '2026-01', '2028-01', '2027-01', '2029-01')).toBe('Nhiệm kỳ 2027-2029')
  expect(renamedTerm('Nhiệm kỳ 2025-2027', 'Nhiệm kỳ 2026-2028', '2026-01', '2028-01', '2025-01', '2027-01')).toBe('Nhiệm kỳ 2025-2027')
})

// The data-loss trap: a plain-link list written in Obsidian must keep its exact lines through every save.
test('saving a hand-written plain-link list keeps every untouched line as it was', () => {
  const raw = '---\nten: Nhiệm kỳ tay\ntu: "2025-01"\nden: "2027-01"\nthanh_vien:\n  - "[[An]]"\n  - nguoi: "[[Bình]]"   # thư ký cũ\n    vi_tri: Thư ký\n  - "[[Chi]]"\nghi_rieng: giữ\n---\nGhi chú.\n'
  const n = parseNote(raw)
  const add = serializeNote(n, addDeacon(n.data, 'Dũng', 'Thủ quỹ').data, n.body)
  expect(add).toContain('  - "[[An]]"\n  - nguoi: "[[Bình]]"   # thư ký cũ\n    vi_tri: Thư ký\n  - "[[Chi]]"\n')
  expect(add).toContain('ghi_rieng: giữ')
  const pos = serializeNote(n, setPosition(n.data, 'Bình', 'Ủy viên').data, n.body)
  expect(pos).toContain('  - "[[An]]"\n')
  expect(pos).toContain('  - "[[Chi]]"\n')
  const rm = parseNote(serializeNote(n, removeDeacon(n.data, 'Bình'), n.body))
  expect(rm.data.thanh_vien).toEqual(['[[An]]', '[[Chi]]'])
  expect(rm.data.ghi_rieng).toBe('giữ')
})
