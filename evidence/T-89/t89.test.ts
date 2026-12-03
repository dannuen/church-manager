// T-89 Reviewer probes (core) for 0eaf339 (T-88). Text only, no files touched.
// Run: npx vitest run --config evidence/T-89/vitest.config.ts --silent=false --reporter=verbose
// Each case states what a SAFE app does: open, change one thing, save; every other byte of the file is unchanged.
import { boxText, boxOthers, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'
import { serializeNote as serializeBefore } from './note-before-T88'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote } from '../../src/main/writer'
import { defaultListFiles, statusData, listData, readStatusLists, readList, LISTS } from '../../src/core/lists'

const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
// What PersonForm.save does for one box: an untouched box is skipped, a touched one goes through boxValue.
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string, other?: Record<string, unknown>): string {
  const n = parseNote(raw)
  if (n.error) throw new Error('fixture is broken: ' + n.error)
  const box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data, ...other }
  if (typed !== clean(box)) out[k] = boxValue(n.data[k], kind, typed)
  return serializeNote(n, out, n.body)
}
// Every fixture carries marks on untouched keys. If serializeNote prints the frontmatter afresh, they go.
const HEAD = '# đầu tệp\nma: 007 # giữ\n'
const TAIL = 'zalo: "0909"\nla: [a, b] # danh sách ngang\n'
const KEPT = ['# đầu tệp', 'ma: 007 # giữ', 'la: [a, b] # danh sách ngang']
const fm = (yaml: string) => `---\n${HEAD}${yaml}${TAIL}---\nThân bài.\n`

