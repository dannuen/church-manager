# Church Manager: các bản cập nhật

## Bộ cài Windows và Mac (0.1.1, bản thử)

- Có tệp cài đặt cho máy Mac (cả chip Apple và chip Intel).
- Thoát app bằng Cmd+Q hoặc menu File > Exit cũng ghi nốt các dòng nhật ký còn chờ, như khi bấm X.
- Có tệp cài đặt cho Windows: nhấp đúp là cài, có biểu tượng trên Desktop.
- Lần mở đầu tiên chỉ hỏi tên Hội Thánh. App tự tạo thư mục `Church Manager` trong thư mục người dùng. Ai đã chọn thư mục Hub riêng thì không có gì đổi.

## 8/12/2026

Đợt này giúp app giữ chữ đang gõ chắc chắn hơn và dễ dùng bằng bàn phím hơn. Không có tính năng mới, và định dạng tệp dữ liệu không đổi.

### Không còn mất chữ đang gõ

- Khi một lần lưu hoặc đổi tên chạy chậm, app không còn đóng nhầm form mở sau đó. Trong lúc đổi tên, các nút mở form tạm khoá.
- Bấm `Thử lại` sau khi đổi tên chưa xong, app hỏi "Bỏ chữ chưa lưu?" nếu có form đang gõ dở.
- Chữ đang gõ trong `Cần thăm` không còn mất khi đổi tên gia đình hoặc tín hữu.

### Dùng bằng bàn phím

- Khi hộp hỏi mở, phím Tab ở lại trong hộp và trang phía sau bị khoá. Escape luôn chọn cách an toàn, rồi con trỏ về chỗ cũ.
- Đóng form ở trang tín hữu, gia đình và Chi phái, con trỏ về nút đã mở form. Nếu nút đó không còn, con trỏ về nút đầu tiên phía trên form.
- Escape nay đóng được cả `Đổi trạng thái`, `Thêm mốc` và `Tin Chúa`.

### Sửa lỗi

- Hộp lỗi "A JavaScript error occurred in the main process" do EPIPE không còn hiện.

### Lỗi nhỏ còn lại

- Khi `Lưu` bị từ chối, con trỏ có thể bị lạc; bấm Tab để tiếp tục.
- Sau khi đổi tên gia đình hoặc Chi phái bị dừng, `Thử lại` có thể hỏi "Bỏ chữ chưa lưu?" dù chưa gõ gì mới.
