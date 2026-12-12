# REPORT

1. **Verdict:** Goal reached cho phần team kiểm được (13 trên 14 mục Done check có bằng chứng). Còn 5 chỗ chỉ anh nhìn được bằng chương trình thật của Windows (mục 3, 4, 5, 8, 12; phần team của 5 mục này đều đã đạt), và 3 câu hỏi về cảm giác nhìn ở phần 4. Goal chỉ coi là xong hẳn sau khi anh nhìn và trả lời "ổn".

2. **How to open the app:** `npm start` trong thư mục `F:\Church Manager App` (mở cửa sổ app, không mở cổng mạng nào). Cách dùng từng bước: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Plan 8 (bước này) cho anh Tài liệu, một mục riêng ở thanh bên trái. Nó hiện mọi tệp trong thư mục `Tài liệu` của hội thánh, dạng thẻ có hình nhỏ (ảnh, hoặc trang đầu của PDF; tệp Word hiện loại tệp) hoặc dạng bảng có tên, loại, nhóm, dung lượng, ngày. Mỗi thư mục con trong `Tài liệu` là một nhóm để chọn. Tìm theo tên không cần gõ dấu; bấm đúp mở tệp bằng chương trình quen thuộc; kéo tệp từ máy vào trang, hoặc bấm `Thêm tệp…` (cũng làm được bằng bàn phím) rồi chọn trong cửa sổ Windows quen thuộc, để chép vào (trùng tên thì giữ tệp cũ, tệp mới thành `tên (2)`); xoá một tệp thì app hỏi trước rồi cho vào Thùng rác Windows, lấy lại được. Biên bản (họp Ban Chấp sự hằng tháng) giữ mãi: anh chọn ảnh chụp các trang giấy, app ghép thành một PDF `Tài liệu/Biên bản/YYYY-MM Biên bản họp BCS.pdf`, kèm một ghi chú cùng tên cho phần tóm tắt, quyết định và việc cần làm. Trang Biên bản hiện từng tháng, PDF bên trái, ghi chú bên phải, có ◀ ▶ và dải năm để nhảy. "Quyết định lớn" liệt kê mọi quyết định của mọi tháng, cũ nhất trước. Biên bản không có nút xoá thường: mở `Khác`, chọn `Xoá biên bản`, gõ đúng tháng, rồi cả hai tệp mới vào Thùng rác. Ảnh và PDF chỉ hiện từ bên trong thư mục hội thánh; nếu thư mục ảnh đặt ra ngoài, hoặc trong `Vault`, app báo và không hiện gì từ đó. Hình nhỏ cất trong thư mục Hub, không bao giờ trong thư mục hội thánh. Không có gì rời khỏi máy.

3. **Done checks**
   - 1. Trang Tài liệu dạng thẻ: pass. Evidence: handbacks/T-302.md, evidence/T-302/; chạy lại sau khi đổi nút Mở: handbacks/T-329.md
   - 2. Dạng bảng, tìm và nhóm: pass. Evidence: handbacks/T-302.md; chạy lại: handbacks/T-329.md
   - 3. Mở tệp bằng chương trình quen thuộc: team part pass, anh nhìn chương trình thật (xem phần 4). Evidence: handbacks/T-302.md
   - 4. Kéo tệp vào, không đè tệp cũ: team part pass, anh nhìn hộp chọn tệp và kéo chuột thật (phần 4). Evidence: handbacks/T-302.md
   - 5. Xoá một tài liệu: team part pass, anh nhìn Thùng rác thật (phần 4). Evidence: handbacks/T-302.md
   - 6. Ảnh và PDF hiện, đường dẫn lắt léo bị từ chối: pass. Evidence: handbacks/T-295.md, evidence/T-295/
   - 7. Thư mục ảnh ngoài hội thánh bị từ chối: pass. Evidence: handbacks/T-295.md, evidence/T-295/
   - 8. Thêm biên bản từ ảnh: team part pass (ảnh mẫu), anh nhìn hộp chọn ảnh Windows và ảnh điện thoại thật (phần 4). Evidence: handbacks/T-307.md, T-309.md
   - 9. Xem biên bản dạng băng chuyền: pass. Evidence: handbacks/T-309.md, T-318.md
   - 10. Thiếu một nửa vẫn xem được: pass. Evidence: handbacks/T-309.md, evidence/T-309/out-missing.txt
   - 11. Quyết định lớn: pass. Evidence: handbacks/T-320.md, evidence/T-320/
   - 12. Xoá biên bản phải gõ đúng tháng: team part pass, anh nhìn Thùng rác thật (phần 4). Evidence: handbacks/T-309.md
   - 13. Trang mới nhìn đúng ở màn hình lớn: pass. Evidence: handbacks/T-320.md, evidence/T-320/ (1280, 1920, 2560, 3840); chạy lại: handbacks/T-329.md
   - 14. Kiểm tra toàn bộ xanh, tệp hội thánh không bị đụng: pass. Evidence: evidence/final-check-2/ (commit cuối b007a84, sau khi đổi giao diện: kiểm tra mã + 925 bài thử đơn vị + build; 8 phần màn hình 29/29/29/29/29/29/28/28 đạt; mở rồi đóng app trên hội thánh giả đã commit git: `git status` trống, 0 tệp mới, 0 hình nhỏ trong thư mục hội thánh). Lần chạy trước trên b6316c4: evidence/final-check/

