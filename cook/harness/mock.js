// Fake window.church for stills. ?screen=start shows the Start screen, ?broken adds broken notes,
// ?sketch shows the grey "Sắp có" sketches instead of the sample tile previews.
const q = new URLSearchParams(location.search)
const start = q.get('screen') === 'start'
// ?mod=people&w=3&h=2 shows one card alone at that size (the size matrix). ?hero puts the visits card in a wide 2x1 tile.
const layout = q.has('mod') ? { tiles: [{ module: q.get('mod'), col: 0, row: 0, w: +q.get('w'), h: +q.get('h') }] } : q.has('hero') ? { tiles: [
  { module: 'care-week', col: 0, row: 0, w: 2, h: 1 }, { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 },
  { module: 'people', col: 0, row: 1, w: 1, h: 1 }, { module: 'money', col: 1, row: 1, w: 1, h: 1 }] } : { tiles: [
  { module: 'people', col: 0, row: 0, w: 1, h: 1 }, { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
  { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 }, { module: 'money', col: 0, row: 1, w: 2, h: 1 }] }
const churches = [
  { id: 'a', name: 'Bình An', dir: 'D:/HT/Bình An', archived: false },
  { id: 'b', name: 'Phước Lộc', dir: 'D:/HT/Phước Lộc', archived: false },
  { id: 'c', name: 'Thử Nghiệm', dir: 'D:/HT/Thử Nghiệm', archived: false }]
// Sample data for the design stills only. The app has no tilePreview, so it never shows these.
const PREVIEW = {
  people: { byStatus: [['Tín hữu', 162], ['Thân hữu', 41], ['Tân tín hữu', 18], ['Khách', 27]],
    recent: [
      { name: 'Phạm Văn Đức', status: 'Khách', date: '22/11' }, { name: 'Trịnh Thu Hà', status: 'Thân hữu', date: '15/11' },
      { name: 'Võ Minh Khang', status: 'Tân tín hữu', date: '8/11' }, { name: 'Lâm Ngọc Yến', status: 'Khách', date: '1/11' },
      { name: 'Đặng Quốc Việt', status: 'Thân hữu', date: '25/10' }, { name: 'Mai Thị Thảo', status: 'Khách', date: '18/10' }] },
  money: { recent: [
      { date: '22/11', what: 'Dâng hiến Chúa nhật', amount: 12400000 }, { date: '21/11', what: 'Điện nước tháng 11', amount: -1850000 },
      { date: '19/11', what: 'Quỹ thăm viếng', amount: -600000 }, { date: '15/11', what: 'Dâng hiến Chúa nhật', amount: 11800000 },
      { date: '12/11', what: 'Sửa mái nhà thờ', amount: -6200000 }, { date: '8/11', what: 'Dâng hiến Chúa nhật', amount: 12900000 }],
    spend: [['Cơ sở vật chất', 14600000], ['Truyền giáo', 8200000], ['Thăm viếng', 4100000], ['Thanh niên', 3900000], ['Văn phòng', 2600000], ['Khác', 2800000]],
    month: 11, months: [
    [41.2, 33.5], [38.6, 30.1], [44.9, 36.8], [40.3, 31.2], [42.7, 39.9], [39.8, 33.4],
    [45.6, 35.1], [43.1, 41.7], [46.2, 34.9], [44.0, 37.3], [48.5, 36.2]].map(([t, c]) => ({ thu: t * 1e6, chi: c * 1e6 })) },
  'care-week': { done: 3, total: 9, people: [
    { name: 'Lê Thị Hoa', why: 'Đang ốm', last: '2 tháng trước', done: true },
    { name: 'Phạm Văn Đức', why: 'Mới đến', last: 'chưa thăm' },
    { name: 'Gia đình Võ Minh', last: '5 tháng trước' },
    { name: 'Bà Trần Thị Mai', why: 'Lớn tuổi', last: '3 tháng trước' },
    { name: 'Nguyễn Quốc Bảo', why: 'Mới sinh con', last: '1 tháng trước', done: true },
    { name: 'Đỗ Thị Ngọc', last: '4 tháng trước' },
    { name: 'Gia đình Hồ Văn Tâm', why: 'Chuyển nhà', last: '6 tháng trước' },
    { name: 'Ông Lý Văn Sáu', why: 'Nằm viện', last: '2 tuần trước', done: true },
    { name: 'Châu Thị Lệ', last: '7 tháng trước' }] },
  'roster-week': { days: [
    { day: 'T2', date: '30/11', what: '', jobs: [] },
    { day: 'T3', date: '1/12', what: '', jobs: [] },
    { day: 'T4', date: '2/12', what: 'Nhóm cầu nguyện, 19:30', jobs: [['Hướng dẫn', 'Ông Trần Văn Lộc']] },
    { day: 'T5', date: '3/12', what: '', jobs: [] },
    { day: 'T6', date: '4/12', what: 'Học Kinh Thánh, 19:30', jobs: [['Dạy', 'MS. Nguyễn Hữu Phước']] },
    { day: 'T7', date: '5/12', what: 'Thanh niên, 18:00', jobs: [['Hướng dẫn', 'Anh Phạm Quang Huy'], ['Đàn', 'Chị Lê Ngọc Mai']] },
    { day: 'CN', date: '6/12', what: 'Thờ phượng, 8:00', jobs: [['Chủ lễ', 'Ông Võ Thành Nhân'], ['Giảng', 'MS. Nguyễn Hữu Phước'], ['Hát dẫn', 'Chị Đặng Thu Trang'], ['Tiếp tân', 'Bà Hồ Thị Lan']] }] }
}
const EVENTS = []
for (let d = new Date(2026, 9, 1); d < new Date(2027, 2, 1); d.setDate(d.getDate() + 1)) {
  const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const w = d.getDay()
  if (w === 0) EVENTS.push({ date: k, what: '8:00 Thờ phượng' }, { date: k, what: '14:00 Thiếu nhi' })
  if (w === 3) EVENTS.push({ date: k, what: '19:30 Cầu nguyện' })
  if (w === 5) EVENTS.push({ date: k, what: '19:30 Học Kinh Thánh' })
  if (w === 6) EVENTS.push({ date: k, what: '18:00 Thanh niên' })
}
EVENTS.push({ date: '2026-12-24', what: '19:00 Đêm Giáng Sinh' }, { date: '2026-12-25', what: '8:00 Lễ Giáng Sinh' },
  { date: '2026-12-31', what: '21:00 Cầu nguyện giao thừa' }, { date: '2026-12-13', what: '9:00 Lễ Báp-têm' }, { date: '2026-11-26', what: '18:00 Họp ban chấp sự' })
PREVIEW['roster-week'].events = EVENTS
window.church = {
  settings: async () => ({ hubDir: 'D:/Hội Thánh/Hub', lastChurch: start ? null : 'a' }),
  pickHub: async () => null,
  listChurches: async () => churches,
  createChurch: async () => null,
  openChurch: async id => ({ info: { id, name: churches.find(c => c.id === id).name, media: '' } }),
  layout: async () => layout,
  saveLayout: async () => {},
  resetLayout: async () => layout,
  count: async () => ({ n: 248, broken: q.has('broken') ? ['Nguyễn Văn An', 'Trần Thị Bích'] : [] }),
  onVaultChange: () => () => {},
  tilePreview: q.has('sketch') ? undefined : id => PREVIEW[id]
}
