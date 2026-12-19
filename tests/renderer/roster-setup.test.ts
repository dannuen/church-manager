// The setup's draft (T-410; plan 10a "Pages, rail and tile", roster-setup page): every change a step makes, as the file
// `Cách đặt lịch.md` would get it. Made-up words only (CONSTITUTION 13).
import { describe, expect, it } from 'vitest'
import { readSetup, setupData } from '../../src/core/roster'
import { meetingDays } from '../../src/core/roster-dates'
import {
  newDraft, addService, removeService, setDay, dayChoice, setFreq, freqChoice, setSittings, setSame, isSame,
  toggleItem, hasItem, addTyped, setManual, setKhi, khiChoice, draftProblems, addDay, savePlan, lossText,
  sameName,
} from '../../src/renderer/roster-setup'
import { writeYear, cellKey, offKey } from '../../src/core/roster-file'
import type { Note } from '../../src/core/note'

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

// T-431 (T-429 findings 1, 2, 4): `Dùng lịch này` when a file is already on disk keeps what it can and counts the rest.
describe('save plan with files on disk', () => {
  const oldSetup = readSetup({ loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu: '2027-01-01', buoi: [
    { id: 'b1', ten: 'Nhóm cũ', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ id: 'l1', ten: 'Lễ 1' }],
      tiet_muc: [{ id: 't1', ten: 'Việc cũ', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }] }] }], danh_sach: [], luat: [], nhap: [] }).setup!
  const yearNote = (): Note => {
    const y = writeYear(null, oldSetup, 2027, {
      [cellKey('b1', '2027-01-10', 'l1:t1:*')]: [{ text: '-', locked: true }],
      [cellKey('b1', '2027-01-24', 'l1:t1:*')]: [{ text: 'Người Thử A', locked: true }],
    }, { [offKey('b1', '2027-01-17')]: 'Bão số 3' })
    return { data: y.data, body: y.body, raw: '', eol: '\n' }
  }
  const sameDraft = () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'Nhóm mới'
    addTyped(d, s, 'Việc mới')
    return d
  }

  it('F1: a year file with the same columns keeps its day off, its "-" and its names, and asks nothing', () => {
    const p = savePlan(sameDraft(), null, yearNote(), 2027)
    expect([p.lost, p.offs, p.rows]).toEqual([0, 0, 0])
    expect(p.y.body).toContain('(nghỉ: Bão số 3)')
    expect(p.y.body).toContain('| 10/01 | - |')
    expect(p.y.body).toContain('Người Thử A')
    expect(lossText(2027, p)).toBeNull()
  })

  it('a column that goes counts its names; a service that goes counts its days off; the sentence says both', () => {
    const d = newDraft(2027)
    removeService(d, addService(d)) // b1 goes, the new one is b2: the old b1 table has no place
    const s = addService(d); s.ten = 'Nhóm khác'
    addTyped(d, s, 'Việc khác')
    const p = savePlan(d, null, yearNote(), 2027)
    expect(p.lost).toBe(1)
    expect(p.offs).toBe(1)
    expect(lossText(2027, p)).toContain('1 ngày nghỉ đã ghi')
    expect(lossText(2027, p)).toContain('1 ô đã có tên')
    expect(lossText(2027, p)).toContain('trong tệp 2027.md')
  })

  it('F2: a setup file with no service keeps its lists, rules, imports, own keys and older versions', () => {
    const old = readSetup({ loai: 'lich-phuc-vu', phien_ban: 1, phien: [{ tu: '2026-01-01', buoi: [] }],
      danh_sach: [{ id: 'd1', ten: 'Nhóm thử', nguoi: [{ ten: 'Người Thử A' }] }], luat: [{ kieu: 'x' }], nhap: [{ tu: 'a.md' }], ghi_chu: 'chữ của tôi' }).setup!
    const p = savePlan(sameDraft(), old, null, 2027)
    expect(p.data.danh_sach).toEqual(old.danh_sach)
    expect(p.data.luat).toEqual([{ kieu: 'x' }])
    expect(p.data.nhap).toEqual([{ tu: 'a.md' }])
    expect(p.data.ghi_chu).toBe('chữ của tôi')
    const back = readSetup(p.data)
    expect(back.problems).toEqual([])
    expect(back.setup!.phien.map(v => [v.tu, v.buoi.map(b => b.ten)])).toEqual([['2026-01-01', []], ['2027-01-01', ['Nhóm mới']]])
  })

  it('no file on disk: the draft as it is', () => {
    const d = sameDraft()
    const p = savePlan(d, null, null, 2027)
    expect(p.data).toEqual(setupData(d))
    expect([p.lost, p.offs, p.rows]).toEqual([0, 0, 0])
  })

  // T-433 (T-432 findings 1 and 2).
  const otherIds = () => { const d = newDraft(2027); removeService(d, addService(d)); const s = addService(d); s.ten = 'Nhóm khác'; addTyped(d, s, 'Việc khác'); return d }
  const note = (setup: typeof oldSetup, cells: Record<string, { text: string; locked: boolean }[]>): Note => {
    const y = writeYear(null, setup, 2027, cells, {})
    return { data: y.data, body: y.body, raw: '', eol: '\n' }
  }
  const dash = [{ text: '-', locked: true }]

  it('A: a table that goes with only "-" marks counts them and asks', () => {
    const p = savePlan(otherIds(), null, note(oldSetup, { [cellKey('b1', '2027-01-10', 'l1:t1:*')]: dash, [cellKey('b1', '2027-01-17', 'l1:t1:*')]: dash }), 2027)
    expect([p.lost, p.offs, p.rows, p.marks]).toEqual([0, 0, 0, 2])
    expect(lossText(2027, p)).toBe('Sẽ mất 2 ô để trống có chủ ý trong tệp 2027.md. Tiếp tục?')
  })

  it('A2: two services on disk, the draft keeps one: the second one\'s "-" marks are counted', () => {
    const two = readSetup({ ...setupData(oldSetup), phien: [{ tu: '2027-01-01', buoi: [...oldSetup.phien[0].buoi,
      { id: 'b2', ten: 'Nhóm hai', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ id: 'l2', ten: 'Lễ 1' }], tiet_muc: [{ id: 't2', ten: 'Việc hai', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }] }] }] }).setup!
    const p = savePlan(sameDraft(), null, note(two, { [cellKey('b1', '2027-01-10', 'l1:t1:*')]: dash, [cellKey('b2', '2027-01-10', 'l2:t2:*')]: dash }), 2027)
    expect(p.marks).toBe(1) // b1's mark stays (same column), b2's goes
    expect(lossText(2027, p)).toBe('Sẽ mất 1 ô để trống có chủ ý trong tệp 2027.md. Tiếp tục?')
  })

  it('"-" marks that stay are not counted, and all parts make one sentence', () => {
    expect(savePlan(sameDraft(), null, yearNote(), 2027).marks).toBe(0)
    expect(lossText(2027, { lost: 1, offs: 2, rows: 3, marks: 4, later: 0 }))
      .toBe('Sẽ mất 1 ô đã có tên, 4 ô để trống có chủ ý, 2 ngày nghỉ đã ghi và 3 dòng tự gõ trong tệp 2027.md. Tiếp tục?')
  })

  const D = (phien: unknown[]) => readSetup({ loai: 'lich-phuc-vu', phien_ban: 1, phien, danh_sach: [], luat: [], nhap: [] }).setup!

  it('B: a version on disk with the draft\'s start keeps the keys typed in it, and nothing is asked', () => {
    const p = savePlan(sameDraft(), D([{ tu: '2027-01-01', buoi: [], ghi_chu: 'chữ của tôi' }]), null, 2027)
    const v = (p.data.phien as Record<string, unknown>[])
    expect(v.length).toBe(1)
    expect(v[0].ghi_chu).toBe('chữ của tôi')
    expect((v[0].buoi as { ten: string }[]).map(b => b.ten)).toEqual(['Nhóm mới'])
    expect(p.later).toBe(0)
    expect(lossText(2027, p)).toBeNull()
    expect(readSetup(p.data).problems).toEqual([])
  })

  it('B2: a later version with a typed key is counted and asked about', () => {
    const p = savePlan(sameDraft(), D([{ tu: '2027-01-01', buoi: [] }, { tu: '2027-06-01', buoi: [], ghi_chu: 'chữ của tôi' }]), null, 2027)
    expect(p.later).toBe(1)
    expect(lossText(2027, p)).toBe('Sẽ mất 1 lần đổi lịch về sau trong tệp Cách đặt lịch.md. Tiếp tục?')
    expect(lossText(2027, { ...p, lost: 1 })).toBe('Sẽ mất 1 ô đã có tên trong tệp 2027.md và 1 lần đổi lịch về sau trong tệp Cách đặt lịch.md. Tiếp tục?')
  })

  it('a plain later empty version (only tu and buoi) is replaced with no question', () => {
    const p = savePlan(sameDraft(), D([{ tu: '2026-01-01', buoi: [] }, { tu: '2027-06-01', buoi: [] }]), null, 2027)
    expect((p.data.phien as { tu: string }[]).map(v => v.tu)).toEqual(['2026-01-01', '2027-01-01'])
    expect(p.later).toBe(0)
    expect(lossText(2027, p)).toBeNull()
  })

  it('a typed name in the other accent form is the same item (one chip)', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'X'
    addTyped(d, s, 'Tiệc thánh'.normalize('NFD'))
    toggleItem(d, s, 'Tiệc thánh')
    expect(s.tiet_muc.length).toBe(0)
    addTyped(d, s, 'Tiệc thánh'.normalize('NFD'))
    expect(s.tiet_muc.map(t => [t.ten, t.so_nguoi, khiChoice(t)])).toEqual([['Tiệc thánh', 5, 'dau_thang']])
  })
})

describe('item names (T-446)', () => {
  it('two items of one service cannot share a name (one column title each); the same name in two services is fine', () => {
    const d = newDraft(2027)
    const s = addService(d); s.ten = 'Thờ phượng'
    const t = addService(d); t.ten = 'Cầu nguyện'
    addTyped(d, s, 'Đàn'); addTyped(d, s, 'Hát'); addTyped(d, t, 'Đàn')
    expect(draftProblems(d)).toEqual([])
    s.tiet_muc[1].ten = ' đàn '
    expect(draftProblems(d)).toEqual(['Thờ phượng: Hai tiết mục cùng tên "đàn". Hãy đổi tên một tiết mục.'])
    // The field of the later one is marked, not the first, nor the same name in the other service (T-448).
    expect(s.tiet_muc.map(x => sameName(s, x))).toEqual([false, true])
    expect(t.tiet_muc.map(x => sameName(t, x))).toEqual([false])
  })
})
