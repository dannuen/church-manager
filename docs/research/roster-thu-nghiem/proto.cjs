// Throwaway feasibility test: can ONE generic solver driven by a JSON description
// reproduce engine v24? No church rule may appear in the solver part.
const fs = require('fs'), vm = require('vm');

// ================= v24 oracle =================
const lines = fs.readFileSync('D:/Backup/Church Roster.html', 'utf8').split(/\r?\n/);
const ctx = vm.createContext({ console, Date, Intl });
vm.runInContext(lines.slice(699, 1043).join('\n'), ctx);          // shim
vm.runInContext(lines.slice(1045, 4097).join('\n') + `
;globalThis.V = { buildTimetable, buildTimetableLe2, buildTimetableHd, rebalanceFromRow, rebalanceLe2FromRow, defaultRoster, loadRoster, resetRosterCache, sundaysOfYear };`, ctx);
const V = ctx.V;

// ================= generic solver =================
const key = s => String(s).normalize('NFC').trim().toLowerCase();
const D = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const COND = {
  always: () => true,
  firstOfMonth: d => d.getDate() <= 7,
  notFirstOfMonth: d => d.getDate() > 7,
  lastOfMonth: d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getMonth() !== d.getMonth(),
};
const month = d => d.getFullYear() * 12 + d.getMonth();