4. **Needs your look:**

   Anh làm trên một hội thánh thử, đừng làm trên biên bản thật. Mỗi mục dưới đây làm từng bước, không cần biết lập trình.

   - **Mục 3, mở tệp:** vào `Tài liệu`, bấm đúp một tệp PDF. Phải mở trong chương trình PDF anh đang dùng.

   - **Mục 4, thêm tệp:** (a) mở `Thêm tệp…` (bấm chuột, rồi thử lại bằng phím Tab và Enter): hộp chọn tệp của Windows phải mở, chọn xong tệp vào đúng nhóm đang chọn. (b) Kéo một tệp từ File Explorer vào trang hai lần: lần hai ra `tên (2)`, tệp cũ nguyên. (c) Kéo thử một thư mục: app từ chối bằng một câu rõ.

   - **Mục 5, xoá tài liệu:** bấm `Xoá` ở một tệp thử, bấm `Huỷ` (tệp còn nguyên), rồi xoá thật. Mở Thùng rác của Windows: tệp phải nằm đó, chuột phải chọn `Restore` thì lấy lại được.

   - **Mục 8, thêm biên bản:** (1) `Tài liệu`, rồi `Biên bản` ở phía trên, rồi `Thêm biên bản`. (2) Giữ tháng mặc định hoặc gõ một tháng chưa có (ví dụ `2027-01`). (3) Bấm `Chọn ảnh…`: hộp Windows tên `Chọn ảnh các trang biên bản` phải mở; chọn 3 ảnh cùng lúc (giữ Ctrl), trong đó có một ảnh chụp ngang bằng điện thoại thật; thử một lần bấm `Cancel`, không được thêm ảnh nào. (4) Đổi thứ tự bằng ▲ ▼, bấm `Tạo biên bản`. (5) Phải thấy PDF 3 trang, ảnh chụp ngang hiện thẳng đứng, chữ đọc được; ghi chú bên phải trống với 3 mục Tóm tắt, Quyết định, Việc cần làm. (6) Thêm lại đúng tháng đó: phải có câu `Tháng này đã có biên bản. …`, không có gì bị ghi đè. Nếu ảnh nào ra nghiêng hoặc lộn ngược, anh cho em biết điện thoại nào, cầm hướng nào.

   - **Mục 12, xoá biên bản:** chỉ với tháng thử vừa tạo: `Khác`, rồi `Xoá biên bản`; gõ thiếu một số: nút còn tắt; gõ đúng `YYYY-MM`: nút sáng, bấm. Thùng rác Windows phải có hai tệp `… Biên bản họp BCS.pdf` và `….md`; `Restore` rồi mở lại app: biên bản trở lại.

   - **Anh đã quyết (2026-12-12):** giữ nguyên cỡ trang trên màn 4K; chữ xám nhỏ đậm hơn (xong, T-326: ít nhất 5,0 trên 1, chữ gợi ý trong ô nhập cũng đậm hơn, nhãn trang đang mở ở thanh bên đậm hơn một chút); nút `Mở` ở Tài liệu (thẻ và bảng) dùng màu nhấn đất nung (xong, T-328; chữ trên nút 4,66 trên 1, rê chuột đậm hơn; `Xoá` giữ nhạt; nút `Mở` ở Tài chính không đổi).
   - **Còn một câu về cảm giác nhìn:** gợi ý ở trang Biên bản và nút `Xoá` nhạt cạnh nút `Mở` mới: anh thấy rõ và vừa ý chưa? Ghi chú nhỏ: giờ có nhiều nút đất nung hơn trên cùng một trang.

   Ảnh chụp màn hình mới để anh xem: `evidence/T-329/shots-1920` và `shots-1280` (Tài liệu thẻ và bảng, Biên bản, Quyết định lớn, hộp xoá, các trang khác), cận cảnh nút `Mở` ở `evidence/T-329/mo`. Cũ hơn: `evidence/T-320/`, `evidence/T-309/`, `evidence/T-302/shots/`. Anh trả lời "ổn", hoặc nói chỗ nào muốn đổi (đổi là một thay đổi Goal).

   Một chuyện app làm mà anh không yêu cầu (Reviewer ghi `unrequested`): trang Quyết định lớn có tiêu đề năm và số lượng quyết định mỗi năm. Anh muốn bỏ thì nói em, em cho một việc bỏ nó.

