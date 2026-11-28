// T-85: the sentence for a name change whose file rename stopped after ho_ten was saved.
import { plainRenameError } from '../../src/shared/errors'

test('a locked note: says the name was saved, names the note, offers Thử lại', () => {
  const p = plainRenameError(new Error('cm:note_locked|Người/Đỗ Văn Liên.md'))
  expect(p.text).toBe('Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ, vì một chương trình khác đang mở Đỗ Văn Liên. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt.')
  expect(p.retry).toBe(true)
  expect(p.text).not.toContain('Chưa có gì thay đổi')
})

test('links_not_fixed keeps the table sentence; a taken name offers no Thử lại; raw text never shows', () => {
  expect(plainRenameError(new Error('cm:links_not_fixed|Người/Hỏng.md')).text).toContain('vẫn dùng tên cũ: Hỏng.')
  expect(plainRenameError(new Error('cm:exists')).retry).toBe(false)
  expect(plainRenameError(new Error('EPERM: C:/x')).text).not.toContain('EPERM')
})
