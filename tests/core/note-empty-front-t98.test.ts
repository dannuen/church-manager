// T-98 must-fix 1 (T-97 finding 1): when the data did not change, the old top part stays byte for byte.
import { parseNote, serializeNote } from '../../src/core/note'

const bodyOnly = (raw: string, add = 'Thêm.\n') => { const n = parseNote(raw); return serializeNote(n, structuredClone(n.data), n.body + add) }

describe('T-98: a body-only save keeps the top part as it was', () => {
  const tops: [string, string][] = [
    ['empty', '---\n---\n'],
    ['empty, CRLF', '---\r\n---\r\n'],
    ['only blank lines', '---\n\n\n---\n'],
    ['only a comment', '---\n# mẫu ghi chú nhóm\n---\n'],
    ['--- lines ending in spaces', '---  \n--- \n'],
    ['BOM and empty', '﻿---\n---\n'],
    ['JSON top part', '---\n{"ho_ten": "A", "tags": ["a","b"]}\n---\n'],
    ['|+ text last, blank lines after', '---\nho_ten: A\nghi_chu: |+\n  a\n\n\n---\n'],
  ]
  for (const [name, front] of tops) test(name, () => {
    const raw = front + 'Gặp [[Lê Thị B]].\n'
    expect(bodyOnly(raw)).toBe(raw + 'Thêm.\n')
  })
  test('empty top part with no last line ending gets one before a new body', () => {
    expect(bodyOnly('---\n---', 'Thân.\n')).toBe('---\n---\nThân.\n')
    expect(bodyOnly('---\r\n---', 'Thân.\r\n')).toBe('---\r\n---\r\nThân.\r\n')
  })
  test('no top part at all: only the body changes', () => {
    expect(bodyOnly('Gặp [[Lê Thị B]].\n')).toBe('Gặp [[Lê Thị B]].\nThêm.\n')
    expect(bodyOnly('﻿Gặp.\n')).toBe('﻿Gặp.\nThêm.\n')
  })
  test('adding a field to an empty top part still works', () => {
    const n = parseNote('---\n---\nThân.\n')
    expect(parseNote(serializeNote(n, { nghe: 'may' }, n.body)).data).toEqual({ nghe: 'may' })
  })
})
