// Fake window.church for stills. ?screen=start shows the Start screen, ?broken adds broken notes.
const q = new URLSearchParams(location.search)
const start = q.get('screen') === 'start'
const layout = { tiles: [
  { module: 'people', col: 0, row: 0, w: 1, h: 1 }, { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
  { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 }, { module: 'money', col: 0, row: 1, w: 2, h: 1 }] }
const churches = [
  { id: 'a', name: 'Bình An', dir: 'D:/HT/Bình An', archived: false },
  { id: 'b', name: 'Phước Lộc', dir: 'D:/HT/Phước Lộc', archived: false },
  { id: 'c', name: 'Thử Nghiệm', dir: 'D:/HT/Thử Nghiệm', archived: false }]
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
  onVaultChange: () => () => {}
}