function solve(cfg, dates, opt = {}) {
  const start = opt.start || {}, off = opt.off || new Set(), from = opt.from || 0;
  const pin = opt.pin || (() => null);            // (row, role, slot) -> null free | '' keep empty | name
  const old = opt.old;                             // rows before `from` are history
  const grid = dates.map(() => ({}));              // row -> role -> slots[]
  const person = (pool, n) => (cfg.pools[pool].who || {})[n] || key(n);
  const roles = cfg.roles;
  const byId = Object.fromEntries(roles.map(r => [r.id, r]));
  const live = dates.map((d, i) => i).filter(i => !off.has(D(dates[i])));
  const runs = (r, i) => COND[r.when || 'always'](dates[i]);
  const pinsOf = (r, i) => i < from ? ((old[i] || {})[r.id] || []).map(x => x || '') :
    Array.from({ length: r.count }, (_, k) => pin(i, r.id, k));
  // what is known of role r on row i now: solved cells, else history/locks
  const known = (r, i) => ((grid[i][r.id]) || (runs(r, i) || i < from ? pinsOf(r, i) : [])).filter(Boolean);

  for (const r of roles) {
    const pool = cfg.pools[r.pool], out = new Set(pool.out || []), list = pool.names;
    const active = list.filter(n => !out.has(n)).length;
    let ptr = Math.max(0, list.indexOf(start[r.id])), used = new Set(), turn = 0, last = {}, q = list.slice(ptr).concat(list.slice(0, ptr));
    const gapMin = r.gap === 'round' ? active - 1 : 0;
    const serve = team => {
      const t = team.filter(n => list.includes(n)); if (!t.length) return;
      for (const n of t) { used.add(n); last[n] = turn; q = q.filter(x => x !== n).concat(n); }
      turn++; ptr = (list.indexOf(t[t.length - 1]) + 1) % list.length;
      if (used.size >= list.length) used = new Set();
    };
    const turnsRows = live.filter(i => runs(r, i) || (i < from && known(r, i).length));
    for (const i of turnsRows) {
      const p = pinsOf(r, i);
      if (i < from) { grid[i][r.id] = p; serve(p.filter(Boolean)); continue; }
      const slots = p.slice(), kept = slots.filter(Boolean), free = slots.map((x, k) => x === null ? k : -1).filter(k => k >= 0);
      if (free.length) {
        const before = { ptr, used: new Set(used), turn, last: { ...last }, q };
        if (kept.length) serve(kept);
        // rule blocks -> blocked people per strength
        const bl = { hard: new Set([...out, ...kept].map(n => person(r.pool, n))), firm: new Set(), soft: new Set() };
        const block = (s, pl, names) => names.forEach(n => bl[s].add(person(pl, n)));
        const pos = live.indexOf(i);
        const near = (ids, step) => {           // nearest live row holding any of these roles
          for (let k = pos + step; live[k] !== undefined; k += step) {
            const got = ids.flatMap(id => known(byId[id], live[k]).map(n => [byId[id].pool, n]));
            if (got.length) return got; if (step > 0) return [];
            // not decided yet (a role solved later): unknown is not the same as empty
            if (ids.some(id => runs(byId[id], live[k]) && !grid[live[k]][id] && pinsOf(byId[id], live[k]).some(x => x === null))) return [];
          } return [];
        };
        for (const u of r.rules || []) {
          const ids = u.with || [r.id];
          if (u.not === 'sameDay') ids.forEach(id => block(u.level, byId[id].pool, known(byId[id], i)));
          if (u.not === 'sameMonth') ids.forEach(id => live.filter(j => month(dates[j]) === month(dates[i])).forEach(j => block(u.level, byId[id].pool, known(byId[id], j))));
          if (u.not === 'previous') near(ids, -1).forEach(([pl, n]) => block(u.level, pl, [n]));
          if (u.not === 'next') near(ids, 1).forEach(([pl, n]) => block(u.level, pl, [n]));
        }
        for (const n of list) { const c = (pool.only || {})[n]; if (c && !COND[c](dates[i])) bl.hard.add(person(r.pool, n)); }
        // someone the pastor locked elsewhere on this day
        if (!r.group) for (const o of roles) if (o !== r && !o.group && o.table === r.table)
          pinsOf(o, i).filter(Boolean).forEach(n => bl.firm.add(person(o.pool, n)));
        // look ahead at locks of this role
        const ahead = {}; let t = 0; const round = Math.floor(active / r.count) - 1;
        for (const j of live.filter(j => j > i && (runs(r, j)))) {
          t++; const inWin = t <= round && dates[j] - dates[i] <= 42.5 * 864e5; if (!inWin && !(gapMin && t < gapMin)) break;
          pinsOf(r, j).filter(Boolean).forEach(n => { ahead[person(r.pool, n)] ??= t; });
        }
        if (r.nextLockFirm) for (const k in ahead) if (ahead[k] === 1) bl.firm.add(k);
        const P = n => person(r.pool, n), gap = n => last[n] === undefined ? Infinity : turn - last[n];
        const spaced = n => (gapMin && gap(n) < gapMin) || ahead[P(n)];
        const rest = n => Math.min(gapMin ? gap(n) : Infinity, ahead[P(n)] || Infinity);
        const ord = r.pick === 'queue' ? q.slice() : list.map((_, k) => list[(ptr + k) % list.length]);
        const far = ord.slice().sort((a, b) => (rest(b) === rest(a) ? 0 : rest(b) - rest(a)) || ((ahead[P(b)] || 1e9) - (ahead[P(a)] || 1e9)));
        const team = [], take = (lv, o = ord) => { for (const n of o) {
          if (team.length >= free.length) break;
          if (team.includes(n) || bl.hard.has(P(n))) continue;
          if (lv < 1 && r.pick !== 'queue' && used.has(n)) continue;
          if (lv < 2 && bl.soft.has(P(n))) continue;
          if (lv < 3 && spaced(n)) continue;
          if (lv < 4 && bl.firm.has(P(n))) continue;
          team.push(n); } };
        take(0); take(1); take(2); take(3, far); take(4);
        team.forEach((n, k) => { slots[free[k]] = n; });
        if (kept.length) ({ ptr, used, turn, last, q } = before);
      }
      grid[i][r.id] = slots.map(x => x || '');
      serve(slots.filter(Boolean));
    }
  }
  return grid;
}
/** "turns" block: sources take turns; a source may have a stand-in that keeps the turn. */
function solveTurns(cfg, dates, opt) {
  const r = cfg.turns; let who = r.order.indexOf(opt.first); const ptr = {};
  return dates.map(d => {
    if (opt.off.has(D(d))) return '';
    const src = r.order[who]; who = (who + 1) % r.order.length;
    const L = cfg.pools[src].names; if (ptr[src] === undefined) ptr[src] = Math.max(0, L.indexOf(opt.start[src]));
    const n = L[ptr[src]], s = (r.standIn || {})[n];
    if (s && COND[s.when](d)) return s.by;
    ptr[src] = (ptr[src] + 1) % L.length; return n;
  });
}
module.exports = { V, ctx, solve, solveTurns, D, COND, key };
