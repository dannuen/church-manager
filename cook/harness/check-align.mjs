// node cook/harness/check-align.mjs rNN -> one line per width: OK or the rows/columns that break the shared grid.
import { readFileSync } from 'node:fs'
const r = process.argv[2]
let bad = 0
for (const w of [1280, 1920, 2560, 3072, 3840]) {
  const a = JSON.parse(readFileSync(`cook/stills/${r}/align-${w}.json`)).filter(x => x.tag !== 'FIELDSET' && x.boxY)
  const out = []
  const rows = Object.groupBy(a, x => x.capY)
  for (const [y, row] of Object.entries(rows)) {
    if (new Set(row.map(x => x.boxY)).size > 1) out.push(`row ${y}: box tops ${row.map(x => x.text + '=' + x.boxY).join(', ')}`)
    if (new Set(row.filter(x => x.boxH < 50).map(x => x.boxH)).size > 1) // list and note boxes grow with their text
    out.push(`row ${y}: box heights ${row.map(x => x.text + '=' + x.boxH).join(', ')}`)
  }
  const edges = new Set(a.map(x => x.x))
  if (edges.size > 4) out.push(`column edges ${[...edges].sort((p, q) => p - q).join(', ')}`)
  bad += out.length
  console.log(w, out.length ? 'FAIL\n  ' + out.join('\n  ') : `OK (${Object.keys(rows).length} rows, edges ${[...edges].sort((p, q) => p - q).join(' ')})`)
}
process.exit(bad ? 1 : 0)
