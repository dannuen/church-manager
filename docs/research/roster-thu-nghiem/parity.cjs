const { V, ctx, solve, solveTurns, D, key } = require('./proto.cjs');
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pickOf = a => a[Math.floor(rnd() * a.length)];

// ---- Trường Xuân, described as DATA only
function truongXuan(ro) {
  const P = (k, extra) => ({ names: ro.lists[k], out: [...ro.retired[k]], ...extra });
  const full = n => ro.fullNames[n] ? key(ro.fullNames[n].replace(/^\s*\S{1,4}\.\s*/, '')) : key(n);
  const who = k => Object.fromEntries(ro.lists[k].map(n => [n, full(n)]));
  const pools = {}; for (const k of Object.keys(ro.lists)) pools[k] = P(k, { who: who(k), only: Object.fromEntries([...ro.firstOnly[k]].map(n => [n, 'firstOfMonth'])) });
  const hd = ['hdctDt', 'hdctTuan'];
  return { pools, roles: [
    { id: 'hdctDt', table: 1, pool: 'HDCT', count: 1, when: 'firstOfMonth', gap: 'round', rules: [
      { not: 'previous', with: hd, level: 'firm' }, { not: 'next', with: hd, level: 'firm' }, { not: 'sameMonth', with: ['hdctTuan'], level: 'hard' }] },
    { id: 'hdctTuan', table: 1, pool: 'HDCT', count: 1, when: 'notFirstOfMonth', gap: 'round', rules: [
      { not: 'previous', with: hd, level: 'firm' }, { not: 'next', with: hd, level: 'firm' }, { not: 'sameMonth', with: ['hdctDt'], level: 'hard' }] },
    { id: 'bh', table: 1, group: true, pool: 'BanHatL1', count: 1, rules: [{ not: 'previous', level: 'soft' }] },
    { id: 'cn', table: 1, pool: 'CauNguyen', count: 1, gap: 'round', nextLockFirm: true, rules: [{ not: 'previous', level: 'firm' }, { not: 'sameDay', with: hd, level: 'soft' }] },
    { id: 'nam', table: 1, pool: 'DangHienNam', count: 2, rules: [{ not: 'sameDay', with: hd, level: 'hard' }, { not: 'previous', level: 'soft' }] },
    { id: 'nu', table: 1, pool: 'DangHienNu', count: 2, rules: [{ not: 'sameDay', with: hd, level: 'hard' }] },
    { id: 'tt', table: 1, pool: 'TiecThanh', count: 5, when: 'firstOfMonth', rules: [{ not: 'sameDay', with: hd, level: 'hard' }, { not: 'previous', level: 'soft' }] },
    { id: 'hdNam', table: 3, pool: 'HatDanNam', count: 2, pick: 'queue', rules: [{ not: 'sameDay', with: hd, level: 'hard' }] },
    { id: 'hdNu', table: 3, pool: 'HatDanNu', count: 3, pick: 'queue', rules: [{ not: 'sameDay', with: hd, level: 'hard' }] },
    { id: 'bh2', table: 2, group: true, pool: 'BanHatL2', count: 1, rules: [{ not: 'previous', level: 'soft' }] },
  ] };
}
const l1 = g => ['cn'].map(k => (g[k] || [''])[0]).concat((g.hdctDt || g.hdctTuan || [''])[0], (g.bh || [''])[0], g.nam || ['', ''], g.nu || ['', ''], g.tt || ['', '', '', '', '']);
const C = { cn: [2], hdct: [3], bh: [4], nam: [5, 6], nu: [7, 8], tt: [9, 10, 11, 12, 13] };

