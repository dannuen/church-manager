# Church Manager: các bản cập nhật

## Bộ cài 0.2.0 (bản thử)

Những gì mới từ bản 0.1.1.

### Tài liệu và Biên bản

- Mục mới `Tài liệu`: xem mọi giấy tờ của Hội Thánh, dạng thẻ có hình nhỏ hoặc dạng bảng.
- Tìm tài liệu theo tên, không cần gõ dấu; chọn nhóm để lọc.
- Bấm đúp để mở tài liệu bằng chương trình quen thuộc trên máy.
- Kéo tệp vào trang, hoặc bấm `Thêm tệp…`, để chép vào. Trùng tên thì tệp cũ được giữ.
- Xoá tài liệu: app hỏi trước, rồi cho vào Thùng rác, lấy lại được.
- Biên bản họp Ban Chấp sự: chọn ảnh chụp các trang giấy, app ghép thành một bản để giữ mãi.
- Xem biên bản từng tháng, bản chụp bên trái, ghi chú bên phải, có nút ◀ ▶ để chuyển tháng.
- Trang `Quyết định lớn` liệt kê mọi quyết định của mọi tháng, cũ nhất trước.
- Xoá một biên bản phải gõ đúng tháng, để không xoá nhầm.

### Góp ý đợt 1

- Trang Tín hữu có hàng nút lọc theo Chi phái, kể cả "Chưa có Chi phái". App nhớ lựa chọn khi anh quay lại.
- Trang Chi phái có `Thêm gia đình` (chọn nhiều gia đình một lần) và `Bỏ khỏi Chi phái`.
- Bỏ một gia đình khỏi Chi phái không xoá gì; lịch sử cũ vẫn còn.
- Trang ban ngành gợi ý người hợp tuổi, hợp giới tính mà chưa vào ban, có `Thêm` và `Thêm tất cả`.

### Lịch sử Hội Thánh

- Mục mới `Lịch sử Hội Thánh`: đọc bài lịch sử mới nhất, có video ở đầu trang.
- `Sửa` cho ô viết, bên cạnh là bài đã trình bày, đổi ngay khi gõ.
- `Viết bản mới` tạo bản cho một năm mới; năm đã có bản thì app không ghi đè.
- `Các bản cũ` để đọc lại mọi bản trước; không có nút xoá bản nào.

### Ảnh & Video

- Mục mới `Ảnh & Video`: ảnh và video xếp theo năm, rồi theo album.
- Bấm một ảnh để xem lớn, chuyển ảnh bằng ◀ ▶ hoặc phím mũi tên; video phát ngay trong app.
- Lần đầu app đếm ảnh trong khi anh vẫn làm việc khác; lần sau album mở chưa tới một giây, kể cả khi có 20.000 ảnh.
- Ảnh chụp từ iPhone (đuôi .heic) hiện như mọi ảnh khác.
- Xoá một ảnh ngay khi đang xem; ảnh vào Thùng rác, lấy lại được.
- Bấm `Chọn` để chọn nhiều ảnh (hoặc `Chọn tất cả`) rồi xoá một lần, chỉ hỏi một câu.
- `Xếp vào album`: chuyển các ảnh đã chọn vào một album có sẵn hoặc album mới. Trùng tên thì ảnh cũ được giữ và app nói rõ ảnh nào.
- Xem ảnh không bao giờ làm đổi ảnh của anh.

### Sửa lỗi lớn

- Đổi tên một ghi chú ngoài app, chỉ đổi chữ hoa chữ thường, không còn làm mất ghi chú trong app.
- Hai tệp có tên giống nhau nhưng gõ dấu theo hai cách không còn làm nhật ký ghi mãi không dừng.

### Chưa thử

- Chưa thử với thư mục Hội Thánh nằm trên ổ mạng, trên USB, hay trong OneDrive.
- Bộ cài Mac mới được cài thử trên máy Mac của GitHub, chưa thử trên máy Mac thật. Trên Mac, Xoá ảnh chỉ làm được khi thư mục Ảnh & Video nằm trên ổ chính của máy, không nằm trên ổ gắn ngoài hay ổ mạng.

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
