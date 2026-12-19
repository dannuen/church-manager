import { plainError, encodeError, changed } from '../../src/shared/errors'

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

test('the note bad_name sentence names every character checkName refuses (T-73)', () => {
  const t = plainError(fromMain(new Error('bad_name')), 'note').text
  for (const c of ['[', ']', '#', '|', '^', '<', '>', '"', '?', '*', '\\', 'Tab']) expect(t, c).toContain(c)
})

test('a saveMany that stopped part-way says what was saved; one that wrote nothing says nothing changed', async () => {
  const { plainManyError } = await import('../../src/shared/errors')
  const locked = (notes: string[]) => fromMain(Object.assign(new Error('note_locked'), { notes }))
  expect(plainManyError(locked(['Người/An.md', 'Danh sách/Trạng thái.md']), 5).text)
    .toBe('Đã lưu một phần. Một chương trình khác đang mở An, nên còn 2 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt.')
  expect(plainManyError(locked(['Người/An.md', 'Người/Bình.md']), 2).text).toMatch(/^Chưa có gì thay đổi\./)
  // Nothing written: only the first note is held; the rest were not reached, so they are not named as open (T-181).
  expect(plainManyError(locked(['Người/An.md', 'Thăm viếng/2026-12-04 An.md']), 2).text).toBe('Chưa có gì thay đổi. Một chương trình khác đang mở An. Hãy đóng chương trình đó rồi thử lại.')
  expect(plainManyError(fromMain(new Error('note_has_error')), 2).text).toMatch(/^Ghi chú này đang bị lỗi/)
})

test('manyLeft names the notes a stopped saveMany did not write, in order; nothing for other errors (T-449)', async () => {
  const { manyLeft } = await import('../../src/shared/errors')
  expect(manyLeft(fromMain(Object.assign(new Error('note_locked'), { notes: ['Roster/Lịch phục vụ/2028.md', 'Roster/Lịch phục vụ/2029.md'] }))))
    .toEqual(['Roster/Lịch phục vụ/2028.md', 'Roster/Lịch phục vụ/2029.md'])
  expect(manyLeft(fromMain(Object.assign(new Error('note_changed'), { notes: ['Người/An.md'] })))).toEqual(['Người/An.md'])
  expect(manyLeft(fromMain(new Error('note_has_error')))).toEqual([])
  expect(manyLeft('x')).toEqual([])
})

// An outside edit seen after part of the batch was written (T-77 "not checked"): never say nothing changed.
test('a saveMany stopped part-way by an outside edit says some files were saved and Thử lại finishes it', async () => {
  const { plainManyError } = await import('../../src/shared/errors')
  const changed = (notes?: string[]) => fromMain(Object.assign(new Error('note_changed'), notes ? { notes } : {}))
  const r = plainManyError(changed(['Người/Bình.md', 'Danh sách/Trạng thái.md']), 3)
  expect(r.text).toBe('Đã lưu một phần. Ghi chú Bình vừa được sửa bên ngoài ứng dụng nên ứng dụng dừng lại. Các tệp đã lưu vẫn được giữ. Hãy xem lại rồi bấm Thử lại để làm nốt.')
  expect(r.retry).toBe(true)
  expect(plainManyError(changed(), 3).text).toMatch(/chưa thay đổi gì/) // nothing written: the old sentence
  // The visit form has no Thử lại, only Lưu: its part-way sentence names Lưu (T-182 optional note 2).
  expect(plainManyError(changed(['Người/Bình.md', 'Danh sách/Trạng thái.md']), 3, 'Lưu').text).toMatch(/rồi bấm Lưu để làm nốt\.$/)
  const lockedPart = fromMain(Object.assign(new Error('note_locked'), { notes: ['Thăm viếng/2026-12-04 An.md'] }))
  expect(plainManyError(lockedPart, 2, 'Lưu').text).toBe('Đã lưu một phần. Một chương trình khác đang mở 2026-12-04 An, nên còn 1 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Lưu để làm nốt.')
  expect(plainError(changed(['Người/Bình.md'])).text).toMatch(/chưa thay đổi gì/) // a single save keeps its sentence
})

