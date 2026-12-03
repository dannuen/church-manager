// T-97 Reviewer: probe of serializeNote at bfed50a on new file styles. Text only (core), fake data.
// Run: npx vitest run --config evidence/T-97/vitest.config.ts evidence/T-97/probe.test.ts
// Output: evidence/T-97/probe-out.txt. Each save is judged by a line diff that does not use the app's guard.
import { writeFileSync } from 'node:fs'
import { parseNote, serializeNote } from '../../src/core/note'

const LINK = '"[[Lê Thị Mai]]"'
const S: [string, string][] = [
  ['N0 plain app-like file', `ho_ten: Nguyễn Văn An\nten_goi: An\nnguoi_cham_soc: ${LINK}\ndien_thoai:\n  - nhan: Nhà\n    so: "0901234567"\n`],
  ['N1 tab after the colon, a line ending in a tab', `ho_ten:\tNguyễn Văn An\nten_goi:\tAn\ndia_chi:\t12 Lê Lợi\t\nnguoi_cham_soc: ${LINK}\n`],
  ['N2 keys with quotes, colons, # and a ? key', `"ho ten: day du": A\nho_ten: A\nten_goi: An\n'khoa: 2': x\n"a # b": y\n? khoa phuc tap\n: gia tri\nnguoi_cham_soc: ${LINK}\n`],
  ['N3 block texts | >- |+ with blank lines, a link inside one', `ho_ten: A\nten_goi: An\nghi_chu: |\n  Dòng 1\n\n  Dòng 3 có [[Lê Thị Mai]]\n\nkhac: >-\n  gấp\n  dòng\n\n\nthem: |+\n  giữ\n\n\ncuoi: x\n`],
  ['N4 a |+ block text as the last key, blank lines after', `ho_ten: A\nten_goi: An\nnguoi: ${LINK}\nghi_chu: |+\n  a\n\n\n`],
  ['N5 flow lists, one over several lines', `ho_ten: A\nten_goi: An\ntags: [a,\n  b,\n  c]\ncon: [${LINK}, "[[Trần B]]"]\n`],
  ['N6 nested maps, comments inside, lined-up values', `ho_ten: A\nten_goi: An\ngia_dinh:\n  vo:\n    ten: ${LINK} # vợ\n    # sinh 1982\n    nam:   1982\n  con:\n    - ten: B\n      tuoi:   5\n    - ten: C\n`],
  ['N7 anchor on a map, used again', `ho_ten: A\nten_goi: An\ngoc: &g\n  a: 1\n  l: ${LINK}\nban: *g\n`],
  ['N7b anchor on ten_goi, used again', `ho_ten: A\nten_goi: &t An\nbiet_danh: *t\nnguoi: ${LINK}\n`],
  ['N8 a 6,000-letter line and a long quoted line', `ho_ten: A\nten_goi: An\ndai: ${'chữ rất dài '.repeat(500)}\ndai2: "${'é: # '.repeat(400)}"\nnguoi: ${LINK}\n`],
  ['N9 NFD letters in keys, values and the link', `ho_ten: Nguyễn Văn An\nten_goi: An\nđịa_chỉ: 12 Lê Lợi\nnguoi: ${LINK}\n`.normalize('NFD')],
  ['N10 empty top part (--- then ---)', ``],
  ['N11 top part with only a comment', `# chỉ có ghi chú\n`],
  ['N12 top part with only blank lines', `\n\n`],
  ['N13 a ... line before the closing ---', `ho_ten: A\nten_goi: An\nnguoi: ${LINK}\n...\n`],
  ['N14 comment and blank lines after the last key', `ho_ten: A\nten_goi: An\nnguoi: ${LINK}\n\n# hết\n\n`],
  ['N15 quoted texts over two lines', `ho_ten: A\nten_goi: An\ndia: "dòng một\n  dòng hai"\nmo_ta: 'đơn\n  hai'\nnguoi: ${LINK}\n`],
  ['N16 value on the line after its key', `ho_ten:\n  Nguyễn Văn An\nten_goi:\n  An\nnguoi:\n  ${LINK}\n`],
  ['N17 typed values: !!str, date, time, hex, yes, null, 1e3', `ho_ten: !!str 123\nten_goi: An\nngay: 2020-01-01\ngio: 2020-01-01T10:00:00Z\nso: 0x1F\nbat: yes\nkhong: null\ne: 1e3\nnguoi: ${LINK}\n`],
  ['N18 list with comments before, between and after items', `ho_ten: A\nten_goi: An\ncon:\n  # đầu\n  - ${LINK}   # con cả\n\n  - "[[Trần B]]"\n  # cuối\nx: 1\n`],
  ['N19 quoted ten_goi with a comment', `ho_ten: A\nten_goi: "An"   # tên thường gọi\nnguoi: ${LINK}\n`],
  ['N20 every key indented two spaces', `  ho_ten: A\n  ten_goi: An\n  nguoi: ${LINK}\n`],
  ['N21 odd letters: U+2028, NEL, emoji, a Windows path', `ho_ten: A\nten_goi: An\nghi: "a\u2028b"\nnel: a\u0085b\nvui: 🙂\nduong: C:\\Users\\x\nnguoi: ${LINK}\n`],
  ['N22 a lone CR inside the top part', `ho_ten: A\rten_goi: An\nnguoi: ${LINK}\n`],
  ['N23 a key twice', `ho_ten: A\nten_goi: An\nten_goi: Ba\n`],
  ['N24 comment after a list key, list not indented', `ho_ten: A\nten_goi: An\ncon: # các con\n- ${LINK}\n- "[[Trần B]]"\n`],
  ['N25 JSON top part on one line', `{"ho_ten": "A", "ten_goi": "An", "nguoi": ${LINK}, "x": [1,2]}\n`],
  ['N25b JSON top part over several lines', `{\n  "ho_ten": "A",\n  "ten_goi": "An",\n  "nguoi": ${LINK}\n}\n`],
  ['N26 lines with only spaces between keys', `ho_ten: A\n  \nten_goi: An\n\t\nnguoi: ${LINK}\n`],
  ['N27 ten_goi is the last key', `ho_ten: A\nnguoi: ${LINK}\nten_goi: An\n`],
  ['N28 ten_goi is the first key, under a comment', `# hồ sơ\nten_goi: An\nho_ten: A\nnguoi: ${LINK}\n`],
  ['N29 ten_goi is the only key', `ten_goi: An\n`],
  ['N30 link inside a list of maps, other items lined up', `ho_ten: A\nten_goi: An\nmoc:\n  - ngay: 2020-01-01\n    voi:    ${LINK}\n    ghi:  "x"   # c\n  - ngay:   2021-01-01\n    voi: "[[Trần B]]"\n`],
  ['N31 link in a plain (not quoted) text', `ho_ten: A\nten_goi: An\nghi: gặp [[Lê Thị Mai]] hôm qua\n`],
  ['N32 tab-indented value lines (broken YAML?)', `ho_ten: A\nten_goi: An\ncon:\n\t- a\n`],
]

