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
