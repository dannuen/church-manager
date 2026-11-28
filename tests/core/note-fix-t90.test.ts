// T-90 (T-89 findings 1, 2): .inf / .nan read back as equal; the anchor fallback keeps untouched text; hand-written items keep their keys.
import { boxText, boxValue } from '../../src/core/people'
import { parseNote, serializeNote } from '../../src/core/note'

const save = (raw: string, k: string, kind: 'phones' | 'dates', edit: (box: string) => string) => {
  const n = parseNote(raw)
  return serializeNote(n, { ...n.data, [k]: boxValue(n.data[k], kind, edit(boxText(n.data[k], kind))) }, n.body)
}

for (const odd of ['.inf', '-.inf', '.nan']) {
  test(`a file holding ${odd}: changing Zalo changes only the Zalo line`, () => {
    const raw = `---\nma: 007 # giữ\ndiem: ${odd}\ndien_thoai: 0901234567\nla: [a, b]\nzalo: "0909"\n---\nThân.\n`
    const n = parseNote(raw)
    expect(serializeNote(n, { ...n.data, zalo: '0911' }, n.body)).toBe(raw.replace('"0909"', '"0911"'))
  })
}

test('an edit of an anchored item: the alias becomes a copy, every other key keeps its text and place', () => {
  const raw = '---\nma: 007 # giữ\ndien_thoai:\n  - &p\n    nhan: Nhà\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\nchinh: *p\n2020: năm\nla: [a, b] # ngang\n---\n'
  const n = parseNote(raw)
  const ph = n.data.dien_thoai as any[]
  const out = serializeNote(n, { ...n.data, dien_thoai: [{ ...ph[0], nhan: 'Quê' }, ph[1]] }, n.body)
  expect(out).toBe('---\nma: 007 # giữ\ndien_thoai:\n  - nhan: Quê\n    so: 0901234567\n  - nhan: B\n    so: 0281234567\nchinh:\n  nhan: Nhà\n  so: 0901234567\n2020: năm\nla: [a, b] # ngang\n---\n')
})

test('deleting an anchored item: its alias keeps the value as a copy', () => {
  const raw = '---\nmuc:\n  - &x Mục sư\n  - b\nchinh: *x\ndien_thoai: 0901234567\n---\n'
  const n = parseNote(raw)
  expect(serializeNote(n, { ...n.data, muc: ['b', 'c'] }, n.body)).toBe('---\nmuc:\n  - b\n  - c\nchinh: Mục sư\ndien_thoai: 0901234567\n---\n')
})

test('phone with no label: changing only the number keeps its other key and its quotes', () => {
  const raw = '---\ndien_thoai:\n  - so: "0901 111 111"\n    ghi: số của mẹ\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('111 111', '111 112'))).toBe(raw.replace('111 111', '111 112'))
})

test('phone whose label holds a colon: changing only the number keeps the label whole', () => {
  const raw = '---\ndien_thoai:\n  - nhan: "Nhà: cũ"\n    so: "0901"\n    ghi: mẹ\n---\n'
  expect(save(raw, 'dien_thoai', 'phones', b => b.replace('0901', '0902'))).toBe(raw.replace('0901', '0902'))
})

test('custom date with no name: changing only the date keeps it a date and keeps the other key', () => {
  const raw = '---\nngay_rieng:\n  - ngay: 2010-05-20\n    lap_lai: true\n---\n'
  expect(save(raw, 'ngay_rieng', 'dates', () => '2010-05-21')).toBe(raw.replace('05-20', '05-21'))
})

