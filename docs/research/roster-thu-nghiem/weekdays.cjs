// Sunday + midweek meetings + one-off dates in one schedule; one column typed by hand. Fake names.
const assert = require('assert'); const { solve, D, COND } = require('./proto.cjs');
COND.sun = d => d.getDay() === 0; COND.thu = d => d.getDay() === 4; COND.wed2 = d => d.getDay() === 3 && d.getDate() > 7 && d.getDate() <= 14;
const P = { names: Array.from({ length: 6 }, (_, i) => 'p' + (i + 1)) };
const roles = [
  { id: 'hdct', pool: 'P', count: 1, when: 'sun', rules: [{ not: 'previous', level: 'firm' }] },
  { id: 'dh', pool: 'P', count: 1, when: 'sun', rules: [{ not: 'sameDay', with: ['hdct'], level: 'hard' }] },
  { id: 'boiLinh', pool: 'P', count: 1, when: 'thu' },
  { id: 'cauNguyen', pool: 'P', count: 1, when: 'wed2' },
  { id: 'tuNhap', pool: 'P', count: 1 }];
let n = { sun: 0, thu: 0, wed2: 0, other: 0 };
for (let y = 2024; y < 2054; y++) {
  const dates = []; for (let d = new Date(y, 0, 1, 12); d.getFullYear() === y; d = new Date(y, d.getMonth(), d.getDate() + 1, 12))
    if (COND.sun(d) || COND.thu(d) || COND.wed2(d) || (d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25))) dates.push(d);
  const typed = i => D(dates[i]).endsWith('12-24') ? 'Diễn giả khách: truyền giảng' : '';
  solve({ pools: { P }, roles }, dates, { pin: (i, r) => r === 'tuNhap' ? typed(i) : null }).forEach((row, i) => {
    const d = dates[i], has = k => !!(row[k] || [''])[0];
    assert.equal(has('hdct') && has('dh'), COND.sun(d)); assert.equal(has('boiLinh'), COND.thu(d)); assert.equal(has('cauNguyen'), COND.wed2(d));
    assert.equal(row.tuNhap[0], typed(i)); if (COND.sun(d)) assert.notEqual(row.hdct[0], row.dh[0]);
    n[COND.sun(d) ? 'sun' : COND.thu(d) ? 'thu' : COND.wed2(d) ? 'wed2' : 'other']++;
  });
}
console.log('OK', n);