// gop-y-1 decision 6: a first-pass outside edit names the note and says nothing changed; the button finishes it.
test('a saveMany refused in its first pass by an outside edit names that note and says nothing changed', async () => {
  const { plainManyError } = await import('../../src/shared/errors')
  const e = fromMain(Object.assign(new Error('note_changed'), { notes: ['Gia đình/Gia đình Bình.md', 'Gia đình/Gia đình An.md', 'Gia đình/Gia đình Cúc.md'] }))
  const r = plainManyError(e, 3, 'Lưu')
  expect(r.text).toBe('Chưa có gì thay đổi. Ghi chú Gia đình Bình vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Lưu.')
  expect(r.retry).toBe(true)
  expect(plainManyError(e, 3).text).toMatch(/rồi bấm Thử lại\.$/)
})

test('EARLY_MOVE names the family and the date; on the family page it does not speak of unticking', async () => {
  const { EARLY_MOVE } = await import('../../src/shared/errors')
  expect(EARLY_MOVE('Gia đình An', '2026-05')).toEqual({ text: 'Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của Gia đình An (2026-05). Hãy gõ một ngày từ 2026-05 trở về sau, hoặc bỏ chọn gia đình đó.', retry: false })
  expect(EARLY_MOVE('Gia đình An', '2026-05', false).text).toBe('Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của Gia đình An (2026-05). Hãy gõ một ngày từ 2026-05 trở về sau.')
})

test('EARLY_MOVE_EDIT (T-342): family Sửa has no date box, so it points to Đổi Chi phái', async () => {
  const { EARLY_MOVE_EDIT } = await import('../../src/shared/errors')
  expect(EARLY_MOVE_EDIT('Gia đình Hẹn', '2099-01')).toEqual({ text: 'Lịch sử Chi phái của Gia đình Hẹn có ngày 2099-01, sau tháng này, nên ở đây không chọn được Chi phái. Hãy để ô Chi phái là "Chưa có Chi phái", rồi bấm Đổi Chi phái trên trang gia đình và gõ một ngày từ 2099-01 trở về sau.', retry: false })
})

test('note_unsafe (T-96): says the truth, that nothing was saved, that the typed text is kept, and names the note', async () => {
  const { plainManyError } = await import('../../src/shared/errors')
  const one = plainError(fromMain(Object.assign(new Error('note_unsafe'), { notes: ['Người/Võ Thị Neo.md'] })), 'note')
  expect(one.text).toBe('Chưa lưu gì. Ứng dụng không lưu được ghi chú Võ Thị Neo một cách an toàn, vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa ghi chú này trong Obsidian.')
  expect(one.text).not.toMatch(/bị lỗi/)
  expect(one.retry).toBe(false)
  const many = plainManyError(fromMain(Object.assign(new Error('note_unsafe'), { notes: ['Người/Võ Thị Neo.md', 'Người/An.md', 'Người/Bình.md'] })), 20)
  expect(many.text).toBe('Chưa lưu gì. Ứng dụng không lưu được 3 ghi chú một cách an toàn (ghi chú đầu tiên là Võ Thị Neo), vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa các ghi chú này trong Obsidian.')
  expect(plainError(fromMain(new Error('note_unsafe')), 'note').text).toContain('ghi chú này một cách an toàn')
})

