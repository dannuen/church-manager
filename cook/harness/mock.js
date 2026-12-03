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

// D2: people, lists and one full person. ?page=people|lists, ?person=<name>, ?brokenperson.
import { defaultListFiles } from '/src/core/lists.ts'
import { go } from '/src/renderer/nav.svelte.ts'
const P = (ho_ten, gioi_tinh, ngay_sinh, ten, tu, more = {}) => ({ ho_ten, gioi_tinh, ngay_sinh, trang_thai: [{ ten, tu }], ...more })
const PEOPLE = [
  P('Nguyễn Văn An', 'nam', '1968-04-12', 'Tín hữu', '1990', { dien_thoai: [{ nhan: 'Di động', so: '0903 112 458' }] }),
  P('Trần Thị Bích', 'nữ', '1975-09-03', 'Tín hữu', '1998', { dien_thoai: [{ so: '0918 330 271' }] }),
  P('Lê Minh Châu', 'nữ', '2014-02-20', 'Tín hữu', '2022', { dien_thoai: [{ so: '0907 554 120' }] }),
  P('Phạm Quang Huy', 'nam', '1996-11-30', 'Tín hữu', '2012', { dien_thoai: [{ so: '0938 202 919' }] }),
  P('Hoàng Thị Lan', 'nữ', '1952-07-08', 'Tín hữu', '1971', { dien_thoai: [{ so: '0283 845 1120' }] }),
  P('Võ Thành Nhân', 'nam', '1961-01-15', 'Tín hữu', '1983', { dien_thoai: [{ so: '0909 771 304' }] }),
  P('Đặng Thu Trang', 'nữ', '1999-05-27', 'Tín hữu', '2015', { dien_thoai: [{ so: '0976 118 562' }] }),
  P('Bùi Văn Hải', 'nam', '1983-08-19', 'Tín hữu', '2004', { dien_thoai: [{ so: '0912 640 077' }] }),
  P('Đỗ Thị Ngọc', 'nữ', '1979', 'Tín hữu', '2001', {}),
  P('Hồ Văn Tâm', 'nam', '1958-12-02', 'Tín hữu', '1980', { dien_thoai: [{ so: '0903 905 218' }] }),
  P('Ngô Kim Oanh', 'nữ', '1988-03-11', 'Tín hữu', '2009', { dien_thoai: [{ so: '0985 300 417' }] }),
  P('Dương Hữu Phúc', 'nam', '2009-10-05', 'Tín hữu', '2021', {}),
  P('Lý Văn Sáu', 'nam', '1947-06-21', 'Tín hữu', '1966', { dien_thoai: [{ so: '0283 912 6604' }] }),
  P('Huỳnh Mỹ Linh', 'nữ', '1992-01-09', 'Tín hữu', '2010', { dien_thoai: [{ so: '0934 812 690' }] }),
  P('Võ Minh Khang', 'nam', '2001-04-16', 'Tân tín hữu', '2026-03', { dien_thoai: [{ so: '0961 245 833' }] }),
  P('Phan Thanh Hà', 'nữ', '1990-09-23', 'Tín hữu', '2008', { dien_thoai: [{ so: '0908 441 526' }] }),
]
const ANH = { ho_ten: 'Trịnh Thu Hà', danh_xung: 'Chị', ten_goi: 'Hà', gioi_tinh: 'nữ', ngay_sinh: '1987-06-14',
  dien_thoai: [{ nhan: 'Di động', so: '0903 482 117' }, { nhan: 'Nhà', so: '0283 822 4410' }], email: ['thuha.trinh@gmail.com'],
  dia_chi: '42/7 Nguyễn Trãi, Phường 7, Quận 5', zalo: '0903 482 117', cong_ty: 'Trường Tiểu học Lê Văn Tám', chuc_danh: 'Giáo viên',
  cach_gap: 'Đi cùng bạn đến buổi Giáng Sinh 2023', nguoi_phu_trach: '[[Đặng Thu Trang]]',
  ngay_rieng: [{ ten: 'Ngày cưới', ngay: '2012-10-20' }],
  trang_thai: [{ ten: 'Khách', tu: '2023-12', den: '2024-05' }, { ten: 'Thân hữu', tu: '2024-05' }],
  moc: [{ loai: 'Dự lớp Tân tín hữu', ngay: '2025-09', noi: 'Phòng nhóm lầu 1' }] }