type Case = { name: string; k: string; kind: BoxKind; yaml: string; edit: (box: string) => string; want: (yaml: string) => string; box?: string }
const PH = [
  'dien_thoai:', '  # trước mục đầu', '  - nhan: Nhà', '    so: 0901234567 # số mẹ', '    ghi: mẹ',
  '  - nhan: Cơ quan', '    so: "0281234567"', '    ghi: ba', '  # trước Zalo', '  - nhan: Zalo', '    so: +84901234567', '    uu_tien: 01', '',
].join('\n')
const rep = (a: string, b: string) => (y: string) => { if (!y.includes(a)) throw new Error('bad fixture: ' + a); return y.replace(a, b) }
const CASES: Case[] = [
  // ---- label only ----
  { name: 'P1 label only, quoted number', k: 'dien_thoai', kind: 'phones', yaml: PH, box: 'Nhà: 901234567\nCơ quan: 0281234567\nZalo: 84901234567', edit: b => b.replace('Cơ quan', 'Sở'), want: rep('nhan: Cơ quan', 'nhan: Sở') },
  { name: 'P2 label only, number with a leading 0', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('Nhà', 'Di động'), want: rep('nhan: Nhà', 'nhan: Di động') },
  { name: 'P3 label only, +84 number', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('Zalo', 'Viber'), want: rep('nhan: Zalo', 'nhan: Viber') },
  { name: 'P4 label removed', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('Zalo: ', ''), want: rep('  - nhan: Zalo\n    so: +84901234567', '  - so: +84901234567') },
  // ---- number only ----
  { name: 'P5 number only, was a number with a leading 0', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('901234567', '0902 000 111'), want: rep('so: 0901234567 # số mẹ', 'so: 0902 000 111') }, // the comment on the changed line goes: see P26
  { name: 'P6 number only, typed digits only', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('0281234567', '0282222222'), want: rep('so: "0281234567"', 'so: "0282222222"') },
  { name: 'P7 the pastor types the missing 0 back', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.replace('Nhà: 901234567', 'Nhà: 0901234567'), want: rep('so: 0901234567 # số mẹ', 'so: "0901234567"') }, // now text with quotes, same digits
  // ---- add, delete, reorder ----
  { name: 'P8 add a line', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b + '\nMới: 0903', want: y => y + '  - nhan: Mới\n    so: "0903"\n' },
  { name: 'P9 delete the middle line', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => b.split('\n').filter(l => !l.startsWith('Cơ quan')).join('\n'), want: rep('  - nhan: Cơ quan\n    so: "0281234567"\n    ghi: ba\n', '') },
  { name: 'P10 swap the first two lines', k: 'dien_thoai', kind: 'phones', yaml: PH, edit: b => { const l = b.split('\n'); return [l[1], l[0], l[2]].join('\n') },
    want: () => ['dien_thoai:', '  # trước mục đầu', '  - nhan: Cơ quan', '    so: "0281234567"', '    ghi: ba', '  - nhan: Nhà', '    so: 0901234567 # số mẹ', '    ghi: mẹ', '  # trước Zalo', '  - nhan: Zalo', '    so: +84901234567', '    uu_tien: 01', ''].join('\n') },
  // ---- no label, extra key ----
  { name: 'P11 number only, on a phone with no label and an extra key', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - so: "0901 111 111"\n    ghi: mẹ\n  - nhan: B\n    so: "2"\n', edit: b => b.replace('0901 111 111', '0901 111 112'), want: rep('0901 111 111', '0901 111 112') },
  { name: 'P12 label with a colon, number only', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: "Nhà: cũ"\n    so: "0901"\n    ghi: mẹ\n', edit: b => b.replace('0901', '0902'), want: rep('"0901"', '"0902"') },
  // ---- duplicates ----
  { name: 'P13 two items that read the same, label of the second', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n  - nhan: Nhà\n    so: 901234567\n    ghi: hai\n', edit: b => { const l = b.split('\n'); return [l[0], l[1].replace('Nhà', 'Quê')].join('\n') }, want: y => y.replace('nhan: Nhà\n    so: 901234567', 'nhan: Quê\n    so: 901234567') },
  { name: 'P14 two items that read the same, delete the second line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: một\n  - nhan: Nhà\n    so: 901234567\n    ghi: hai\n  - nhan: C\n    so: "3"\n', edit: b => { const l = b.split('\n'); return [l[0], l[2]].join('\n') }, want: rep('  - nhan: Nhà\n    so: 901234567\n    ghi: hai\n', '') },
  { name: 'P15 same number, quoted and not quoted, change the label of the quoted one', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: A\n    so: 0901234567\n  - nhan: B\n    so: "0901234567"\n', edit: b => b.replace('B:', 'Bê:'), want: rep('nhan: B', 'nhan: Bê') },
  // ---- one value, not a list ----
  { name: 'P16 one number, not a list, with a comment: add a line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: 0901234567 # số mẹ\n', box: '', edit: () => 'Di động: 0987', want: () => 'dien_thoai:\n  - 0901234567 # số mẹ\n  - nhan: Di động\n    so: "0987"\n' },
  { name: 'P17 one quoted text, not a list: add a line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: "+84 901 234 567"\n', box: '', edit: () => 'Di động: 0987', want: () => 'dien_thoai:\n  - "+84 901 234 567"\n  - nhan: Di động\n    so: "0987"\n' },
  { name: 'P18 an empty value (dien_thoai: ""): add a line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: ""\n', box: '', edit: () => 'Di động: 0987', want: () => 'dien_thoai:\n  - nhan: Di động\n    so: "0987"\n' },
  { name: 'P19 no value (dien_thoai:) with a comment: add a line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: # chưa có\n', box: '', edit: () => 'Di động: 0987', want: () => /* the comment on the changed key goes: see P26 */ 'dien_thoai:\n  - nhan: Di động\n    so: "0987"\n' },
  { name: 'P20 one map, not a list: add a line', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  nhan: Nhà\n  so: 0901234567\n', box: '', edit: () => 'Di động: 0987', want: () => 'dien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n  - nhan: Di động\n    so: "0987"\n' },
  // ---- other shapes ----
  { name: 'P21 a flow list: label only', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai: [{nhan: Nhà, so: 0901234567, ghi: x}, {so: 0o17}]\n', edit: b => b.replace('Nhà', 'Quê'), want: rep('nhan: Nhà', 'nhan: Quê') },
  { name: 'P22 items the box cannot show sit between the others: delete the first line, add one', k: 'dien_thoai', kind: 'phones',
    yaml: 'dien_thoai:\n  - nhan: A\n    so: 01\n  - 0903 333 333 # số trơn\n  - nhan: B\n    so: 02\n  - nhan: Hai dòng\n    so: |\n      0901\n      0902\n  - nhan: C\n    so: 03\n    lop: {a: 1}\n',
    edit: b => b.split('\n').slice(1).join('\n') + '\nD: 04', want: y => y.replace('  - nhan: A\n    so: 01\n', '') + '  - nhan: D\n    so: "04"\n' },
  { name: 'P23 odd numbers kept as written: label of the last', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: 007\n    so: 0o17\n  - nhan: b\n    so: 0x1F\n  - nhan: c\n    so: 1e3\n  - nhan: d\n    so: 84901234567890123456\n  - nhan: e\n    so: 0901.50\n  - nhan: f\n    so: 00\n', edit: b => b.replace(/^f:/m, 'ép:'), want: rep('nhan: f', 'nhan: ép') },
  { name: 'P24 a label that is a number (nhan: 007): number only', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: 007\n    so: "1"\n    ghi: x\n', box: '7: 1', edit: () => '7: 2', want: rep('so: "1"', 'so: "2"') },
  { name: 'P25 NFD text in another item: label only', k: 'dien_thoai', kind: 'phones', yaml: `dien_thoai:\n  - nhan: ${'Nhà'.normalize('NFD')}\n    so: 0901\n  - nhan: B\n    so: 02\n`, edit: b => b.replace('B:', 'Bê:'), want: rep('nhan: B', 'nhan: Bê') },
  { name: 'P26 a comment on the changed line itself', k: 'dien_thoai', kind: 'phones', yaml: 'dien_thoai:\n  - nhan: Nhà # nhãn\n    so: 0901\n', edit: b => b.replace('Nhà', 'Quê'), want: rep('nhan: Nhà # nhãn', 'nhan: Quê # nhãn') },
  // ---- emails ----
  { name: 'E1 change one email of several (quotes, a number, a duplicate, comments)', k: 'email', kind: 'emails', yaml: 'email:\n  - "a:b@example.com" # nhà\n  - 12345\n  # trước c\n  - c@d.e\n  - c@d.e\n  - \' có dấu cách @x.y \'\n', edit: b => b.replace('c@d.e\nc@d.e', 'c@d.e\nx@y.z'), want: rep('  - c@d.e\n  - c@d.e\n', '  - c@d.e\n  - x@y.z\n') },
  { name: 'E2 delete the second of two same emails', k: 'email', kind: 'emails', yaml: 'email:\n  - c@d.e # một\n  - c@d.e # hai\n  - z@z.z\n', edit: () => 'c@d.e\nz@z.z', want: rep('  - c@d.e # hai\n', '') },
  { name: 'E3 one email, not a list: add a line', k: 'email', kind: 'emails', yaml: 'email: a@b.c # chính\n', box: '', edit: () => 'x@y.z', want: () => 'email:\n  - a@b.c # chính\n  - x@y.z\n' },
  { name: 'E4 a flow list: add a line', k: 'email', kind: 'emails', yaml: 'email: [a@b.c, "0123@x.y"]\n', edit: b => b + '\nx@y.z', want: () => 'email: [a@b.c, "0123@x.y", x@y.z]\n' },
  // ---- custom dates ----
  { name: 'D1 name only (year as a number, extra keys, comments)', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Năm cưới\n    ngay: 2010 # chỉ năm\n    lap_lai: true\n  - ten: "Giờ: lễ"\n    ngay: 2011-02-03\n    ghi: x\n', edit: b => b.replace('Năm cưới', 'Cưới'), want: rep('ten: Năm cưới', 'ten: Cưới') },
  { name: 'D2 date only', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Năm cưới\n    ngay: 2010 # chỉ năm\n    lap_lai: true\n  - ten: "Giờ: lễ"\n    ngay: 2011-02-03\n    ghi: x\n', edit: b => b.replace('2011-02-03', '2011-02-04'), want: rep('2011-02-03', '2011-02-04') },
  { name: 'D3 name only, the name holds a colon', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: "Giờ: lễ"\n    ngay: 2011-02-03\n    ghi: x\n', edit: b => b.replace('Giờ: lễ', 'Giờ: thờ phượng'), want: rep('"Giờ: lễ"', '"Giờ: thờ phượng"') },
  { name: 'D4 date only, on a date with no name and an extra key', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n', box: '2010-05-20', edit: () => '2010-05-21', want: rep('2010-05-20', '2010-05-21') },
  { name: 'D5 two dates on the same day: name of the second', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Cưới\n    ngay: 2010-05-20\n    ghi: a\n  - ten: Sinh con\n    ngay: 2010-05-20\n    ghi: b\n', edit: b => b.replace('Sinh con', 'Sinh con đầu'), want: rep('ten: Sinh con', 'ten: Sinh con đầu') },
  { name: 'D6 leading zeros in a date written as a number (ngay: 0520)', k: 'ngay_rieng', kind: 'dates', yaml: 'ngay_rieng:\n  - ten: Mã\n    ngay: 0520\n    ghi: a\n', edit: b => b.replace('Mã', 'Mã số'), want: rep('ten: Mã', 'ten: Mã số') },
]

const show = (s: string) => s.replace(/\r/g, '<CR>')
for (const eol of ['\n', '\r\n'] as const) {
  describe(eol === '\n' ? 'boxes, LF file' : 'boxes, CRLF file', () => {
    for (const c of CASES) {
      test(c.name, () => {
        const crlf = (s: string) => (eol === '\n' ? s : s.replace(/\n/g, '\r\n'))
        const raw = crlf(fm(c.yaml)), want = crlf(fm(c.want(c.yaml)))
        const n = parseNote(raw)
        if (c.box !== undefined) expect.soft(boxText(n.data[c.k], c.kind), 'what the box shows').toBe(c.box)
        const out = formSave(raw, c.k, c.kind, c.edit)
        if (out !== want) console.log(`[${eol === '\n' ? 'LF' : 'CRLF'}] ${c.name}\n--- file before ---\n${show(raw)}--- box ---\n${boxText(n.data[c.k], c.kind)}\n--- box after ---\n${clean(c.edit(boxText(n.data[c.k], c.kind)))}\n--- file after ---\n${show(out)}--- a safe app writes ---\n${show(want)}`)
        for (const k of KEPT) expect.soft(out.includes(k), `untouched text is still there: ${k}`).toBe(true)
        expect.soft(out, 'only the changed thing changed').toBe(want)
        // The saved file reads back; a second open-and-save with nothing typed changes nothing.
        const back = parseNote(out)
        expect.soft(back.error).toBeUndefined()
        expect.soft(formSave(out, c.k, c.kind, b => b), 'second save is a no-op').toBe(out)
      })
    }
    test('Z: every fixture, change only Zalo: the box keys keep every byte', () => {
      for (const c of CASES) {
        const crlf = (s: string) => (eol === '\n' ? s : s.replace(/\n/g, '\r\n'))
        const raw = crlf(fm(c.yaml))
        const out = formSave(raw, c.k, c.kind, b => b, { zalo: '0911' })
        expect.soft(out, c.name).toBe(raw.replace('zalo: "0909"', 'zalo: "0911"'))
      }
    })
  })
}

// ---------- serializeNote: when is the frontmatter printed afresh, and what goes with it ----------
const afresh = (raw: string, out: string) => !KEPT.every(k => out.includes(k))
type F = { name: string; yaml: string; change: (d: any) => any; needed: boolean }
const FB: F[] = [
  { name: 'F1 anchor on one key, alias on another; a third key changes', yaml: 'goc: &x [1, 2]\nban: *x\ndien_thoai: 0901234567\n', change: d => ({ ...d, zalo: '0911' }), needed: false },
  { name: 'F2 anchor on a phone item, alias elsewhere; a line is added (the item is kept)', yaml: 'dien_thoai:\n  - &p\n    nhan: Nhà\n    so: 0901234567\nchinh: *p\n', change: d => ({ ...d, dien_thoai: [d.dien_thoai[0], { nhan: 'Mới', so: '0903' }] }), needed: false },
  { name: 'F3 anchor on a phone item, alias elsewhere; the label of that item changes', yaml: 'dien_thoai:\n  - &p\n    nhan: Nhà\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\nchinh: *p\n2020: năm\n', change: d => ({ ...d, dien_thoai: [{ ...d.dien_thoai[0], nhan: 'Quê' }, d.dien_thoai[1]] }), needed: true },
  { name: 'F4 anchor item deleted, alias in another key', yaml: 'muc:\n  - &x Mục sư\n  - b\nchinh: *x\ndien_thoai: 0901234567\n', change: d => ({ ...d, muc: ['b', 'c'] }), needed: true },
  { name: 'F5 a value that is .inf, another key changes', yaml: 'diem: .inf\ndien_thoai: 0901234567\n', change: d => ({ ...d, zalo: '0911' }), needed: false },
  { name: 'F6 a value that is .nan, another key changes', yaml: 'diem: .nan\ndien_thoai: 0901234567\n', change: d => ({ ...d, zalo: '0911' }), needed: false },
  { name: 'F7 alias inside the same list, items reordered', yaml: 'muc:\n  - &x Mục sư\n  - b\n  - *x\ndien_thoai: 0901234567\n', change: d => ({ ...d, muc: ['b', 'Mục sư', 'Mục sư'] }), needed: false },
  { name: 'F8 a key that is a number and a key with no value; a phone label changes', yaml: '2020: năm\ntrong:\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n', change: d => ({ ...d, dien_thoai: [{ ...d.dien_thoai[0], nhan: 'Quê' }] }), needed: false },
  { name: 'F9 text with a real CR and LF inside, a multi-line block; another key changes', yaml: 'ghi: "a\\r\\nb"\nkhoi: |\n  dòng 1\n\n  dòng 3\ndien_thoai: 0901234567\n', change: d => ({ ...d, zalo: '0911' }), needed: false },
  { name: 'F10 a new value with CR LF typed in', yaml: 'dien_thoai: 0901234567\n', change: d => ({ ...d, dia_chi: 'a\r\nb' }), needed: false },
]
for (const eol of ['\n', '\r\n'] as const) for (const c of FB) {
  test(`${eol === '\n' ? 'LF' : 'CRLF'} ${c.name}`, () => {
    const raw = eol === '\n' ? fm(c.yaml) : fm(c.yaml).replace(/\n/g, '\r\n')
    const n = parseNote(raw)
    expect(n.error).toBeUndefined()
    const next = c.change(structuredClone(n.data))
    const out = serializeNote(n, next, n.body)
    const fresh = afresh(raw, out)
    let before = ''
    try { before = serializeBefore(n, next, n.body) } catch (e: any) { before = 'THROWS, so nothing is written: ' + e.message + '\n' }
    console.log(`[${eol === '\n' ? 'LF' : 'CRLF'}] ${c.name}: printed afresh: ${fresh} (needed: ${c.needed})\n--- before ---\n${show(raw)}--- after ---\n${show(out)}--- the code before T-88 (395a4de) wrote ---\n${show(before)}`)
    const back = parseNote(out)
    expect.soft(back.error, 'the saved file is not broken').toBeUndefined()
    expect.soft(JSON.stringify(back.data), 'reads back as the saved data').toBe(JSON.stringify(next))
    expect.soft(Object.keys(back.data), 'key order').toEqual(Object.keys(next))
    if (!c.needed) expect.soft(fresh, 'an ordinary change must not print the frontmatter afresh').toBe(false)
    // Whatever path is taken, a phone the pastor did not touch keeps its leading 0.
    expect.soft(out.includes('0901234567'), 'the untouched phone keeps its leading 0').toBe(true)
    expect.soft(out.includes('ma: 007'), 'the untouched ma: 007 keeps its text').toBe(true)
  })
}

// ---------- the Lists page and Trạng thái.md ----------
test('L1: the four list files with comments, changed the way the Lists page changes them: nothing is printed afresh', () => {
  for (const f of defaultListFiles()) {
    const text = serializeNote(null, f.data, '')
    for (const eol of ['\n', '\r\n']) {
      const raw = text.replace(/^---\n/, `---\n${HEAD}`).replace(/\n---\n/, `\n${TAIL}---\n`).replace(/\n/g, eol)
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
        console.log(`L1 ${f.rel} (${eol === '\n' ? 'LF' : 'CRLF'}) ${what}: printed afresh: ${afresh(raw, out)}\n${show(out)}`)
        expect.soft(afresh(raw, out), `${f.rel} ${what}`).toBe(false)
        expect.soft(out === raw, `${f.rel} ${what}: something changed`).toBe(false)
        expect.soft(JSON.stringify(parseNote(out).data), `${f.rel} ${what}`).toBe(JSON.stringify(next))
        expect.soft(Object.keys(parseNote(out).data), `${f.rel} ${what}: key order`).toEqual(Object.keys(next))
      }
    }
  }
})

// ---------- the same through main's writeNote, on a temp vault (fake data) ----------
test('M1: main writes a person file that holds .inf: changing only Zalo keeps the phone as written', async () => {
  const top = await mkdtemp(join(tmpdir(), 'cm-t89-'))
  const dir = join(top, 'Vault')
  try {
    await mkdir(join(dir, 'Người'), { recursive: true })
    const raw = '---\nho_ten: Lê Thị B # tên\ndiem: .inf\ndien_thoai: 0901234567\nemail: [a@b.c]\nzalo: "0909"\n---\nThân bài.\n'
    await writeFile(join(dir, 'Người/Lê Thị B.md'), raw)
    const store = new VaultStore(dir); await store.load()
    const f = store.get('Người/Lê Thị B.md')!
    await writeNote(store, 'Người/Lê Thị B.md', { ...f.note!.data, zalo: '0911' }, f.note!.body, 'Sửa người Lê Thị B', new Date(), f.mtimeMs)
    const out = await readFile(join(dir, 'Người/Lê Thị B.md'), 'utf8')
    console.log('M1 file after the save:\n' + out)
    expect(out).toBe(raw.replace('"0909"', '"0911"'))
  } finally { await rm(top, { recursive: true, force: true }) }
})
