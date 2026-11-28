// T-85 (T-83 finding 4, P3/P9): a changed list keeps the text of the items that did not change.
import { parseNote, serializeNote } from '../../src/core/note'

const raw = '---\nho_ten: Số Một\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n  - nhan: Cũ\n    so: "0902"\n---\n'

test('adding an item keeps an untouched item with an unquoted leading-0 number as written', () => {
  const n = parseNote(raw)
  const phones = n.data.dien_thoai as unknown[]
  const out = serializeNote(n, { ...n.data, dien_thoai: [...phones, { nhan: 'Di động', so: '0987' }] }, n.body)
  expect(out).toContain('so: 0901234567')
  expect(out).toContain('so: "0902"')
  expect(parseNote(out).data.dien_thoai).toEqual([...phones, { nhan: 'Di động', so: '0987' }])
})

test('dropping the first item keeps the second as written, with no keys moved', () => {
  const n = parseNote(raw)
  const out = serializeNote(n, { ...n.data, dien_thoai: [(n.data.dien_thoai as unknown[])[1]] }, n.body)
  expect(out).toBe('---\nho_ten: Số Một\ndien_thoai:\n  - nhan: Cũ\n    so: "0902"\n---\n')
})

// T-88 (T-86 findings 1, 2): a changed item keeps the text of its parts that did not change.
test('changing only the label of a number phone keeps its number text and its other key', () => {
  const n = parseNote('---\nho_ten: Số Bốn\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: số của mẹ\n---\n')
  const [p] = n.data.dien_thoai as Record<string, unknown>[]
  const out = serializeNote(n, { ...n.data, dien_thoai: [{ ...p, nhan: 'Di động' }] }, n.body)
  expect(out).toBe('---\nho_ten: Số Bốn\ndien_thoai:\n  - nhan: Di động\n    so: 0901234567\n    ghi: số của mẹ\n---\n')
})

test('one value that becomes the first item of a list keeps its own text', () => {
  const n = parseNote('---\ndien_thoai: 0901234567\nemail: "0123"\n---\n')
  const out = serializeNote(n, { ...n.data, dien_thoai: [n.data.dien_thoai, { nhan: 'Di động', so: '0987' }], email: [n.data.email, 'a@b.c'] }, n.body)
  expect(out).toBe('---\ndien_thoai:\n  - 0901234567\n  - nhan: Di động\n    so: "0987"\nemail:\n  - "0123"\n  - a@b.c\n---\n')
})

test('an anchor shared with another key: the dropped anchor item is printed afresh, and reads back right', () => {
  const n = parseNote('---\nmuc:\n  - &x Mục sư\n  - b\nchinh: *x\n---\nThân.\n')
  const next = { ...n.data, muc: ['b', 'c'] }
  const out = serializeNote(n, next, n.body)
  expect(parseNote(out).data).toEqual(next)
  expect(parseNote(out).body).toBe('Thân.\n')
})

test('an in-place change under an anchor that another key uses still reads back as the saved data', () => {
  const n = parseNote('---\na: &x\n  n: 1\nb: *x\n---\n')
  const next = { ...n.data, a: { n: 2 } }
  expect(parseNote(serializeNote(n, next, n.body)).data).toEqual(next)
})