test('changed: only the outside-edit refusal, not a held file or another error (T-136)', () => {
  expect(changed(fromMain(new Error('note_changed')))).toBe(true)
  expect(changed(fromMain(Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY' })))).toBe(false)
  expect(changed(fromMain(new Error('note_has_error')))).toBe(false)
  expect(changed(new Error('cm:note_changed_later'))).toBe(false)
  expect(changed('note_changed')).toBe(false)
})

test('T-138: an outside-edit refusal on an edit form also says what a second Lưu does; other wordings unchanged', () => {
  const e = fromMain(new Error('note_changed'))
  const base = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
  expect(plainError(e, 'edit')).toEqual({ text: base + ' Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.', retry: true })
  expect(plainError(e, 'note').text).toBe(base)
  expect(plainError(e).text).toBe(base)
  // Any other code on an edit form reads as on any note.
  expect(plainError(fromMain(new Error('exists')), 'edit')).toEqual(plainError(fromMain(new Error('exists')), 'note'))
  expect(plainError(fromMain(new Error('boom')), 'edit').text).toMatch(/^Không làm được việc này/)
})

// Plan 8: the media folder sentence is true for a folder outside the church and one inside Vault (T-290); the Tài liệu codes.
test('media_outside says where the photo folder must be; the Tài liệu codes have their sentences', () => {
  const media = plainError(fromMain(new Error('media_outside'))).text
  expect(media).toMatch(/phải nằm trong thư mục Hội Thánh nhưng không nằm trong thư mục Vault/)
  expect(media).not.toMatch(/nằm ngoài thư mục Hội Thánh, nên/)
  expect(plainError(fromMain(new Error('drop_folder'))).text).toMatch(/^Chỉ kéo được tệp vào đây/)
  expect(plainError(fromMain(new Error('open_refused'))).text).toMatch(/^Ứng dụng không mở loại tệp này/)
  expect(plainError(fromMain(new Error('bb_protected'))).text).toMatch(/^Biên bản không xoá ở đây/)
  expect(plainError(fromMain(new Error('trash_failed'))).retry).toBe(true)
})

// T-310 (review T-308 finding 5): the PDF went to the bin and the note did not; the sentence says just that.
test('trash_half on the Biên bản page says the PDF is in the Recycle Bin and the note is still there', () => {
  const half = plainError(fromMain(new Error('trash_half')), 'bienban')
  expect(half.text).toMatch(/^Bản PDF đã được chuyển vào Thùng rác của Windows/)
  expect(half.text).toMatch(/ghi chú .*vẫn còn nguyên/)
  expect(half.text).not.toMatch(/nên tệp vẫn còn nguyên/)
  expect(half.retry).toBe(true)
})

// T-304 (review T-301 finding 2): a missing document is a file, not a ghi chú.
test("not_found on the Tài liệu page says 'tệp', never 'ghi chú'; elsewhere unchanged", () => {
  const doc = plainError(fromMain(new Error('not_found')), 'doc').text
  expect(doc).toMatch(/tệp/)
  expect(doc).not.toMatch(/ghi chú/)
  expect(plainError(fromMain(new Error('bb_protected')), 'doc').text).toMatch(/^Biên bản không xoá ở đây/)
  expect(plainError(fromMain(new Error('not_found'))).text).toMatch(/ghi chú/)
})

test('T-380: a twin name says it was not deleted and why, never the bad_path "saving" sentence; the others keep their wording', async () => {
  const { PHOTO_TRASH_SOME } = await import('../../src/shared/errors')
  const t = PHOTO_TRASH_SOME([{ name: 'Ảnh.jpg', code: 'photo_ambiguous' }], true).text
  expect(t).toBe('Ứng dụng không xoá Ảnh.jpg vì trong thư mục có hai tệp cùng tên này, nên không biết bạn muốn xoá tệp nào. Không tệp nào trong hai tệp đó bị đụng tới. Hãy đổi tên một trong hai tệp trong File Explorer, rồi bấm Quét lại. Các ảnh khác đã được xoá.')
  expect(t).not.toContain(plainError(new Error('bad_path')).text)
  expect(PHOTO_TRASH_SOME([{ name: 'b.jpg', code: 'photo_changed' }], false).text).toMatch(/^Ứng dụng không xoá 1 tệp vì tệp đã bị đổi/)
})

test('T-388: one held or changed file is "tệp đó", many are "các tệp đó"; the slow-Windows sentence never says the file is still there', async () => {
  const { PHOTO_TRASH_SOME, PHOTO_TRASH_SLOW } = await import('../../src/shared/errors')
  expect(PHOTO_TRASH_SOME([{ name: 'a.jpg', code: 'trash_failed' }], false).text).toBe('Không chuyển được 1 tệp vào Thùng rác nên tệp đó vẫn còn nguyên: a.jpg. Hãy đóng chương trình đang mở tệp đó rồi thử lại.')
  expect(PHOTO_TRASH_SOME([{ name: 'a.jpg', code: 'trash_failed' }, { name: 'b.jpg', code: 'trash_failed' }], false).text).toBe('Không chuyển được 2 tệp vào Thùng rác nên các tệp đó vẫn còn nguyên: a.jpg, b.jpg. Hãy đóng chương trình đang mở các tệp đó rồi thử lại.')
  expect(PHOTO_TRASH_SOME([{ name: 'b.jpg', code: 'photo_changed' }], false).text).toContain(': b.jpg. Tệp đó không bị đụng tới.')
  expect(PHOTO_TRASH_SOME([{ name: 'b.jpg', code: 'photo_changed' }, { name: 'c.jpg', code: 'photo_gone' }], false).text).toContain('Các tệp đó không bị đụng tới.')
  expect(PHOTO_TRASH_SLOW.text).not.toMatch(/còn nguyên/)
  expect(PHOTO_TRASH_SLOW.text).toMatch(/Quét lại/)
})
