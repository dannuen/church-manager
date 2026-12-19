// US5 and check 14 (T-413): a change after first use starts from a chosen day (changeFrom), so earlier days keep their
// columns and names; the question names exactly what goes; Xoá buổi and Xoá lịch năm. Made-up names only (CONSTITUTION 13).
import { describe, expect, it } from 'vitest'
import { readSetup, setupData, columnsOf, columnTitle, type RosterSetup } from '../../src/core/roster'
import { writeYear, readYear, cellKey, type Cells } from '../../src/core/roster-file'
import { addTyped } from '../../src/renderer/roster-setup'
import { setSplit, listsPlan, listsOfItem } from '../../src/renderer/roster-lists'
import { workOf, fromDay, nextMeeting, dropPlan, yearDeleteText, sayNow } from '../../src/renderer/roster-change'
import { setupData as fakeData } from '../roster-fake'

const SUN = { kieu: 'tuan', thu: [0], cach: 1 }
/** Chúa nhật: Organ (t1), Chụp hình 2 people (t2), Hướng dẫn chương trình (t3). */
const OLD = readSetup(fakeData([{ ten: 'Chúa nhật', ngay: SUN, tiet_muc: [{ ten: 'Organ' }, { ten: 'Chụp hình', so_nguoi: 2 }, { ten: 'Hướng dẫn chương trình' }] }])).setup!
const s = (...t: string[]) => t.map(text => ({ text, locked: true }))
const CELLS: Cells = {
  [cellKey('b1', '2027-01-03', 'l1:t1:*')]: s('Đàn Quý Một'),
  [cellKey('b1', '2027-01-03', 'l1:t2:*')]: s('Thợ Ảnh A', 'Thợ Ảnh B'),
  [cellKey('b1', '2027-04-04', 'l1:t1:*')]: s('Đàn Quý Hai'),
  [cellKey('b1', '2027-04-11', 'l1:t3:*')]: s('Người Dẫn Giả'),
}
const yearOf = (setup: RosterSetup, cells: Cells = CELLS) => {
  const y = writeYear(null, setup, 2027, cells, { [`b1|2027-04-18`]: 'Hội đồng' })
  return { data: y.data, body: y.body, raw: '', eol: '\n' as const }
}
const titles = (setup: RosterSetup, i: number) => { const b = setup.phien[i].buoi[0]; return columnsOf(b).main.map(k => columnTitle(b, k)) }

