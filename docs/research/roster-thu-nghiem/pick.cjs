// Same rules (Trường Xuân Lễ 1), same solver: old pointer rotation vs "longest since last turn goes first".
const { V, solve, D, key } = require('./proto.cjs');
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ro = V.defaultRoster(), L = ro.lists; const P = k => ({ names: L[k], out: [], who: Object.fromEntries(L[k].map(n => [n, key(n)])) });
const pools = Object.fromEntries(Object.keys(L).map(k => [k, P(k)])); const hd = ['hdctDt', 'hdctTuan'];
const roles = (pick, gap) => [
 { id: 'hdctDt', pool: 'HDCT', count: 1, when: 'firstOfMonth', gap, rules: [{ not: 'previous', with: hd, level: 'firm' }, { not: 'next', with: hd, level: 'firm' }] },
 { id: 'hdctTuan', pool: 'HDCT', count: 1, when: 'notFirstOfMonth', gap, rules: [{ not: 'previous', with: hd, level: 'firm' }, { not: 'next', with: hd, level: 'firm' }, { not: 'sameMonth', with: ['hdctDt'], level: 'hard' }] },
 { id: 'cn', pool: 'CauNguyen', count: 1, gap, rules: [{ not: 'previous', level: 'firm' }, { not: 'sameDay', with: hd, level: 'soft' }] },
 { id: 'nam', pool: 'DangHienNam', count: 2, rules: [{ not: 'sameDay', with: hd, level: 'hard' }, { not: 'previous', level: 'soft' }] },
 { id: 'nu', pool: 'DangHienNu', count: 2, rules: [{ not: 'sameDay', with: hd, level: 'hard' }] },
 { id: 'tt', pool: 'TiecThanh', count: 5, when: 'firstOfMonth', rules: [{ not: 'sameDay', with: hd, level: 'hard' }, { not: 'previous', level: 'soft' }] }].map(r => ({ ...r, table: 1, pick }));
const runs = { 'vòng v24, có giãn cách': roles(undefined, 'round'), 'vòng v24, không giãn cách': roles(undefined), 'ai lâu nhất chưa làm, không giãn cách': roles('queue') };
const years = Array.from({ length: 300 }, () => { const ds = V.sundaysOfYear(2024 + Math.floor(rnd() * 30)); return { ds, off: new Set(ds.filter(() => rnd() < .05).map(D)), start: Object.fromEntries(['hdctDt', 'hdctTuan', 'cn', 'nam', 'nu', 'tt'].map((id, i) => [id, L[['HDCT', 'HDCT', 'CauNguyen', 'DangHienNam', 'DangHienNu', 'TiecThanh'][i]][Math.floor(rnd() * 3)]])) }; });
for (const [name, rs] of Object.entries(runs)) { const out = {};
 for (const y of years) { const g = solve({ pools, roles: rs }, y.ds, { off: y.off, start: y.start });
  for (const r of rs) { const c = Object.fromEntries(L[r.pool].map(n => [n, 0])), last = {}; let t = 0, soon = 0, b = 0; const min = Math.floor(L[r.pool].length / r.count) - 2;
   g.forEach(row => { const s = row[r.id]; if (!s) return; t++; s.forEach(p => { if (!p) { b++; return; } c[p]++; if (last[p] && t - last[p] < min) soon++; last[p] = t; }); });
   const v = Object.values(c), o = out[r.id] ??= { spread: 0, max: 0, soon: 0, blank: 0 }, sp = Math.max(...v) - Math.min(...v); o.spread += sp / years.length; o.max = Math.max(o.max, sp); o.soon += soon / years.length; o.blank += b; } }
 console.log(name); for (const [k, o] of Object.entries(out)) console.log('  ', k.padEnd(9), 'chênh tb', o.spread.toFixed(2), 'max', o.max, '| quay lại sớm/năm', o.soon.toFixed(1), '| trống', o.blank); }
