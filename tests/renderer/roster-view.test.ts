// What the roster page draws (T-409): the services of a quarter, their tables, columns and days, the week cards.
// Made-up shapes only (tests/roster-fake.ts, CONSTITUTION 13). Expected values are worked out by hand from a 2027 calendar.
import { rosterSheets, weekCards, ngayText, slotsFor } from '../../src/renderer/roster-view'
import { cellKey } from '../../src/core/roster-file'
import { SHAPES, CHECK3, setupData, readFake } from '../roster-fake'

const Q1 = ['2027-01-01', '2027-03-31'] as const
const sheetsOf = (shape: string, from = Q1[0], to = Q1[1]) => rosterSheets(readFake(setupData(SHAPES[shape])), 2027, from, to)
const heads = (t: { cols: { title: string }[] }) => t.cols.map(c => c.title)

describe('rosterSheets', () => {
  it('Tối giản: one table, the two items as columns, no sitting word', () => {
    const [s] = sheetsOf('Tối giản')
    expect(s.ten).toBe('Nhóm Chúa nhật')
    expect(s.tables).toHaveLength(1)
    expect(heads(s.tables[0])).toEqual(['Hướng dẫn chương trình', 'Dâng hiến'])
    expect(s.tables[0].groups).toBeNull()
    expect(s.tables[0].cols.map(c => c.n)).toEqual([1, 2])
    // Sundays of Q1 2027: 3, 10, 17, 24, 31/01, 7 … 28/02, 7 … 28/03.
    expect(s.tables[0].rows).toHaveLength(13)
    expect(JSON.stringify(s)).not.toMatch(/Lễ/)
  })

  it('Đầy đủ: columns grouped by sitting, Tiệc thánh as its own list named in the first Sunday rows', () => {
    const [s] = sheetsOf('Đầy đủ')
    const [main, tiec] = s.tables
    expect(main.groups).toEqual([{ label: 'Lễ 1 · 07:00', span: 4 }, { label: 'Lễ 2 · 09:30', span: 4 }])
    expect(heads(main)).toEqual(['Hướng dẫn chương trình', 'Dâng hiến', 'Ban hát', 'Hát dẫn', 'Hướng dẫn chương trình', 'Dâng hiến', 'Hát dẫn', 'Chia sẻ'])
    expect(tiec.item).toBe('Tiệc thánh')
    expect(tiec.rows.map(r => r.day)).toEqual(['2027-01-03', '2027-02-07', '2027-03-07'])
    expect(tiec.cols.map(c => c.n)).toEqual([5, 5])
    expect(main.rows.find(r => r.day === '2027-01-03')!.notes).toEqual(['Tiệc thánh'])
    expect(main.rows.find(r => r.day === '2027-01-10')!.notes).toEqual([])
  })

  it('Năm lễ: fifteen columns in five groups', () => {
    const [s] = sheetsOf('Năm lễ giống nhau')
    expect(s.tables[0].cols).toHaveLength(15)
    expect(s.tables[0].groups!.map(g => g.span)).toEqual([3, 3, 3, 3, 3])
  })

  it('a daily service is marked daily with the weekdays it meets, Monday first', () => {
    const sheets = rosterSheets(readFake(setupData(CHECK3)), 2027, ...Q1)
    const daily = sheets.find(x => x.ten === 'Cầu nguyện sáng')!
    expect(daily.daily).toBe(true)
    expect(daily.weekdays).toEqual([1, 2, 3, 4, 5, 6])
    expect(daily.tables[0].rows).toHaveLength(90 - 13) // Q1 2027 has 90 days, 13 Sundays
    expect(sheets.find(x => x.ten === 'Cầu nguyện tháng')!.tables[0].rows.map(r => r.day)).toEqual(['2027-01-13', '2027-02-10', '2027-03-10'])
    // 24/12 is in Q4 only: the service has no sheet in Q1.
    expect(sheets.map(x => x.ten)).not.toContain('Đêm Giáng Sinh')
    expect(rosterSheets(readFake(setupData(CHECK3)), 2027, '2027-10-01', '2027-12-31').find(x => x.ten === 'Đêm Giáng Sinh')!.tables[0].rows.map(r => r.day)).toEqual(['2027-12-24'])
  })

  it('every "khi" puts the item on the right days', () => {
    const days = (khi: Record<string, unknown>) => {
      const [s] = rosterSheets(readFake(setupData([{ ten: 'CN', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'A' }, { ten: 'B', khi }] }])), 2027, '2027-01-01', '2027-06-30')
      return s.tables.find(t => t.item === 'B')?.rows.map(r => r.day)
    }
    expect(days({ kieu: 'tuan_n', n: 2 })).toEqual(['2027-01-10', '2027-02-14', '2027-03-14', '2027-04-11', '2027-05-09', '2027-06-13'])
    expect(days({ kieu: 'cuoi_thang' })).toEqual(['2027-01-31', '2027-02-28', '2027-03-28', '2027-04-25', '2027-05-30', '2027-06-27'])
    expect(days({ kieu: 'tuan_n', n: 5 })).toEqual(['2027-01-31', '2027-05-30']) // only months with five Sundays
    expect(days({ kieu: 'dau_quy' })).toEqual(['2027-01-03', '2027-04-04'])
    expect(days({ kieu: 'ngay', ngay: ['2027-02-21'] })).toEqual(['2027-02-21'])
    // "trừ đầu tháng" is a column of the main table, absent on the first Sunday.
    const [s] = rosterSheets(readFake(setupData([{ ten: 'CN', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'A' }, { ten: 'B', khi: { kieu: 'tru_dau_thang' } }] }])), 2027, ...Q1)
    const b = s.tables[0].cols[1]
    expect(b.on!('2027-01-03')).toBe(false)
    expect(b.on!('2027-01-10')).toBe(true)
    expect(s.tables[0].cols[0].on).toBeUndefined()
  })

  it('a service with no item gets a sheet with no table; a church with nothing gets nothing', () => {
    const s = rosterSheets(readFake(setupData([{ ten: 'Chưa xong', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [] }])), 2027, ...Q1)
    expect(s).toEqual([expect.objectContaining({ ten: 'Chưa xong', tables: [] })])
    expect(rosterSheets(readFake(setupData([])), 2027, ...Q1)).toEqual([])
  })

  it('two services with the same name stay two sheets', () => {
    const svc = { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Đàn' }] }
    expect(rosterSheets(readFake(setupData([svc, svc])), 2027, ...Q1).map(x => x.id)).toEqual(['b1', 'b2'])
  })
})

