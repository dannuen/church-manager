// T-91 Reviewer probes for 19b0c35 (T-90). Text only, except M* which use a temp vault with fake data (CONSTITUTION 13).
// Run: npx vitest run --config evidence/T-91/vitest.config.ts evidence/T-91/t91.test.ts --silent=false --reporter=verbose
// Each test states what a SAFE app does: open, change one thing, save; every other byte of the file is unchanged.
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, renameNote, writeMany } from '../../src/main/writer'
import { serializeNote as beforeT88 } from '../T-89/note-before-T88'
import { serializeNote as beforeT85 } from '../T-86/note-before-T85'
import { defaultListFiles, statusData, listData, readStatusLists, readList, LISTS } from '../../src/core/lists'

const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
const show = (s: string) => s.replace(/\r/g, '<CR>').replace(/\t/g, '<TAB>').replace(/ $/gm, '<SP>')
const nfd = (s: string) => s.normalize('NFD')
const EOLS = [['LF', '\n'], ['CRLF', '\r\n']] as const
const file = (yaml: string, eol: string) => `---\n${yaml}---\nThân bài.\n`.replace(/\n/g, eol)
// What PersonForm.save does for one box (same helper as T-89): an untouched box is skipped.
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string, other?: Record<string, unknown>): string {
  const n = parseNote(raw)
  if (n.error) throw new Error('fixture is broken: ' + n.error)
  const box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data, ...other }
  if (typed !== clean(box)) out[k] = boxValue(n.data[k], kind, typed)
  return serializeNote(n, out, n.body)
}
const report = (name: string, raw: string, out: string, want: string) => { if (out !== want) console.log(`[${name}]\n--- file before ---\n${show(raw)}--- file after ---\n${show(out)}--- a safe app writes ---\n${show(want)}`) }