function newBook() { const b = new ctx.LocalWorkbook(); ctx.LocalApp.workbook = b; return b; }
const N = +process.argv[2] || 300;
const bad = { gen: 0, l2: 0, hd: 0, lock: 0 }, tot = { gen: 0, l2: 0, hd: 0, lock: 0 }; let first = {}, lockRuns = 0, lockBadRuns = 0;
for (let t = 0; t < N; t++) {
  const year = 2024 + Math.floor(rnd() * 30), ro = V.defaultRoster();
  const L = ro.lists, dates = V.sundaysOfYear(year);
  // random lists: order and people off
  for (const k of ['CauNguyen', 'HDCT', 'DangHienNam', 'TiecThanh']) { if (rnd() < .5) L[k].sort(() => rnd() - .5); if (rnd() < .4) ro.retired[k].add(pickOf(L[k])); }
  const offD = dates.filter(() => rnd() < .05), off = new Set(offD.map(D));
  const s = { CauNguyen: pickOf(L.CauNguyen), HDCT: pickOf(L.HDCT), HDCTDauThang: pickOf(L.HDCT), DangHienNam: pickOf(L.DangHienNam), DangHienNu: pickOf(L.DangHienNu), TiecThanh: pickOf(L.TiecThanh), BanHat: pickOf(L.BanHatL1) };
  const s2 = { ChapSu: pickOf(L.ChapSu), MSTD: pickOf(['MSQN', 'TĐPT']), BanHat: pickOf(L.BanHatL2), firstTurn: pickOf(['ChapSu', 'MSTD']) };
  const s3 = { HatDanNam: pickOf(L.HatDanNam), HatDanNu: pickOf(L.HatDanNu) };
  const cfg = truongXuan(ro), b = newBook();
  const a = b.insertSheet('Lịch Lễ 1 ' + year); V.buildTimetable(a, year, s, offD, null, ro);
  const h = b.insertSheet('Lịch Hát Dẫn ' + year); V.buildTimetableHd(h, year, s3, null, ro);
  const e = b.insertSheet('Lịch Lễ 2 ' + year); V.buildTimetableLe2(e, year, s2, offD, null, ro);
  const start = { hdctDt: s.HDCTDauThang, hdctTuan: s.HDCT, cn: s.CauNguyen, bh: s.BanHat, nam: s.DangHienNam, nu: s.DangHienNu, tt: s.TiecThanh, hdNam: s3.HatDanNam, hdNu: s3.HatDanNu, bh2: s2.BanHat };
  const g = solve(cfg, dates, { off, start });
  const cs = solveTurns({ pools: { ChapSu: { names: L.ChapSu }, MSTD: { names: ['MSQN', 'TĐPT'] } }, turns: { order: ['ChapSu', 'MSTD'], standIn: { 'TĐPT': { when: 'lastOfMonth', by: 'MSQN' } } } }, dates, { off, start: s2, first: s2.firstTurn });
  const cmp = (kind, i, x, y) => x.forEach((v, c) => { tot[kind]++; if (v !== y[c]) { bad[kind]++; first[kind] ??= { t, year, row: D(dates[i]), col: c, proto: x.join('|'), v24: y.join('|') }; } });
  dates.forEach((d, i) => {
    cmp('gen', i, l1(g[i]), a.getRange(6 + i, 2, 1, 12).getValues()[0]);
    cmp('hd', i, (g[i].hdNam || ['', '']).concat(g[i].hdNu || ['', '', '']), h.getRange(5 + i, 2, 1, 5).getValues()[0]);
    const r2 = e.getRange(5 + i, 2, 1, 3).getValues()[0]; cmp('l2', i, [cs[i], (g[i].bh2 || [''])[0]], [r2[0], r2[2]]);
  });
  // ---- locks, "-" cells, then rebalance from a random row
  const lk = {}, n = 1 + Math.floor(rnd() * 5), from = Math.floor(rnd() * 30);
  for (let k = 0; k < n; k++) {
    const i = from + Math.floor(rnd() * (dates.length - from)); if (off.has(D(dates[i]))) continue;
    const role = pickOf(['cn', 'hdct', 'bh', 'nam', 'nu', 'tt']); if (role === 'tt' && dates[i].getDate() > 7) continue;
    const slot = Math.floor(rnd() * C[role].length), pl = { cn: 'CauNguyen', hdct: 'HDCT', bh: 'BanHatL1', nam: 'DangHienNam', nu: 'DangHienNu', tt: 'TiecThanh' }[role];
    const dash = rnd() < .2, v = dash ? '-' : pickOf(L[pl]);
    if (Object.entries(lk).some(([q, x]) => q.startsWith(i + ',' + (role === 'hdct' ? 'hd' : role)) && x === v)) continue;
    a.getRange(6 + i, C[role][slot]).setValue(v).setFontWeight('bold');
    lk[i + ',' + (role === 'hdct' ? (dates[i].getDate() <= 7 ? 'hdctDt' : 'hdctTuan') : role) + ',' + slot] = dash ? '' : v;
  }
  const old = dates.map((d, i) => { const r = a.getRange(6 + i, 2, 1, 12).getValues()[0].map(x => x === '-' ? '' : x); const f = d.getDate() <= 7;
    return { cn: [r[0]], [f ? 'hdctDt' : 'hdctTuan']: [r[1]], bh: [r[2]], nam: r.slice(3, 5), nu: r.slice(5, 7), tt: f ? r.slice(7) : [] }; });
  b.deleteSheet(h);
  V.rebalanceFromRow(a, 6 + from, ro);
  const g2 = solve({ ...cfg, roles: cfg.roles.filter(r => r.table === 1) }, dates, { off, from, old, pin: (i, r, k) => { const v = lk[i + ',' + r + ',' + k]; return v === undefined ? null : v; } });
  lockRuns++; const was = bad.lock;
  dates.forEach((d, i) => { if (i >= from) cmp('lock', i, l1(g2[i]), a.getRange(6 + i, 2, 1, 12).getValues()[0].map(x => x === '-' ? '' : x)); });
  if (bad.lock > was) { lockBadRuns++; if (lockBadRuns <= 6) { const i = dates.findIndex((d, i) => i >= from && l1(g2[i]).join('|') !== a.getRange(6 + i, 2, 1, 12).getValues()[0].map(x => x === '-' ? '' : x).join('|')); console.log('RUN', t, 'from', from, 'first diff', i, D(dates[i]), '\n  P', l1(g2[i]).join('|'), '\n  V', a.getRange(6 + i, 2, 1, 12).getValues()[0].join('|'), '\n  locks', JSON.stringify(lk), 'retired', ['CauNguyen','HDCT','DangHienNam','TiecThanh'].map(k => [...ro.retired[k]]).join('/')); } }
}
console.log({ N, tot, bad, lockRuns, lockBadRuns }); console.log(first);