describe('ngayText', () => {
  const svc = (ngay: Record<string, unknown>, le?: { ten: string; gio?: string }[]) => readFake(setupData([{ ten: 'X', ngay, le, tiet_muc: [] }])).phien[0].buoi[0]
  it('says when a service meets, in plain words', () => {
    expect(ngayText(svc({ kieu: 'tuan', thu: [0], cach: 1 }))).toBe('Mỗi Chúa nhật')
    expect(ngayText(svc({ kieu: 'tuan', thu: [4], cach: 2 }))).toBe('Thứ Năm, 2 tuần một lần')
    expect(ngayText(svc({ kieu: 'thang', thu: 3, tuan: [2] }))).toBe('Thứ Tư tuần thứ 2 mỗi tháng')
    expect(ngayText(svc({ kieu: 'thang', thu: 6, tuan: [1, 'cuoi'] }))).toBe('Thứ Bảy tuần thứ 1 và tuần cuối mỗi tháng')
    expect(ngayText(svc({ kieu: 'hang_ngay', tru: [0] }))).toBe('Hàng ngày, trừ Chúa nhật')
    expect(ngayText(svc({ kieu: 'hang_ngay', tru: [] }))).toBe('Hàng ngày')
    expect(ngayText(svc({ kieu: 'rieng', ngay: ['2027-12-24', '2027-03-14'] }))).toBe('Ngày 14/03, 24/12')
    expect(ngayText(svc({ kieu: 'tuan', thu: [0], cach: 1 }, [{ ten: 'Lễ sáng', gio: '08:00' }]))).toBe('Mỗi Chúa nhật · 08:00')
  })
})

describe('slotsFor', () => {
  it('pads a cell to its count and keeps more when the file has more', () => {
    const k = cellKey('b1', '2027-01-03', 'l1:t1:*')
    expect(slotsFor({}, 'b1', '2027-01-03', 'l1:t1:*', 2)).toEqual([{ text: '', locked: false }, { text: '', locked: false }])
    expect(slotsFor({ [k]: [{ text: 'An', locked: true }] }, 'b1', '2027-01-03', 'l1:t1:*', 2)).toEqual([{ text: 'An', locked: true }, { text: '', locked: false }])
    const three = [{ text: 'A', locked: true }, { text: 'B', locked: true }, { text: 'C', locked: true }]
    expect(slotsFor({ [k]: three }, 'b1', '2027-01-03', 'l1:t1:*', 1)).toEqual(three)
  })
  it('a cell left empty on purpose as a whole (Để trống) is one dash, not padded', () => {
    const k = cellKey('b1', '2027-01-03', 'l1:t1:*')
    expect(slotsFor({ [k]: [{ text: '-', locked: true }] }, 'b1', '2027-01-03', 'l1:t1:*', 3)).toEqual([{ text: '-', locked: true }])
  })
})

describe('weekCards', () => {
  it('puts every service of a week in one card, by day, daily services last', () => {
    const sheets = rosterSheets(readFake(setupData(CHECK3)), 2027, '2027-01-04', '2027-01-10')
    const [w] = weekCards(sheets)
    expect([w.start, w.end]).toEqual(['2027-01-04', '2027-01-10'])
    expect(w.days.map(d => `${d.day} ${d.sheet.ten}`)).toEqual(['2027-01-07 Bồi linh', '2027-01-10 Chúa nhật'])
    expect(w.daily.map(d => [d.sheet.ten, d.days.length])).toEqual([['Cầu nguyện sáng', 6]])
    expect(w.days[1].lines.map(l => l.title)).toEqual(['Hướng dẫn chương trình', 'Dâng hiến'])
  })
  it('a first Sunday lists the sparse item too', () => {
    const [w] = weekCards(rosterSheets(readFake(setupData(CHECK3)), 2027, '2027-01-01', '2027-01-03'))
    expect(w.days.find(d => d.sheet.ten === 'Chúa nhật')!.lines.map(l => [l.title, l.n])).toEqual([['Hướng dẫn chương trình', 1], ['Dâng hiến', 2], ['Tiệc thánh', 5]])
  })
})

describe('T-412 (T-411 note): an item name that starts with "từ " is the pastor\'s text, never the words of a mid-year table', () => {
  it('a sparse item "từ thiện" shows no "từ" date over its list and the main table starts no mid-year', () => {
    const data = setupData([{ ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, tiet_muc: [{ ten: 'Hướng dẫn chương trình' }, { ten: 'từ thiện', khi: { kieu: 'dau_thang' } }] }])
    const [s] = rosterSheets(readFake(data), 2027, Q1[0], Q1[1])
    expect(s.tables.map(t => t.since)).toEqual([undefined, undefined])
  })
})
