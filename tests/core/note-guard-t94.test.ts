// T-94: the write guard. A broken serializer result for each of (a) to (d) is refused; an ordinary save passes untouched;
// the guard never refuses a proof file's own text, nor an edit whose untouched keys the YAML library keeps as written.
import { readFileSync } from 'node:fs'
import { parseDocument } from 'yaml'
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'
import { boxText, boxValue } from '../../src/core/people'

const RAW = '---\nho_ten: Lê Văn An # tên\nso: 0901234567 # mẹ\n2023: "[[Ban]]"\nten_goi: "An"\n---\nThân bài.\n'
const old = parseNote(RAW)
const data = { ...old.data, ten_goi: 'Bé An' }
const GOOD = RAW.replace('"An"', '"Bé An"')

test('an ordinary save passes the guard and is written as the old text with one value changed', () => {
  expect(writeGuard(old, data, old.body, GOOD)).toBe(true)
  expect(serializeNote(old, data, old.body)).toBe(GOOD)
  expect(writeGuard(old, old.data, old.body, RAW)).toBe(true) // nothing changed
})

test('(a) an untouched key whose text changed but reads the same is refused: a lost leading 0, a lost comment, a lost quote', () => {
  expect(writeGuard(old, data, old.body, GOOD.replace('so: 0901234567', 'so: 901234567'))).toBe(false)
  expect(writeGuard(old, data, old.body, GOOD.replace(' # mẹ', ''))).toBe(false)
  expect(writeGuard(old, data, old.body, GOOD.replace('2023: "[[Ban]]"', "2023: '[[Ban]]'"))).toBe(false)
  const anch = parseNote('---\na: &x 1\nb: *x\nc: 2\n---\n')
  expect(writeGuard(anch, { ...anch.data, c: 3 }, '', '---\na: 1\nb: 1\nc: 3\n---\n')).toBe(false) // anchor and alias gone
})

test('(b) a stray, missing, doubled or moved key is refused even when the data reads the same', () => {
  expect(writeGuard(old, data, old.body, GOOD.replace('2023: "[[Ban]]"\n', '2023: "[[Ban]]"\n"2023": "[[Ban]]"\n'))).toBe(false)
  expect(writeGuard(old, data, old.body, GOOD.replace('so: 0901234567 # mẹ\n', '') )).toBe(false)
  expect(writeGuard(old, data, old.body, '---\nso: 0901234567 # mẹ\nho_ten: Lê Văn An # tên\n2023: "[[Ban]]"\nten_goi: "Bé An"\n---\nThân bài.\n')).toBe(false)
  const nul = parseNote('---\n~: "[[A]]"\n---\n')
  expect(writeGuard(nul, { '': '[[B]]' }, '', '---\n~: "[[A]]"\n"": "[[B]]"\n---\n')).toBe(false) // T-93 must-fix 1 shape
})

test('(c) a changed key that does not read back as the saved value is refused', () => {
  expect(writeGuard(old, data, old.body, GOOD.replace('"Bé An"', '"Bé Anh"'))).toBe(false)
  expect(writeGuard(old, data, old.body, GOOD.replace('"Bé An"', '12'))).toBe(false)
})

test('(d) a changed body, a changed line ending or a lost BOM is refused', () => {
  expect(writeGuard(old, data, old.body, GOOD.replace('Thân bài.', 'Thân bài'))).toBe(false)
  expect(writeGuard(old, data, old.body, GOOD.replace(/\n/g, '\r\n').replace('\r\nThân bài.\r\n', '\nThân bài.\n'))).toBe(false)
  const crlf = parseNote(RAW.replace(/\n/g, '\r\n'))
  const good = GOOD.replace(/\n/g, '\r\n')
  expect(writeGuard(crlf, data, crlf.body, good)).toBe(true)
  expect(serializeNote(crlf, data, crlf.body)).toBe(good)
  expect(writeGuard(crlf, data, crlf.body, good.replace('ten_goi: "Bé An"\r\n', 'ten_goi: "Bé An"\n'))).toBe(false) // one lone LF
  const bom = parseNote('﻿' + RAW)
  expect(writeGuard(bom, data, bom.body, GOOD)).toBe(false)
  expect(writeGuard(bom, data, bom.body, '﻿' + GOOD)).toBe(true)
})

test('the pastor changed the body: the new body is what is checked', () => {
  expect(serializeNote(old, old.data, 'Mới.\n')).toBe(RAW.replace('Thân bài.\n', 'Mới.\n'))
})

