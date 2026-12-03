// Tester's own count for Done check 2. Usage: node count-done-check-2.mjs <Vault folder>
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire('F:/Church Manager App/package.json')
const YAML = require('yaml')
const V = process.argv[2]
const nfc = s => String(s ?? '').normalize('NFC')
const read = d => readdirSync(join(V, d)).filter(f => f.endsWith('.md')).map(f => {
  const t = readFileSync(join(V, d, f), 'utf8').replace(/\r\n/g, '\n'); const m = /^---\n([\s\S]*?)\n---/.exec(t)
  return { name: nfc(f.slice(0, -3)), data: m ? YAML.parse(m[1]) ?? {} : {} } })
const link = v => { const m = /^\[\[(.+?)(\|.*)?\]\]$/.exec(String(v ?? '')); return nfc(m ? m[1] : v) }
const open = a => (a ?? []).filter(e => !e.den).at(-1)
const lists = YAML.parse(readFileSync(join(V, 'Danh sách', 'Trạng thái.md'), 'utf8').split('---')[1]).nhom
const grp = s => Object.entries(lists).find(([, l]) => l.map(nfc).includes(nfc(s)))?.[0]
const people = read('Người'), fams = read('Gia đình'), cps = read('Chi phái')
const out = []; const bad = []
const peopleNames = new Set(people.map(p => p.name))
const inside = people.filter(p => { const c = open(p.data.trang_thai); return c && grp(c.ten) === 'trong' })
const cur = new Map(); let past = 0, noCp = 0, openCp = 0
const cpNames = new Set(cps.map(c => c.name))
for (const f of fams) {
  const th = f.data.thanh_vien ?? []
  if (th.some(m => m.den)) past++
  for (const m of th) { const n = link(m.nguoi); if (!peopleNames.has(n)) bad.push(`family ${f.name}: unresolved member ${n}`); if (!m.den) cur.set(n, (cur.get(n) ?? 0) + 1) }
  const c = open(f.data.chi_phai); if (!c) noCp++; else { const n = link(c.ten); if (!cpNames.has(n)) bad.push(`family ${f.name}: Chi phái ${n} has no note`) }
}
const insideNot1 = inside.filter(p => cur.get(p.name) !== 1)
const multi = [...cur].filter(([, n]) => n > 1)
const cpNoTruong = cps.filter(c => !open(c.data.truong))
const rep = (k, v, ok) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${k}: ${v}`)
rep('people files', people.length, true)
rep('Chi phái notes (want 8, Chi phái 1..8)', `${cps.length} [${cps.map(c => c.name).sort().join(', ')}]`, cps.length === 8)
rep('Chi phái each with a current Trưởng', `${cps.length - cpNoTruong.length}/${cps.length}`, cpNoTruong.length === 0)
rep('families (want 250..450 when 1000 people)', fams.length, people.length !== 1000 || (fams.length >= 250 && fams.length <= 450))
rep('Inside people', inside.length, true)
rep('Inside people not in exactly one current family', insideNot1.length + (insideNot1.length ? ' e.g. ' + insideNot1.slice(0, 3).map(p => p.name) : ''), insideNot1.length === 0)
rep('people in 2+ current families (any status)', multi.length, true)
rep('families with a past member (want >=20 when 1000 people)', past, people.length !== 1000 || past >= 20)
rep('families with no open Chi phái', noCp, noCp === 0)
rep('unresolved links', bad.length + (bad.length ? ' e.g. ' + bad.slice(0, 3).join('; ') : ''), bad.length === 0)
console.log(out.join('\n'))
