# GOAL

Status: approved
Team version: 0.2.7
Task cap: 60
Start commit: f0700dc

## Outcome

Làm plan 8 (Tài liệu + Biên bản) của Church Manager: trang Tài liệu xem được tệp dạng thẻ và dạng bảng, tìm, mở, kéo tệp vào, xoá; Biên bản họp BCS ghép ảnh thành một PDF, xem từng tháng như băng chuyền kèm ghi chú bên cạnh; trang "Quyết định lớn"; xoá biên bản chỉ khi gõ đúng tháng. Kế hoạch cũ (viết 28/11) được đối chiếu với code hiện nay trước khi làm.

## User stories

<!-- Idea adapted from github/spec-kit's spec (MIT, copyright GitHub, Inc.). -->

### US1 (P1) Trang Tài liệu
- Why it matters: giấy tờ, thư gửi và mẫu đơn của Hội Thánh nằm một chỗ, tìm và mở nhanh.
- Given thư mục `Tài liệu/` có tệp, when Mục sư mở trang Tài liệu, then thấy từng tệp dạng thẻ (hình xem trước, tên, ngày) hoặc dạng bảng (Tên, Loại, Nhóm, Dung lượng, Ngày sửa), tìm được theo tên không dấu, mở được bằng chương trình quen thuộc, kéo tệp vào để chép vào, và xoá được một tệp sau khi app hỏi lại.

### US2 (P1) Ảnh và PDF hiện an toàn
- Why it matters: hình xem trước và PDF phải hiện được mà app vẫn không đọc tệp nào ngoài thư mục Hội Thánh.
- Given một tệp ảnh hoặc PDF trong thư mục Hội Thánh, when trang cần hiện nó, then nó hiện; given một đường dẫn lắt léo hoặc thư mục ảnh trỏ ra ngoài thư mục Hội Thánh, then app từ chối và nói bằng tiếng Việt dễ hiểu.

### US3 (P2) Biên bản họp BCS
- Why it matters: biên bản họp được giữ mãi, xem từng tháng cùng ghi chú.
- Given Mục sư chọn ảnh các trang giấy, when thêm biên bản cho một tháng, then app ghép thành một PDF `Tài liệu/Biên bản/YYYY-MM Biên bản họp BCS.pdf` kèm ghi chú `.md` cùng tên; và có trang xem từng tháng với ◀ ▶, dải năm, PDF và ghi chú nằm cạnh nhau, sửa được ghi chú tại chỗ.

### US4 (P3) Quyết định lớn
- Why it matters: xem mọi quyết định của BCS theo thứ tự thời gian mà không mở từng biên bản.
- Given nhiều biên bản có phần Quyết định, when Mục sư mở "Quyết định lớn", then thấy từng quyết định kèm tháng, bấm vào là mở biên bản đó, và lọc được bằng ô tìm.

### US5 (P3) Xoá biên bản có rào chắn mạnh
- Why it matters: biên bản giữ mãi, xoá nhầm là mất (anh đã chọn "Giữ cách đó", G2, 9/12/2026).
- Given một biên bản, when Mục sư chọn `Xoá biên bản` trong menu `Khác` và gõ đúng tháng, then cả PDF và ghi chú vào Thùng rác của Windows; gõ sai thì nút vẫn tắt.

## Done checks

Trạng thái: `not checked`, `pass`, `fail` hoặc `needs your look`. Một `pass` không có bằng chứng thì không tính.

1. Trang Tài liệu dạng thẻ.
   - Story: US1
   - How to check: mở Tài liệu trên hội thánh giả; xem dạng thẻ.
   - Who checks: team
   - You will see: mỗi tệp một thẻ có hình xem trước (ảnh, trang đầu PDF), tên và ngày; tệp `.docx` hiện biểu tượng loại tệp, không báo lỗi; nút chuyển sang dạng bảng.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-302.md, evidence/T-302/ (commit 7eff7ca; reviews handbacks/T-301.md, T-305.md pass); re-run after Mở accent change: handbacks/T-329.md, evidence/T-329/ (commit b007a84)

