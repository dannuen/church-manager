# REPORT

1. **Verdict:** Goal reached (góp ý đợt 1). Cả 11 Done check đều pass có bằng chứng; bản duyệt cuối lần 4 pass, converged: yes; em chạy toàn bộ kiểm tra (phần 1 đến 9) trên commit cuối `3a37adf`, tất cả xanh.

2. **How to open the app:** `npm start` trong `F:\Church Manager App` (cửa sổ máy tính, không có địa chỉ web). Từng bước dùng: `QUICKSTART.md`, mục "Góp ý đợt 1".
   - **What it is made of, in plain words:** Church Manager là chương trình trên máy anh, mở một thư mục hội thánh và hiện thành bảng điều khiển. Mọi thứ lưu thành tệp chữ thường trong thư mục đó, anh cũng mở được bằng Obsidian. Đợt này thêm ba thứ. Một: trang Tín hữu có hàng nút lọc theo Chi phái (kể cả "Chưa có Chi phái"), app nhớ lựa chọn khi anh mở một người rồi quay lại. Hai: trang Chi phái có `Thêm gia đình` (chọn nhiều gia đình một lần, kể cả gia đình đang ở Chi phái khác) và `Bỏ khỏi Chi phái`; lần ở Chi phái cũ không bị xoá, chỉ thêm ngày kết thúc, và nếu lưu gặp trục trặc thì app không ghi đè sửa đổi bên ngoài và làm nốt phần còn lại khi lưu lại. Ba: trang ban ngành gợi ý người hợp tuổi hoặc hợp giới tính mà chưa vào ban, có `Thêm` từng người và `Thêm tất cả` (hỏi lại trước). Không có gì rời khỏi máy; không thêm gói nào.

3. **Done checks**
   - 1. Lọc theo một Chi phái: pass. Evidence: handbacks/T-331.md, T-336.md
   - 2. `Chưa có Chi phái` và người ở hai gia đình: pass. Evidence: handbacks/T-331.md, T-336.md
   - 3. App nhớ lựa chọn lọc: pass. Evidence: handbacks/T-331.md, T-336.md
   - 4. Thêm nhiều gia đình một lần: pass. Evidence: handbacks/T-333.md, T-339.md, T-349.md
   - 5. Bỏ một gia đình khỏi Chi phái: pass. Evidence: handbacks/T-333.md, T-339.md, T-346.md
   - 6. Lưu gặp trục trặc không hỏng dữ liệu: pass. Evidence: handbacks/T-333.md, T-339.md, T-346.md, T-349.md
   - 7. Danh sách gợi ý theo tuổi và giới tính: pass. Evidence: handbacks/T-334.md, T-341.md
   - 8. Thêm từng người và thêm tất cả: pass. Evidence: handbacks/T-334.md, T-341.md, T-349.md
   - 9. Ai không được gợi ý: pass. Evidence: handbacks/T-334.md, T-341.md
   - 10. Bàn phím và màn hình lớn: pass. Evidence: handbacks/T-336.md, T-337.md, T-339.md, T-341.md; fullscreen xanh trong evidence/final/
   - 11. Kiểm tra toàn bộ xanh: pass. Evidence: evidence/final/part1.log đến part9.log (956 bài kiểm tra đơn vị; 30 hoặc 31 bài trên màn hình mỗi phần); mở rồi đóng app trên hội thánh giả đã commit git, `git status` trống: evidence/final/probe-open-close.spec.ts

4. **Needs your look:** Một câu hỏi mở: `Thử lại` sau khi người khác sửa tệp bên ngoài có thể thêm một người mà sửa đổi đó đã làm không còn hợp ban (đúng theo kế hoạch, quyết định 13; Reviewer ghi là tuỳ chọn). Nếu anh muốn đổi, cho em biết. Ngoài ra không có mục nào cần anh nhìn tay.

5. **Safety note (from the Reviewer, word for word, T-350)**
   - Stores: only the church's own notes (people, families) and one line per change in the log. Nothing new in this step.
   - Deletes: nothing in this Goal. Leaving or moving a Chi phái only adds an end date; the old history stays. (Elsewhere, only `Xoá` in Tài liệu and `Xoá biên bản`, which ask first and use the Recycle Bin: from T-347's note, not read again by me.)
   - Sends out of the computer: nothing. This Goal changed no network or bridge file, and the scanner finds no open port.
   - Safe with real data: yes. The rare missing log line that the last pass found is fixed, and I found no other.

6. **Not checked or skipped:**
   - T-344 finding 4 (`Thử lại` sau sửa ngoài) không đổi, theo quyết định 13.
   - Tester T-346 và T-349 không chạy `audit` của impeccable (kiểm bàn phím, bề rộng, console bằng tay); T-349 không chạy lại bề rộng điện thoại và focus vì không đổi giao diện.
   - Hai lần dừng liên tiếp rồi hoàn tác bên ngoài cho Danh sách và Thăm viếng chưa dựng riêng (cùng một hàm lưu; đã có kiểm tra ở mức chương trình chính).
   - Lần duyệt cuối không đọc lại PLAN.md.
   - Chế độ tối: app không có, không kiểm.

7. **Problems and blocks that happened:**
   - Bản duyệt cuối lần 1 đến lần 3 mỗi lần tìm một chỗ hở trong nhật ký của lô lưu dở (thiếu một dòng nhật ký, không tệp nào sai); sửa ở T-342, T-345, T-348; lần 4 không còn. Không lần nào mất hoặc ghi đè dữ liệu.
   - Lỗi nhỏ chưa sửa: (a) T-336: rìa phải hàng nút Chi phái ngắn hơn bảng 12 px; dòng ghi chú lỗi lệch 4 px; lọc về ban đầu khi tải lại cửa sổ (đúng kế hoạch); tên Chi phái 120 chữ thành một nút rất rộng. (b) T-337: tiêu đề thẻ 2 dòng canh giữa. (c) T-339: nút `Lưu` hơi thấp ở 1920x1080 khi có cảnh báo; chữ mờ ở hàng đã chọn (4.52:1). (d) T-341: dòng nhật ký `Thêm tất cả` nói số người dự định khi bị dừng giữa chừng; tiêu đề cột 'Việc' thay vì 'Thêm'; không có thông báo đọc to sau `Thêm`; 'Nữ' viết hoa bị bỏ qua (luật cũ); tên trong bảng cao 17 px. (e) T-346: ở cửa sổ 390 px chữ `Thử lại` xếp dọc và trang cuộn ngang 31 px (app dành cho máy tính, ngoài CONSTITUTION 10).
   - Phiên này chạy ở chế độ auto chứ không phải accept edits; không lệnh nào bị từ chối.
   - Các tệp không phải của team đang đổi trong thư mục, em không đụng và không commit: `docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md` (tiêu đề bị đổi thành chữ HOA), `goals/2026-12-07-retro-2-draft/GOAL.md`, `docs/gop-y-dung-thu.md`, `goals/2026-12-12-gop-y-dot-1/`.

8. **Counts:** Tasks 21 | fix Tasks 4 | blocks 0. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App`; `GOAL.md`, `BOARD.md`, `handbacks/`, `evidence/` (T-330 đến T-350, `evidence/final/`).
