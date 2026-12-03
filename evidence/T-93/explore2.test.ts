// T-93 first look at the boxes (not the proof). Prints file before/after for each case, LF and CRLF.
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { boxValue as boxValueOld } from './people-before-T92'
import { parseNote, serializeNote } from '../../src/core/note'
const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
const nfd = (s: string) => s.normalize('NFD')
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string, bv = boxValue): string {
  const n = parseNote(raw)
  if (n.error) return 'FIXTURE BROKEN ' + n.error
  const box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data }
  if (typed !== clean(box)) out[k] = bv(n.data[k], kind, typed)
  try { return serializeNote(n, out, n.body) } catch (e: any) { return 'REFUSED ' + e.message + '\n' }
}
type C = { name: string; k: string; kind: BoxKind; yaml: string; edit: (b: string) => string }
const P = 'dien_thoai', D = 'ngay_rieng'
const TWO = 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n  - nhan: Nhà\n    so: 0901234567\n    ghi: hai\n'
const C: C[] = [
  { name: 'P1 delete the only phone (hidden ghi) and type another person\'s number', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Mẹ\n    so: 0901234567\n    ghi: đừng gọi sau 9 giờ tối\n', edit: () => 'Anh Ba: 0999 888 777' },
  { name: 'P2 two bare phones with ghi; delete the first, add a new last line', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - so: "0902 222 222"\n    ghi: số của bố\n', edit: b => b.split('\n')[1] + '\nCô Tư: 0933 333 333' },
  { name: 'P3 replace one phone by two new lines', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - nhan: A\n    so: 0901234567\n    ghi: mẹ\n', edit: () => 'B: 0902\nC: 0903' },
  { name: 'P4 reorder two lines only', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - nhan: A # ca\n    so: 0901234567\n    ghi: mẹ\n  # giữa\n  - nhan: B\n    so: 0281234567 # cb\n    ghi: bố\n', edit: b => b.split('\n').reverse().join('\n') },
  { name: 'P5a two identical lines; delete one', k: P, kind: 'phones', yaml: TWO, edit: b => b.split('\n')[0] },
  { name: 'P5b two identical lines; change the second number', k: P, kind: 'phones', yaml: TWO, edit: b => b.split('\n')[0] + '\nNhà: 0909' },
  { name: 'P5c two identical lines; change the first label', k: P, kind: 'phones', yaml: TWO, edit: b => 'Quê' + b.slice(3) },
  { name: 'P5d two identical bare lines; change the second; add one', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901"\n    ghi: một\n  - so: "0901"\n    ghi: hai\n', edit: () => '0901\n0902\nMới: 0903' },
  { name: 'P6 bare date with lap_lai; replaced by a line with a name and no colon', k: D, kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n', edit: () => 'Cưới 2010-05-20' },
  { name: 'P6b bare date; pastor adds the name with a colon and a new line', k: D, kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n', edit: b => 'Cưới: ' + b + '\nBáp-têm: 2012' },
  { name: 'P6c named date + bare date; delete the bare one, change the named date', k: D, kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Cưới\n    ngay: 2010-05-20\n    ghi: a\n  - ngay: 2011-01-01\n    ghi: b\n', edit: () => 'Cưới: 2010-05-21' },
  { name: 'P6d delete a bare date, type a name-only line', k: D, kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n', edit: () => 'Cưới' },
  { name: 'P7 delete a line and change an unlabelled phone', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Nhà\n    so: 0281234567\n  - so: "0901 111 111"\n    ghi: số của mẹ\n', edit: () => '0901 111 112' },
  { name: 'P8 NFD label; add a line and change the bare number', k: P, kind: 'phones', yaml: `dien_thoai:\n  - so: "0901 234 567"\n    ghi: ${nfd('số của mẹ')}\n  - nhan: ${nfd('Nhà')}\n    so: 0281234567\n`, edit: b => b.replace('567', '568') + '\n' + nfd('Cơ quan') + ': 0283' },
  { name: 'P9 phones under an alias; add a line and change a number', k: P, kind: 'phones', yaml: 'mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\n  - so: "0281 234 567"\n    ghi: bố\ndien_thoai: *p\n', edit: b => b.replace('567', '568') + '\nMới: 0903' },
  { name: 'P10 phone items that are aliases; delete one, add one', k: P, kind: 'phones', yaml: 'a: &a {nhan: Nhà, so: 0901234567, ghi: mẹ}\nb: &b {so: 0281234567, ghi: bố}\ndien_thoai:\n  - *a\n  - *b\n', edit: b => b.split('\n')[0] + '\nMới: 0903' },
  { name: 'P11 a number that is an alias; change the label only', k: P, kind: 'phones', yaml: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Nhà\n    so: *n\n    ghi: mẹ\n', edit: b => b.replace('Nhà', 'Quê') },
  { name: 'P11b a number that is an alias; change the number', k: P, kind: 'phones', yaml: 'so_nha: &n 0901234567\ndien_thoai:\n  - nhan: Nhà\n    so: *n\n    ghi: mẹ\n', edit: () => 'Nhà: 0909 000 111' },
  { name: 'P12b dates with an alias item and an alias date; change the alias item date and add a line', k: D, kind: 'dates', yaml: 'x: &x {ngay: 2011-01-01, ghi: b}\ncuoi: &d 2010-05-20\nngay_rieng:\n  - ten: Cưới\n    ngay: *d\n    lap_lai: true\n  - *x\n', edit: b => b.replace('2011-01-01', '2011-01-02') + '\nMới: 2020' },
  { name: 'P12c dates: alias date; change the name only', k: D, kind: 'dates', yaml: 'cuoi: &d 2010-05-20\nngay_rieng:\n  - ten: Cưới\n    ngay: *d\n    lap_lai: true\n', edit: b => b.replace('Cưới', 'Lễ cưới') },
  { name: 'P13 merge key in a phone item; delete another line and add one', k: P, kind: 'phones', yaml: 'goc: &g {ghi: mẹ, uu_tien: 01}\ndien_thoai:\n  - <<: *g\n    nhan: Nhà\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\n    ghi: bố\n', edit: b => b.split('\n')[0] + '\nC: 0903' },
  { name: 'P14 an item the box cannot show sits between; add first line and change bare', k: P, kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901"\n    ghi: mẹ\n  - [lạ, 007]\n  - nhan: B\n    so: 0281234567\n', edit: b => 'Đầu: 0900\n' + b.replace('0901', '0911') },
  { name: 'P15 flow list of phones; delete one add one', k: P, kind: 'phones', yaml: 'dien_thoai: [{nhan: A, so: 0901234567, ghi: mẹ}, {so: 0281234567, ghi: bố}] # ngang\n', edit: b => b.split('\n')[1] + '\nC: 0903' },
  { name: 'P16 one phone as a plain number (not a list); add a line', k: P, kind: 'phones', yaml: 'dien_thoai: 0901234567 # số\n', edit: b => b + '\nMới: 0903' },
  { name: 'P17 emails: reorder, delete, add with identical lines', k: 'email', kind: 'emails', yaml: 'email:\n  - a@x.vn # một\n  - a@x.vn\n  - "b@x.vn"\n', edit: () => 'b@x.vn\na@x.vn\nc@x.vn' },
]
for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const) for (const c of C) test(`${en} ${c.name}`, () => {
  const raw = `---\nho_ten: Lê Thị B # tên\nma: 007\n${c.yaml}zalo: "0909"\n---\nThân bài.\n`.replace(/\n/g, eol)
  const out = formSave(raw, c.k, c.kind, c.edit), old = formSave(raw, c.k, c.kind, c.edit, boxValueOld as any)
  const box = boxText(parseNote(raw).data[c.k], c.kind)
  const eolNote = eol === '\r\n' ? ` (CRLF ${(out.match(/\r\n/g) ?? []).length}, lone LF ${(out.replace(/\r\n/g, '').match(/\n/g) ?? []).length})` : ''
  console.log(`[${en} ${c.name}]\nbox before: ${JSON.stringify(box)}\nbox typed:  ${JSON.stringify(clean(c.edit(box)))}\n--- after${eolNote} ---\n${out.replace(/\r/g, '')}${old === out ? '(boxValue before T-92: the same)' : '--- with boxValue before T-92 ---\n' + old.replace(/\r/g, '')}`)
})
