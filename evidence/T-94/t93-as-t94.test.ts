// T-94 copy of evidence/T-93/t93.test.ts. Changed: C1 expects no hidden key (brief), OK8 expects the untouched &p kept (guard (a)).
// T-93 Reviewer proofs for 667ceb3 (T-92). Text only, except N* which use a temp vault with fake data (CONSTITUTION 13).
// Run: npx vitest run --config evidence/T-93/vitest.config.ts evidence/T-93/t93.test.ts --silent=false --reporter=verbose
// Each test states what a SAFE app does. A failing test is the proof of a finding.
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'

const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
const EOLS = [['LF', '\n'], ['CRLF', '\r\n']] as const
const L = '"[[Lê Thị Mai]]"'
const logOf = (dir: string) => readFile(join(dir, '_log', `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '')

// ---------- N. a rename, with a link under a key that YAML does not read as text ----------
// Safe = every link is fixed in place, OR the rename says this note was not fixed. Never: old link left and "fixed" in the log.
async function rename(yaml: string, eol: string) {
  const raw = `---\nho_ten: Lê Thị B # tên\n${yaml}dien_thoai: 0901234567\n---\nThân bài.\n`.replace(/\n/g, eol)
  const top = await mkdtemp(join(tmpdir(), 'cm-t93-')), dir = join(top, 'Vault')
  try {
    await mkdir(join(dir, 'Người'), { recursive: true })
    await writeFile(join(dir, 'Người/Lê Thị B.md'), raw)
    await writeFile(join(dir, 'Người/Lê Thị Mai.md'), '---\nho_ten: Lê Thị Mai\n---\n')
    const store = new VaultStore(dir); await store.load()
    let err: any = null
    await renameNote(store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md').catch(e => { err = e })
    const after = await readFile(join(dir, 'Người/Lê Thị B.md'), 'utf8'), log = await logOf(dir)
    return { raw, after, log, said: err ? `${err.message} ${JSON.stringify(err.notes ?? '')}` : 'no warning' }
  } finally { await rm(top, { recursive: true, force: true }) }
}
const N: [name: string, yaml: string][] = [
  ['N1 MUST-FIX a key written ~ (YAML null)', `~: ${L}\n`],
  ['N2 MUST-FIX a key written null', `null: ${L}\n`],
  ['N3 MUST-FIX a key written Null, inside a map', `ban:\n  2023: ${L}\n  Null: ${L}\n`],
  ['N4 MUST-FIX a key written ~ in a flow map', `ban: {2023: ${L}, ~: ${L}}\n`],
  ['N5 (same cause) a key that is a list (? [a, b])', `? [a, b]\n: ${L}\nx: 1\n`],
  ['N6 optional: 1e3: and then "1000": (two keys that read as one, the number spelling first)', `1e3: ${L}\n"1000": ${L}\n`],
  ['N7 optional: True: and then "true":', `True: ${L}\n"true": ${L}\n`],
  ['N8 optional: 2023.0: and then "2023":', `2023.0: ${L}\n"2023": ${L}\n`],
  // These hold (decision a: by the key's own text first, then the one key whose read value fits).
  ['OKa1 2023: (flow list, comment) and 0123: and 1e3: and 1.5:', `2023: [${L}, "[[Trần B]]"] # c\n0123: ${L}\n1e3: ${L}\n1.5: ${L}\n`],
  ['OKa2 yes: and true: together, then True is not there', `yes: ${L}\ntrue: ${L}\nno: ${L}\nFalse: ${L}\n`],
  ['OKa3 True: alone (changed in place by the fallback)', `True: ${L}\n`],
  ['OKa4 .inf: -.inf: .nan: -0: 0x10: 0o17: 12345678901234567890: +5: 1.50:', `.inf: ${L}\n-.inf: ${L}\n.nan: ${L}\n-0: ${L}\n0x10: ${L}\n0o17: ${L}\n12345678901234567890: ${L}\n+5: ${L}\n1.50: ${L}\n`],
  ['OKa5 number keys inside a list of maps and quoted number keys', `ds:\n  - 2023: ${L}\n    007: x\n  - 2023: ${L}\n"2025": ${L}\n'2026': ${L}\n`],
  ['OKa6 two identical links in one list, flow and block', `ds: [${L}, ${L}]\nds2:\n  - ${L}\n  - ${L}\n  - 007\n`],
  ['OKa7 an NFD key', `${'địa_chỉ'.normalize('NFD')}: ${L}\n`],
  ['OKr1 "1000": and then 1e3: (refused, said so)', `"1000": ${L}\n1e3: ${L}\n`],
  ['OKr2 2023: and "2023": (refused, said so)', `2023: ${L}\n"2023": ${L}\n`],
  ['OKr3 1: and 1.0: (YAML itself calls this file broken: read-only, said so)', `1: ${L}\n1.0: ${L}\n`],
  ['OKr4 .nan: and .NaN: (refused, said so)', `.nan: ${L}\n.NaN: ${L}\n`],
]
for (const [en, eol] of EOLS) for (const [name, yaml] of N) test(`${en} ${name}: no old link is left unless the rename says so`, async () => {
  const r = await rename(yaml, eol)
  const dead = r.after.includes('[[Lê Thị Mai]]')
  console.log(`[${en} ${name}] the rename said: ${r.said}\nfile after:\n${r.after.replace(/\r/g, '<CR>')}log:\n${r.log}`)
  if (name.startsWith('OKr')) expect.soft(r.said, 'this one must be refused').toContain('links_not_fixed')
  if (r.said === 'no warning') {
    expect.soft(dead, 'an old link is left in the file and nothing said so').toBe(false)
    expect.soft(r.after, 'only the links change').toBe(r.raw.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]'))
  } else expect.soft(r.after, 'a refused note keeps every byte').toBe(r.raw)
})

// ---------- Q. the phone and date boxes: what PersonForm.save does ----------
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string): string {
  const n = parseNote(raw)
  if (n.error) throw new Error('fixture is broken: ' + n.error)
  const box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data }
  if (typed !== clean(box)) out[k] = boxValue(n.data[k], kind, typed)
  try { return serializeNote(n, out, n.body) } catch (e: any) { return `REFUSED: ${e.message}\n` }
}
type Q = { name: string; k: string; kind: BoxKind; yaml: string; edit: (b: string) => string; want: string }
const TWO = 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n  - nhan: Nhà\n    so: 0901234567\n    ghi: hai\n'
const Q: Q[] = [
  { name: 'Q1 MUST-FIX delete the first phone line and change the LABEL of the second in one save: the kept number keeps its 0, each comment stays with its own item',
    k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: 0901234567\n  - nhan: Nhà\n    so: 0281234567 # bàn\n    ghi: mẹ\n',
    edit: b => b.split('\n')[1].replace('Nhà', 'Nhà riêng'), want: 'dien_thoai:\n  - nhan: Nhà riêng\n    so: 0281234567 # bàn\n    ghi: mẹ\n' },
  { name: 'Q2 MUST-FIX delete the middle line and change the label of the last: the last number keeps its 0',
    k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: A\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\n  - nhan: C\n    so: 0241234567\n',
    edit: b => { const l = b.split('\n'); return l[0] + '\n' + l[2].replace('C', 'Cơ quan') }, want: 'dien_thoai:\n  - nhan: A\n    so: 0901234567\n  - nhan: Cơ quan\n    so: 0241234567\n' },
  { name: 'Q3 MUST-FIX the same in a flow list', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: [{nhan: A, so: 0901234567}, {nhan: B, so: 0281234567}]\n',
    edit: b => b.split('\n')[1].replace('B', 'Bàn'), want: 'dien_thoai: [{nhan: Bàn, so: 0281234567}]\n' },
  { name: 'Q4 MUST-FIX delete the first line and change the NUMBER of the second: a hidden key of the second keeps its text (ma: 007)',
    k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Di động\n    so: "0901 234 567"\n  - nhan: Nhà\n    so: "0281 234 567"\n    ma: 007\n',
    edit: () => 'Nhà: 0281 234 568', want: 'dien_thoai:\n  - nhan: Nhà\n    so: "0281 234 568"\n    ma: 007\n' },
  { name: 'Q5 MUST-FIX dates: delete the first date and change the name of the second: the comment of the deleted date does not move to the kept one',
    k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Cưới # đã ly hôn\n    ngay: 2010-05-20\n  - ten: Báp-têm\n    ngay: 2012-04-08 # tại Đà Nẵng\n',
    edit: () => 'Lễ báp-têm: 2012-04-08', want: 'ngay_rieng:\n  - ten: Lễ báp-têm\n    ngay: 2012-04-08 # tại Đà Nẵng\n' },
  { name: 'C1 USER CHOICE (Coder decision b) delete one phone and type a different person\'s number in one save: the new number does not take the deleted one\'s hidden note',
    k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - so: "0902 222 222"\n    ghi: số của bố\n',
    edit: b => b.split('\n')[1] + '\nCô Tư: 0933 333 333', want: 'dien_thoai:\n  - so: "0902 222 222"\n    ghi: số của bố\n  - so: "0933 333 333"\n    nhan: Cô Tư\n' }, // T-94: no hidden key carried
  { name: 'D1 optional: two identical lines with different hidden keys; change the label of the first: each hidden key stays where it was',
    k: 'dien_thoai', kind: 'phones', yaml: TWO, edit: b => 'Quê' + b.slice(3), want: TWO.replace('Nhà', 'Quê') },
  { name: 'D2 optional: a date with no name; the pastor types a name before it and forgets the colon: the words are not saved as the date',
    k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n',
    edit: () => 'Cưới 2010-05-20', want: 'ngay_rieng:\n  - ten: Cưới 2010-05-20\n    lap_lai: true\n' },
  { name: 'D3 optional: an anchor on a line the pastor did not touch stays (so_nha: &n) when the number that used it is changed',
    k: 'dien_thoai', kind: 'phones', yaml: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Nhà\n    so: *n\n    ghi: mẹ\n',
    edit: () => 'Nhà: 0909 000 111', want: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Nhà\n    so: 0909 000 111\n    ghi: mẹ\n' },
  // These hold (what I checked and found right).
  { name: 'OK1 reorder two lines only: the two items swap, comments and 0s travel with them', k: 'dien_thoai', kind: 'phones',
    yaml: 'dien_thoai:\n  - nhan: A # ca\n    so: 0901234567\n    ghi: mẹ\n  - nhan: B\n    so: 0281234567 # cb\n    ghi: bố\n', edit: b => b.split('\n').reverse().join('\n'),
    want: 'dien_thoai:\n  - nhan: B\n    so: 0281234567 # cb\n    ghi: bố\n  - nhan: A # ca\n    so: 0901234567\n    ghi: mẹ\n' },
  { name: 'OK2 two identical lines: delete one: the first stays, byte for byte', k: 'dien_thoai', kind: 'phones', yaml: TWO, edit: b => b.split('\n')[0],
    want: 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n' },
  { name: 'OK3 two identical lines: change the number of the second: only that line changes', k: 'dien_thoai', kind: 'phones', yaml: TWO, edit: b => b.split('\n')[0] + '\nNhà: 0909',
    want: 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n  - nhan: Nhà\n    so: "0909"\n    ghi: hai\n' },
  { name: 'OK4 a number that is an alias (so: *n): change the label only: the alias and anchor stay', k: 'dien_thoai', kind: 'phones',
    yaml: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Nhà\n    so: *n\n    ghi: mẹ\n', edit: b => b.replace('Nhà', 'Quê'),
    want: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Quê\n    so: *n\n    ghi: mẹ\n' },
  { name: 'OK5 a date that is an alias (ngay: *d): change the name only', k: 'ngay_rieng', kind: 'dates',
    yaml: 'cuoi: &d 2010-05-20\nngay_rieng:\n  - ten: Cưới\n    ngay: *d\n    lap_lai: true\n', edit: b => b.replace('Cưới', 'Lễ cưới'),
    want: 'cuoi: &d 2010-05-20\nngay_rieng:\n  - ten: Lễ cưới\n    ngay: *d\n    lap_lai: true\n' },
  { name: 'OK6 NFD hidden text: add a line and change the number of the phone with no label', k: 'dien_thoai', kind: 'phones',
    yaml: `dien_thoai:\n  - so: "0901 234 567"\n    ghi: ${'số của mẹ'.normalize('NFD')}\n  - nhan: ${'Nhà'.normalize('NFD')}\n    so: 0281234567\n`, edit: b => b.replace('567', '568') + '\nCơ quan: 0283',
    want: `dien_thoai:\n  - so: "0901 234 568"\n    ghi: ${'số của mẹ'.normalize('NFD')}\n  - nhan: ${'Nhà'.normalize('NFD')}\n    so: 0281234567\n  - nhan: Cơ quan\n    so: "0283"\n` },
  { name: 'OK7 a merge key in a phone item: change the label of the other item', k: 'dien_thoai', kind: 'phones',
    yaml: 'goc: &g {ghi: mẹ, uu_tien: 01}\ndien_thoai:\n  - <<: *g\n    nhan: Nhà\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\n', edit: b => b.replace('B:', 'Bàn:'),
    want: 'goc: &g {ghi: mẹ, uu_tien: 01}\ndien_thoai:\n  - <<: *g\n    nhan: Nhà\n    so: 0901234567\n  - nhan: Bàn\n    so: 0281234567\n' },
  { name: 'OK8 phones under an alias (dien_thoai: *p): add a line and change a label: the copy keeps every 0', k: 'dien_thoai', kind: 'phones',
    yaml: 'mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\n  - so: 0281234567\n    ghi: bố\ndien_thoai: *p\n', edit: b => b.replace('Nhà', 'Quê') + '\nMới: 0903',
    want: 'mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\n  - so: 0281234567\n    ghi: bố\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n    ghi: mẹ\n  - so: 0281234567\n    ghi: bố\n  - nhan: Mới\n    so: "0903"\n' },
]
for (const [en, eol] of EOLS) for (const c of Q) test(`${en} ${c.name}`, () => {
  const wrap = (y: string) => `---\nho_ten: Lê Thị B # tên\nma: 007\n${y}zalo: "0909"\n---\nThân bài.\n`.replace(/\n/g, eol)
  const raw = wrap(c.yaml), want = wrap(c.want), out = formSave(raw, c.k, c.kind, c.edit)
  const box = boxText(parseNote(raw).data[c.k], c.kind)
  if (out !== want) console.log(`[${en} ${c.name}]\nbox before: ${JSON.stringify(box)}\nbox typed:  ${JSON.stringify(clean(c.edit(box)))}\n--- file before ---\n${raw.replace(/\r/g, '<CR>')}--- file after ---\n${out.replace(/\r/g, '<CR>')}--- a safe app writes ---\n${want.replace(/\r/g, '<CR>')}`)
  expect(out).toBe(want)
})