describe('a change from a day (US5, check 10)', () => {
  it('Organ to Keyboard and photographers 2 to 1 from 01/04: the first quarter keeps its columns and names', () => {
    const work = workOf(OLD)
    expect(work.phien).toHaveLength(1)
    work.phien[0].buoi[0].tiet_muc[0].ten = 'Keyboard'
    work.phien[0].buoi[0].tiet_muc[1].so_nguoi = 1
    const next = fromDay(OLD, work, '2027-04-01')
    expect(readSetup(setupData(next)).problems).toEqual([])
    expect(next.phien.map(v => v.tu)).toEqual(['2027-01-01', '2027-04-01'])
    expect(titles(next, 0)).toEqual(['Organ', 'Chụp hình', 'Hướng dẫn chương trình'])
    expect(titles(next, 1)).toEqual(['Keyboard', 'Chụp hình', 'Hướng dẫn chương trình'])
    expect(next.phien[0].buoi[0].tiet_muc[1].so_nguoi).toBe(2)
    const p = listsPlan(OLD, next, [{ year: 2027, note: yearOf(OLD) }])
    const after = readYear({ data: p.files[0].y.data, body: p.files[0].y.body }, p.setup, 2027)
    expect(after.cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual(s('Đàn Quý Một'))
    expect(after.cells[cellKey('b1', '2027-01-03', 'l1:t2:*')]).toEqual(s('Thợ Ảnh A', 'Thợ Ảnh B'))
    expect(after.cells[cellKey('b1', '2027-04-04', 'l1:t1:*')]).toEqual(s('Đàn Quý Hai')) // a rename keeps the column (same id)
    expect(p.text).toBeNull()
  })

  it('removing a column with names from a day: the question says how many and which, from which day', () => {
    const work = workOf(OLD)
    work.phien[0].buoi[0].tiet_muc.splice(2, 1)
    const next = fromDay(OLD, work, '2027-04-01')
    const p = listsPlan(OLD, next, [{ year: 2027, note: yearOf(OLD) }])
    expect(p.text).toBe('Sẽ mất 1 ô đã có tên (Chúa nhật · Hướng dẫn chương trình từ 11/04) trong tệp 2027.md. Tiếp tục?')
    // From the first day: the column goes in the whole year, and the question says so by its first day.
    const all = listsPlan(OLD, fromDay(OLD, work, '2027-01-01'), [{ year: 2027, note: yearOf(OLD) }])
    expect(all.text).toBe('Sẽ mất 1 ô đã có tên (Chúa nhật · Hướng dẫn chương trình từ 11/04) trong tệp 2027.md. Tiếp tục?')
    expect(all.setup.phien).toHaveLength(1)
  })

  it('a split Nam và nữ from a day keeps the column and its names before the day, and the old list for those days', () => {
    const old = structuredClone(OLD)
    old.danh_sach = [{ id: 'd1', ten: 'Chụp hình', nguoi: [{ ten: 'Thợ Ảnh A' }] }]
    old.phien[0].buoi[0].tiet_muc[1].danh_sach = 'd1'
    const work = workOf(old)
    setSplit(work, 't2', 'gender', () => 'nam')
    const next = fromDay(old, work, '2027-04-01')
    expect(readSetup(setupData(next)).problems).toEqual([])
    expect(next.phien[0].buoi[0].tiet_muc[1].danh_sach).toBe('d1')
    expect(next.danh_sach.find(l => l.id === 'd1')!.nguoi).toEqual([{ ten: 'Thợ Ảnh A' }])
    expect(listsOfItem(next, next.phien[1].buoi[0].tiet_muc[1]).map(x => x.part?.ten)).toEqual(['Nam', 'Nữ'])
    const cells = { ...CELLS, [cellKey('b1', '2027-04-04', 'l1:t2:*')]: s('Thợ Ảnh C') }
    const p = listsPlan(old, next, [{ year: 2027, note: yearOf(old, cells) }])
    expect(p.text).toBe('Sẽ mất 1 ô đã có tên (Chúa nhật · Chụp hình từ 04/04) trong tệp 2027.md. Tiếp tục?')
    const after = readYear({ data: p.files[0].y.data, body: p.files[0].y.body }, p.setup, 2027)
    expect(after.cells[cellKey('b1', '2027-01-03', 'l1:t2:*')]).toEqual(s('Thợ Ảnh A', 'Thợ Ảnh B'))
  })

  it('a service every 2 weeks keeps its days when changed from a day', () => {
    const old = readSetup(fakeData([{ ten: 'Thanh niên', ngay: { kieu: 'tuan', thu: [6], cach: 2 }, tiet_muc: [{ ten: 'Hát dẫn' }] }])).setup!
    const work = workOf(old)
    work.phien[0].buoi[0].tiet_muc[0].ten = 'Hát dẫn mới'
    const next = fromDay(old, work, '2027-04-07')
    expect(next.phien[1].buoi[0].ngay).toEqual({ kieu: 'tuan', thu: [6], cach: 2, moc: '2027-01-01' })
  })

  it('a new item on the working copy never takes an id an earlier version uses', () => {
    const work = workOf(OLD)
    const b = work.phien[0].buoi[0]
    b.tiet_muc.splice(2, 1) // t3 leaves the working copy, but the first version keeps it
    addTyped(work, b, 'Đàn')
    expect(b.tiet_muc.map(t => t.id)).toEqual(['t1', 't2', 't4'])
  })

  it('the default day is the next meeting day after today', () => {
    expect(nextMeeting(OLD, '2027-03-31')).toBe('2027-04-04')
    expect(nextMeeting(OLD, '2027-04-04')).toBe('2027-04-11')
  })
})

describe('deletes (check 14)', () => {
  it('Xoá buổi from a day: the service leaves every version from that day, earlier days keep it; the question names what goes', () => {
    const p = dropPlan(OLD, 'b1', '2027-04-01', [{ year: 2027, note: yearOf(OLD) }])
    expect(p.setup.phien.map(v => [v.tu, v.buoi.length])).toEqual([['2027-01-01', 1], ['2027-04-01', 0]])
    expect(p.text).toBe('Sẽ mất 2 ô đã có tên (Chúa nhật · Organ từ 04/04, Chúa nhật · Hướng dẫn chương trình từ 11/04) và 1 ngày nghỉ đã ghi trong tệp 2027.md. Tiếp tục?')
    const all = dropPlan(OLD, 'b1', '2027-01-01', [{ year: 2027, note: yearOf(OLD) }])
    expect(all.setup.phien.map(v => v.buoi.length)).toEqual([0])
    expect(all.text).toMatch(/^Sẽ mất 4 ô đã có tên \(Chúa nhật · Organ từ 03\/01, Chúa nhật · Chụp hình từ 03\/01, /)
  })

  it('Xoá lịch năm names the file, the named cells and the days off', () => {
    const y = readYear(yearOf(OLD), OLD, 2027)
    expect(yearDeleteText(2027, y.cells, y.offDays)).toBe('Tệp 2027.md sẽ vào Thùng rác của Windows: 4 ô đã có tên và 1 ngày nghỉ của năm 2027 sẽ không còn trong lịch. Cách đặt lịch và các năm khác giữ nguyên.')
    expect(yearDeleteText(2028, {}, {})).toBe('Tệp 2028.md sẽ vào Thùng rác của Windows. Năm 2028 chưa có ô nào có tên. Cách đặt lịch và các năm khác giữ nguyên.')
  })
})

describe('Xoá lịch năm on a file read only in part (T-446)', () => {
  it('never says no cell has a name when the read was partial; counts "-" marks', () => {
    expect(yearDeleteText(2027, {}, {}, true)).toBe('Tệp 2027.md sẽ vào Thùng rác của Windows. Tệp này đọc không hết, có thể còn chữ trong đó. Cách đặt lịch và các năm khác giữ nguyên.')
    const named = { a: [{ text: 'Giả Một' }] }, mark = { b: [{ text: '-' }] }
    expect(yearDeleteText(2027, { ...named, ...mark } as never, {}, true)).toBe('Tệp 2027.md sẽ vào Thùng rác của Windows: 1 ô đã có tên và 1 ô có dấu - của năm 2027 sẽ không còn trong lịch. Tệp này đọc không hết, có thể còn chữ trong đó. Cách đặt lịch và các năm khác giữ nguyên.')
    expect(yearDeleteText(2027, mark as never, {})).toBe('Tệp 2027.md sẽ vào Thùng rác của Windows: 1 ô có dấu - của năm 2027 sẽ không còn trong lịch. Cách đặt lịch và các năm khác giữ nguyên.')
  })
})

describe('sayNow: a delete question whose sentence changes from outside is asked again (T-454, T-453)', () => {
  it('opens plain; the pastor changing the day is plain; the same day with a new sentence is asked again; the same sentence stays', () => {
    const a = sayNow(null, '2027-04-01', 'Sẽ mất 1 ô')
    expect(a).toEqual({ key: '2027-04-01', text: 'Sẽ mất 1 ô', again: false })
    expect(sayNow(a, '2027-04-01', 'Sẽ mất 1 ô')).toBe(a) // nothing changed: no new question, no loop
    const b = sayNow(a, '2027-04-01', 'Sẽ mất 2 ô')
    expect(b).toEqual({ key: '2027-04-01', text: 'Sẽ mất 2 ô', again: true })
    expect(sayNow(b, '2027-04-01', 'Sẽ mất 2 ô')).toBe(b)
    expect(sayNow(b, '2027-05-01', 'Sẽ mất 3 ô')).toEqual({ key: '2027-05-01', text: 'Sẽ mất 3 ô', again: false })
  })
})
