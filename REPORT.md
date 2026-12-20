# REPORT

1. **Verdict:** Goal chưa xong hẳn: 15 trên 17 check đạt có bằng chứng. Còn 2 check chỉ anh Dan xem được (12 và 17). Khi anh Dan nói "được" cho check 17 (và tự nhập lịch thật cho check 12), Goal xong.

2. **How to open the app:** `npm start` trong thư mục `F:\Church Manager App` (mở cửa sổ, không mở cổng mạng). Từng bước dùng: `QUICKSTART.md`, phần "Plan 10a".
   - **Nó làm gì (từ PLAN.md):** Mục "Lịch phục vụ" nằm ngay sau "Thăm viếng". Lần đầu là trang trắng với "Thêm buổi nhóm": anh đặt các buổi nhóm của Hội Thánh (bất kỳ ngày nào trong tuần, hằng ngày, hay ngày riêng như 24/12), số lễ và giờ, các tiết mục, bao nhiêu người, khi nào có, ai được làm. Không có mẫu sẵn: trang chỉ hiện những gì anh đã tạo. Tất cả buổi nằm trên một trang, mỗi buổi một bảng, theo quý hoặc "Theo tuần". Gõ được bất kỳ gì vào mọi ô, đánh dấu ô để trống có chủ ý, đánh dấu ngày nghỉ kèm lý do, và hoàn tác. Khi đổi từ một ngày, các ngày trước giữ nguyên và app báo trước bao nhiêu ô sẽ mất. Nhập được lịch cũ từ bảng markdown; app liệt kê mọi chỗ không hiểu trước khi ghi và không bao giờ sửa tệp cũ. Mọi thứ lưu thành hai loại tệp chữ thường trong `Roster/Lịch phục vụ/`, mở được trong Obsidian; tên anh gõ hiện chữ đậm. Sửa trong Obsidian thì app thấy trong 2 giây; sửa cùng một ô ở hai nơi thì app hỏi giữ bản nào. Xoá thì hỏi trước và để bản cũ vào Thùng rác Windows. Ô "Tuần này" ở Trang chủ cho biết ai phục vụ tuần này. Không thêm gói nào; không có gì rời khỏi máy.

3. **Done checks**
   - 1. Tạo lịch từ trang trắng: pass. `handbacks/T-430.md`
   - 2. Mười bốn kiểu Hội Thánh: pass. `handbacks/T-426.md`, `handbacks/T-430.md`
   - 3. Mọi ngày trong tuần, hằng ngày, ngày riêng: pass. `handbacks/T-418.md`, `T-426.md`, `T-430.md`
   - 4. Tiệc thánh đầu tháng: pass. `handbacks/T-418.md`, `T-426.md`, `T-430.md`
   - 5. Gõ tay ô bất kỳ: pass. `handbacks/T-436.md`
   - 6. Để trống, ngày nghỉ, hoàn tác: pass. `handbacks/T-436.md`
   - 7. Buổi "Tự nhập hết": pass. `handbacks/T-430.md`
   - 8. Dâng hiến 2 nam 2 nữ: pass. `handbacks/T-440.md`
   - 9. Người nghỉ không làm mất lịch cũ: pass. `handbacks/T-464.md`, `handbacks/T-440.md`. Đổi tên trong "Người" thì danh sách, gợi ý và các ô lịch (đã qua và sắp tới) đổi theo, sau khi app nói số ô và hỏi.
   - 10. Đổi giữa năm không đụng ngày cũ: pass. `handbacks/T-450.md`
   - 11. Nhập bảng markdown mẫu: pass. `handbacks/T-458.md`, `handbacks/T-460.md` (nhập lần hai: 11 trên 11 lần đạt)
   - 12. Nhập lịch thật của anh: needs your look (chỉ anh nhập được tệp thật)
   - 13. Tệp đọc được trong Obsidian, sửa ngoài app thì app thấy: pass. `handbacks/T-436.md`
   - 14. Xoá lịch an toàn: pass. `handbacks/T-450.md`
   - 15. Ô "Tuần này": pass. `handbacks/T-459.md`
   - 16. Vừa màn hình và dùng bàn phím: pass. `handbacks/T-460.md` (25 màn hình ở 1280, 1920, 2560, 3072, 3840) và bộ kiểm tra cuối.
   - 17. Hình thức trang lịch: needs your look
   - Rà soát cuối: `handbacks/T-461.md` và `handbacks/T-467.md` (lần hai, sau khi thêm việc đổi tên): pass, 0 lỗi bắt buộc sửa.
   - Bộ kiểm tra cuối tôi tự chạy trên commit 56cbcb5 (20/12/2026): kiểm tra mã và 1355 bài thử đơn vị đạt, dựng app đạt, rồi các phần 2 đến 21 đều đạt (phần 2 có 19 bài, các phần khác 18 bài, không lỗi).