test('a key written ~: or null: holding a link is changed in place by a rename (T-93 must-fix 1)', () => {
  for (const k of ['~', 'null', 'Null']) {
    const n = parseNote(`---\n${k}: "[[Lê Thị Mai]]" # c\nb: 1\n---\n`)
    expect(serializeNote(n, { ...n.data, '': '[[Lê Thị Mai Anh]]' }, n.body)).toBe(`---\n${k}: "[[Lê Thị Mai Anh]]" # c\nb: 1\n---\n`)
  }
})

test('delete one phone line and change the label of a later one: the kept phone keeps its own text and comment (T-93 must-fix 2)', () => {
  const raw = '---\ndien_thoai:\n  - nhan: Di động # số cũ\n    so: 0901234567\n  - nhan: Nhà\n    so: 0281234567 # bàn\n    ghi: mẹ\n---\n'
  const n = parseNote(raw)
  const v = boxValue(n.data.dien_thoai, 'phones', boxText(n.data.dien_thoai, 'phones').split('\n')[1].replace('Nhà', 'Nhà riêng'))
  expect(serializeNote(n, { ...n.data, dien_thoai: v }, n.body)).toBe('---\ndien_thoai:\n  - nhan: Nhà riêng\n    so: 0281234567 # bàn\n    ghi: mẹ\n---\n')
})

test('a deleted line and a typed line that share no label, number or date: the new line gets no hidden keys (T-93 C1)', () => {
  const raw = '---\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - so: "0902 222 222"\n    ghi: số của bố\n---\n'
  const n = parseNote(raw)
  const v = boxValue(n.data.dien_thoai, 'phones', boxText(n.data.dien_thoai, 'phones').split('\n')[1] + '\nCô Tư: 0933 333 333')
  expect(v).toEqual([{ so: '0902 222 222', ghi: 'số của bố' }, { nhan: 'Cô Tư', so: '0933 333 333' }])
  expect(serializeNote(n, { ...n.data, dien_thoai: v }, n.body)).not.toContain('số của mẹ')
})

// ---- No false refusal on the proof files (T-83, T-89, T-91, T-93) ----
// Every note-shaped string in those proof tests, as a file. A false refusal: the guard refuses a text in which every
// untouched key is as written. The oracle: when the YAML library prints the file back as written (blank lines and line
// endings aside), an added key or a rename must pass; when it does not, refusing is the guard's job (T-91 optional 4).
const L = '"[[Lê Thị Mai]]"'
const PROOFS = ['evidence/T-83/t83.test.ts', 'evidence/T-89/t89.test.ts', 'evidence/T-91/t91.test.ts', 'evidence/T-93/t93.test.ts']
function fixtures(): string[] {
  const out = new Set<string>()
  for (const f of PROOFS) {
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\$]|\\.|\$\{L\})*`/g)) {
      let s: string
      try { s = new Function('L', 'return ' + m[0])(L) } catch { continue }
      if (!/:/.test(s) || !s.includes('\n')) continue
      for (const eol of ['\n', '\r\n']) out.add((s.startsWith('---') ? s : `---\n${s}${s.endsWith('\n') ? '' : '\n'}---\nThân bài.\n`).replace(/\r?\n/g, eol))
    }
  }
  return [...out]
}
const asWritten = (yaml: string) => {
  const flat = (t: string) => t.replace(/\r/g, '').split('\n').filter(l => l.trim()).join('\n')
  return flat(parseDocument(yaml).toString({ lineWidth: 0, flowCollectionPadding: false })) === flat(yaml)
}
const yamlOf = (raw: string) => /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? ''
const swap = (v: unknown): unknown => typeof v === 'string' ? v.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]')
  : Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v

test('the guard over every proof file: its own text always passes; an added key and a rename pass whenever the library keeps the text', () => {
  const all = fixtures()
  let checked = 0, refusedRightly = 0
  const wrong: string[] = []
  for (const raw of all) {
    const n = parseNote(raw)
    if (n.error) continue
    checked++
    if (!writeGuard(n, n.data, n.body, raw)) wrong.push('own text: ' + JSON.stringify(raw))
    const keeps = asWritten(yamlOf(raw))
    for (const next of [{ ...n.data, t94_moi: 'x' }, swap(n.data) as Record<string, unknown>]) {
      let ok = true
      try { serializeNote(n, next, n.body) } catch { ok = false }
      if (!ok && keeps) wrong.push('edit: ' + JSON.stringify(raw))
      if (!ok && !keeps) refusedRightly++
    }
  }
  console.log(`proof files: ${all.length} strings, ${checked} notes checked, ${refusedRightly} edits refused where the library re-lays out an untouched key`)
  expect(checked).toBeGreaterThan(50)
  expect(wrong).toEqual([])
})
