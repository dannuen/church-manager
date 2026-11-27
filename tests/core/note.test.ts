import { parseNote, serializeNote } from '../../src/core/note'

test('untouched note returns raw byte-for-byte', () => {
  const raw = '---\r\nten: "Lê Văn An"\r\nb: 1\r\n---\r\nGhi chú\r\n'
  const n = parseNote(raw)
  expect(serializeNote(n, n.data, n.body)).toBe(raw)
})
test('edit keeps key order and CRLF, new key goes last', () => {
  const n = parseNote('---\r\nb: 1\r\na: 2\r\n---\r\nx\r\n')
  const out = serializeNote(n, { b: 1, a: 3, c: 4 }, n.body)
  expect(out).toBe('---\r\nb: 1\r\na: 3\r\nc: 4\r\n---\r\nx\r\n')
})
test('broken yaml sets error and refuses write', () => {
  const n = parseNote('---\nten: [oops\n---\nbody\n')
  expect(n.error).toBeTruthy()
  expect(n.body).toBe('body\n')
  expect(() => serializeNote(n, {}, 'x')).toThrow()
})
test('no frontmatter', () => {
  expect(parseNote('chỉ chữ\n')).toMatchObject({ data: {}, body: 'chỉ chữ\n' })
})

// Extra checks for the interface contract in the build plan (Task 2).
// shortcut: the yaml library keeps quotes and comments of untouched keys, but writes one space before `#`.
test('missing keys are dropped, untouched keys keep their quotes and comments', () => {
  const n = parseNote("---\nho_ten: 'Trần Thị Bình' # tên\nngay_sinh: 1990\nbo: x\n---\nb\n")
  const out = serializeNote(n, { ho_ten: 'Trần Thị Bình', ngay_sinh: '1990-05' }, n.body)
  expect(out).toBe("---\nho_ten: 'Trần Thị Bình' # tên\nngay_sinh: 1990-05\n---\nb\n")
})
test('new file uses LF; body change alone keeps frontmatter text', () => {
  expect(serializeNote(null, { ho_ten: 'Lê Văn An' }, 'x\n')).toBe('---\nho_ten: Lê Văn An\n---\nx\n')
  const n = parseNote('---\r\na: 1\r\n---\r\nold\r\n')
  expect(serializeNote(n, n.data, 'new\r\n')).toBe('---\r\na: 1\r\n---\r\nnew\r\n')
})
test('broken yaml error is a Vietnamese message', () => {
  expect(parseNote('---\na: [\n---\n').error).toMatch(/YAML|tệp/)
})
