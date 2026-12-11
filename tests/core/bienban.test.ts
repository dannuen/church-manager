// Biên bản rules (docs/plans/plan-8.md decision 13). Pure core: no files, no Electron.
import { listBienBan, bbSections, bbDecisions, setBBSection, newBBNote, bbBase, bbMonth, BB_DIR } from '../../src/core/bienban'
import type { NoteRec } from '../../src/core/records'

const note = (month: string, body: string): NoteRec => ({ rel: `${BB_DIR}/${bbBase(month)}.md`, name: bbBase(month), data: { thang: month }, body, mtimeMs: 1 })
const BODY = '## Tóm tắt\nHọp thường kỳ.\n\n## Quyết định\n- Sửa mái nhà thờ\n- \n* Mua đàn mới\n\n## Việc cần làm\n- [ ] Gọi thợ\n- [x] Báo Hội Thánh\n'

test('bbBase and bbMonth: the file name of a month and back; other names are null', () => {
  expect(bbBase('2025-03')).toBe('2025-03 Biên bản họp BCS')
  expect(bbMonth('2025-03 Biên bản họp BCS.pdf')).toBe('2025-03')
  expect(bbMonth('2025-03 Biên bản họp BCS.md'.normalize('NFD'))).toBe('2025-03')
  for (const n of ['ghi chú.pdf', '2026-13 Biên bản họp BCS.pdf', '2025-03 Biên bản họp BCS (2).pdf']) expect(bbMonth(n)).toBeNull()
})

test('listBienBan pairs a PDF and its note, keeps a PDF-only and a note-only month, oldest first, skips other names', () => {
  const files = [`${BB_DIR}/2025-03 Biên bản họp BCS.pdf`, `${BB_DIR}/2025-01 Biên bản họp BCS.pdf`, `${BB_DIR}/ghi chú.pdf`,
    `${BB_DIR}/2026-13 Biên bản họp BCS.pdf`, `${BB_DIR}/2025-03 Biên bản họp BCS.md`, 'Tài liệu/Thư gửi/2025-04 Biên bản họp BCS.pdf'].map(rel => ({ rel }))
  const items = listBienBan(files, [note('2025-03', BODY), note('2025-02', '')])
  expect(items.map(i => [i.month, !!i.pdf, !!i.note])).toEqual([['2025-01', true, false], ['2025-02', false, true], ['2025-03', true, true]])
  expect(items[2]!.pdf).toBe(`${BB_DIR}/2025-03 Biên bản họp BCS.pdf`)
})

test('bbSections reads the three sections as written; bbDecisions reads 2 items and skips a blank one', () => {
  expect(bbSections(BODY)).toEqual({ summary: 'Họp thường kỳ.', decisions: '- Sửa mái nhà thờ\n- \n* Mua đàn mới', todo: '- [ ] Gọi thợ\n- [x] Báo Hội Thánh' })
  expect(bbDecisions(BODY)).toEqual(['Sửa mái nhà thờ', 'Mua đàn mới'])
  expect(bbSections('')).toEqual({ summary: '', decisions: '', todo: '' })
  // a heading with spaces around and a ### line inside a section
  expect(bbSections('  ##  Quyết định  \r\n- A\r\n### chi tiết\r\n- B\r\n# Khác\r\n- C\r\n').decisions).toBe('- A\n### chi tiết\n- B')
})

test('setBBSection: the same text keeps the body byte for byte; only the edited section changes', () => {
  expect(setBBSection(BODY, 'summary', 'Họp thường kỳ.')).toBe(BODY)
  expect(setBBSection(BODY, 'decisions', '- Sửa mái nhà thờ\n- \n* Mua đàn mới\n\n')).toBe(BODY)
  const out = setBBSection(BODY, 'summary', 'Họp bất thường.\nCó 9 người.')
  expect(out).toBe(BODY.replace('Họp thường kỳ.', 'Họp bất thường.\nCó 9 người.'))
})

test('setBBSection keeps a CRLF body and the other sections byte for byte', () => {
  const crlf = BODY.replace(/\n/g, '\r\n')
  const out = setBBSection(crlf, 'todo', '- [x] Gọi thợ')
  expect(out).toBe(crlf.replace('- [ ] Gọi thợ\r\n- [x] Báo Hội Thánh\r\n', '- [x] Gọi thợ\r\n'))
  expect(out.split('## Việc cần làm')[0]).toBe(crlf.split('## Việc cần làm')[0])
})

test('setBBSection puts a missing heading in order Tóm tắt, Quyết định, Việc cần làm, else at the end', () => {
  const two = '## Tóm tắt\nA\n\n## Việc cần làm\n- [ ] B\n'
  expect(setBBSection(two, 'decisions', '- Mới')).toBe('## Tóm tắt\nA\n\n## Quyết định\n- Mới\n\n## Việc cần làm\n- [ ] B\n')
  expect(setBBSection('## Tóm tắt\nA', 'todo', '- [ ] C')).toBe('## Tóm tắt\nA\n\n## Việc cần làm\n- [ ] C\n')
  expect(setBBSection('', 'summary', 'X')).toBe('## Tóm tắt\nX\n')
})

test('setBBSection refuses a line that starts with # or ## (BB_NOTE); ### is fine', () => {
  expect(() => setBBSection(BODY, 'summary', 'a\n## Quyết định')).toThrow('BB_NOTE')
  expect(() => setBBSection(BODY, 'summary', '# x')).toThrow('BB_NOTE')
  expect(setBBSection(BODY, 'summary', '### Chi tiết')).toContain('## Tóm tắt\n### Chi tiết\n\n## Quyết định')
})

test('newBBNote: thang and three empty sections; a todo as written', () => {
  expect(newBBNote('2026-12')).toEqual({ data: { thang: '2026-12' }, body: '## Tóm tắt\n\n## Quyết định\n\n## Việc cần làm\n' })
  expect(bbSections(newBBNote('2026-12').body)).toEqual({ summary: '', decisions: '', todo: '' })
})