type W = [string, (yaml: string, body: string) => string]
const WR: W[] = [
  ['LF', (y, b) => `---\n${y}---\n${b}`],
  ['CRLF', (y, b) => `---\n${y}---\n${b}`.replace(/\n/g, '\r\n')],
  ['BOM', (y, b) => `\uFEFF---\n${y}---\n${b}`],
  ['--- lines end in spaces', (y, b) => `---  \n${y}--- \t\n${b}`],
  ['no body, file ends at ---', (y) => `---\n${y}---`],
  ['no body, newline after ---', (y) => `---\n${y}---\n`],
  ['mixed: every 2nd line CRLF', (y, b) => `---\n${y}---\n${b}`.split('\n').map((l, i, a) => i === a.length - 1 ? l : l + (i % 2 ? '\r\n' : '\n')).join('')],
]
const BODY = '\n# Ghi chú\n\nThân bài có [[Lê Thị Mai]].\n'

const fix = (v: any): any => typeof v === 'string' ? v.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]')
  : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v
type E = [string, (d: Record<string, any>, b: string) => [Record<string, any>, string]]
const ED: E[] = [
  ['body', (d, b) => [d, b + 'Thêm.\n']],
  ['set', (d, b) => [{ ...d, ten_goi: 'Anh Hai' }, b]],
  ['add', (d, b) => [{ ...d, nghe_nghiep: 'Thợ mộc' }, b]],
  ['drop', (d, b) => { const { ten_goi, ...r } = d; return [r, b] }],
  ['rename', (d, b) => [fix(d), fix(b)]],
]

const lines = (s: string) => s.split(/(?<=\n)/)
// Lines of a that are not in the longest common run with b, and the other way round (order and doubles count).
function diff(a: string[], b: string[]) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  const gone: string[] = [], came: string[] = []
  let i = 0, j = 0
  while (i < n && j < m) { if (a[i] === b[j]) { i++; j++ } else if (t[i + 1][j] >= t[i][j + 1]) gone.push(a[i++]); else came.push(b[j++]) }
  gone.push(...a.slice(i)); came.push(...b.slice(j))
  return { gone, came }
}
const short = (l: string[]) => JSON.stringify(l.map(x => x.length > 90 ? x.slice(0, 60) + `…(${x.length})` : x))

const rows: string[] = []
const count = { saves: 0, exact: 0, refused: 0, diff: 0, same: 0, readOnly: 0 }
for (const [name, yaml] of S) for (const [wn, wrap] of WR) {
  const raw = wrap(yaml, BODY)
  const n = parseNote(raw)
  if (n.error) { count.readOnly++; rows.push(`READ-ONLY  ${name} | ${wn}`); continue }
  for (const [en, f] of ED) {
    const [d, b] = f(n.data as any, n.body)
    if (en !== 'body' && JSON.stringify(d) === JSON.stringify(n.data) && b === n.body) continue // this edit changes nothing here
    count.saves++
    let out: string
    try { out = serializeNote(n, d, b) } catch (e: any) { count.refused++; rows.push(`REFUSED    ${name} | ${wn} | ${en} (${e.message})`); continue }
    const { gone, came } = diff(lines(raw), lines(out))
    const has = (l: string[], w: string) => l.length === 1 && l[0].normalize('NFC').includes(w)
    const ideal = en === 'body' ? out.startsWith(raw) && out.endsWith('Thêm.\n') && out.length - raw.length <= 'Thêm.\n'.length + 2
      : en === 'set' ? has(gone, 'ten_goi') && has(came, 'Anh Hai')
      : en === 'add' ? gone.length === 0 && has(came, 'nghe_nghiep')
      : en === 'drop' ? has(gone, 'ten_goi') && came.length === 0
      : out === raw.replaceAll('[[Lê Thị Mai]]'.normalize(raw.includes('Lê Thị Mai') ? 'NFC' : 'NFD'), '[[Lê Thị Mai Anh]]')
    if (ideal) { count.exact++; continue }
    count.diff++
    rows.push(`DIFF       ${name} | ${wn} | ${en}\n             gone=${short(gone)}\n             came=${short(came)}`)
  }
}

test('probe report', () => {
  const text = [`saves ${count.saves} | exactly the wanted lines ${count.exact} | refused ${count.refused} | other lines changed ${count.diff} | read-only files ${count.readOnly}`, '', ...rows].join('\n') + '\n'
  writeFileSync('evidence/T-97/probe-out.txt', text)
  expect(true).toBe(true)
})
