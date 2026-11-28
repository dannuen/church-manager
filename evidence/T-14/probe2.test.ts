// T-14 reviewer probe 2: number forms, alias typos, purity bypasses. Prints only.
import { parseNote, serializeNote } from '../../src/core/note'
const show = (name: string, f: () => unknown) => {
  let r: unknown
  try { r = f() } catch (e) { r = 'THROW ' + (e as Error).name + ': ' + (e as Error).message }
  console.log(`## ${name}\n${JSON.stringify(r)}\n`)
}
const TARGET = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]/g
test('probe2', () => {
  for (const v of ['0912345678', '007', '1.50', '2.0', '0x1F', '0o17', '1e3', '+5', '.5', '12345678901234567890', 'True', 'TRUE', 'Null', '~', 'yes', '"0912345678"', "'a''b'", '"a\tb"', '1990-05-01', '.inf'])
    show(`untouched value ${v} after editing another key`, () => { const n = parseNote(`---\nk: ${v}\nb: 1\n---\nx\n`); const out = serializeNote(n, { ...n.data, b: 2 }, n.body); return [n.data.k, out.split('\n')[1], out.split('\n')[1] === `k: ${v}` ? 'KEPT' : 'CHANGED'] })
  show('same, body-only edit', () => { const n = parseNote('---\nsdt: 0912345678\n---\nx\n'); return serializeNote(n, n.data, 'y\n') })
  show('markdown bold as value: *quan trọng*', () => { const n = parseNote('---\nghi_chu: *quan trọng*\n---\nx\n'); return [n.data, n.error] })
  show('unresolved alias *abc', () => { const n = parseNote('---\na: *abc\n---\nx\n'); return [n.data, n.error] })
  show('value starting with @ or `', () => { const n = parseNote('---\na: @x\n---\nx\n'); return [n.data, !!n.error] })
  show('value [[link]] unquoted', () => { const n = parseNote('---\nvo: [[Lê Thị B]]\nb: 1\n---\nx\n'); return [n.data, !!n.error, serializeNote(n, { ...n.data, b: 2 }, n.body)] })
  show('quoted [[link]] kept', () => { const n = parseNote('---\nvo: "[[Lê Thị B]]"\nds:\n  - "[[A]]"\nb: 1\n---\nx\n'); return serializeNote(n, { ...n.data, b: 2 }, n.body) })
  show('tags inline list', () => { const n = parseNote('---\ntags: [a, b]\nb: 1\n---\nx\n'); return serializeNote(n, { ...n.data, b: 2 }, n.body) })
  for (const line of ["import(/* x */ 'fs')", 'const m = "fs"; await import(m)', 'const r = require; r("fs")', 'process.platform', 'Buffer.from("a")', "import x from 'yaml/util'", "import x from '@main/vault'", "import x from './../core/../../main/vault'", "import('node:' + 'fs')"])
    show(`purity sees: ${line}`, () => [...line.matchAll(TARGET)].map(m => m[1]))
  show('file filter skips', () => ['a.tsx', 'a.mts', 'a.cts', 'a.jsx', 'a.d.ts', 'a.ts'].filter(f => !/\.(ts|js|mjs|cjs|svelte)$/.test(f)))
})
