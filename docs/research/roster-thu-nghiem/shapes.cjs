// Same solver, no code change: churches of different shapes, described only as data. Fake names.
const assert = require('assert'); const { V, solve, D } = require('./proto.cjs');
const N = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
const pools = { A: { names: N('A', 6) }, B: { names: N('B', 9) }, G: { names: N('Ban', 5) } };
const le = (t, ban) => [                                   // one service; `ban` = has a choir
  { id: 'hd' + t, table: t, pool: 'B', count: 1, rules: [{ not: 'previous', level: 'firm' }, ...(t > 1 ? [{ not: 'sameDay', with: ['hd1'], level: 'hard' }] : [])] },
  { id: 'dh' + t, table: t, pool: 'B', count: 2, rules: [{ not: 'sameDay', with: ['hd' + t], level: 'hard' }, { not: 'previous', level: 'soft' }] },
  ...(ban ? [{ id: 'bh' + t, table: t, group: true, pool: 'G', count: 1, rules: [{ not: 'previous', level: 'soft' }] }] : [])];
const shapes = {
  'chỉ HDCT và dâng hiến (kiểu Tam Dân)': [
    { id: 'hd1', table: 1, pool: 'A', count: 1, rules: [{ not: 'previous', level: 'firm' }] },
    { id: 'dh1', table: 1, pool: 'A', count: 1, rules: [{ not: 'sameDay', with: ['hd1'], level: 'hard' }, { not: 'previous', level: 'firm' }] }],
  'một lễ, có ban hát': le(1, true),
  'một lễ, không ban hát': le(1, false),
  'hai lễ giống hệt nhau': [...le(1, true), ...le(2, true)],
  'lễ 2 chỉ có HDCT và dâng hiến': [...le(1, true), ...le(2, false)],
  'ba lễ': [...le(1, true), ...le(2, true), ...le(3, false)],
  'chỉ một cột': [{ id: 'x', table: 1, pool: 'A', count: 1 }],
  'chưa có cột nào': [],
};
for (const [name, roles] of Object.entries(shapes)) {
  let cells = 0;
  for (let y = 2024; y < 2054; y++) {
    const dates = V.sundaysOfYear(y), g = solve({ pools, roles }, dates);
    g.forEach((row, i) => {
      assert.deepEqual(Object.keys(row).sort(), roles.map(r => r.id).sort(), 'only the columns this church has');
      for (const r of roles) {
        assert(row[r.id].every(Boolean), name + ' blank ' + D(dates[i])); cells += r.count;
        for (const u of r.rules || []) {
          if (u.not === 'sameDay') assert(!row[r.id].some(p => u.with.some(w => row[w].includes(p))), name + ' sameDay');
          if (u.not === 'previous' && i) assert(!row[r.id].some(p => g[i - 1][r.id].includes(p)), name + ' previous');
        }
      }
    });
  }
  console.log('OK', name, '·', roles.length, 'cột ·', cells, 'ô');
}
