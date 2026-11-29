// T-95 Reviewer: how often does the write guard refuse an ORDINARY save on a realistic Obsidian file?
// Text only (core), fake data. Run:
//   npx vitest run --config evidence/T-95/vitest.config.ts evidence/T-95/realistic.test.ts --silent=false
// Output table: evidence/T-100/realistic-out.txt
import { writeFileSync } from 'node:fs'
import { parseNote, serializeNote } from '../../src/core/note'

const BODY = '\n# Ghi chú\n\nThân bài có [[Lê Thị Mai]].\n'
// Every style holds: ho_ten, ten_goi (a plain field the pastor changes), a link to [[Lê Thị Mai]], and usually dien_thoai.
const S: [group: string, name: string, yaml: string][] = [
  // ---- A. what Obsidian itself and this app write ----
  ['A Obsidian / app', 'A1 Obsidian Properties panel (2-space lists, "[[link]]", empty key, number, checkbox, date)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nngay_sinh: 1980-05-20\nnam_tin_chua: 2015\nda_bap_tem: true\nemail:\ntags:\n  - nguoi\n  - tin-huu\naliases:\n  - Anh An\nnguoi_cham_soc: "[[Lê Thị Mai]]"\ndien_thoai:\n  - nhan: Nhà\n    so: "0901234567"\n'],
  ['A Obsidian / app', 'A2 Obsidian Properties, multi-line text (|-), cssclasses, quoted text with a colon',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncssclasses:\n  - rong\nghi_chu: |-\n  Dòng một.\n  Dòng hai.\ndia_chi: "12 Lê Lợi: P.1, Q.1"\nnguoi_cham_soc: "[[Lê Thị Mai]]"\ntags: []\n'],
  ['A Obsidian / app', 'A3 Obsidian Properties, list of links and nested list of maps',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncon:\n  - "[[Lê Thị Mai]]"\n  - "[[Trần B]]"\ndien_thoai:\n  - nhan: Nhà\n    so: "0901234567"\n  - nhan: Di động\n    so: "0912 345 678"\n'],
  // ---- B. hand-typed in Obsidian source mode ----
  ['B hand-typed', 'B1 list NOT indented under its key (tags:\\n- a)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags:\n- nguoi\n- tin-huu\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B2 list of maps NOT indented under its key (dien_thoai:\\n- nhan:)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndien_thoai:\n- nhan: Nhà\n  so: 0901234567\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B3 flow list with spaces after commas (tags: [a, b])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags: [nguoi, tin-huu]\naliases: ["Anh An"]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B4 flow list with NO space after commas (tags: [a,b])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags: [nguoi,tin-huu]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B5 flow list padded (tags: [ a, b ])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags: [ nguoi, tin-huu ]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B6 one line ends with spaces (ten_goi untouched line: dia_chi: 12 Lê Lợi<sp><sp>)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: 12 Lê Lợi  \nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B7 empty field typed as "key: " (colon, one space, nothing)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nngay_sinh: \nemail: \nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B8 two spaces after the colon',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi:  12 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B9 values lined up in a column',
    'ho_ten:         Nguyễn Văn An\nten_goi:        An\ndia_chi:        12 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B10 comment after a value, one space (dia_chi: x # c)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: 12 Lê Lợi # nhà thuê\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B11 comment after a value, several spaces (dia_chi: x    # c)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: 12 Lê Lợi    # nhà thuê\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B12 comment lines (# ...) and #comment with no space',
    '# Hồ sơ\nho_ten: Nguyễn Văn An\nten_goi: An\n#liên lạc\ndia_chi: 12 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B13 blank lines between groups of keys',
    'ho_ten: Nguyễn Văn An\nten_goi: An\n\ndia_chi: 12 Lê Lợi\n\n\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B14 single-quoted text',
    "ho_ten: 'Nguyễn Văn An'\nten_goi: An\ndia_chi: '12 Lê Lợi'\nnguoi_cham_soc: '[[Lê Thị Mai]]'\n"],
  ['B hand-typed', 'B15 link not quoted (Dataview habit: nguoi: [[X]])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncha: [[Trần B]]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B16 phone not quoted, null as ~, yes/no as True',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nso: 0901234567\nemail: ~\nda_bap_tem: True\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B17 nested map with 4-space indent',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi:\n    duong: 12 Lê Lợi\n    quan: 1\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B18 list indented 4 spaces under its key',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags:\n    - nguoi\n    - tin-huu\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B19 tab after the colon',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi:\t12 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B20 key with a space and capitals, tags as one text line',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nNgày tạo: 2024-01-05\ntags: nguoi, tin-huu\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B21 flow list written over two lines',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags: [nguoi,\n  tin-huu]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B22 list item with the dash and 3 spaces (-   a)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags:\n  -   nguoi\n  -   tin-huu\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['B hand-typed', 'B23 comment between list items',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncon:\n  - "[[Trần B]]"\n  # con nuôi\n  - "[[Trần C]]"\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  // ---- C. long and multi-line values ----
  ['C long / multi-line', 'C1 literal block (|), 2-space indent',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: |\n  Dòng một.\n  Dòng hai.\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C2 literal block (|), 4-space indent',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: |\n    Dòng một.\n    Dòng hai.\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C3 folded block (>), short lines',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: >\n  Anh An đến nhóm từ năm 2015,\n  hiện ở quận 1.\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C4 folded block (>-) ',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: >-\n  Anh An đến nhóm từ năm 2015,\n  hiện ở quận 1.\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C5 long plain value wrapped onto a second line (PyYAML / editor wrap at 80)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: Anh An đến nhóm từ năm 2015, hiện ở quận 1, làm thợ mộc, có ba con\n  và đang học lớp giáo lý tối thứ Tư.\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C6 long value on ONE line (200 letters)',
    `ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: ${'Anh An đến nhóm từ năm 2015. '.repeat(8).trim()}\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n`],
  ['C long / multi-line', 'C7 double-quoted text wrapped onto a second line',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: "Anh An đến nhóm từ năm 2015,\n  hiện ở quận 1."\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['C long / multi-line', 'C8 literal block with a blank line inside and keep (|+)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nghi_chu: |+\n  Dòng một.\n\n  Dòng hai.\n\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  // ---- D. written by other tools ----
  ['D other tools', 'D1 Pandoc (title/author list not indented, abstract |)',
    'title: "Hồ sơ Nguyễn Văn An"\nauthor:\n- Mục sư Bình\n- Thư ký\ndate: 2024-01-05\nabstract: |\n  Tóm tắt một dòng.\nho_ten: Nguyễn Văn An\nten_goi: An\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', "D2 Python PyYAML dump (lists not indented, 'single quotes')",
    "ho_ten: Nguyễn Văn An\nten_goi: An\ndien_thoai:\n- nhan: Nhà\n  so: '0901234567'\ntags:\n- nguoi\nnguoi_cham_soc: '[[Lê Thị Mai]]'\n"],
  ['D other tools', 'D3 Templater template output (created/updated stamps, empty "key: " slots)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncreated: 2024-01-05 10:22\nupdated: 2024-01-05 10:22\nngay_sinh: \ntags:\n  - nguoi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D4 Templater template, tidy (no empty slots)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ncreated: 2024-01-05 10:22\ntags:\n  - nguoi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D5 Dataview-style fields (rating: 4.50, due with T, link list in [ ])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\nrating: 4.50\ndue: 2024-01-05T10:00\nlien_quan: ["[[Trần B]]", "[[Trần C]]"]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D6 Obsidian Linter (date keys with spaces, tags in [ ])',
    'aliases: []\ntags: [nguoi, tin-huu]\ndate created: Friday, January 5th 2024, 10:22:11 am\ndate modified: Friday, January 5th 2024, 10:30:00 am\nho_ten: Nguyễn Văn An\nten_goi: An\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D7 Prettier-formatted YAML',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags:\n  - nguoi\n  - tin-huu\ndien_thoai:\n  - nhan: Nhà\n    so: "0901234567"\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D8 Hugo / go-yaml (lists indented 4, nested map 4)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ntags:\n    - nguoi\ndia_chi:\n    duong: 12 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D9 JSON-style values ({"a": 1} and ["a","b"])',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: {"duong": "12 Lê Lợi", "quan": 1}\ntags: ["nguoi","tin-huu"]\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D10 git merge, both sides kept by hand (a key twice)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: 12 Lê Lợi\ndia_chi: 15 Lê Lợi\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D11 git merge with conflict marks left in',
    'ho_ten: Nguyễn Văn An\nten_goi: An\n<<<<<<< HEAD\ndia_chi: 12 Lê Lợi\n=======\ndia_chi: 15 Lê Lợi\n>>>>>>> nhanh-khac\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
  ['D other tools', 'D12 shared value (&x / *x)',
    'ho_ten: Nguyễn Văn An\nten_goi: An\ndia_chi: &dc 12 Lê Lợi\ndia_chi_cu: *dc\nnguoi_cham_soc: "[[Lê Thị Mai]]"\n'],
]

type Edit = [name: string, f: (d: Record<string, any>, body: string) => [Record<string, any>, string]]
const fixLinks = (v: any): any => typeof v === 'string' ? v.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]')
  : Array.isArray(v) ? v.map(fixLinks) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fixLinks(x)])) : v
const E: Edit[] = [
  ['change ten_goi', (d, b) => [{ ...d, ten_goi: 'Anh Hai' }, b]],
  ['add a new field', (d, b) => [{ ...d, nghe_nghiep: 'Thợ mộc' }, b]],
  ['add a phone', (d, b) => [{ ...d, dien_thoai: [...(Array.isArray(d.dien_thoai) ? d.dien_thoai : []), { nhan: 'Mới', so: '0999 888 777' }] }, b]],
  ['clear ten_goi', (d, b) => { const { ten_goi, ...r } = d; return [r, b] }],
  ['rename a linked person', (d, b) => [fixLinks(d), fixLinks(b)]],
  ['change the body only', (d, b) => [d, b + 'Thêm một dòng.\n']],
]

const rows: string[] = []
const tally: Record<string, { files: number; refusedAny: number; saves: number; refused: number; readOnly: number }> = {}
let damaged = 0
for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const) for (const [group, name, yaml] of S) {
  const raw = `---\n${yaml}---\n${BODY}`.replace(/\n/g, eol)
  const n = parseNote(raw)
  const t = (tally[group] ??= { files: 0, refusedAny: 0, saves: 0, refused: 0, readOnly: 0 })
  t.files++
  if (n.error) { t.readOnly++; rows.push(`${en} ${name}\n    READ-ONLY (the file is broken YAML; not the guard)`); continue }
  const res: string[] = []
  let any = false
  for (const [ename, f] of E) {
    const [d, b] = f(n.data as any, n.body)
    t.saves++
    let out: string
    try { out = serializeNote(n, d, b) } catch (e: any) { t.refused++; any = true; res.push(`${ename}: REFUSED`); continue }
    // Independent check of a saved file: which old top lines are gone, which new ones came?
    const top = (s: string) => s.slice(0, s.length - (parseNote(s).body.length)).split(eol)
    const o = top(raw), w = top(out)
    const gone = o.filter(l => !w.includes(l)), came = w.filter(l => !o.includes(l))
    const limit = ename === 'change the body only' ? 0 : ename === 'add a phone' ? 3 : 1
    const bad = gone.length > (ename === 'rename a linked person' ? 1 : ename === 'add a phone' || ename === 'add a new field' ? 0 : 1) || came.length > limit
    if (bad) damaged++
    res.push(`${ename}: saved${bad ? ` BUT untouched lines changed: gone=${JSON.stringify(gone)} came=${JSON.stringify(came)}` : ''}`)
  }
  if (any) t.refusedAny++
  rows.push(`${en} ${name}\n    ${res.join('\n    ')}`)
}

test('report: refusal rate per file style', () => {
  const sum = Object.entries(tally).map(([g, t]) =>
    `${g}: ${t.files} files (LF+CRLF) | read-only before the guard: ${t.readOnly} | files with at least one refused save: ${t.refusedAny} | refused saves: ${t.refused} of ${t.saves}`)
  const text = [`SUMMARY`, ...sum, `saved files whose untouched lines changed: ${damaged}`, '', ...rows].join('\n') + '\n'
  writeFileSync('evidence/T-100/realistic-out.txt', text)
  console.log(text)
  expect(damaged, 'a saved file changed lines the pastor did not touch').toBe(0)
})
