// Fake window.church for stills. ?screen=start shows the Start screen, ?broken adds broken notes,
// ?sketch shows the grey "Sắp có" sketches instead of the sample tile previews.
const q = new URLSearchParams(location.search)
const start = q.get('screen') === 'start'
const layout = { tiles: [
  { module: 'people', col: 0, row: 0, w: 1, h: 1 }, { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
  { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 }, { module: 'money', col: 0, row: 1, w: 2, h: 1 }] }
const churches = [
  { id: 'a', name: 'Bình An', dir: 'D:/HT/Bình An', archived: false },
  { id: 'b', name: 'Phước Lộc', dir: 'D:/HT/Phước Lộc', archived: false },
  { id: 'c', name: 'Thử Nghiệm', dir: 'D:/HT/Thử Nghiệm', archived: false }]
// Sample data for the design stills only. The app has no tilePreview, so it never shows these.
const PREVIEW = {
  money: { month: 11, months: [
    [41.2, 33.5], [38.6, 30.1], [44.9, 36.8], [40.3, 31.2], [42.7, 39.9], [39.8, 33.4],
    [45.6, 35.1], [43.1, 41.7], [46.2, 34.9], [44.0, 37.3], [48.5, 36.2]].map(([t, c]) => ({ thu: t * 1e6, chi: c * 1e6 })) },
  'care-week': { done: 1, total: 3, people: [
    { name: 'Lê Thị Hoa', why: 'Đang ốm', last: '2 tháng trước', done: true },
    { name: 'Phạm Văn Đức', why: 'Mới đến', last: 'chưa thăm' },
    { name: 'Gia đình Võ Minh', last: '5 tháng trước' }] },
  'roster-week': { days: [
    { day: 'T2', date: '30/11', what: '', jobs: [] },
    { day: 'T3', date: '1/12', what: '', jobs: [] },
    { day: 'T4', date: '2/12', what: 'Nhóm cầu nguyện, 19:30', jobs: [['Hướng dẫn', 'Ông Trần Văn Lộc']] },
    { day: 'T5', date: '3/12', what: '', jobs: [] },
    { day: 'T6', date: '4/12', what: 'Học Kinh Thánh, 19:30', jobs: [['Dạy', 'MS. Nguyễn Hữu Phước']] },
    { day: 'T7', date: '5/12', what: 'Thanh niên, 18:00', jobs: [['Hướng dẫn', 'Anh Phạm Quang Huy'], ['Đàn', 'Chị Lê Ngọc Mai']] },
    { day: 'CN', date: '6/12', what: 'Thờ phượng, 8:00', jobs: [['Chủ lễ', 'Ông Võ Thành Nhân'], ['Giảng', 'MS. Nguyễn Hữu Phước'], ['Hát dẫn', 'Chị Đặng Thu Trang'], ['Tiếp tân', 'Bà Hồ Thị Lan']] }] }
}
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