2. Trang Tài liệu dạng bảng, tìm và nhóm.
   - Story: US1
   - How to check: chuyển sang dạng bảng; bấm từng tiêu đề cột hai lần; gõ `bien ban` (không dấu) vào ô tìm; bấm từng nhóm; đóng app mở lại.
   - Who checks: team
   - You will see: cột Tên, Loại, Nhóm, Dung lượng, Ngày sửa; bấm tiêu đề hai lần thì đảo thứ tự; ô tìm lọc theo tên không cần dấu; mỗi thư mục con là một nhóm cùng nút `Tất cả`; app nhớ bạn đang dùng dạng thẻ hay bảng.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-302.md, evidence/T-302/ (commit 7eff7ca; reviews handbacks/T-301.md, T-305.md pass); re-run after Mở accent change: handbacks/T-329.md, evidence/T-329/ (commit b007a84)

3. Mở tệp bằng chương trình quen thuộc.
   - Story: US1
   - How to check: bấm đúp một tệp PDF trong trang Tài liệu.
   - Who checks: you (chương trình thật của Windows mở ra); Tester chứng minh phần còn lại: app nhờ Windows mở đúng tệp đó.
   - You will see: tệp mở trong chương trình PDF bạn đang dùng. Chỗ này ghi vào "cần xem" của REPORT.
   - Status: not checked (team part passed: handbacks/T-302.md, evidence/T-302/; your look with the real program pending)
   - Date: 2026-12-12
   - Evidence: handbacks/T-302.md

4. Kéo tệp vào, không đè tệp cũ.
   - Story: US1
   - How to check: kéo `a.pdf` vào trang Tài liệu hai lần; kéo thử một thư mục; thêm tệp bằng nút `Thêm tệp…` chỉ bằng bàn phím (hộp chọn tệp được giả lập khi thử).
   - Who checks: team (hộp chọn tệp thật của Windows: you)
   - You will see: lần hai ra `a (2).pdf`, tệp cũ nguyên vẹn; thư mục bị từ chối bằng một câu rõ ràng; tệp vào đúng nhóm đang chọn; nhật ký ghi `Thêm tài liệu: <tên>`; nút `Thêm tệp…` mở hộp chọn tệp của Windows và tệp chọn xong vào đúng như khi kéo.
   - Status: not checked (team part passed; your look at the real Windows file dialog and mouse drag pending)
   - Date: 2026-12-12
   - Evidence: handbacks/T-302.md

5. Xoá một tài liệu.
   - Story: US1
   - How to check: chọn `Xoá` ở một tệp, thử `Huỷ`, rồi xoá thật.
   - Who checks: team (tệp rời thư mục Hội Thánh, một dòng nhật ký); you nhìn Thùng rác của Windows (ghi vào "cần xem" của REPORT).
   - You will see: app hỏi lại, nêu tên tệp; `Huỷ` giữ nguyên tệp; xoá thì tệp biến khỏi trang và nằm trong Thùng rác, có thể lấy lại.
   - Status: not checked (team part passed; your look at the real Recycle Bin pending)
   - Date: 2026-12-12
   - Evidence: handbacks/T-302.md

6. Ảnh và PDF hiện, đường dẫn lắt léo bị từ chối.
   - Story: US2
   - How to check: chạy bài kiểm tra của app với các địa chỉ `church-file://vault/../x`, `…/%2e%2e/x`, một lối tắt (junction) trong `Tài liệu/` trỏ ra ngoài; mở trang Người có ảnh `anh`.
   - Who checks: team
   - You will see: ảnh và PDF trong thư mục Hội Thánh hiện ra (kể cả tên có dấu và dấu cách); mọi đường dẫn lắt léo trả 404; trang Người hiện ảnh `anh`, thiếu ảnh thì hiện chữ cái đầu; app vẫn không mở kết nối mạng nào.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-295.md, evidence/T-295/check6-log.txt (commit a3a9e5e; reviews handbacks/T-300.md pass)

