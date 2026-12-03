# T-86: do the new PLAN.md error-table sentences (T-87) match src/shared/errors.ts word for word?
import io, re
BS = chr(92)
plan = io.open('PLAN.md', encoding='utf-8').read().replace('`', '').replace(BS + '|', '|')
err = io.open('src/shared/errors.ts', encoding='utf-8').read()
m = re.search(r"export const PERSON_NAME.*?\n}\n", err, re.S).group(0)
sents = re.findall(r"text: '([^']+)'", m)
head = 'Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ'
tails = [', vì một ghi chú vừa được sửa bên ngoài ứng dụng. Hãy xem lại rồi bấm Thử lại để làm nốt.',
         ', vì đã có một ghi chú mang tên mới. Hãy sửa họ tên (hoặc thêm một chữ ngắn để phân biệt) rồi bấm Lưu.',
         '. Hãy bấm Thử lại để làm nốt; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng.']
print('head in errors.ts:', head in err)
for t in tails:
    print('tail in errors.ts:', ('${head}' + t) in err, '|', t)
print('note_locked in errors.ts:', "${head}, vì một chương trình khác đang mở ${notes ?? 'một ghi chú trong Hội Thánh'}. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt." in err)
sents += [head + t for t in tails] + [head + ', vì một chương trình khác đang mở {notes}. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt.', 'một ghi chú trong Hội Thánh']
for s in sents:
    print('in PLAN.md' if s in plan else 'NOT in PLAN.md', '|', s)