// ---------- A. change only Zalo on files written by hand: every other byte stays ----------
const A: Record<string, string> = {
  'A1 .inf -.inf .nan as YAML writes them': 'a: .inf\nb: -.inf\nc: .nan\ndien_thoai: 0901234567\n',
  'A2 .Inf .INF .NaN .NAN +.inf (other spellings YAML allows)': 'd: .Inf\ne: .INF\nf: .NaN\ng: .NAN\nh: +.inf\ni: -.Inf\n',
  'A3 numbers: leading zeros, quoted and not, hex, octal, exponent': 'a: 0901234567\nb: "0901234567"\nc: \'0901\'\nd: 007\ne: 1.0\nf: 1.50\ng: +84\nh: 0x1F\ni: 0o17\nj: 1e3\nk: 1_000\nl: -0\nm: 0.\nn: .5\no: 12345678901234567890\np: 1E3\nq: 0X1f\nr: +1.5e+3\ns: 00\nt: -007\n',
  'A4 true/false/null spellings': 'a: True\nb: TRUE\nc: yes\nd: ~\ne: Null\nf: NULL\ng:\nh: null\ni: False\nj: no\n',
  'A5 anchors and aliases the edit does not touch': 'goc: &x\n  nhan: Nhà # c\n  so: 0901234567\nban: *x\nlist: &l [a, b]\nl2: *l\ns: &s chữ\ns2: *s\n',
  'A6 merge keys': 'goc: &x\n  nhan: Nhà\n  so: 0901234567\nban:\n  <<: *x\n  them: 01\nba:\n  <<: [*x, *x]\n',
  'A7 comments everywhere (aligned to the standard indent)': '# đầu\n# hai\na: 1 # sau a\n# trước b\nb: 2 # b\nc: [a, b] # ngang\nd:\n  # trong d\n  - x # x\n  # giữa\n  - y\ne: 1 #sát\n# cuối tệp\n',
  'A8 blank lines between keys': 'a: 1\n\nb: 2\n\n\nc: 3\n',
  'A9 extra spaces after a colon and before a comment': 'a:    1\nb: 2     # nhiều cách\n',
  'A10 flow lists and maps written with other spacing': 'c: [ a , b ]\nd: [a,b]\ne: { x: 1 , y: 2 }\ng: [ ]\n',
  'A11 a list that is not indented (as PyYAML and some plugins write it), and a 4-space indent': 'a:\n- x\n- y\nb:\n    - x\n    - y\n',
  'A12 block text | and |- and |+': 'a: |\n  dòng 1\n  dòng 2\nc: |-\n  x\nd: |+\n  y\n\ne: 1\n',
  'A13 folded text > on two lines, and plain or quoted text that goes on to the next line': 'b: >\n  gấp một\n  gấp hai\nf: chữ trơn\n  nối dòng\ng: "kép\n  nối dòng"\n',
  'A14 quoted text with escapes': 'a: "\\u00e9"\nb: "a\\tb"\nc: \'it\'\'s\'\nd: "a\\nb"\nf: "é \\"q\\""\ng: \'a "b"\'\n"m": 1\n\'n\': 2\n',
  'A15 tags (!!str 123, !!int "7")': 'a: !!str 123\nb: !!int "7"\nc: !x y\n',
  'A16 Vietnamese NFD in keys, values and comments': `ho_ten: ${nfd('Nguyễn Thị Ánh')}\n${nfd('địa_chỉ')}: ${nfd('Đà Nẵng')} # ${nfd('ghi chú')}\nl: [${nfd('Huế')}, "${nfd('Sài Gòn')}"]\n`,
  'A17 text with colons and #': 'a: "x: y"\nb: x:y\nc: \'#no\'\nd: a #c\ne: "# x"\nf: http://x.y/z#q\n"k: 1": v\n',
  'A18 dates and times': 'a: 2010-05-20\nb: 2010-05-20T10:00:00Z\nc: 2010\nd: 05-20\ne: "2010-05-20"\n',
  'A19 spaces at the end of a line': 'a: 1  \nb: x\n',
  'A20 a flow list on several lines': 'a: [a,\n  b,\n  c]\n',
  'A21 a comment at column 0 after a nested list': 'd:\n  - x\n#không thụt\ne: 1\n',
  'A22 a number key and a key with no value': '2020: năm\ntrong:\n',
}
for (const [en, eol] of EOLS) describe(`A. change only Zalo, ${en} file`, () => {
  for (const [name, y] of Object.entries(A)) for (const mode of ['Zalo is there', 'Zalo is new'] as const) test(`${name} (${mode})`, () => {
    const raw = file(mode === 'Zalo is there' ? y + 'zalo: "0909"\n' : y, eol)
    const n = parseNote(raw)
    expect(n.error, 'the fixture reads').toBeUndefined()
    const out = serializeNote(n, { ...n.data, zalo: '0911' }, n.body)
    const want = mode === 'Zalo is there' ? raw.replace('"0909"', '"0911"') : raw.replace(`---${eol}Thân`, `zalo: "0911"${eol}---${eol}Thân`)
    report(`${en} ${name} (${mode})`, raw, out, want)
    expect(out).toBe(want)
  })
})