5. **Safety note (from the Reviewer, word for word)** (T-325, bản cuối)
   - Stores: the files you add to Tài liệu, one PDF and one note for each biên bản, and one line in the log for each change, all inside the Hội Thánh folder; small preview pictures are kept apart, in the Hub folder.
   - Deletes: nothing for good. Xoá moves one file to the Windows Recycle Bin after asking; a biên bản goes there only after you type its month. It never writes over a file.
   - Sends out of the computer: nothing. The app opens no connection and listens on nothing.
   - Safe with real data: yes, as far as I checked. One small thing to know: if you change only the capital letters of a note's name in Obsidian and save that same note in the app within about a second, the old name comes back (the text is kept).

6. **Not checked or skipped:**
   - Hộp chọn tệp, hộp chọn ảnh, kéo chuột, chương trình PDF và Thùng rác thật của Windows, ảnh điện thoại thật: chỉ thử bằng giả lập (xem phần 4).
   - Chưa thử trong cửa sổ app thật: hai tệp trùng tên khác cách mã hoá chữ có dấu (hiếm; kiểm bằng script, nhật ký không còn lặp); thư mục phân biệt chữ hoa thường, exFAT, ổ mạng (các ổ của anh đều NTFS).
   - Cửa sổ nhỏ hơn 576 rộng (cỡ điện thoại) không thử được.
   - gitleaks chưa cài: quét bí mật dùng cách thay thế bằng grep (đạt).
   - Mọi lần chạy kiểm tra đều chạy ẩn, không cửa sổ.

7. **Problems and blocks that happened:**
   - Biên bản hiện chữ cũ/mất chữ đang gõ: sửa ba vòng (T-310, T-313, T-315) cho vấn đề đầu; vấn đề thứ hai (`Đang đọc…` làm mất chữ) sửa một vòng (T-317); anh đã đồng ý các vòng thêm. Reviewer duyệt đạt (T-318).
   - Em (Orchestrator) bỏ sót: công cụ báo "không rủi ro" cho T-319 dù nó sửa mã dùng chung `vault.ts`; em tin mà không đọc danh sách tệp. Vòng duyệt cuối tìm ra lỗi trong đó. Từ nay em tự đọc danh sách tệp của mọi commit.
   - Lỗi đổi tên chỉ khác chữ hoa chữ thường ngoài app: sửa ở T-322. Lỗi hai tệp trùng tên khác mã hoá làm nhật ký bị ghi liên tục (có từ trước Goal này): sửa ở T-324. Reviewer cuối (T-325) cho đạt.
   - Máy hết bộ nhớ hai lần (T-322 và lần chạy kiểm tra cuối phần 5); em xin anh đóng chương trình / cho chạy lại, rồi chạy lại đạt.
   - Máy hết bộ nhớ ba lần trong lúc chạy kiểm tra cuối; mỗi lần em xin anh cho chạy lại (anh đồng ý) và lần sau đạt. Coder T-326 từng chạy hai phần chồng nhau (trái quy tắc, cả hai đạt).
   - Còn lại, nhỏ, chưa sửa (anh có thể bảo em làm): PDF có kích cỡ bằng tổng các ảnh gộp (ảnh điện thoại thật có thể thành 15 đến 30 MB; thu nhỏ ảnh trên điện thoại nếu PDF quá to); app đặt PDF vào chỗ bằng liên kết cứng chứ không phải đổi tên như kế hoạch (sẽ hỏng trên ổ exFAT/FAT32, ổ anh là NTFS); lưu ghi chú trong khoảng 1 giây sau khi đổi chữ hoa thường tên ghi chú ở Obsidian thì tên cũ quay lại (chữ giữ nguyên); sau khi lưu, con trỏ về ô chữ cuối; 13 lần bấm Tab trong khung PDF trước khi tới ô ghi chú; nút nhỏ dưới 44 px; menu `Khác` thiếu vai trò menu cho người đọc màn hình; chữ vô hiệu hoá (nút mờ) giữ xám nhạt vì không bắt buộc đạt 4,5; lời nhắc Esc ở form ghi "chưa bấm Lưu" trong khi nút là "Tạo biên bản".
   - Reviewer gợi ý chạy `impeccable init` để có PRODUCT.md cho các lần thiết kế sau.

8. **Counts:** Tasks 42 (1 huỷ: T-327, gộp vào T-329) | fix Tasks 9 | blocks 0 (cap 60). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** thư mục dự án `F:\Church Manager App`; `GOAL.md`, `BOARD.md`, `handbacks/`, `evidence/` (không đưa vào git), `evidence/final-check/` (lần chạy kiểm tra cuối).
