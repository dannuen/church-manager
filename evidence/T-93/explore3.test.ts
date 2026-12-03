// T-93 first look: a line is deleted and another line's label changes in one save (not the proof).
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'
import { serializeNote as before92 } from './note-before-T92'
import { serializeNote as before88 } from '../T-89/note-before-T88'
import { serializeNote as before85 } from '../T-86/note-before-T85'
const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
const C: [string, string, BoxKind, string, (b: string) => string][] = [
  ['Q1 delete line 1, change the label of line 2 (numbers written without quotes)', 'dien_thoai', 'phones', 'dien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: 0901234567\n  - nhan: Nhà\n    so: 0281234567 # bàn\n    ghi: mẹ\n', b => b.split('\n')[1].replace('Nhà', 'Nhà riêng')],
  ['Q2 delete line 1, change the number of line 2 (hidden key ma: 007)', 'dien_thoai', 'phones', 'dien_thoai:\n  - nhan: Di động\n    so: "0901 234 567"\n  - nhan: Nhà\n    so: "0281 234 567"\n    ma: 007\n', () => 'Nhà: 0281 234 568'],
  ['Q3 delete date 1, change the name of date 2', 'ngay_rieng', 'dates', 'ngay_rieng:\n  - ten: Cưới # c1\n    ngay: 2010-05-20\n  - ten: Báp-têm\n    ngay: 2012-04-08 # c2\n    nam: 02012\n', () => 'Lễ báp-têm: 2012-04-08'],
  ['Q4 delete line 2 (middle), change the label of line 3', 'dien_thoai', 'phones', 'dien_thoai:\n  - nhan: A\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\n  - nhan: C\n    so: 0241234567\n', b => { const l = b.split('\n'); return l[0] + '\n' + l[2].replace('C', 'Cơ quan') }],
  ['Q5 flow list: delete item 1, change the label of item 2', 'dien_thoai', 'phones', 'dien_thoai: [{nhan: A, so: 0901234567}, {nhan: B, so: 0281234567}]\n', b => b.split('\n')[1].replace('B', 'Bàn')],
]
for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const) for (const [name, k, kind, yaml, edit] of C) test(`${en} ${name}`, () => {
  const raw = `---\nho_ten: Lê Thị B # tên\n${yaml}zalo: "0909"\n---\nThân bài.\n`.replace(/\n/g, eol)
  const n = parseNote(raw), box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out = { ...n.data, [k]: boxValue(n.data[k], kind, typed) }
  let s = `[${en} ${name}]\nbox before: ${JSON.stringify(box)}\nbox typed:  ${JSON.stringify(typed)}\nsaved value: ${JSON.stringify(out[k])}\n`
  for (const [who, fn] of [['now (667ceb3)', serializeNote], ['before T-92', before92], ['before T-88', before88], ['before T-85', before85]] as const) {
    let t: string
    try { t = fn(n, out, n.body) } catch (e: any) { t = 'REFUSED ' + e.message + '\n' }
    s += `--- ${who} ---\n${t.replace(/\r/g, '')}`
  }
  console.log(s)
})
