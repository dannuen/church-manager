// T-88 (T-86 findings 1, 2, 5): the phone, email and custom-date boxes change only what the pastor typed.
import { boxText, boxOthers, boxValue } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, k: string, kind: 'phones' | 'emails' | 'dates', edit: (box: string) => string) => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, [k]: boxValue(n.data[k], kind, edit(boxText(n.data[k], kind))) }, n.body)
}

test('phone: changing only the label keeps the number (a YAML number) and the other key', () => {
  const raw = '---\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: số của mẹ\n---\n'
  expect(boxText(parseNote(raw).data.dien_thoai, 'phones')).toBe('Nhà: 901234567')
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('Nhà', 'Di động'))).toBe(raw.replace('Nhà', 'Di động'))
})

test('phone: changing only the number keeps the label and the other key; the number is what was typed', () => {
  const raw = '---\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: x\n---\n'
  expect(parseNote(save(raw, 'dien_thoai', 'phones', () => 'Nhà: 0902 000 111')).data.dien_thoai).toEqual([{ nhan: 'Nhà', so: '0902 000 111', ghi: 'x' }])
})

test('phone: a line with no label left drops only the label', () => {
  const raw = '---\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: x\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', () => '901234567')).toBe('---\ndien_thoai:\n  - so: 0901234567\n    ghi: x\n---\n')
})

test('phone: one number, not a list, stays as written; with a line added it is the first item, as written', () => {
  const n = parseNote('---\ndien_thoai: 0901234567\n---\n')
  expect(boxText(n.data.dien_thoai, 'phones')).toBe('')
  expect(boxOthers(n.data.dien_thoai, 'phones')).toEqual([901234567])
  expect(boxValue(n.data.dien_thoai, 'phones', '')).toBe(901234567)
  expect(save('---\ndien_thoai: 0901234567\n---\n', 'dien_thoai', 'phones', () => 'Di động: 0987')).toBe('---\ndien_thoai:\n  - 0901234567\n  - nhan: Di động\n    so: "0987"\n---\n')
})

test('phone: a value on two lines and a plain-text item stay as they were, in their place', () => {
  const raw = '---\ndien_thoai:\n  - nhan: A\n    so: "1"\n  - nhan: Hai dòng\n    so: |\n      0901\n      0902\n  - 0903 333\n  - nhan: B\n    so: "2"\n---\n'
  const n = parseNote(raw)
  expect(boxText(n.data.dien_thoai, 'phones')).toBe('A: 1\nB: 2')
  expect(save(raw, 'dien_thoai', 'phones', b => b + '\nC: 3')).toBe(raw.replace('    so: "2"\n', '    so: "2"\n  - nhan: C\n    so: "3"\n'))
})

test('email: an untouched item keeps its quotes; one email not in a list stays a scalar unless a line is added', () => {
  const raw = '---\nemail:\n  - "a:b@example.com"\n  - 12345\n  - c@d.e\n---\n'
  expect(save(raw, 'email', 'emails', b => b.replace('c@d.e', 'x@y.z'))).toBe(raw.replace('c@d.e', 'x@y.z'))
  const one = '---\nemail: "0123@example.com"\n---\n'
  expect(boxValue(parseNote(one).data.email, 'emails', '  ')).toBe('0123@example.com')
  expect(save(one, 'email', 'emails', () => 'moi@example.com')).toBe('---\nemail:\n  - "0123@example.com"\n  - moi@example.com\n---\n')
})

test('date: changing only the name keeps a year written as a number and the other key; changing only the date keeps the name', () => {
  const raw = '---\nngay_rieng:\n  - ten: Năm\n    ngay: 2010\n    ghi_chu: \'có "nháy"\'\n---\n'
  expect(save(raw, 'ngay_rieng', 'dates', b => b.replace('Năm', 'Năm cưới'))).toBe(raw.replace('ten: Năm', 'ten: Năm cưới'))
  expect(parseNote(save(raw, 'ngay_rieng', 'dates', () => 'Năm: 2011-02')).data.ngay_rieng).toEqual([{ ten: 'Năm', ngay: '2011-02', ghi_chu: 'có "nháy"' }])
})

test('a deleted line drops only that item; a new line is a new item', () => {
  const raw = '---\ndien_thoai:\n  - nhan: A\n    so: 01\n  - nhan: B\n    so: 02\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', () => 'B: 2\nC: 03')).toBe('---\ndien_thoai:\n  - nhan: B\n    so: 02\n  - nhan: C\n    so: "03"\n---\n')
})