4. **Needs your look:**
   - **Check 17 (hình thức):** ảnh trong `evidence/T-460/screens/` (78 ảnh ở 1280, 1920, 3072) và `evidence/T-417/check17-v3/` (cả trang, 1920). Anh xem và nói "được", hoặc cần đổi gì.
   - **Check 12:** anh tự nhập các lịch markdown thật trên máy anh rồi so với bản cũ.
   - **Câu hỏi cho anh:**
     1. Khi nhập, chữ nằm dưới bảng có cần liệt kê là "không nhập" không? (Hiện không nhập và không báo.)
     2. Bảng sẽ nhập đang nằm trong ô gập "Xem bảng sẽ nhập": mở sẵn không?
     3. Mấy chỗ hình thức: khung câu hỏi màu giống cảnh báo; nút "Nhập" mờ khi chưa trả lời; ô giờ 24 giờ; chữ "ô để trống có chủ ý" và "lần đổi lịch về sau"; dấu "hôm nay"; lịch hằng ngày lặp tên mỗi ngày ở ô "Tuần này"; ô "Tuần này" 3×2 ở màn rộng khá thưa.
     4. Chữ trong câu hỏi đổi tên (`evidence/T-464/`): khi hai người trùng tên, tiêu đề có nên nói ngay là có ô giữ tên cũ không? Nút "Chưa lưu" có nên là "Huỷ"? Khi lưu dở dang, có nên ghi "tệp lịch năm 2027" thay cho "2027" và "ghi chú"?
   - Hộp chọn ô ở cột cuối bảng 12 cột ở 1280: người thử không mở lại được. Người rà soát đọc mã thì thấy chỉ do thử kéo cửa sổ khi hộp đang mở. Chưa kiểm lại.

5. **Safety note (từ người rà soát, nguyên văn)**
   - Stores: the roster as two kinds of readable files in the church's own folder `Roster/Lịch phục vụ/` (one for how the roster is set up, one per year), plus a line in the log for every change.
   - Deletes: only its own roster files, only after a question that says what goes, and they go to the Windows Recycle Bin. Before a setup change it puts a copy of the old file in the Recycle Bin. It never changes the files you import from.
   - Sends out of the computer: nothing. The roster code has no network call and opens no port.
   - Safe with real data: yes by the code I read, once the Orchestrator's full check is green and the pastor has done checks 12 and 17. (Bộ kiểm tra cuối đã xanh, xem mục 3.)