const BODY = 'Thích hát trong ban hát Chúa nhật. Chồng làm xa, về nhà cuối tháng. Hai con nhỏ học lớp Thiếu nhi.'
const recs = [...PEOPLE.map(d => ({ name: d.ho_ten, data: d })), { name: ANH.ho_ten, data: ANH, body: BODY },
  ...[['Mai Thị Thảo', 'Khách', '2026-10'], ['Lâm Ngọc Yến', 'Khách', '2026-11'], ['Đặng Quốc Việt', 'Thân hữu', '2025-02'], ['Phạm Văn Đức', 'Khách', '2026-11']]
    .map(([n, s, t]) => ({ name: n, data: P(n, 'nam', '1985', s, t) }))]
  .map(({ name, data, body = '' }) => ({ rel: `Người/${name}.md`, name, data, body, mtimeMs: 1 }))
if (q.has('brokenlist')) recs.splice(3, 0, { rel: 'Người/Trương Văn Bảo.md', name: 'Trương Văn Bảo', data: {}, body: '', error: 'yaml', mtimeMs: 1 })
if (q.has('brokenperson')) recs.push({ rel: 'Người/Trương Văn Bảo.md', name: 'Trương Văn Bảo', data: {}, body: '', error: 'yaml', mtimeMs: 1 })
// Families and Chi phái (plan 4 screens). ?nofam shows the empty Families page of the pastor's screenshot.
const L = n => `[[${n}]]`
const FAM = (ten, dia_chi, cp, members, past = []) => ({ ten, dia_chi, chi_phai: [{ ten: L(cp), tu: '2020' }],
  thanh_vien: [...members.map(([n, vai]) => ({ nguoi: L(n), vai, tu: '2020' })), ...past.map(([n, vai, den]) => ({ nguoi: L(n), vai, tu: '2015', den }))] })
const FAMS = q.has('nofam') ? [] : [
  FAM('Gia đình Nguyễn Văn An', '12 Lê Lợi, Phường Bến Nghé, Quận 1', 'Chi phái 1', [['Nguyễn Văn An', 'Chủ hộ'], ['Trần Thị Bích', 'Vợ'], ['Lê Minh Châu', 'Cháu']], [['Phạm Quang Huy', 'Con', '2024-08']]),
  FAM('Gia đình Võ Thành Nhân', '88 Trần Hưng Đạo, Quận 5', 'Chi phái 2', [['Võ Thành Nhân', 'Chủ hộ'], ['Hoàng Thị Lan', 'Mẹ'], ['Võ Minh Khang', 'Con']]),
  FAM('Gia đình Bùi Văn Hải', '5 Hai Bà Trưng, Quận 3', 'Chi phái 1', [['Bùi Văn Hải', 'Chủ hộ'], ['Đỗ Thị Ngọc', 'Vợ'], ['Dương Hữu Phúc', 'Con']]),
  FAM('Gia đình Hồ Văn Tâm', '214 Nguyễn Thị Minh Khai, Quận 3', 'Chi phái 2', [['Hồ Văn Tâm', 'Chủ hộ'], ['Ngô Kim Oanh', 'Con dâu']]),
]
const FAMREC = FAMS.map(d => ({ rel: `Gia đình/${d.ten}.md`, name: d.ten, data: d, body: d.ten.includes('An') ? 'Họp nhóm tại nhà mỗi tối thứ Sáu.' : '', mtimeMs: 1 }))
const CPREC = [['Chi phái 1', 'Nguyễn Văn An'], ['Chi phái 2', 'Võ Thành Nhân']].map(([n, t]) => ({ rel: `Chi phái/${n}.md`, name: n,
  data: { truong: [{ nguoi: L('Lý Văn Sáu'), tu: '2010', den: '2019' }, { nguoi: L(t), tu: '2019' }] }, body: '', mtimeMs: 1 }))