7. Thư mục ảnh ngoài thư mục Hội Thánh bị từ chối.
   - Story: US2
   - How to check: sửa `church.json` của hội thánh giả cho `media` trỏ ra ngoài thư mục Hội Thánh, rồi mở app.
   - Who checks: team
   - You will see: một câu tiếng Việt nói thư mục ảnh phải nằm trong thư mục Hội Thánh; không tệp nào ngoài đó được mở hay hiện; không đổi gì trong tệp của bạn.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-295.md, evidence/T-295/check7-log.txt (commit a3a9e5e; reviews handbacks/T-300.md pass)

8. Thêm biên bản từ ảnh.
   - Story: US3
   - How to check: chọn `Thêm biên bản`, nhập tháng (mặc định tháng này), chọn 3 ảnh (một ảnh chụp ngang bằng điện thoại), đổi thứ tự bằng ▲▼, xác nhận; thêm lại đúng tháng đó.
   - Who checks: you (hộp chọn ảnh thật của Windows); Tester chứng minh phần còn lại bằng ảnh mẫu.
   - You will see: một PDF 3 trang A4, ảnh chụp ngang hiện thẳng đứng; ghi chú trống có 3 mục Tóm tắt, Quyết định, Việc cần làm; thêm lại đúng tháng thì bị từ chối bằng một câu rõ; nhật ký ghi `Thêm biên bản <YYYY-MM>`.
   - Status: not checked (team part passed: handbacks/T-309.md, evidence/T-309/; your look at the real Windows photo dialog and a real phone photo pending)
   - Date:
   - Evidence:

9. Xem biên bản dạng băng chuyền.
   - Story: US3
   - How to check: mở trang Biên bản trên hội thánh giả (35 tháng, vài tháng thiếu); bấm ◀ ▶, phím ← →, bấm một năm ở dải năm; sửa ghi chú rồi lưu.
   - Who checks: team
   - You will see: PDF và ghi chú nằm cạnh nhau; ◀ ▶ và phím mũi tên nhảy đến tháng có biên bản gần nhất; bấm `2024` thì nhảy đến tháng mới nhất của năm đó; ba mục ghi chú sửa tại chỗ và lưu được, chỉ phần đã sửa đổi trong tệp.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-309.md, evidence/T-309/ (commit 928eb97; reviews handbacks/T-318.md pass)

10. Thiếu một nửa vẫn xem được.
    - Story: US3
    - How to check: mở một tháng chỉ có PDF, rồi một tháng chỉ có ghi chú.
    - Who checks: team
    - You will see: nửa thiếu hiện "Chưa có ghi chú" hoặc "Chưa có bản PDF" kèm nút thêm; nửa còn lại vẫn hiện đủ.
    - Status: pass
    - Date: 2026-12-12
    - Evidence: handbacks/T-309.md, evidence/T-309/out-missing.txt (commit 928eb97)

11. Quyết định lớn.
    - Story: US4
    - How to check: mở trang Quyết định lớn; gõ một từ vào ô tìm; bấm một quyết định.
    - Who checks: team
    - You will see: mọi quyết định của mọi biên bản, cũ nhất trước, mỗi dòng kèm tháng; ô tìm lọc được; bấm vào mở đúng biên bản của tháng đó.
    - Status: pass
    - Date: 2026-12-12
    - Evidence: handbacks/T-320.md, evidence/T-320/ (commit c157247; build handbacks/T-293.md)

12. Xoá biên bản phải gõ đúng tháng.
    - Story: US5
    - How to check: ở một biên bản, mở menu `Khác`, chọn `Xoá biên bản`; gõ sai tháng rồi gõ đúng.
    - Who checks: team (hai tệp rời thư mục Hội Thánh, một dòng nhật ký); you nhìn Thùng rác của Windows (ghi vào "cần xem" của REPORT).
    - You will see: không có nút xoá thường; `Xoá biên bản` chỉ nằm trong `Khác`; nút tắt cho đến khi gõ đúng `YYYY-MM`; xong cả PDF và ghi chú nằm trong Thùng rác, nhật ký có dòng `Xoá biên bản <YYYY-MM>`.
    - Status: not checked (team part passed: handbacks/T-309.md, evidence/T-309/; your look at the real Recycle Bin pending)
    - Date:
    - Evidence:

