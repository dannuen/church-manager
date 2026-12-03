// Independent count for GOAL check 10 (ministries): reads the files, no app code
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
const v = join(JSON.parse(readFileSync(join(process.env.CM_S, 'Hub/_app/churches.json')))[0].dir, 'Vault')
const fm = f => parse(readFileSync(f, 'utf8').split('---')[1])
const bans = Object.fromEntries(readdirSync(join(v, 'Ban ngành')).map(f => [f.slice(0, -3), fm(join(v, 'Ban ngành', f))]))
const age = Object.entries(bans).filter(([, b]) => b.loai === 'tuoi')
let known = 0, inAge = 0, out = 0, inside = 0
const now = new Date()
for (const f of readdirSync(join(v, 'Người'))) {
  const p = fm(join(v, 'Người', f)); const cur = p.trang_thai.find(t => !t.den)
  if (!['Tín hữu', 'Tân tín hữu'].includes(cur?.ten)) continue
  inside++
  const b = String(p.ngay_sinh); if (b === '?') continue
  known++
  const [y, m = 1, d = 1] = b.split('-').map(Number)
  const a = now.getFullYear() - y - ((now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) ? 1 : 0)
  const open = (p.ban_nganh ?? []).filter(e => !e.den && age.some(([n]) => e.ten === `[[${n}]]`))
  if (open.length) inAge++
  for (const e of open) { const r = bans[e.ten.slice(2, -2)]; if (a < r.tuoi_tu || a > r.tuoi_den) out++ }
}
console.log({ ageMinistries: age.length, functional: Object.keys(bans).length - age.length, inside, known, inAge, pct: (100 * inAge / known).toFixed(1), outOfRange: out })
