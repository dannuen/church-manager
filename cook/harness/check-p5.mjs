// node cook/harness/check-p5.mjs rNN: in every open form, fields in a row share a caption top and a box top,
// captions sit above their boxes (not beside), and single-line boxes in a row share a height.
import { readFileSync } from 'node:fs'
const r = process.argv[2]
let bad = 0
for (const w of [1280, 1920, 2560, 3072, 3840]) {
  const a = JSON.parse(readFileSync(`cook/stills/${r}/p5-align-${w}.json`)).filter(x => x.boxH)
  const out = []
  for (const [key, form] of Object.entries(Object.groupBy(a, x => `${x.shot}/${x.form}`))) {
    for (const x of form) { if (x.capY >= x.boxY) out.push(`${key}: "${x.text}" caption beside its box`); if (x.cut) out.push(`${key}: "${x.text}" placeholder cut`) }
    for (const [y, row] of Object.entries(Object.groupBy(form, x => x.boxY))) {
      if (new Set(row.map(x => x.capY)).size > 1) out.push(`${key} row ${y}: caption tops ${row.map(x => x.text + '=' + x.capY).join(', ')}`)
      if (new Set(row.filter(x => x.boxH < 50).map(x => x.boxH)).size > 1) out.push(`${key} row ${y}: box heights ${row.map(x => x.text + '=' + x.boxH).join(', ')}`)
    }
  }
  bad += out.length
  console.log(w, out.length ? 'FAIL\n  ' + out.join('\n  ') : `OK (${a.length} fields)`)
}
process.exit(bad ? 1 : 0)
