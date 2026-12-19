import { weekRoster } from '../../src/core/roster-week'
import { cellKey, offKey, type Cells } from '../../src/core/roster-file'
import { setupData, readFake, CHECK3 } from '../roster-fake'

// Made-up setups and names only (CONSTITUTION 13). CHECK3: b1 Chúa nhật (l1; t1 HDCT, t2 Dâng hiến 2, t3 Tiệc thánh 5 đầu
// tháng), b2 Bồi linh Thứ Năm (l2; t4), b3 Cầu nguyện tháng Thứ Tư tuần 2 (l3; t5), b4 daily except Sunday (l4; t6),
// b5 Đêm Giáng Sinh 24/12 (l5; t7 HDCT, t8 Đàn). Its first version starts 2026-01-01 so the week across New Year has days.
const SETUP = readFake(setupData(CHECK3, '2026-01-01'))
const name = (text: string) => [{ text, locked: true }]

const Y2027: Cells = {
  [cellKey('b1', '2027-01-03', 'l1:t1:*')]: name('Trần Minh Khang'),
  [cellKey('b1', '2027-01-03', 'l1:t2:*')]: [{ text: 'Lê Thu Hà', locked: true }, { text: '-', locked: true }],
  [cellKey('b1', '2027-01-03', 'l1:t3:*')]: [{ text: 'Võ An', locked: true }, { text: '', locked: false }],
  [cellKey('b4', '2027-01-02', 'l4:t6:*')]: name('Phạm Văn Lộc'),
  [cellKey('b4', '2027-01-05', 'l4:t6:*')]: name('Đỗ Mai'),
  [cellKey('b2', '2027-01-07', 'l2:t4:*')]: name('Hồ Quang'),
  [cellKey('b1', '2027-01-10', 'l1:t1:*')]: name('Ngô Bình'),
}
const Y2026: Cells = {
  [cellKey('b2', '2026-12-31', 'l2:t4:*')]: name('Bùi Lan'),
  [cellKey('b5', '2026-12-24', 'l5:t8:*')]: name('Không trong tuần'),
}
const YEARS = { 2026: { cells: Y2026, offDays: {} }, 2027: { cells: Y2027, offDays: {} } }

test('Tuesday 2027-01-05: Monday 04/01 to Sunday 10/01, services by day with their people, the daily service included', () => {
  const w = weekRoster(SETUP, YEARS, '2027-01-05')
  expect([w.start, w.end]).toEqual(['2027-01-04', '2027-01-10'])
  expect(w.days.map(d => [d.day, d.services.map(s => s.ten)])).toEqual([
    ['2027-01-05', ['Cầu nguyện sáng']],
    ['2027-01-07', ['Bồi linh']],
    ['2027-01-10', ['Chúa nhật']],
  ])
  expect(w.days[0].services[0].lines).toEqual([{ title: 'Cầu nguyện', names: ['Đỗ Mai'] }])
  expect(w.days[2].services[0].lines).toEqual([{ title: 'Hướng dẫn chương trình', names: ['Ngô Bình'] }])
})

test('Sunday 2027-01-03: the week runs from 28/12/2026, both year files are read, a sparse item and empty-on-purpose seats', () => {
  const w = weekRoster(SETUP, YEARS, '2027-01-03')
  expect([w.start, w.end]).toEqual(['2026-12-28', '2027-01-03'])
  expect(w.days.map(d => d.day)).toEqual(['2026-12-31', '2027-01-02', '2027-01-03'])
  expect(w.days[0].services[0]).toMatchObject({ buoi: 'b2', ten: 'Bồi linh', lines: [{ title: 'Chia sẻ', names: ['Bùi Lan'] }] })
  // `-` and unfilled seats are not people; the sparse Tiệc thánh list joins its day's service.
  expect(w.days[2].services[0].lines).toEqual([
    { title: 'Hướng dẫn chương trình', names: ['Trần Minh Khang'] },
    { title: 'Dâng hiến', names: ['Lê Thu Hà'] },
    { title: 'Tiệc thánh', names: ['Võ An'] },
  ])
})

test('a day off shows its reason, not names; the names stay in the file', () => {
  const w = weekRoster(SETUP, { 2027: { cells: Y2027, offDays: { [offKey('b1', '2027-01-10')]: 'Mưa bão', [offKey('b2', '2027-01-07')]: '' } } }, '2027-01-08')
  const sun = w.days.find(d => d.day === '2027-01-10')!.services[0]
  expect(sun).toMatchObject({ ten: 'Chúa nhật', off: 'Mưa bão', lines: [] })
  expect(w.days.find(d => d.day === '2027-01-07')!.services[0]).toMatchObject({ off: '', lines: [] })
})

test('an empty week: no year file, or a week with meeting days but no names', () => {
  expect(weekRoster(SETUP, {}, '2027-03-10').days).toEqual([])
  expect(weekRoster(SETUP, YEARS, '2027-03-10').days).toEqual([])
})

test('two sittings: the sitting word is in the column title, and a service with one timed sitting gives its time', () => {
  const s = readFake(setupData([
    { ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ ten: 'Lễ 1', gio: '07:00' }, { ten: 'Lễ 2', gio: '09:30' }], tiet_muc: [{ ten: 'Đàn' }] },
    { ten: 'Bồi linh', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ ten: 'Lễ tối', gio: '19:00' }], tiet_muc: [{ ten: 'Chia sẻ' }] },
  ]))
  const cells: Cells = { [cellKey('b1', '2027-01-10', 'l1:t1:*')]: name('An'), [cellKey('b1', '2027-01-10', 'l2:t1:*')]: name('Bảo'), [cellKey('b2', '2027-01-10', 'l3:t2:*')]: name('Chi') }
  const day = weekRoster(s, { 2027: { cells, offDays: {} } }, '2027-01-10').days[0]
  expect(day.services.map(x => [x.ten, x.gio])).toEqual([['Chúa nhật', undefined], ['Bồi linh', '19:00']])
  expect(day.services[0].lines).toEqual([{ title: 'Lễ 1 · Đàn', names: ['An'] }, { title: 'Lễ 2 · Đàn', names: ['Bảo'] }])
})
