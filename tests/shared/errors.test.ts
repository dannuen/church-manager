import { plainError, encodeError } from '../../src/shared/errors'

// What ipcRenderer.invoke gives the screen when a main-process handler throws.
const fromMain = (e: unknown) => new Error(`Error invoking remote method 'church:x': Error: ${encodeError(e).message}`)

test('a known code shows its plain sentence from PLAN.md', () => {
  const r = plainError(fromMain(new Error('not_a_package')))
  expect(r.text).toBe('Thư mục này không phải là một Hội Thánh. Hãy chọn đúng thư mục "Hội Thánh <tên>" mà ứng dụng đã tạo, không chọn thư mục bên trong nó.')
  expect(r.retry).toBe(false)
  expect(plainError(fromMain(new Error('onedrive'))).text).toMatch(/^Không thể tạo Hội Thánh trong OneDrive\./)
  expect(plainError(fromMain(new Error('bad_list'))).retry).toBe(true)
})

test('links_not_fixed says the note was renamed and names the notes to repair', () => {
  const e = Object.assign(new Error('links_not_fixed'), { notes: ['Người/Lê Văn An.md', 'Gia đình/Họ Lê.md'] })
  const r = plainError(fromMain(e))
  expect(r.text).toBe('Ghi chú đã được đổi tên. Nhưng các ghi chú này vẫn dùng tên cũ: Lê Văn An, Họ Lê. Hãy đóng chương trình đang mở chúng (hoặc sửa ghi chú bị lỗi trong Obsidian) rồi bấm Thử lại.')
  expect(r.text).not.toMatch(/lỗi khi|thất bại|failed/i)
  expect(r.retry).toBe(true)
})

test('raw errors never reach the screen: they show the "any other error" sentence', () => {
  const other = 'Không làm được việc này. Không có gì bị mất. Hãy thử lại; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng.'
  let syntax: unknown
  try { JSON.parse('{x') } catch (e) { syntax = e }
  const enoent = Object.assign(new Error(`ENOENT: no such file or directory, mkdir 'C:\\Temp\\Hội Thánh ${'a'.repeat(300)}'`), { code: 'ENOENT' })
  for (const e of [syntax, enoent, new Error('exists_but_unknown'), 'text', null]) {
    const r = plainError(fromMain(e))
    expect(r.text).toBe(other)
    expect(r.retry).toBe(true)
  }
  expect(plainError(new TypeError('x is undefined')).text).toBe(other) // a renderer-side error
})

test('the same code reads differently for a new church and for a note', () => {
  expect(plainError(fromMain(new Error('exists'))).text).toMatch(/^Đã có thư mục Hội Thánh/)
  expect(plainError(fromMain(new Error('exists')), 'note').text).toBe('Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.')
  expect(plainError(fromMain(new Error('bad_name')), 'note').text).toMatch(/^Tên ghi chú/)
})

test('no sentence on the screen says "Vault" (Done check 9)', () => {
  const codes = ['not_a_package', 'exists', 'onedrive', 'bad_name', 'bad_path', 'bad_list', 'note_has_error', 'note_changed', 'not_found', 'note_locked', 'links_not_fixed', 'other']
  for (const code of codes) for (const kind of ['church', 'note'] as const)
    expect(plainError(fromMain(new Error(code)), kind).text).not.toMatch(/vault/i)
})
