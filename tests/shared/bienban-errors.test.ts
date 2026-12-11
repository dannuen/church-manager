// The Thêm biên bản sentences (docs/plans/error-codes.md, plan 8 rows; decision 18).
import { plainError, encodeError, BB_NOTE } from '../../src/shared/errors'

const from = (e: Error, kind?: Parameters<typeof plainError>[1]) => plainError(encodeError(e), kind)

test('bad_month, no_photo, bad_photo with the file name, exists for a biên bản, BB_NOTE', () => {
  expect(from(new Error('bad_month'), 'bienban').text).toBe('Tháng chưa đúng. Hãy gõ năm và tháng, ví dụ 2025-01.')
  expect(from(new Error('no_photo'), 'bienban').text).toBe('Hãy bấm Chọn ảnh… để chọn ít nhất một ảnh rồi bấm Tạo biên bản.')
  expect(from(Object.assign(new Error('bad_photo'), { notes: ['hỏng.jpg'] }), 'bienban').text)
    .toBe('Ứng dụng không đọc được ảnh hỏng.jpg. Hãy bỏ ảnh đó hoặc chọn một ảnh JPG hoặc PNG khác. Chưa có gì được ghi.')
  expect(from(new Error('exists'), 'bienban').text).toBe('Tháng này đã có biên bản. Hãy mở biên bản đó, hoặc gõ tháng khác. Không có gì bị ghi đè.')
  expect(BB_NOTE.text).toMatch(/^Mục ghi chú không được có dòng bắt đầu bằng # hoặc ##/)
})