// ---------- B. the boxes on items written by hand ----------
type Case = { name: string; k: string; kind: BoxKind; yaml: string; edit: (box: string) => string; want: (yaml: string) => string }
const rep = (a: string, b: string) => (y: string) => { if (!y.includes(a)) throw new Error('bad fixture: ' + a); return y.replace(a, b) }
const HEAD = '# đầu tệp\nma: 007 # giữ\ndiem: .inf\nmau: &m [a, b]\nban: *m\n'
const TAIL = 'zalo: "0909"\n'
const B: Case[] = [
  { name: 'B1 no label, two extra keys, number is a number with a leading 0: change the number', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - so: 0901234567 # mẹ\n    ghi: số của mẹ\n    uu_tien: 01\n', edit: b => b.replace('901234567', '0901234568'), want: rep('so: 0901234567 # mẹ', 'so: "0901234568"') },
  { name: 'B2 two phones with no label, extra keys: change the number of the second', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901"\n    ghi: mẹ\n  - so: "0902"\n    ghi: ba\n', edit: b => b.replace('0902', '0903'), want: rep('"0902"', '"0903"') },
  { name: 'B3 two phones with no label: change both numbers', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901"\n    ghi: mẹ\n  - so: "0902"\n    ghi: ba\n', edit: () => '0911\n0912', want: y => y.replace('"0901"', '"0911"').replace('"0902"', '"0912"') },
  { name: 'B4 no label, in a flow list: change the number', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: [{so: "0901", ghi: mẹ}, {nhan: B, so: "2"}]\n', edit: b => b.replace('0901', '0911'), want: rep('"0901"', '"0911"') },
  { name: 'B5 no label, NFD extra key: give it a label', k: 'dien_thoai', kind: 'phones', yaml: `dien_thoai:\n  - so: "0901"\n    ghi: ${nfd('số của mẹ')}\n`, edit: b => 'Mẹ: ' + b, want: y => y.replace(/(ghi: .*\n)/, '$1    nhan: Mẹ\n') },
  { name: 'B6 a label with a colon and a label that is its first part: change the number of the colon one', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Nhà\n    so: "1"\n    ghi: a\n  - nhan: "Nhà: cũ"\n    so: "2"\n    ghi: b\n', edit: b => b.replace('cũ: 2', 'cũ: 3'), want: rep('so: "2"', 'so: "3"') },
  { name: 'B7 a label with two colons: change the label only', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: "A: B: C"\n    so: "0901"\n    ghi: a\n', edit: b => b.replace('A: B: C', 'A: B: D'), want: rep('"A: B: C"', '"A: B: D"') },
  { name: 'B8 a label that looks like a time (8:30): change the number', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: "Sau 8:30"\n    so: "0901"\n    ghi: a\n', edit: b => b.replace('0901', '0902'), want: rep('"0901"', '"0902"') },
  { name: 'B9 a date with no name, extra key, in the middle: change its date', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Cưới\n    ngay: 2010-05-20\n  - ngay: 2011-01-02 # không tên\n    lap_lai: true\n  - ten: Khác\n    ngay: 2012\n', edit: b => b.replace('2011-01-02', '2011-01-03'), want: rep('2011-01-02', '2011-01-03') },
  { name: 'B10 a date with no name: give it a name', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2011-01-02\n    lap_lai: true\n', edit: b => 'Báp-têm: ' + b, want: y => y.replace('    lap_lai: true\n', '    lap_lai: true\n    ten: Báp-têm\n') },
  { name: 'B11 a date with a name: the pastor removes the name and changes the date', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Cưới\n    ngay: 2010-05-20\n    lap_lai: true\n', edit: () => '2010-05-21', want: () => 'ngay_rieng:\n  - ngay: 2010-05-21\n    lap_lai: true\n' },
  { name: 'B12 a year date written as a number, no name: change it', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010\n    lap_lai: true\n', edit: () => '2011', want: rep('2010', '"2011"') },
  { name: 'B13 phones under an alias (dien_thoai: *p): change a label; the leading 0 stays', k: 'dien_thoai', kind: 'phones', yaml: 'so_mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\ndien_thoai: *p\n', edit: b => b.replace('Nhà', 'Quê'), want: () => 'so_mau:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n    ghi: mẹ\n' },
  { name: 'B14 a phone item that is an alias (- *p): change its label; the leading 0 stays', k: 'dien_thoai', kind: 'phones', yaml: 'goc: &p\n  nhan: Nhà\n  so: 0901234567\n  ghi: mẹ\ndien_thoai:\n  - *p\n  - nhan: B\n    so: 0281234567\n', edit: b => b.replace('Nhà', 'Quê'), want: () => 'goc:\n  nhan: Nhà\n  so: 0901234567\n  ghi: mẹ\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n    ghi: mẹ\n  - nhan: B\n    so: 0281234567\n' },
  { name: 'B15 a phone item with a merge key: change the label of another item', k: 'dien_thoai', kind: 'phones', yaml: 'goc: &p\n  ghi: chung\ndien_thoai:\n  - <<: *p\n    nhan: Nhà\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\n', edit: b => b.replace('B:', 'Bê:'), want: rep('nhan: B', 'nhan: Bê') },
  { name: 'B16 a phone item with a merge key: change its own number', k: 'dien_thoai', kind: 'phones', yaml: 'goc: &p\n  ghi: chung\ndien_thoai:\n  - <<: *p\n    nhan: Nhà\n    so: "0901"\n', edit: b => b.replace('0901', '0902'), want: rep('"0901"', '"0902"') },
  { name: 'B17 unlabelled phone with an extra key and a comment line above: change the number', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  # số chính\n  - so: "0901 111 111" # gọi buổi tối\n    ghi: mẹ\n', edit: b => b.replace('111 111', '111 112'), want: rep('111 111', '111 112') },
]
for (const [en, eol] of EOLS) describe(`B. boxes on hand-written items, ${en} file`, () => {
  for (const c of B) test(c.name, () => {
    const raw = file(HEAD + c.yaml + TAIL, eol), want = file(HEAD + c.want(c.yaml) + TAIL, eol)
    let out: string
    try { out = formSave(raw, c.k, c.kind, c.edit) } catch (e: any) { out = `REFUSED: ${e.message}\n` }
    report(`${en} ${c.name}`, raw, out, want)
    expect.soft(out, 'only the changed thing changed').toBe(want)
    if (!out.startsWith('REFUSED')) {
      expect.soft(parseNote(out).error, 'the saved file reads').toBeUndefined()
      expect.soft(formSave(out, c.k, c.kind, b => b), 'a second save with nothing typed is a no-op').toBe(out)
    }
  })
})

// ---------- G. the Coder's stated gap ----------
for (const [en, eol] of EOLS) test(`G1 ${en}: a line is added AND the number of a phone with no label changes in one save: its other key stays`, () => {
  const y = 'dien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - nhan: B\n    so: "2"\n'
  const raw = file(y + TAIL, eol)
  const out = formSave(raw, 'dien_thoai', 'phones', b => b.replace('111 111', '111 112') + '\nMới: 0903')
  const want = file(y.replace('111 111', '111 112') + '  - nhan: Mới\n    so: "0903"\n' + TAIL, eol)
  report(`${en} G1`, raw, out, want)
  expect(out).toBe(want)
})
for (const [en, eol] of EOLS) test(`G2 ${en}: a line is added AND the date of a date with no name changes in one save: its other key stays`, () => {
  const y = 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n'
  const raw = file(y + TAIL, eol)
  const out = formSave(raw, 'ngay_rieng', 'dates', () => '2010-05-21\nCưới: 2012-01-01')
  const want = file(y.replace('05-20', '05-21') + '  - ten: Cưới\n    ngay: 2012-01-01\n' + TAIL, eol)
  report(`${en} G2`, raw, out, want)
  expect(out).toBe(want)
})

// ---------- S. the three steps of the safety net ----------
test('S1 step (a): typed text into a value of every YAML style reads back and never refuses', () => {
  const olds = ['abc', '"abc"', "'abc'", '|\n  abc\n  def', '>\n  abc\n  def', '|-\n  abc', '>+\n  abc\n', '!!str abc', '0909', '.inf', 'true', '~', '', '[a]', '{a: 1}', '&z abc', '2010-05-20']
  const typed = ['0911', '007', 'a: b', '# x', '- x', '*x', '&x', '!x', '%YAML 1.2', '---', '...', '? x', '| x', '> x', "'", '"', '`', '@x', 'true', 'null', '~', '.inf', '.nan', '1e3', '0x1F', ' đầu cách', 'cuối cách ', 'a\tb', 'a\\nb', 'é'.normalize('NFD'), '\u00a0', '\u2028', '\ufeff', '{a}', '[a]', 'a, b', 'x #y', 'x: ', ':', '-', '?', '<<', '=', 'C:\\a\\b', '"a" b', "it's", '😀', '\u0085', 'a'.repeat(300), '2010-05-20', '+84 901', '0o17', '', 'dòng 1\ndòng 2', 'a\n---\nb', '\n', 'a\r\nb']
  const bad: string[] = []
  for (const eol of ['\n', '\r\n']) for (const o of olds) for (const t of typed) {
    const raw = file(`ma: 007 # giữ\nzalo: ${o}\ndien_thoai: 0901234567\n`, eol)
    const n = parseNote(raw)
    if (n.error) { bad.push(`fixture ${JSON.stringify(o)} is broken`); continue }
    try {
      const out = serializeNote(n, { ...n.data, zalo: t }, n.body)
      const back = parseNote(out)
      if (back.error || back.data.zalo !== t) bad.push(`${JSON.stringify(o)} -> ${JSON.stringify(t)}: reads back as ${JSON.stringify(back.data.zalo)}`)
      if (!out.includes(`ma: 007 # giữ${eol}`) || !out.includes(`dien_thoai: 0901234567${eol}`)) bad.push(`${JSON.stringify(o)} -> ${JSON.stringify(t)}: an untouched line changed:\n${show(out)}`)
    } catch (e: any) { bad.push(`${JSON.stringify(o)} -> ${JSON.stringify(t)} (${eol === '\n' ? 'LF' : 'CRLF'}): REFUSED ${e.message}`) }
  }
  if (bad.length) console.log(`S1: ${bad.length} of ${2 * olds.length * typed.length} saves went wrong:\n` + bad.join('\n'))
  expect(bad).toEqual([])
})
const S: { name: string; yaml: string; change: (d: any) => any; want: string }[] = [
  { name: 'S2 step (b): the anchored text is changed; the alias keeps the old text as a copy', yaml: 'ma: 007 # giữ\nzalo: &z "0909" # zalo\nzalo_cu: *z\ndien_thoai: 0901234567\n', change: d => ({ ...d, zalo: '0911' }), want: 'ma: 007 # giữ\nzalo: "0911" # zalo\nzalo_cu: "0909"\ndien_thoai: 0901234567\n' },
  { name: 'S3 step (b): a merge key whose anchor is edited; the merged item keeps the old values, and untouched text stays', yaml: 'ma: 007 # giữ\nmau: &p\n  nhan: Nhà\n  so: 0901234567\nban:\n  <<: *p\n  them: 01 # thêm\ndien_thoai: 0281234567\n', change: d => ({ ...d, mau: { ...d.mau, nhan: 'Quê' } }), want: 'ma: 007 # giữ\nmau:\n  nhan: Quê\n  so: 0901234567\nban:\n  <<:\n    nhan: Nhà\n    so: 0901234567\n  them: 01 # thêm\ndien_thoai: 0281234567\n' },
  { name: 'S4 step (b): an alias inside an aliased value (two levels); the first anchor is edited', yaml: 'ma: 007 # giữ\na: &a 0901234567\nb: &b\n  so: *a\n  ghi: x\nc: *b\nd: [*a, *b]\n', change: d => ({ ...d, a: '1' }), want: 'ma: 007 # giữ\na: "1"\nb:\n  so: 0901234567\n  ghi: x\nc:\n  so: 0901234567\n  ghi: x\nd: [0901234567, {so: 0901234567, ghi: x}]\n' },
  { name: 'S5 step (b): the anchored key is deleted; its alias keeps the value', yaml: 'ma: 007 # giữ\ncu: &p\n  so: 0901234567 # số\nmoi: *p\n', change: d => { const { cu, ...rest } = d; return rest }, want: 'ma: 007 # giữ\nmoi:\n  so: 0901234567 # số\n' },
  { name: 'S6 a key written as a number (2020) whose value changes: the save works and nothing else changes', yaml: 'ma: 007 # giữ\n2020: năm cũ\ndien_thoai: 0901234567\n', change: d => ({ ...d, 2020: 'năm mới' }), want: 'ma: 007 # giữ\n2020: năm mới\ndien_thoai: 0901234567\n' },
]
S.push(
  { name: 'S7 a key written as true (YAML reads it as yes/no, not text) whose value changes', yaml: 'ma: 007 # giữ\ntrue: cũ\ndien_thoai: 0901234567\n', change: d => ({ ...d, true: 'mới' }), want: 'ma: 007 # giữ\ntrue: mới\ndien_thoai: 0901234567\n' },
  { name: 'S8 a year key that holds a list of links; one link changes (what a rename does)', yaml: '2023: ["[[Lê Thị Mai]]", "[[Trần B]]"] # ban chấp sự\n2024:\n  - "[[Lê Thị Mai]]"\n', change: d => ({ 2023: ['[[Lê Thị Mai Anh]]', d[2023][1]], 2024: ['[[Lê Thị Mai Anh]]'] }), want: '2023: ["[[Lê Thị Mai Anh]]", "[[Trần B]]"] # ban chấp sự\n2024:\n  - "[[Lê Thị Mai Anh]]"\n' },
  { name: 'S9 a key written as 1.5 whose value changes', yaml: '1.5: cũ\nx: 1\n', change: d => ({ ...d, 1.5: 'mới' }), want: '1.5: mới\nx: 1\n' },
)
for (const [en, eol] of EOLS) for (const c of S) test(`${en} ${c.name}`, () => {
  const raw = file(c.yaml, eol)
  const n = parseNote(raw)
  expect(n.error).toBeUndefined()
  const next = c.change(structuredClone(n.data))
  let out: string
  try { out = serializeNote(n, next, n.body) } catch (e: any) { out = `REFUSED: ${e.message}\n` }
  const want = file(c.want, eol)
  report(`${en} ${c.name}`, raw, out, want)
  if (out !== want) for (const [who, fn] of [['before T-88 (395a4de)', beforeT88], ['before T-85', beforeT85]] as const) {
    let b: string
    try { b = fn(n, next, n.body) } catch (e: any) { b = `THROWS, so nothing is written: ${e.message}\n` }
    console.log(`[${en} ${c.name}] the code ${who} wrote:\n${show(b)}`)
  }
  expect(out).toBe(want)
})

// ---------- M. main, on a temp vault ----------
async function vault(files: Record<string, string>) {
  const top = await mkdtemp(join(tmpdir(), 'cm-t91-'))
  const dir = join(top, 'Vault')
  await mkdir(join(dir, 'Người'), { recursive: true })
  for (const [rel, text] of Object.entries(files)) await writeFile(join(dir, rel), text)
  const store = new VaultStore(dir); await store.load()
  return { top, dir, store, read: (rel: string) => readFile(join(dir, rel), 'utf8') }
}
// A person file with a link under a key that YAML reads as a number.
const HARD = '---\nho_ten: Lê Thị B # tên\n2020: "[[Lê Thị Mai]]"\ndien_thoai: 0901234567\n---\nThân bài.\n'
const logOf = (dir: string) => readFile(join(dir, '_log', `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '')
test('M1 step (c): a refused save writes nothing: the file keeps every byte and no log line is written', async () => {
  const v = await vault({ 'Người/Lê Thị B.md': HARD })
  try {
    const f = v.store.get('Người/Lê Thị B.md')!
    let err = 'no error'
    // A value YAML cannot give back as it was (a Date). No screen sends one; it is the only way I found to reach step (c).
    await writeNote(v.store, 'Người/Lê Thị B.md', { ...f.note!.data, zalo: new Date(0) }, f.note!.body, 'Sửa', new Date(), f.mtimeMs).catch(e => { err = e.message })
    console.log('M1 error: ' + err)
    expect.soft(err).toBe('note_has_error')
    expect.soft(await v.read('Người/Lê Thị B.md')).toBe(HARD)
    expect.soft(await logOf(v.dir)).toBe('')
  } finally { await rm(v.top, { recursive: true, force: true }) }
})
test('M2: a rename fixes a link that sits under a number key (2020: "[[Lê Thị Mai]]")', async () => {
  const v = await vault({ 'Người/Lê Thị B.md': HARD, 'Người/Lê Thị Mai.md': '---\nho_ten: Lê Thị Mai\n---\n' })
  try {
    let err: any = null
    await renameNote(v.store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md').catch(e => { err = e })
    const after = await v.read('Người/Lê Thị B.md')
    console.log(`M2 error: ${err?.message} ${JSON.stringify(err?.notes ?? '')}\nfile after:\n${after}log:\n${await logOf(v.dir)}`)
    expect.soft(err?.message ?? 'no error').toBe('no error')
    expect.soft(after).toBe(HARD.replace('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]'))
  } finally { await rm(v.top, { recursive: true, force: true }) }
})
test('M3: writeMany with one file that step (c) refuses writes no file at all ("every target is checked first")', async () => {
  const A1 = '---\nho_ten: A\nnhom: cũ\n---\n'
  const v = await vault({ 'Người/A.md': A1, 'Người/Lê Thị B.md': HARD })
  try {
    const a = v.store.get('Người/A.md')!, b = v.store.get('Người/Lê Thị B.md')!
    let err: any = null
    await writeMany(v.store, [
      { rel: 'Người/A.md', data: { ...a.note!.data, nhom: 'mới' }, body: a.note!.body, mtimeMs: a.mtimeMs },
      { rel: 'Người/Lê Thị B.md', data: { ...b.note!.data, nhom: new Date(0) }, body: b.note!.body, mtimeMs: b.mtimeMs }, // step (c) refuses this one
    ], 'Đổi cũ → mới').catch(e => { err = e })
    console.log(`M3 error: ${err?.message} notes: ${JSON.stringify(err?.notes ?? null)}\nA.md after:\n${await v.read('Người/A.md')}log:\n${await logOf(v.dir)}`)
    expect.soft(err?.message).toBe('note_has_error')
    expect.soft(await v.read('Người/A.md'), 'A.md is not written when the batch is refused').toBe(A1)
    expect.soft(await v.read('Người/Lê Thị B.md')).toBe(HARD)
  } finally { await rm(v.top, { recursive: true, force: true }) }
})

// ---------- L. the Lists page files, written by hand ----------
test('L2: the four list files with .inf, an anchor and alias, a merge key, comments, a flow list: add, hide, rename keep the hand-written lines', () => {
  const EXTRA = '# đầu tệp\nma: 007 # giữ\ndiem: .inf\nmau: &m [a, b] # ngang\nban: *m\nhop:\n  <<: {x: 01}\n'
  for (const f of defaultListFiles()) {
    const text = serializeNote(null, f.data, '')
    for (const [en, eol] of EOLS) {
      const raw = text.replace(/^---\n/, `---\n${EXTRA}`).replace(/\n/g, eol)
      const n = parseNote(raw)
      expect(n.error, f.rel).toBeUndefined()
      const rec = { rel: f.rel, name: '', data: n.data, body: n.body, mtimeMs: 0 } as any
      const changes: [string, Record<string, unknown>][] = []
      if (f.rel === LISTS.trang_thai.rel) {
        const s = readStatusLists(rec)
        changes.push(['add', statusData(rec, { groups: { ...s.groups, trong: [...s.groups.trong, 'Mới thêm'] }, hidden: s.hidden })])
        changes.push(['hide', statusData(rec, { groups: s.groups, hidden: [s.groups.ngoai[0]] })])
        changes.push(['rename', statusData(rec, { groups: { ...s.groups, ngoai: s.groups.ngoai.map((x, i) => (i ? x : x + ' mới')) }, hidden: s.hidden })])
      } else {
        const def = Object.values(LISTS).find(l => l.rel === f.rel)!
        const l = readList(rec, def.defaults)
        changes.push(['add', listData(rec, { items: [...l.items, 'Mới thêm'], hidden: l.hidden })])
        changes.push(['hide', listData(rec, { items: l.items, hidden: [l.items[0]] })])
        changes.push(['rename', listData(rec, { items: l.items.map((x, i) => (i ? x : x + ' mới')), hidden: l.hidden })])
      }
      for (const [what, next] of changes) {
        const out = serializeNote(n, next, n.body)
        const head = `---${eol}${EXTRA.replace(/\n/g, eol)}`
        const gone = raw.split(eol).filter(l => !out.split(eol).includes(l))
        console.log(`L2 ${f.rel} (${en}) ${what}: old lines not in the new file: ${JSON.stringify(gone)}`)
        if (!out.startsWith(head)) console.log(show(out))
        expect.soft(out.startsWith(head), `${f.rel} ${en} ${what}: the hand-written lines keep every byte`).toBe(true)
        expect.soft(out === raw, `${f.rel} ${what}: something changed`).toBe(false)
        expect.soft(JSON.stringify(parseNote(out).data), `${f.rel} ${what}: reads back`).toBe(JSON.stringify(next))
        expect.soft(gone.length, `${f.rel} ${en} ${what}: old lines gone`).toBeLessThanOrEqual(what === 'add' ? 0 : 1)
      }
    }
  }
})
