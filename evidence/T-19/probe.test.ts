// T-19 probe: prints what note.ts does on odd input. Asserts nothing except "does not throw".
import { parseNote, serializeNote } from '../../src/core/note'
const show = (label: string, f: () => unknown) => {
  let out: unknown
  try { out = f() } catch (e) { out = 'THROWS ' + (e as Error).message.slice(0, 60) }
  console.log(label.padEnd(44), JSON.stringify(out))
}
const edit = (raw: string, patch: Record<string, unknown>, body?: string) => () => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, ...patch }, body ?? n.body)
}
test('probe', () => {
  // the 5 inputs the brief names
  const crlf = '---\r\nho_ten: Lê Văn An\r\nsdt: 0912345678\r\n---\r\nDòng 1\r\nDòng 2\r\n'
  show('CRLF parse', () => parseNote(crlf))
  show('CRLF unchanged === raw', () => { const n = parseNote(crlf); return serializeNote(n, n.data, n.body) === crlf })
  show('CRLF edit key', edit(crlf, { ho_ten: 'Lê Văn Bình' }))
  show('CRLF add key', edit(crlf, { moi: 'x' }))
  show('empty file parse', () => parseNote(''))
  show('empty file unchanged', () => { const n = parseNote(''); return serializeNote(n, n.data, n.body) })
  show('empty file add data', edit('', { a: 1 }))
  show('empty file add body', edit('', {}, 'xin chào\n'))
  show('only front matter (newline)', () => parseNote('---\na: 1\n---\n'))
  show('only front matter (no final newline)', () => parseNote('---\na: 1\n---'))
  show('only fm no newline, unchanged === raw', () => { const r = '---\na: 1\n---'; const n = parseNote(r); return serializeNote(n, n.data, n.body) === r })
  show('only fm no newline, edit', edit('---\na: 1\n---', { a: 2 }))
  show('only fm, add body', edit('---\na: 1\n---\n', {}, 'thân\n'))
  const kc = '---\n# đầu\nz: 1 # cuối dòng\ny: "hai"\n\nx: [a, b]\nw:\n  - 1\n  - 2\n---\nthân\n'
  show('order+comments edit y', edit(kc, { y: 'ba' }))
  show('order+comments add key', edit(kc, { a: 0 }))
  show('order+comments drop z', () => { const n = parseNote(kc); const { z, ...rest } = n.data; return serializeNote(n, rest, n.body) })
  for (const raw of [kc, crlf, '', '---\n---\n', '﻿---\na: 1\n--- \nx', '﻿không có khối\n', 'văn bản\n---\nkhác\n', '---\na: 1\n---\n---\nb\n---\n'])
    show('byte-for-byte ' + JSON.stringify(raw).slice(0, 26), () => { const n = parseNote(raw); return serializeNote(n, n.data, n.body) === raw })
  // my own
  show('BOM + CRLF edit', edit('﻿---\r\na: 1\r\n---\r\nx\r\n', { a: 2 }))
  show('BOM no fm, body edit', edit('﻿chào\n', {}, 'tạm biệt\n'))
  show('BOM no fm, add data', edit('﻿chào\n', { a: 1 }))
  show('BOM only', () => parseNote('﻿'))
  show('just ---', () => parseNote('---'))
  show('--- then ... closer', () => parseNote('---\na: 1\n...\nx\n').error ? 'error' : 'ok')
  show('opening --- with tab', () => parseNote('---\t\na: 1\n---\t \nx\n'))
  show('---- four dashes', () => parseNote('----\na: 1\n----\n'))
  show('--- x on closer', () => parseNote('---\na: 1\n--- x\ny\n').error ? 'error' : 'ok')
  show('body has later ---', () => parseNote('---\na: 1\n---\nb\n---\nc\n'))
  show('hr first, valid yaml between two hr', () => parseNote('---\nMột dòng chữ\n---\nthân\n'))
  show('number forms kept', edit('---\na: 0912345678\nb: 0x1F\nc: 1e3\nd: +5\ne: .5\nf: 007\ng: 1.50\nh: 2.0\ni: 0o17\nj: -0\nk: 12345678901234567890\nl: 1.0e+3\nz: 1\n---\n', { z: 2 }))
  show('inf/nan forms', edit('---\na: .Inf\nb: -.INF\nc: .NaN\nd: .inf\ne: .nan\nz: 1\n---\n', { z: 2 }))
  show('nested numbers kept', edit('---\no:\n  sdt: 0912345678\n  l: [007, 0x1F]\nz: 1\n---\n', { z: 2 }))
  show('tagged !!int "007"', edit('---\na: !!int "007"\nz: 1\n---\n', { z: 2 }))
  // number written into a node that keeps an old source
  show('null -> 0', edit('---\nso_con:\nz: 1\n---\n', { so_con: 0 }))
  show('~ -> 0', edit('---\nso_con: ~\n---\n', { so_con: 0 }))
  show('"" -> 0', edit('---\nso_con: ""\n---\n', { so_con: 0 }))
  show('" " -> 0', edit('---\nso_con: " "\n---\n', { so_con: 0 }))
  show('"5" -> 5', edit('---\na: "5"\n---\n', { a: 5 }))
  show('0b11 (text) -> 3', edit('---\na: 0b11\n---\n', { a: 3 }))
  show('0X1F (text) -> 31', edit('---\na: 0X1F\n---\n', { a: 31 }))
  show('Infinity (text) -> Infinity', edit('---\na: Infinity\n---\n', { a: Infinity }))
  show('| 5 -> 5', edit('---\na: |\n  5\nz: 1\n---\n', { a: 5 }))
  show('0912345678 -> "0912345678"', edit('---\nsdt: 0912345678\n---\n', { sdt: '0912345678' }))
  show('0912345678 -> 912345678 (same value)', edit('---\nsdt: 0912345678\n---\n', { sdt: 912345678 }))
  show('5 -> null', edit('---\na: 5\n---\n', { a: null }))
  // speed: big input with no closer, and many near-closers
  for (const [l, raw] of [['200k lines no closer', '---\n' + 'a\n'.repeat(200000)], ['100k near-closers', '---\n' + ('---' + ' '.repeat(20) + 'x\n').repeat(100000)]] as const)
    show(l + ' ms', () => { const t = Date.now(); const n = parseNote(raw); return [Date.now() - t, !!n.error] })
})