13. Mọi trang mới nhìn đúng ở màn hình lớn.
    - Story: US1
    - How to check: chạy `tests/e2e/fullscreen.spec.ts` (có thêm Tài liệu, Biên bản, Quyết định lớn).
    - Who checks: team
    - You will see: ba trang mới lấp đầy hoặc nằm giữa từ 1280 đến 3840 rộng; không cuộn ngang; hộp hỏi xoá cũng đúng.
    - Status: pass
    - Date: 2026-12-12
    - Evidence: handbacks/T-320.md, handbacks/T-309.md, evidence/T-320/, evidence/T-309/ (fullscreen.spec.ts + own probe at 1280, 1920, 2560, 3840; commit c157247); re-run on b007a84: handbacks/T-329.md, evidence/final-check-2/

14. Kiểm tra toàn bộ xanh, tệp Hội Thánh không bị đụng ngoài ý muốn.
    - Story: US1
    - How to check: `npm run check:full` trên commit cuối; mở rồi đóng app trên hội thánh giả đã commit git, rồi `git status`.
    - Who checks: team (Orchestrator chạy một lần ở cuối)
    - You will see: mọi phần xanh; mở và đóng app không ghi gì; mọi lần ghi đều có một dòng nhật ký; không ảnh xem trước nào nằm trong thư mục Hội Thánh (chỉ trong Hub).
    - Status: pass
    - Date: 2026-12-12
    - Evidence: evidence/final-check-2/ (commit b007a84, re-run after the design changes T-326 and T-328: part1 typecheck + 925 unit tests + build, parts 2-9 end-to-end 29/29/29/29/29/29/28/28 passed, summary.txt; check14.log: fake church committed in git, app opened and closed, git status empty, 0 new files, 0 thumbnails in church folder, 2 in Hub cache). Earlier run on b6316c4: evidence/final-check/

## Edge cases

- Tên tệp có dấu, dấu cách, tên trùng: chép vào thành `<tên> (2).<ext>`, không đè.
- Tệp không tạo được hình xem trước (`.docx`, PDF hỏng): hiện biểu tượng loại tệp, không báo lỗi, không thử lại mãi.
- Biên bản chỉ có PDF hoặc chỉ có ghi chú: xem được, có nút thêm nửa thiếu.
- Ảnh chụp ngang bằng điện thoại: PDF ghép hiện thẳng đứng.
- Một tháng đã có biên bản: không thêm đè; app nói rõ.
- Tên tệp trong `Tài liệu/Biên bản/` không bắt đầu bằng `YYYY-MM `: bỏ qua, không lỗi.
- Hội thánh chưa có tài liệu hay biên bản nào: trang nói rõ là chưa có.

## Assumptions

- Trang Tài liệu có mục riêng trong thanh bên; Biên bản và Quyết định lớn mở từ đó. Không làm ô (tile) trên dashboard trong Goal này.
- Xoá tài liệu và xoá biên bản đều đưa tệp vào Thùng rác của Windows, không xoá hẳn.
- Hình xem trước lưu trong Hub, không bao giờ trong thư mục Hội Thánh (CONSTITUTION 12).
- Không thêm gói mới: dùng sẵn công cụ xem trước, xem PDF và in ra PDF của Electron.
- Plan 9 (Lịch sử + Ảnh) dùng lại giao thức `church-file://` của Goal này nhưng không nằm trong Goal.
- `docs/gop-y-dung-thu.md` chưa commit; Goal này không sửa nó.

## Out of scope

- Plan 9 đến 11, các góp ý G1, G3, G4, G5.
- Xoá các mục khác của app (Chi phái, quỹ, người…): thuộc Goal xoá riêng của G2.
- Ô dashboard cho Tài liệu hay Biên bản.
- Cho thư mục ảnh nằm ngoài thư mục Hội Thánh.
- Thiết kế giao diện: chỉ dùng markup đơn giản và biến `theme.css`; bước thiết kế D4 làm sau.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Kế hoạch gốc: `docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md`, spec §6.9. Task Plan viết `docs/plans/plan-8.md` (cùng dạng `plan-7.md`) sau khi đối chiếu với code hiện nay, và cập nhật `PLAN.md`, `QUICKSTART.md`.
- Luật an toàn nội dung ở `src/renderer/index.html` dòng 5 phải được nới vừa đủ để hiện ảnh và PDF từ `church-file://`, và không hơn.
- `church-file://` chỉ đọc, chỉ phục vụ đường dẫn thật nằm trong thư mục Hội Thánh.
- Chỉ dùng hội thánh giả trong thư mục tạm (CONSTITUTION 13).
- App không mở kết nối mạng.
- Mọi test khởi động app phải đóng nó bằng `app.close()` (CONSTITUTION 15).

