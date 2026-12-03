// T-91 exploration: change only Zalo; print which other lines changed. Not a proof file; t91.test.ts holds the proofs.
import { parseNote, serializeNote } from '../../src/core/note'
const nfd = (s: string) => s.normalize('NFD')
const FX: Record<string, string> = {
  inf_forms: 'a: .inf\nb: -.inf\nc: .nan\nd: .Inf\ne: .INF\nf: .NaN\ng: .NAN\nh: +.inf\ni: -.Inf\n',
  numbers: 'a: 0901234567\nb: "0901234567"\nc: \'0901\'\nd: 007\ne: 1.0\nf: 1.50\ng: +84\nh: 0x1F\ni: 0o17\nj: 1e3\nk: 1_000\nl: -0\nm: 0.\nn: .5\no: 12345678901234567890\np: 1E3\nq: 0X1f\nr: +1.5e+3\ns: 00\nt: -007\n',
  bools_nulls: 'a: True\nb: TRUE\nc: yes\nd: ~\ne: Null\nf: NULL\ng:\nh: null\ni: False\nj: no\nk: on\n',
  anchors_untouched: 'goc: &x\n  nhan: Nhà # c\n  so: 0901234567\nban: *x\nlist: &l [a, b]\nl2: *l\ns: &s chữ\ns2: *s\n',
  merge: 'goc: &x\n  nhan: Nhà\n  so: 0901234567\nban:\n  <<: *x\n  them: 1\nba:\n  <<: [*x, *x]\n',
  comments: '# đầu\n\n# hai\na: 1 # sau a\n\n\n# trước b\nb:   2     # nhiều cách\nc: [a, b] # ngang\nd:\n  # trong d\n  - x # x\n  # giữa\n  - y\n  # cuối d\n#không cách\ne: 1 #sát\n# cuối tệp\n',
  spacing: 'a:    1\nb:  "x"   \nc: [ a , b ]\nd: [a,b]\ne: { x: 1 , y: 2 }\nf: {x: 1,y: 2}\ng: [ ]\nh: { }\ni:\t1\n',
  indent: 'a:\n- x\n- y\nb:\n    - x\n    - y\nc:\n    k: 1\n    l:\n        - z\nd:\n  -   nhan: A\n      so: 1\n',
  multiline: 'a: |\n  dòng 1\n  dòng 2\nb: >\n  gấp một\n  gấp hai\n\n  đoạn hai\nc: |-\n  x\nd: |+\n  y\n\ne: >-\n  dài dài\n  nữa\nf: chữ trơn\n  nối dòng\ng: "kép\n  nối dòng"\nh: \'đơn\n  nối\'\ni: |2\n    thụt\n',
  quotes: 'a: "\u00e9"\nb: "a\tb"\nc: \'it\'\'s\'\nd: "a\nb"\ne: "\x41"\nf: "é \\"q\\""\ng: \'a "b"\'\nh: "/"\ni: "a\/b"\nj: "\e"\nk: "tab\there"\nl: "\N \_ \L"\n"m": 1\n\'n\': 2\n? o\n: 3\n',
  tags: 'a: !!str 123\nb: !!int "7"\nc: !x y\nd: !!float 1\ne: !!binary aGk=\nf: !!set {a, b}\n',
  nfd: `ho_ten: ${nfd('Nguyễn Thị Ánh')}\n${nfd('địa_chỉ')}: ${nfd('Đà Nẵng')} # ${nfd('ghi chú')}\nl: [${nfd('Huế')}, "${nfd('Sài Gòn')}"]\n`,
  flow_multi: 'a: [a,\n  b,\n  c]\nb: {x: 1,\n  y: 2}\nc: [\n  a, # c\n  b\n]\n',
  docend: 'a: 1\n...\n',
  empty_and_colon: 'a: "x: y"\nb: x:y\nc: \'#no\'\nd: a #c\ne: "# x"\nf: http://x.y/z#q\n"k: 1": v\n',
  long: 'a: ' + 'dài '.repeat(60) + '\nb: "' + 'kép '.repeat(60) + '"\n',
  dates: 'a: 2010-05-20\nb: 2010-05-20T10:00:00Z\nc: 2010\nd: 05-20\ne: "2010-05-20"\n',
  trailing_ws: 'a: 1  \nb: x\t\nc:  \nd: [a]  \n',
  blank_end: 'a: 1\n\n\n',
  seq_of_seq: 'a:\n  - - x\n    - y\n  - [1, 2]\n  - - k: v\n',
  key_null: '? \n: 1\n~: 2\n',
}
const show = (s: string) => s.replace(/\r/g, '<CR>').replace(/\t/g, '<TAB>')
for (const eol of ['\n', '\r\n']) for (const [name, y] of Object.entries(FX)) for (const mode of ['add', 'change']) {
  test(`${eol === '\n' ? 'LF' : 'CRLF'} ${name} ${mode}`, () => {
    const yaml = mode === 'change' ? y + 'zalo: "0909"\n' : y
    const raw = `---\n${yaml}---\nThân.\n`.replace(/\n/g, eol)
    const n = parseNote(raw)
    if (n.error) { console.log(`## ${name}: READ-ONLY (broken at read)`); return }
    let out: string
    try { out = serializeNote(n, { ...n.data, zalo: '0911' }, n.body) } catch (e: any) { console.log(`## ${name} ${mode}: THROWS ${e.message}`); return }
    const want = mode === 'change' ? raw.replace('"0909"', '"0911"') : raw.replace(new RegExp(`---${eol}Thân`), `zalo: "0911"${eol}---${eol}Thân`)
    if (out === want) { console.log(`## ${name} ${mode} ${eol === '\n' ? 'LF' : 'CRLF'}: OK byte-exact`); return }
    const a = want.split(eol), b = out.split(eol)
    console.log(`## ${name} ${mode} ${eol === '\n' ? 'LF' : 'CRLF'}: DIFF\n--- want ---\n${show(want)}--- got ---\n${show(out)}`)
  })
}