const LISTREC = defaultListFiles().map(f => ({ rel: f.rel, name: f.rel.split('/').pop().replace(/\.md$/, ''), data: f.data, body: '', mtimeMs: 1 }))
// Plan 5: Ban ngành and Ban Chấp sự. ?noban / ?nobcs show the empty pages.
const BAN = q.has('noban') ? [] : [['Thiếu nhi', 'tuoi', 6, 11], ['Thiếu niên', 'tuoi', 12, 17], ['Thanh niên', 'tuoi', 18, 35], ['Trung niên', 'tuoi', 36, 59], ['Cao niên', 'tuoi', 60, 120],
  ['Ban hát', 'chuc_nang'], ['Ban tiếp tân', 'chuc_nang'], ['Ban truyền giáo', 'chuc_nang']]
  .map(([ten, loai, tu, den]) => ({ rel: `Ban ngành/${ten}.md`, name: ten, data: { ten, loai, ...(tu ? { tuoi_tu: tu, tuoi_den: den } : {}) }, body: '', mtimeMs: 1 }))
const CS = (nguoi, vi_tri) => ({ nguoi: L(nguoi), vi_tri })
const TERM = (tu, den, tv, body = '') => ({ rel: `Ban Chấp sự/Nhiệm kỳ ${tu.slice(0, 4)}-${den.slice(0, 4)}.md`, name: `Nhiệm kỳ ${tu.slice(0, 4)}-${den.slice(0, 4)}`, data: { ten: `Nhiệm kỳ ${tu.slice(0, 4)}-${den.slice(0, 4)}`, tu, den, thanh_vien: tv }, body, mtimeMs: 1 })
const BCSREC = q.has('nobcs') ? [] : [
  TERM('2025-01', '2027-01', [CS('Võ Thành Nhân', 'Thư ký'), CS('Nguyễn Văn An', 'Thủ quỹ'), CS('Bùi Văn Hải', 'Ủy viên'), CS('Hồ Văn Tâm', 'Ủy viên'), CS('Phạm Quang Huy', 'Ủy viên')], 'Họp Ban Chấp sự tối thứ Năm cuối tháng.'),
  TERM('2023-01', '2025-01', [CS('Lý Văn Sáu', 'Thư ký'), CS('Nguyễn Văn An', 'Thủ quỹ'), CS('Võ Thành Nhân', 'Ủy viên')])]
Object.assign(window.church, {
  notes: async f => (f === 'Người' ? recs : f === 'Danh sách' ? LISTREC : f === 'Gia đình' ? FAMREC : f === 'Chi phái' ? CPREC : f === 'Ban ngành' ? BAN : f === 'Ban Chấp sự' ? BCSREC : f === '' ? [...recs, ...BAN, ...BCSREC] : []),
  backlinks: async n => (n === ANH.ho_ten ? ['Gia đình/Gia đình Trịnh Văn Long.md', 'Thăm viếng/2026-10-18 Trịnh Thu Hà.md'] : []),
  readPrivate: async rel => (rel.includes('Trịnh') ? 'Đang cầu nguyện cho chồng chị. Hỏi thăm việc nhà vào tháng 12.' : ''),
  savePrivate: async () => {}, saveNote: async () => 'written', createNote: async () => {}, saveMany: async () => 0, renameNote: async () => [], mediaDir: async () => ''
})
if (q.get('page')) go(q.get('page'))
if (q.get('person')) go('person', q.get('person'))
if (q.get('family')) go('family', q.get('family'))
if (q.get('chiphai')) go('chiphai', q.get('chiphai'))