## Clarifications

### 2026-12-12
- Q: Thư mục Ảnh & Video có được nằm ngoài thư mục Hội Thánh không? -> A: Không. Đồng ý đề nghị: app chỉ hiện tệp trong thư mục Hội Thánh; nếu `church.json` trỏ ra ngoài thì báo rõ bằng tiếng Việt và không mở tệp nào ở đó.
- Q: Xoá biên bản có giữ cách khó hơn (menu `Khác`, gõ đúng tháng) không? -> A: Giữ (G2, 9/12/2026: "Giữ cách đó"). Đã chốt từ trước, không hỏi lại.
- Q: Tài liệu thường có nút Xoá không? -> A: Có. Đồng ý đề nghị: app hỏi lại, đưa tệp vào Thùng rác của Windows, ghi một dòng nhật ký.
- Q: Quy tắc riêng cho app này ngoài hiến chương? -> A: Không có.
- 2026-12-12: Trang Biên bản mất chữ gõ dở sau khi xoá rồi thêm lại đúng tháng đó (vòng sửa thứ 3). Anh Dan: "ok" cho đề nghị sửa tận gốc một lần cuối; nếu vẫn chưa sạch, dừng và hỏi lại.
- 2026-12-12: Trang Biên bản: khi thư mục Biên bản đổi từ bên ngoài (đồng bộ) lúc đang gõ, trang chuyển sang `Đang đọc…` và rơi mất con trỏ, phím gõ ngay sau đó bị bỏ. Anh Dan: "đồng ý" cho Coder sửa (chỉ hiện `Đang đọc…` ở lần đọc đầu tiên), loại lỗi mới nên tính là vòng sửa đầu tiên.
- Q: Trên màn hình 4K, trang Biên bản và hộp hỏi xoá giữ nguyên cỡ như màn 1920 (nhỏ ở giữa). Giữ nguyên không? -> A: "ổn" (2026-12-12): giữ nguyên, không phóng to theo màn hình.
- Q: Chữ phụ xám nhỏ (13 px) tương phản 4,0:1, chuẩn 4,5:1. Làm đậm hơn không? -> A: "Đậm lên" (2026-12-12): làm đậm hơn để đạt ít nhất 4,5:1 mọi nơi trong app.
- Q: Nút `Mở` ở Tài liệu (thẻ và bảng) dùng màu nhấn chính của giao diện (terracotta `--accent`, chữ `--on-accent`), `Xoá` giữ kiểu nhạt? -> A: "Đồng ý" (2026-12-12).
- Q: Nút `Mở` đất nung nổi bật cạnh `Xoá` nhạt, và gợi ý ở trang Biên bản: vừa ý chưa (sau khi xem ảnh)? -> A: "ok" (2026-12-12): giữ nguyên.

## Changes

2026-12-12: check 4 now also covers the `Thêm tệp…` button (CONSTITUTION rule 5, keyboard); real Windows file dialog is a `you` step. Check 4 stays not checked.

2026-12-12: added a design polish step after Dan's answer: the small grey text (`--muted` token) is made darker to reach at least 4.5:1 contrast everywhere. No check changes; checks 13 and 14 are re-run on the new commit.

2026-12-12: the `Mở` buttons on the Tài liệu cards and table rows become the primary (accent) button. Checks 1, 2 and 13 are re-run on the new commit (statuses stay `pass` only if the re-run passes; otherwise reset).

<!-- dated lines: "2026-11-27: added check 4; reset check 2 to not checked" -->
