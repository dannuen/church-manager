// Cell editing on the roster page (T-411; GOAL checks 5, 6, 13): typed text to slots, the save of one change with its loss
// question, and the suggestions of a cell. Made-up names only (CONSTITUTION 13).
import { test, expect } from 'vitest'
import { typedSlots, cellText, yearSave, suggestionsFor } from '../../src/renderer/roster-edit'
import { readYear, writeYear, cellKey, offKey, type Cells } from '../../src/core/roster-file'
import { readSetup } from '../../src/core/roster'
import type { NoteRec } from '../../src/core/records'
import { setupData, CHECK3 } from '../roster-fake'

const setup = readSetup(setupData(CHECK3)).setup!
const note = (y: { data: Record<string, unknown>; body: string }) => ({ ...y, raw: '', eol: '\n' as const })

test('typed text becomes slots: trimmed, a dash of any kind is "-", empty slots at the end go', () => {
  expect(typedSlots(['  Lê Văn Bình ', '—', '', ''])).toEqual([{ text: 'Lê Văn Bình', locked: true }, { text: '-', locked: true }])
  expect(typedSlots(['', 'An'])).toEqual([{ text: '', locked: false }, { text: 'An', locked: true }])
  expect(typedSlots(['  ', ''])).toEqual([])
  expect(typedSlots(['<b>x</b>'])).toEqual([{ text: '<b>x</b>', locked: true }])
  expect(cellText([{ text: 'An', locked: true }, { text: '', locked: false }, { text: '-', locked: true }])).toBe('An, –')
  expect(cellText(undefined)).toBe('')
})

test('one cell saved into a new year file: nothing is lost, the text reads back exactly', () => {
  const k = cellKey('b1', '2027-01-03', 'l1:t1:*')
  const cells: Cells = { [k]: typedSlots(['Câu dài có dấu | và *sao*, <b>x</b>']) }
  const s = yearSave(null, setup, 2027, cells, {})
  expect(s.text).toBeNull()
  expect(readYear(s.y, setup, 2027).cells[k]).toEqual(cells[k])
})

test('a day off keeps the names of its row, and taking it away brings them back', () => {
  const k = cellKey('b1', '2027-01-03', 'l1:t1:*')
  const first = yearSave(null, setup, 2027, { [k]: typedSlots(['An']) }, {})
  const off = yearSave(note(first.y), setup, 2027, { [k]: typedSlots(['An']) }, { [offKey('b1', '2027-01-03')]: 'Mưa bão' })
  expect(off.text).toBeNull()
  const read = readYear(off.y, setup, 2027)
  expect(read.offDays).toEqual({ [offKey('b1', '2027-01-03')]: 'Mưa bão' })
  expect(read.cells[k]).toEqual(typedSlots(['An']))
  const back = yearSave(note(off.y), setup, 2027, read.cells, {})
  expect(readYear(back.y, setup, 2027)).toMatchObject({ offDays: {}, cells: { [k]: typedSlots(['An']) } })
})

test('a save that would lose names (the setup lost a column in Obsidian) asks first, naming what goes', () => {
  const k = cellKey('b1', '2027-01-10', 'l1:t2:*')
  const first = yearSave(null, setup, 2027, { [k]: typedSlots(['An', '-']) }, {})
  const fewer = readSetup(setupData(CHECK3)).setup!
  fewer.phien[0].buoi[0].tiet_muc = fewer.phien[0].buoi[0].tiet_muc.filter(t => t.id !== 't2')
  const old = note(first.y)
  const s = yearSave(old, fewer, 2027, readYear(old, setup, 2027).cells, {})
  expect(s.text).toBe('Sẽ mất 1 ô đã có tên và 1 ô để trống có chủ ý trong tệp 2027.md. Tiếp tục?')
})

const person = (name: string, data: Record<string, unknown>): NoteRec => ({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 1 })

test('suggestions: the item\'s list first (not those on leave that day), then Người; two people with one name are both listed and marked', () => {
  const s = readSetup({ ...setupData(CHECK3), danh_sach: [{ id: 'd1', nguoi: [
    { ten: 'Phan Thị Hoa' }, { ten: 'Đỗ Quang Vinh', nghi: [{ tu: '2027-01-01' }] }, { ten: 'Võ Minh Tâm', nghi: [{ tu: '2026-01-01', den: '2026-06-01' }] },
  ] }] }).setup!
  s.phien[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  const people = [
    person('Trần Văn An', { ho_ten: 'Trần Văn An', ngay_sinh: '1980-02-03' }),
    person('Trần Văn An (2)', { ho_ten: 'Trần Văn An', ngay_sinh: '1995' }),
    person('Lý Thu', { ho_ten: 'Lý Thị Thu', ten_goi: 'Lý Thu' }),
  ]
  const { list, twins } = suggestionsFor(s, 'b1', '2027-01-03', 'l1:t1:*', people)
  expect(list.map(x => x.text)).toEqual(['Phan Thị Hoa', 'Võ Minh Tâm', 'Lý Thu', 'Trần Văn An', 'Trần Văn An'])
  expect(list.find(x => x.text === 'Lý Thu')!.detail).toBe('Lý Thị Thu')
  expect(twins.get('Trần Văn An')!.map(x => x.detail)).toEqual(['sinh 1980', 'sinh 1995'])
  expect(twins.has('Lý Thu')).toBe(false)
})

test('writeYear and yearSave agree (the save is writeYear itself)', () => {
  const cells = { [cellKey('b1', '2027-01-03', 'l1:t2:*')]: typedSlots(['An', 'Bình']) }
  expect(yearSave(null, setup, 2027, cells, {}).y).toEqual(writeYear(null, setup, 2027, cells, {}))
})

test('T-412 check 9: a person on leave in the column\'s list is not suggested from Người either from that day, and is before it', () => {
  const s = readSetup({ ...setupData(CHECK3), danh_sach: [{ id: 'd1', nguoi: [
    { nguoi: '[[Đinh Văn Giả]]', ten: 'Giả', nghi: [{ tu: '2027-07-01' }] }, { ten: 'Khách Tự Do', nghi: [{ tu: '2027-07-01' }] },
  ] }] }).setup!
  s.phien[0].buoi[0].tiet_muc[0].danh_sach = 'd1'
  const people = [person('Đinh Văn Giả', { ho_ten: 'Đinh Văn Giả', ten_goi: 'Giả' }), person('Lâm Thị Mẫu', { ho_ten: 'Lâm Thị Mẫu' })]
  const on = (day: string) => suggestionsFor(s, 'b1', day, 'l1:t1:*', people).list.map(x => x.text)
  expect(on('2027-06-27')).toEqual(['Giả', 'Khách Tự Do', 'Lâm Thị Mẫu'])
  expect(on('2027-07-04')).toEqual(['Lâm Thị Mẫu'])
})
