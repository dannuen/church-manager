// T-92 (T-91 must-fix 1, 2, 3 and optional 5): keys YAML reads as numbers, items reached through an alias,
// and box lines added or deleted in the same save as a change to an item with no label or no name.
import { boxText, boxValue } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, k: string, kind: 'phones' | 'dates', edit: (box: string) => string) => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, [k]: boxValue(n.data[k], kind, edit(boxText(n.data[k], kind))) }, n.body)
}
const both = (s: string) => [s, s.replace(/\n/g, '\r\n')]

// ---- must-fix 1: a key written as a number, true or 1.5 is changed in place, never doubled ----
for (const raw of both('---\nma: 007 # giữ\n2023: ["[[Lê Thị Mai]]", "[[Trần B]]"] # ban chấp sự\n2024:\n  - "[[Lê Thị Mai]]"\ntrue: cũ\n1.5: cũ\n---\nThân.\n')) {
  test(`keys YAML reads as a number or yes/no are changed in place (${raw.includes('\r') ? 'CRLF' : 'LF'})`, () => {
    const n = parseNote(raw), d = n.data as any
    const out = serializeNote(n, { ...d, 2023: ['[[Lê Thị Mai Anh]]', '[[Trần B]]'], 2024: ['[[Lê Thị Mai Anh]]'], true: 'mới', 1.5: 'mới' }, n.body)
    expect(out).toBe(raw.replace(/Lê Thị Mai\]/g, 'Lê Thị Mai Anh]').replace('true: cũ', 'true: mới').replace('1.5: cũ', '1.5: mới'))
  })
}

test('a number key inside a map is changed in place too', () => {
  const raw = '---\nban:\n  2023: "[[A]]" # năm\n  x: 1\n---\n'
  const n = parseNote(raw)
  expect(serializeNote(n, { ban: { 2023: '[[B]]', x: 1 } }, n.body)).toBe('---\nban:\n  2023: "[[B]]" # năm\n  x: 1\n---\n')
})

test('a number key is deleted in place', () => {
  const raw = '---\na: 1\n2020: năm\nb: 2\n---\n'
  const n = parseNote(raw)
  expect(serializeNote(n, { a: 1, b: 2 }, n.body)).toBe('---\na: 1\nb: 2\n---\n')
})

test('a key spelled another way than its read value (True) is still changed in place when it is the only one', () => {
  const raw = '---\nTrue: cũ\nx: 1\n---\n'
  const n = parseNote(raw)
  expect(serializeNote(n, { true: 'mới', x: 1 }, n.body)).toBe('---\nTrue: mới\nx: 1\n---\n')
})

test('two keys that read as one key (2023 and "2023"): a save is refused, never written with a dead value', () => {
  const raw = '---\n2023: cũ\n"2023": cũ hơn\nx: 1\n---\n'
  const n = parseNote(raw)
  expect(() => serializeNote(n, { ...n.data, 2023: 'mới' }, n.body)).toThrow('note_has_error')
})

// ---- must-fix 2: an item reached through an alias keeps its own text (the leading 0) ----
test('phones under an alias (dien_thoai: *p): change a label; the number keeps its 0', () => {
  const raw = '---\nso_mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\ndien_thoai: *p\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('Nhà', 'Quê'))).toBe(
    '---\nso_mau: &p\n  - nhan: Nhà\n    so: 0901234567\n    ghi: mẹ\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n    ghi: mẹ\n---\n')
})

test('a phone item that is an alias (- *p): change its label; the number keeps its 0', () => {
  const raw = '---\ngoc: &p\n  nhan: Nhà\n  so: 0901234567\n  ghi: mẹ\ndien_thoai:\n  - *p\n  - nhan: B\n    so: 0281234567\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('Nhà', 'Quê'))).toBe(
    '---\ngoc: &p\n  nhan: Nhà\n  so: 0901234567\n  ghi: mẹ\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n    ghi: mẹ\n  - nhan: B\n    so: 0281234567\n---\n')
})

test('an anchor that another alias still uses keeps its &p', () => {
  const raw = '---\ngoc: &p\n  nhan: Nhà\n  so: 0901234567\ndien_thoai:\n  - *p\nkhac: *p\n---\n'
  const out = save(raw, 'dien_thoai', 'phones', b => b.replace('Nhà', 'Quê'))
  expect(out).toContain('goc: &p\n')
  expect(out).toContain('khac: *p\n')
  expect(out).toContain('  - nhan: Quê\n    so: 0901234567\n')
})

// ---- must-fix 3: a line added or deleted in the same save keeps the changed item's other keys ----
test('a line is added AND the number of a phone with no label changes: its other key stays', () => {
  const raw = '---\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n  - nhan: B\n    so: "2"\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('111 111', '111 112') + '\nMới: 0903')).toBe(
    '---\ndien_thoai:\n  - so: "0901 111 112"\n    ghi: số của mẹ\n  - nhan: B\n    so: "2"\n  - nhan: Mới\n    so: "0903"\n---\n')
})

test('a new line typed ABOVE a changed phone with no label: the unlabelled line, not the new one, keeps the other key', () => {
  const raw = '---\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n---\n'
  expect(parseNote(save(raw, 'dien_thoai', 'phones', b => 'Mới: 0903\n' + b.replace('111 111', '111 112'))).data.dien_thoai).toEqual([
    { nhan: 'Mới', so: '0903' }, { so: '0901 111 112', ghi: 'số của mẹ' },
  ])
})

test('a line is deleted AND a phone with no label changes: its other key stays', () => {
  const raw = '---\ndien_thoai:\n  - nhan: A\n    so: "1"\n  - so: "0901"\n    ghi: mẹ\n---\n'
  expect(parseNote(save(raw, 'dien_thoai', 'phones', () => '0902')).data.dien_thoai).toEqual([{ so: '0902', ghi: 'mẹ' }])
})

test('a line is added AND the date of a date with no name changes: it stays a date and keeps its other key', () => {
  const raw = '---\nngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n---\n'
  expect(save(raw, 'ngay_rieng', 'dates', () => '2010-05-21\nCưới: 2012-01-01')).toBe(
    '---\nngay_rieng:\n  - ngay: 2010-05-21\n    lap_lai: true\n  - ten: Cưới\n    ngay: 2012-01-01\n---\n')
})

// T-94: the name and the date both changed, so the line shares nothing with the old item and takes none of its hidden keys.
test('a date with a name: the pastor removes the name and changes the date; it is saved as a new date', () => {
  const raw = '---\nngay_rieng:\n  - ten: Cưới\n    ngay: 2010-05-20\n    lap_lai: true\n---\n'
  expect(save(raw, 'ngay_rieng', 'dates', () => '2010-05-21')).toBe('---\nngay_rieng:\n  - ngay: 2010-05-21\n---\n')
})

test('a new line with only a date is a date; a new line with only words is a name', () => {
  expect(boxValue(undefined, 'dates', '2012-01-01\nKỷ niệm')).toEqual([{ ngay: '2012-01-01' }, { ten: 'Kỷ niệm' }])
})
