// 2 to 5 services, three ways to share people between them. Same solver, fake names.
const { V, solve } = require('./proto.cjs');
const N = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
const ITEMS = [['hd', 1], ['dh', 2]];                       // HDCT 1 person, Dâng hiến 2 people
function roles(mode, le) {
  const free = id => ({ not: 'sameDay', with: ITEMS.map(x => x[0]).filter(x => x !== id), level: 'hard' });
  if (mode === 'cùng người mọi lễ') return ITEMS.map(([id, k]) => ({ id, table: 1, pool: 'P', count: k, rules: [free(id), { not: 'previous', level: 'soft' }] }));
  // one shared round, its seats split over the services: nobody serves twice that day
  if (mode === 'mỗi lễ người khác') return ITEMS.map(([id, k]) => ({ id, table: 1, pool: 'P', count: k * le, rules: [free(id), { not: 'previous', level: 'soft' }] }));
  return N('', le).flatMap(l => ITEMS.map(([id, k]) => ({ id: id + l, table: +l, pool: 'P' + l, count: k,  // own list per service
    rules: [{ not: 'sameDay', with: ITEMS.filter(x => x[0] !== id).map(x => x[0] + l), level: 'hard' }, { not: 'previous', level: 'soft' }] })));
}
for (const le of [2, 3, 4, 5]) for (const mode of ['cùng người mọi lễ', 'mỗi lễ danh sách riêng', 'mỗi lễ người khác']) for (const people of mode === 'mỗi lễ người khác' ? [le * 3 - 1, le * 3, le * 5] : [10]) {
  const pools = { P: { names: N('p', people) } }; N('', le).forEach(l => { pools['P' + l] = { names: N('l' + l + '-', people) }; });
  let blank = 0, twice = 0, spread = 0;
  for (let y = 2024; y < 2054; y++) {
    const c = {}; solve({ pools, roles: roles(mode, le) }, V.sundaysOfYear(y)).forEach(row => {
      const all = Object.values(row).flat(), got = all.filter(Boolean); blank += all.length - got.length; twice += got.length - new Set(got).size;
      got.forEach(p => { c[p] = (c[p] || 0) + 1; }); });
    const v = Object.values(c); spread = Math.max(spread, Math.max(...v) - Math.min(...v));
  }
  console.log(le, 'lễ ·', mode, '·', people, 'người · cần', mode === 'mỗi lễ người khác' ? le * 3 : 3, '· ô trống', blank, '· hai việc một ngày', twice, '· chênh lệch lượt/năm', spread);
}