6. **Not checked or skipped:**
   - Độ tương phản màu, trình đọc màn hình, gõ Unikey/Telex thật, giao diện Obsidian thật: chưa kiểm. Cần anh.
   - Cửa sổ dưới 1280 và điện thoại: không áp dụng (chỉ máy tính).
   - Ảnh check 17 cả trang mới chụp ở 1920; ảnh cửa sổ có 3072.
   - Bước 2 của Đặt lịch ở cửa sổ dưới 600 px bị tràn: không sửa. Ô bấm 38–40 px ở trang đặt lịch: trên mức 24 px, dưới 44 px, không sửa.
   - Dòng tiêu đề `#` rất dài (hàng nghìn dấu cách) có thể làm khung xem trước nhập treo vài giây: tùy chọn, chưa sửa.
   - Giới hạn nhập: bảng tuần một phần đọc như bảng cả tuần với ô trống; `OFF` trong bảng đã gộp làm cả buổi nghỉ ngày đó; nhận "cùng tệp" qua nội dung (chỉ đổi dòng đầu vẫn là tệp cũ); không gộp được vào buổi vừa tạo do gộp trước trong cùng tệp; câu hỏi mất dữ liệu ở nút Nhập có làm nhưng chưa có bài thử đi tới đó; chọn tệp không phân biệt hoa thường chưa có bài thử tự động.
   - Hoàn tác không phủ việc đổi cách đặt lịch hay xoá năm (chỉ có bản trong Thùng rác). Tệp năm của bản app cũ có thể hiện "còn kiểu cũ" và được viết lại, chưa thử trên dữ liệu thật.
   - Đổi tên người, các lỗi nhỏ chưa sửa (không mất dữ liệu): gõ "-" vào ô Họ tên thì câu báo lại chỉ sang ô Tên gọi; tên cũ dài hơn 120 chữ trong ô thường thì không đổi theo và app không nói; tên cũ là "--" và tệp năm bị hỏng thì app có thể nói nhầm là tên cũ còn trong tệp đó; tệp năm bị hỏng từ bên ngoài ngay sau câu hỏi thì câu báo lỗi khó hiểu. Chi tiết: `handbacks/T-463.md`, `T-464.md`, `T-466.md`.
   - Đổi tên chưa thử với Thùng rác thật của Windows, với hơn 20 tệp lịch, hay trên màn hình với buổi hằng ngày và tiết mục thưa.
   - Kế hoạch 10a chưa có dòng nào nói về việc đổi tên theo này; cần thêm trước khi làm 10b.
   - Thư mục khác của app (Người, Gia đình...) viết khác hoa thường chưa kiểm.
   - Hai chỗ chỉ là chữ trong kế hoạch 10a còn thiếu: dòng nhật ký "Ghi nốt lịch năm theo cách đặt lịch" và `note_changed` của `trashRoster`.
   - Bốn bài của người thử T-460 chưa chạy vì bộ nhớ thấp (bài toàn màn hình của người viết mã, xoá năm bằng bàn phím, lặp bàn phím ở 1920, hộp ô cột cuối). Bài toàn màn hình đã nằm trong bộ kiểm tra cuối xanh.

7. **Problems và blocks đã xảy ra:**
   - Lỗi đã sửa: nhập lần hai báo sai "ghi chú vừa được sửa bên ngoài" khi thư mục viết khác hoa thường (T-458, sửa ở T-417, thử lại 11/11 đạt).
   - Người rà soát T-451 bỏ qua việc đọc CONSTITUTION/PLAN/STYLE; từ đó mọi lời giao đều ghi rõ.
   - Vài người thử/viết mã chạy bài nặng khi bộ nhớ báo thấp (T-452, T-453, T-460): không gây lỗi, ghi nhận.
   - Người thử T-445 bỏ 4 mục giả vào Thùng rác THẬT của Windows và để lại thư mục `%TEMP%\cm-t445-c1-xOMIXW`; T-440 để lại `%TEMP%\cm-t440-*`. Anh có thể tự dọn.
   - Một vòng sửa lỗi "year file core defects" đã vượt giới hạn 3, anh đã duyệt thêm một lần.
   - Một số bài thử về thời gian chậm khi máy tải (history.spec 101/124 chạy riêng thì đạt).
   - Không ai đẩy lên mạng; không thêm gói nào.

8. **Counts:** Tasks 62 trên 64 (anh đã cho nâng từ 60) | fix Tasks 16 | blocks 0. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App`: `GOAL.md`, `BOARD.md`, `REPORT.md`, `handbacks/`, `evidence/`, `goals/`.
