// T-96: a save keeps the old file's own lines for every part it did not change; the guard still refuses a broken result.
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'

const save = (raw: string, f: (d: any) => any, body?: string) => { const n = parseNote(raw); return serializeNote(n, f(n.data), body ?? n.body) }
const set = (k: string, v: unknown) => (d: any) => ({ ...d, [k]: v })

const styles: [string, string][] = [
  ['empty slot', '---\nho_ten: A\nten_goi: An\nngay_sinh: \n---\nThân.\n'],
  ['trailing spaces', '---\nho_ten: A\nten_goi: An\ndia_chi: 12 Lê Lợi  \n---\nThân.\n'],
  ['list not indented', '---\nho_ten: A\nten_goi: An\ntags:\n- nguoi\n- tin-huu\n---\nThân.\n'],
  ['flow list, no spaces', '---\nho_ten: A\nten_goi: An\ntags: [nguoi,tin-huu]\n---\nThân.\n'],
  ['folded text', '---\nho_ten: A\nten_goi: An\nghi_chu: >\n  dòng một,\n  dòng hai.\n---\nThân.\n'],
  ['wrapped long text', '---\nho_ten: A\nten_goi: An\nghi_chu: một hai ba\n  bốn năm.\n---\nThân.\n'],
  ['lined-up values and far comments', '---\nho_ten:    A          # tên\nten_goi:   An\n\n\n# --- liên lạc ---\nemail:     a@b.c\n---\nThân.\n'],
  ['4-space indent', '---\nho_ten: A\nten_goi: An\nban:\n    truong: "[[B]]"\n    pho: "[[C]]"\n---\nThân.\n'],
]

describe('an untouched key keeps its own lines', () => {
  for (const [name, raw] of styles) {
    for (const eol of ['\n', '\r\n']) {
      const r = raw.replace(/\n/g, eol)
      test(`${name} (${eol === '\n' ? 'LF' : 'CRLF'}): change Tên gọi`, () => expect(save(r, set('ten_goi', 'Hai'))).toBe(r.replace(/ten_goi: +An/, 'ten_goi: Hai'))) // the changed line is the library's
      test(`${name} (${eol === '\n' ? 'LF' : 'CRLF'}): change only the body`, () => expect(save(r, d => d, 'Mới.' + eol)).toBe(r.replace('Thân.' + eol, 'Mới.' + eol)))
      test(`${name} (${eol === '\n' ? 'LF' : 'CRLF'}): add a field goes at the end of the top part`, () =>
        expect(save(r, set('lop', 'Giáo lý'))).toBe(r.replace(eol + '---' + eol + 'Thân', eol + 'lop: Giáo lý' + eol + '---' + eol + 'Thân')))
    }
  }
})

test('a comment line above a cleared field stays (T-95 F7, D1)', () => {
  const raw = '---\nho_ten: A\n\n# --- liên lạc ---\ndia_chi: 12 Lê Lợi\nten_goi: An\n---\n'
  expect(save(raw, ({ dia_chi, ...d }: any) => d)).toBe('---\nho_ten: A\n\n# --- liên lạc ---\nten_goi: An\n---\n')
})

test('a changed list keeps the lines of its untouched items; a new item takes the old indent', () => {
  const raw = '---\nho_ten: A\ndien_thoai:\n- nhan:   Nhà\n  so:     "0901 111 111"      # bàn\n- nhan: Di động\n  so: "0902 222 222"\n---\n'
  const n = parseNote(raw), ph = n.data.dien_thoai as any[]
  expect(serializeNote(n, { ...n.data, dien_thoai: [ph[0], { ...ph[1], nhan: 'Zalo' }] }, n.body)).toBe(raw.replace('Di động', 'Zalo'))
  expect(serializeNote(n, { ...n.data, dien_thoai: [...ph, { nhan: 'Mới', so: '0999' }] }, n.body))
    .toBe(raw.replace('---\n', '').replace('"0902 222 222"\n', '"0902 222 222"\n- nhan: Mới\n  so: "0999"\n').replace(/^/, '---\n'))
})

test('mixed line endings: each untouched line keeps its own; a changed line takes the ending of the line it replaces', () => {
  const raw = '---\r\nho_ten: A\r\nten_goi: An\ndia_chi: 12 Lê Lợi\r\n---\r\nThân.\r\n'
  expect(save(raw, set('ten_goi', 'Hai'))).toBe(raw.replace('ten_goi: An', 'ten_goi: Hai'))
  expect(save(raw, set('ho_ten', 'B'))).toBe(raw.replace('ho_ten: A', 'ho_ten: B'))
})

test('the guard still refuses a broken result (last line of defence)', () => {
  const o = parseNote('---\na: "1"\n# quan trọng\nb: 2\n\n\nc: 3\n---\n')
  const want = { ...o.data, c: 4 }
  expect(writeGuard(o, want, o.body, '---\na: "1"\n# quan trọng\nb: 2\n\n\nc: 4\n---\n')).toBe(true)
  expect(writeGuard(o, want, o.body, '---\na: \'1\'\n# quan trọng\nb: 2\n\n\nc: 4\n---\n')).toBe(false) // untouched quotes
  expect(writeGuard(o, want, o.body, '---\na: "1"\nb: 2\n\n\nc: 4\n---\n')).toBe(false) // a comment line lost
  expect(writeGuard(o, want, o.body, '---\na: "1"\n# quan trọng\nb: 2\nc: 4\n---\n')).toBe(false) // blank lines lost
  expect(writeGuard(o, want, o.body, '---\r\na: "1"\r\n# quan trọng\r\nb: 2\r\n\r\n\r\nc: 4\r\n---\r\n')).toBe(false) // line endings
  expect(writeGuard(o, want, o.body, '---\na: "1"\n# quan trọng\nb: 2\n\n\nc: 5\n---\n')).toBe(false) // wrong value
})

test('a value shared with an untouched key is still refused, now as note_unsafe', () => {
  const raw = '---\ndien_thoai:\n  - &p\n    nhan: Nhà\n    so: "0901 234 567"\nchinh: *p\n---\n'
  const n = parseNote(raw), ph = n.data.dien_thoai as any[]
  expect(() => serializeNote(n, { ...n.data, dien_thoai: [{ ...ph[0], nhan: 'Quê' }] }, n.body)).toThrow('note_unsafe')
})
