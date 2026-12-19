// The setup's draft (T-410; plan 10a "Pages, rail and tile", roster-setup page): every change a step makes, as the file
// `Cách đặt lịch.md` would get it. Made-up words only (CONSTITUTION 13).
import { describe, expect, it } from 'vitest'
import { readSetup, setupData } from '../../src/core/roster'
import { meetingDays } from '../../src/core/roster-dates'
import {
  newDraft, addService, removeService, setDay, dayChoice, setFreq, freqChoice, setSittings, setSame, isSame,
  toggleItem, hasItem, addTyped, setManual, setKhi, khiChoice, draftProblems, addDay,
} from '../../src/renderer/roster-setup'

const reread = (d: ReturnType<typeof newDraft>) => readSetup(setupData(d))

describe('roster setup draft', () => {
  it('starts blank: no service, one version from 1 January of the year', () => {
    const d = newDraft(2027)
    expect(d.phien).toEqual([{ tu: '2027-01-01', buoi: [] }])
    expect(d.danh_sach).toEqual([])
  })

  it('a new service meets every Sunday with one sitting, and reads back with no problem once it has a name', () => {
    const d = newDraft(2027)
    const s = addService(d)
    expect(draftProblems(d)).toEqual(['Buổi nhóm 1: Tên phải có từ 1 đến 120 chữ.'])
    s.ten = 'Thờ phượng'
    expect(reread(d).problems).toEqual([])
    expect(s.ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 1 })
    expect(s.le.length).toBe(1)
    expect(meetingDays(s, d.phien[0], '2027-01-01', '2027-01-31')).toEqual(['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31'])
  })

  it('ids are never reused after a delete, and unique across services', () => {
    const d = newDraft(2027)
    const a = addService(d), b = addService(d)
    removeService(d, b)
    const c = addService(d)
    expect([a.id, c.id]).toEqual(['b1', 'b3'])
    expect(new Set([...a.le, ...c.le].map(l => l.id)).size).toBe(2)
  })

  it('every day kind: a weekday every N weeks, nth weekday of the month, every day but some, single days', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    setDay(s, '4'); setFreq(s, 'w2')
    expect(s.ngay).toEqual({ kieu: 'tuan', thu: [4], cach: 2 })
    expect([dayChoice(s), freqChoice(s)]).toEqual(['4', 'w2'])
    setDay(s, '3'); setFreq(s, 'thang')
    expect(s.ngay).toEqual({ kieu: 'thang', thu: 3, tuan: [1] })
    setFreq(s, 'thang', 2)
    expect(meetingDays(s, d.phien[0], '2027-01-01', '2027-03-31')).toEqual(['2027-01-13', '2027-02-10', '2027-03-10'])
    setDay(s, '5') // the weekday changes, the month rule stays
    expect(s.ngay).toEqual({ kieu: 'thang', thu: 5, tuan: [2] })
    setDay(s, 'daily')
    expect(s.ngay).toEqual({ kieu: 'hang_ngay', tru: [] })
    setDay(s, 'date')
    expect(s.ngay).toEqual({ kieu: 'rieng', ngay: [] })
    expect(draftProblems(d)).toEqual(['X: Hãy thêm ít nhất một ngày.'])
    addDay(s, '2027-12-24'); addDay(s, '2027-03-14'); addDay(s, '2027-03-14')
    expect(s.ngay).toEqual({ kieu: 'rieng', ngay: ['2027-03-14', '2027-12-24'] })
    expect(reread(d).problems).toEqual([])
  })

  it('sittings: any number 1 to 12; removing one takes its items with it', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    setSittings(d, s, 3)
    expect(s.le.map(l => l.ten)).toEqual(['Lễ 1', 'Lễ 2', 'Lễ 3'])
    setSame(s, false)
    toggleItem(d, s, 'Đàn', s.le[2].id)
    toggleItem(d, s, 'Dâng hiến', s.le[0].id)
    setSittings(d, s, 2)
    expect(s.tiet_muc.map(t => t.ten)).toEqual(['Dâng hiến'])
    setSittings(d, s, 20)
    expect(s.le.length).toBe(12)
    setSittings(d, s, 0)
    expect(s.le.length).toBe(1)
  })

  it('items: a suggestion brings its count and its "khi" (Tiệc thánh 5, đầu tháng); a typed item gets 1', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    toggleItem(d, s, 'Tiệc thánh')
    toggleItem(d, s, 'Dâng hiến')
    addTyped(d, s, '  Máy chiếu ')
    expect(s.tiet_muc.map(t => [t.ten, t.so_nguoi, khiChoice(t)])).toEqual([['Tiệc thánh', 5, 'dau_thang'], ['Dâng hiến', 2, 'moi_tuan'], ['Máy chiếu', 1, 'moi_tuan']])
    expect(hasItem(s, 'Dâng hiến')).toBe(true)
    toggleItem(d, s, 'Dâng hiến')
    expect(hasItem(s, 'Dâng hiến')).toBe(false)
    addTyped(d, s, 'Máy chiếu') // already there: no second one
    expect(s.tiet_muc.length).toBe(2)
    setKhi(s.tiet_muc[0], 'tuan_3')
    expect(s.tiet_muc[0].khi).toEqual({ kieu: 'tuan_n', n: 3 })
    setKhi(s.tiet_muc[0], 'ngay')
    expect(s.tiet_muc[0].khi).toEqual({ kieu: 'ngay', ngay: [] })
    expect(reread(d).problems).toEqual([])
  })

  it('same items for every sitting, or per sitting', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    setSittings(d, s, 2)
    expect(isSame(s)).toBe(true)
    toggleItem(d, s, 'Hướng dẫn chương trình')
    setSame(s, false)
    expect(s.tiet_muc[0].le).toEqual([s.le[0].id, s.le[1].id])
    toggleItem(d, s, 'Hướng dẫn chương trình', s.le[1].id)
    expect(s.tiet_muc[0].le).toEqual([s.le[0].id])
    toggleItem(d, s, 'Chia sẻ', s.le[1].id)
    expect(hasItem(s, 'Chia sẻ', s.le[0].id)).toBe(false)
    expect(isSame(s)).toBe(false)
    toggleItem(d, s, 'Hướng dẫn chương trình', s.le[0].id) // off its last sitting: the item goes
    expect(s.tiet_muc.map(t => t.ten)).toEqual(['Chia sẻ'])
    setSame(s, true)
    expect(s.tiet_muc[0].le).toBeUndefined()
    expect(reread(d).problems).toEqual([])
  })

  it('Tự nhập hết: items are typed by hand, one per cell, no count asked', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    toggleItem(d, s, 'Dâng hiến')
    setManual(s, true)
    addTyped(d, s, 'Máy quay')
    expect(s.tu_nhap_het).toBe(true)
    expect(s.tiet_muc.map(t => [t.so_nguoi, t.cach_chia])).toEqual([[1, { kieu: 'tu_nhap' }], [1, { kieu: 'tu_nhap' }]])
    setManual(s, false)
    expect(s.tu_nhap_het).toBeUndefined()
    expect(s.tiet_muc[0].cach_chia).toBeUndefined()
    expect(reread(d).problems).toEqual([])
  })
})
