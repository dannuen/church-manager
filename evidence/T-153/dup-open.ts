// T-153 proof. Run: npx tsx evidence/T-153/dup-open.ts  (exit 1 = an end before a start was written)
// Two open entries of one ministry (only a hand-edited file has this), one with a tu that is not a date: openEntry picks it as the latest (string order), endsBefore cannot compare it, so the guard lets the end through.
import { leaveMinistry, moveMinistry, earlyEnd } from '../../src/core/ministries'
const data = { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2027-06' }, { ten: '[[Thiếu niên]]', tu: 'sau Tết' }] }
console.log('earlyEnd:', earlyEnd(data, 'Thiếu niên', '2027-03'))
let bad = false
for (const [n, f] of [['leave', () => leaveMinistry(data, 'Thiếu niên', '2027-03')], ['move', () => moveMinistry(data, 'Thiếu niên', 'Thanh niên', '2027-03')]] as const) {
  let out: string
  try { out = JSON.stringify(f()) } catch (e) { out = String(e) }
  console.log(n, out)
  if (out.includes('"tu":"2027-06","den":"2027-03"')) bad = true
}
process.exit(bad ? 1 : 0)
