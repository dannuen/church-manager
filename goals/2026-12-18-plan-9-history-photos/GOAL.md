# GOAL

Status: reached
Team version: 0.2.7
Task cap: 60

Start commit: eb2b2a4

## Outcome

Làm plan 9 (`docs/plans/2026-11-28-vault-app-9-history-photos.md`): trang Lịch sử Hội Thánh, rồi Album ảnh trên thư mục `Ảnh & Video`. Album xem được ảnh, xoá ảnh (từng ảnh hoặc chọn nhiều), đọc được ảnh iPhone (.heic) và xếp ảnh vào album. Mọi thao tác động đến ảnh của Mục sư đều hỏi lại, đi qua Thùng rác của Windows và có dòng nhật ký.

Lời của Mục sư:
- "Có thể nào cho app cũng đọc được heic không?"
- "Xoá từng ảnh hoặc cho chọn nhiều ảnh để xoá"
- "thêm 1 phần phân loại ảnh theo album"

## User stories

### US1 (P1) Xem trang Lịch sử Hội Thánh
- Why it matters: có một chỗ trong app để đọc lịch sử Hội Thánh như một bài viết đẹp, có video ở trên.
- Given có bài `Lịch sử - đến 2025`, when Mục sư mở trang Lịch sử Hội Thánh, then thấy bài mới nhất với tiêu đề, bảng, danh sách việc và video ở trên đầu.
- Given bài có mã lạ như `<script>`, when mở trang, then mã hiện thành chữ và không chạy gì.
- Given chưa có bài nào, when mở trang, then thấy "Chưa có bài lịch sử." và nút "Viết bản đầu tiên".

### US2 (P1) Sửa, viết bản mới, xem bản cũ
- Why it matters: lịch sử được cập nhật mỗi năm mà không mất bản cũ.
- Given đang xem bài, when bấm `Sửa`, then có khung viết với phần xem trước bên cạnh và lưu vào cùng tệp.
- Given đã có bản `đến 2025`, when bấm `Viết bản mới` và chọn năm 2026, then có tệp `Lịch sử - đến 2026.md` chép nội dung và video của bản mới nhất; chọn năm đã có thì app bắt chọn năm khác và không ghi đè gì.
- Given có nhiều bản, when bấm `Các bản cũ`, then thấy danh sách và mở được từng bản để đọc, không sửa được. Trang này không có nút xoá bản nào.

### US3 (P2) Xem Album ảnh
- Why it matters: tìm và xem lại ảnh sinh hoạt Hội Thánh theo năm và theo album.
- Given thư mục `Ảnh & Video` có ảnh, when mở trang `Ảnh & Video`, then thấy các năm, rồi bìa album (ảnh đầu, tên, số ảnh), rồi lưới ảnh, rồi màn hình xem lớn có `◀ ▶`, phím `←/→` và `Esc`; video chạy được trong màn hình xem.
- Given thư mục con `Giáng Sinh 2025`, when xem, then đó là một album tên `Giáng Sinh 2025`; ảnh nằm ngoài thư mục con xếp theo ngày; ảnh không có ngày chụp lấy ngày của tệp.
- Given 20.000 ảnh, when mở lần đầu, then có tiến độ và cửa sổ không bị đơ; từ lần hai mở trong chưa đến 1 giây.
- Album chỉ xem: tự nó không đổi, đổi tên, xoá hay chuyển tệp nào. Ảnh xem trước và danh sách quét nằm trong thư mục cache của app, ngoài thư mục Hội Thánh.

### US4 (P2) Xoá ảnh
- Why it matters: dọn ảnh hỏng, ảnh trùng, ảnh không cần mà không phải mở Windows.
- Given đang xem một ảnh lớn, when bấm `Xoá` và đồng ý, then ảnh vào Thùng rác, có một dòng nhật ký, và màn hình xem chuyển sang ảnh kế.
- Given lưới ảnh, when bấm `Chọn`, tick nhiều ảnh (hoặc `Chọn tất cả`) rồi bấm `Xoá N ảnh` và đồng ý một lần, then tất cả vào Thùng rác, mỗi tệp một dòng nhật ký; tệp nào không xoá được thì được nêu rõ, phần còn lại vẫn xoá.
- Không có cách xoá cả album hay cả thư mục.

### US5 (P3) Đọc ảnh iPhone (.heic)
- Why it matters: ảnh chụp từ iPhone có đuôi .heic, và Mục sư muốn xem chúng như ảnh thường.
- Given thư mục có ảnh .heic, when xem album, then ảnh .heic hiện ảnh xem trước và xem lớn được như ảnh .jpg; app không tạo tệp mới và không đổi tệp .heic gốc.
- Ảnh .heic xoá được và xếp vào album được như mọi ảnh.

### US6 (P3) Xếp ảnh vào album
- Why it matters: gom ảnh vào đúng sự kiện.
- Given lưới ảnh ở chế độ chọn, when chọn ảnh, bấm `Xếp vào album`, rồi chọn một album có sẵn hoặc gõ tên album mới, and đồng ý, then các ảnh được chuyển vào thư mục album đó (tạo thư mục nếu là tên mới), cùng trong `Ảnh & Video`.
- Given album đã có tệp trùng tên, then tệp đó được bỏ qua và báo rõ, không ghi đè. Mỗi tệp chuyển được có một dòng nhật ký ghi đường dẫn cũ và đường dẫn mới. Ngày chụp không đổi.

## Done checks

Mỗi check là một việc Mục sư có thể thấy chạy. Status là `not checked`, `pass`, `fail` hoặc `needs your look`. `pass` không có bằng chứng thì không tính.

1. Trang Lịch sử hiện bài mới nhất bằng markdown đầy đủ
   - Story: US1
   - How to check: trong church mẫu có hai bản `đến 2020` và `đến 2025`; mở trang Lịch sử Hội Thánh.
   - Who checks: team
   - You will see: bài `đến 2025` với tiêu đề, bảng, danh sách việc, ảnh nhúng; không thấy bản `đến 2020` ở đây.
   - Status: pass
   - Date: 2026-12-13
   - Evidence: handbacks/T-362.md (check 1), evidence/T-362/, handbacks/T-353.md

2. Video ở đầu trang: tệp chạy, link web mở trình duyệt, video sai bị từ chối nhẹ nhàng
   - Story: US1
   - How to check: thử `video:` là tệp trong `Ảnh & Video`, là link https, là `../../x.mp4`, là `javascript:alert(1)`, và là tệp không có.
   - Who checks: team
   - You will see: tệp chạy ngay trong trang; link hiện nút `Xem video` mở trình duyệt; ba trường hợp sau hiện một dòng báo rõ lý do ở chỗ video, bài vẫn hiện, không có gì chạy.
   - Status: pass
   - Date: 2026-12-13
   - Evidence: handbacks/T-362.md (check 2), evidence/T-362/, tests/e2e/history.spec.ts

3. Mã lạ trong bài chỉ hiện thành chữ
   - Story: US1
   - How to check: bài có `<script>alert(1)</script>` và `<img src=x onerror=alert(1)>`.
   - Who checks: team
   - You will see: cả hai hiện nguyên văn thành chữ; không có hộp thoại hay gì chạy.
   - Status: pass
   - Date: 2026-12-13
   - Evidence: handbacks/T-364.md (Reviewer pass), handbacks/T-362.md (check 3), evidence/T-364/

4. Chưa có bài lịch sử nào
   - Story: US1
   - How to check: church mẫu không có thư mục `Lịch sử`; mở trang.
   - Who checks: team
   - You will see: "Chưa có bài lịch sử." và nút `Viết bản đầu tiên`; bấm nút thì hỏi năm rồi mở khung viết.
   - Status: pass
   - Evidence: 2026-12-13, handbacks/T-366.md, evidence/T-366/, handbacks/T-365.md (Reviewer)
   - Date:
   - Evidence:

5. Sửa bài với xem trước bên cạnh
   - Story: US2
   - How to check: bấm `Sửa`, đổi một dòng, xem phần xem trước, lưu; rồi bấm huỷ ở một lần sửa khác.
   - Who checks: team
   - You will see: xem trước đổi ngay khi gõ; sau khi lưu bài hiện dòng mới và tệp đã đổi; huỷ thì bài giữ nguyên.
   - Status: pass
   - Evidence: 2026-12-13, handbacks/T-366.md, evidence/T-366/, handbacks/T-365.md (Reviewer)
   - Date:
   - Evidence:

6. Viết bản mới không ghi đè
   - Story: US2
   - How to check: `Viết bản mới` với năm mặc định (năm nay), rồi lại với năm đã có.
   - Who checks: team
   - You will see: năm mới tạo tệp `Lịch sử - đến <năm>.md` cùng nội dung và video với bản mới nhất; năm đã có thì app đòi chọn năm khác và tệp cũ không đổi.
   - Status: pass
   - Evidence: 2026-12-13, handbacks/T-366.md, evidence/T-366/, handbacks/T-365.md (Reviewer)
   - Date:
   - Evidence:

7. Các bản cũ chỉ đọc, không xoá được
   - Story: US2
   - How to check: bấm `Các bản cũ`, mở một bản.
   - Who checks: team
   - You will see: danh sách các bản theo năm mới nhất trước; mở một bản thì đọc được, không có nút Sửa hay Xoá.
   - Status: pass
   - Evidence: 2026-12-13, handbacks/T-366.md, evidence/T-366/, handbacks/T-365.md (Reviewer)
   - Date:
   - Evidence:

8. Album: năm, bìa album, lưới ảnh, xem lớn, video
   - Story: US3
   - How to check: church mẫu có ảnh trong 4 thư mục con và vài ảnh lẻ, kèm một video; mở trang `Ảnh & Video`, bấm qua từng cấp.
   - Who checks: team
   - You will see: các năm; bìa album có ảnh đầu, tên, số ảnh; lưới ảnh; bấm một ảnh thì xem lớn, `◀ ▶`, `←/→`, `Esc` chạy; video chạy trong màn hình xem.
   - Status: pass
   - Evidence: 2026-12-13, handbacks/T-376.md (Tester, screen), handbacks/T-372.md, handbacks/T-377.md (Reviewer)
   - Date:
   - Evidence:

9. Cách nhóm album
   - Story: US3
   - How to check: ảnh trong `Giáng Sinh 2025` (hai ảnh), hai ảnh lẻ khác ngày, một ảnh không có ngày chụp.
   - Who checks: team
   - You will see: một album `Giáng Sinh 2025` có hai ảnh; hai album theo ngày cho ảnh lẻ; ảnh không có ngày chụp nằm theo ngày của tệp.
   - Status: pass
   - Date: 2026-12-13
   - Evidence: handbacks/T-368.md (Tester, bridge)

10. 20.000 ảnh: có tiến độ lần đầu, dưới 1 giây từ lần hai
    - Story: US3
    - How to check: church mẫu lớn với 20.000 tệp ảnh nhỏ; mở trang lần đầu rồi mở lại lần hai.
    - Who checks: team
    - You will see: lần đầu có số ảnh đã quét và cửa sổ vẫn bấm được; lần hai album hiện trong chưa đến 1 giây.
    - Status: pass
   - Evidence: 2026-12-13, handbacks/T-372.md (Tester, screen), handbacks/T-368.md (bridge), handbacks/T-374.md (Reviewer)
    - Date:
    - Evidence:

11. Thư mục ảnh trống, ảnh hỏng
    - Story: US3
    - How to check: thư mục `Ảnh & Video` trống; rồi một ảnh bị hỏng trong album.
    - Who checks: team
    - You will see: "Chưa có ảnh nào. Bỏ ảnh vào thư mục Ảnh & Video, rồi bấm Quét lại." kèm nút `Quét lại`; ảnh hỏng hiện khung "Không mở được", các ảnh khác bình thường.
    - Status: pass
   - Evidence: 2026-12-13, handbacks/T-372.md (Tester, screen), handbacks/T-368.md (bridge), handbacks/T-374.md (Reviewer)
    - Date:
    - Evidence:

12. Xem album không đổi tệp nào
    - Story: US3
    - How to check: ghi lại danh sách và dấu vân tay của mọi tệp trong `Ảnh & Video`, mở album, quét lại, xem lớn vài ảnh, rồi so sánh.
    - Who checks: team
    - You will see: danh sách và dấu vân tay y hệt; ảnh xem trước và danh sách quét nằm trong thư mục cache của app.
    - Status: pass
   - Evidence: 2026-12-13, handbacks/T-372.md (Tester, screen), handbacks/T-368.md (bridge), handbacks/T-374.md (Reviewer)
    - Date:
    - Evidence:

13. Xoá một ảnh trong màn hình xem lớn
    - Story: US4
    - How to check: xem lớn một ảnh, bấm `Xoá`, thử huỷ rồi thử đồng ý.
    - Who checks: team
    - You will see: câu hỏi nêu tên tệp; huỷ thì ảnh còn; đồng ý thì ảnh nằm trong Thùng rác Windows (khôi phục được), nhật ký có một dòng, màn hình chuyển sang ảnh kế; xoá ảnh cuối của album thì về danh sách album.
    - Status: pass
    - Date: 2026-12-14
    - Evidence: 2026-12-13, handbacks/T-379.md and handbacks/T-383.md (Tester, screen, real Recycle Bin on temp files), handbacks/T-378.md, T-381.md, T-384.md (Reviewer); retest after T-385 by T-386

14. Chọn nhiều ảnh để xoá
    - Story: US4
    - How to check: bấm `Chọn`, tick ba ảnh, rồi thử `Chọn tất cả`, bấm `Xoá N ảnh`; một tệp được giữ mở ở chương trình khác để thử lỗi.
    - Who checks: team
    - You will see: số ảnh đã chọn ở trên; nút `Xoá N ảnh` mờ khi chưa chọn; hỏi lại một lần; các ảnh vào Thùng rác, mỗi tệp một dòng nhật ký; tệp không xoá được được nêu tên, phần còn lại vẫn xoá; không có nút xoá cả album.
    - Status: pass
    - Date: 2026-12-14
    - Evidence: 2026-12-13, handbacks/T-379.md and handbacks/T-383.md (Tester, screen, real Recycle Bin on temp files), handbacks/T-378.md, T-381.md, T-384.md (Reviewer); retest after T-385 by T-386

15. Ảnh .heic xem được như ảnh thường
    - Story: US5
    - How to check: church mẫu có vài ảnh .heic thật (có ngày chụp); mở album, xem lớn, xoá một ảnh .heic, xếp một ảnh vào album khác.
    - Who checks: team
    - You will see: ảnh xem trước và xem lớn hiện được; tệp .heic gốc không đổi và không có tệp mới nào; ảnh .heic nằm đúng năm theo ngày chụp; xoá và xếp vào album chạy như ảnh .jpg.
    - Status: pass
    - Date: 2026-12-18
    - Evidence: handbacks/T-391.md (view, delete), T-393.md (Reviewer), T-395.md, T-397.md, T-400.md (Tester, move part)

16. Xếp ảnh vào album
    - Story: US6
    - How to check: chọn ba ảnh, bấm `Xếp vào album`; thử chọn album có sẵn, rồi thử gõ tên mới; một album đã có tệp trùng tên.
    - Who checks: team
    - You will see: câu hỏi "Chuyển N ảnh vào album '…'?"; tên mới tạo thư mục mới; ảnh nằm trong thư mục của album, vẫn trong `Ảnh & Video`; tệp trùng tên bị bỏ qua và được báo rõ, không ghi đè; mỗi tệp chuyển có một dòng nhật ký ghi đường dẫn cũ và mới; ngày chụp không đổi nên ảnh giữ nguyên năm.
    - Status: pass
    - Date: 2026-12-18
    - Evidence: handbacks/T-400.md (Tester, screen), T-399.md (Reviewer)

17. Các trang mới vừa màn hình từ 1280 đến 3840
    - Story: US1, US3
    - How to check: chạy `tests/e2e/fullscreen.spec.ts` với trang Lịch sử và trang Album đã thêm vào.
    - Who checks: team
    - You will see: cả hai trang đạt ở mọi độ rộng, không cuộn ngang, không dồn về một bên.
    - Status: pass
    - Date: 2026-12-18
    - Evidence: handbacks/T-401.md (Tester, fullscreen.spec.ts 1280 to 3840), handbacks/T-403.md (Reviewer); full check part1 to part21 green on 694c4ed, run by the Orchestrator

18. Hình thức của bài lịch sử và Album ảnh
    - Story: US1, US3
    - How to check: team gửi ảnh chụp màn hình bài lịch sử, bìa album, lưới ảnh và màn hình xem lớn.
    - Who checks: you
    - You will see: ảnh chụp màn hình và một câu hỏi: được, hay cần đổi gì. Câu "được" của Mục sư là pass; team chứng minh phần đo được (chữ đọc rõ, không tràn, vừa màn hình).
    - Status: pass
    - Date: 2026-12-18
    - Evidence: the pastor said yes on 2026-12-18 to the 9 pictures (evidence/T-360/shots); measurable part handbacks/T-401.md, T-403.md

## Edge cases

- Tên tệp ảnh có dấu tiếng Việt, khoảng trắng, hoặc rất dài: vẫn xem, xoá, chuyển được.
- Thư mục con lồng nhau: ảnh thuộc album tên theo thư mục con cấp trên cùng.
- Xoá hoặc chuyển ảnh đang được xem, hoặc album bị bỏ trống sau khi chuyển: màn hình xem về ảnh kế hoặc về danh sách album.
- Hai ảnh trùng tên ở hai thư mục: không lẫn với nhau khi xoá hoặc chuyển.
- Tên album mới có ký tự Windows không cho phép (`\ / : * ? " < > |`): app báo rõ và không tạo thư mục.
- Thùng rác của Windows không dùng được (ổ mạng): app không xoá hẳn thay vào đó; báo rõ và giữ tệp.
- Tệp `.heic` hỏng: hiện khung "Không mở được", ảnh khác bình thường.
- Tệp `video:` nằm ngoài `Ảnh & Video` hoặc là `javascript:`: bị từ chối với lời báo rõ.

## Assumptions

- Thư mục ảnh là `Ảnh & Video` đã đặt trong `church.json` (`media`), và nằm trong thư mục Hội Thánh (quyết định cũ của Mục sư).
- Video và ảnh cùng được chọn, xoá, chuyển như nhau.
- Nhật ký xoá và chuyển ghi vào nhật ký sẵn có của app, như các nút Xoá khác.
- Album mới được tạo ở cấp trên cùng của `Ảnh & Video`, không lồng thêm.
- Xếp ảnh vào album là chuyển tệp trong cùng `Ảnh & Video`, không bao giờ ra ngoài thư mục đó.
- Bài lịch sử nằm ở `Lịch sử/` trong vault, mỗi năm một tệp, như spec §6.10; link `[[Tên]]` trong bài dẫn tới đúng trang của người hoặc ghi chú.
- Hai gói mới (`marked`, gói đọc .heic) do Mục sư duyệt một lần sau Task Plan.

## Out of scope

- Gợi ý tên album bằng AI hoặc theo lịch sự kiện (để sau, theo spec §6.11).
- Xoá cả album hoặc cả thư mục; xoá một bản lịch sử.
- Đổi ảnh .heic sang .jpg bằng nút hay tệp lệnh, hoặc tạo bất kỳ tệp ảnh mới nào.
- Đổi tên album, đổi tên ảnh, xoay ảnh, sửa ảnh.
- Chuyển ảnh ra ngoài `Ảnh & Video`, hoặc đưa ảnh vào vault.
- Bất kỳ việc tải gì từ internet, kể cả video web (chỉ mở bằng trình duyệt của Mục sư).
- Đổi giao diện toàn app; phần hình thức chỉ cho trang Lịch sử và Album.

## Constraints

- See CONSTITUTION.md for the rules every Task follows (kể cả điều 14: vừa màn hình từ 1280 đến 3840).
- Quy tắc riêng của phần này: không có.
- Mỗi chỗ xoá có đủ: hỏi lại, vào Thùng rác của Windows, một dòng nhật ký.
- Không ghi đè tệp nào của Mục sư; tệp trùng tên thì bỏ qua và báo.
- Ảnh và video lịch sử nằm trong `Ảnh & Video`, không bao giờ trong vault. Ảnh xem trước và danh sách quét nằm trong cache của app.
- Markdown hiện bằng `marked`, mã HTML thô luôn hiện thành chữ.
- Pass phải có bằng chứng; test chạy trên church mẫu, không chạm thư mục thật của Mục sư.

## Clarifications

### 2026-12-13
- Q: Làm cả Lịch sử và Album, theo thứ tự nào? -> A: Có, Lịch sử trước (P1), Album ảnh sau (P2).
- Q: Trang Lịch sử hoạt động ra sao (video trên đầu, Sửa với xem trước, Viết bản mới hỏi năm không ghi đè, Các bản cũ chỉ đọc, không xoá bản)? -> A: Có, đúng như vậy.
- Q: Album chỉ xem hay còn làm gì khác? -> A: "Xem và xoá".
- Q: Xoá thế nào? -> A: Xoá từng ảnh hoặc cho chọn nhiều ảnh để xoá.
- Q: Chọn nhiều ảnh để xoá hoạt động ra sao (nút Chọn, Chọn tất cả, hỏi lại một lần, Thùng rác, nhật ký, báo tệp lỗi)? -> A: Được.
- Q: Ảnh .heic xử lý thế nào? -> A: Mục sư muốn đổi sang .jpg bằng một tệp lệnh nhỏ, rồi hỏi liệu app có đọc thẳng được .heic không; chốt: app đọc trực tiếp, không tạo tệp mới, bỏ nút đổi sang .jpg. Task nghiên cứu xác nhận trước; không chạy ổn thì hỏi lại Mục sư.
- Q: Mức số lượng ảnh? -> A: Được: đến 20.000 ảnh, lần đầu có tiến độ, từ lần hai dưới 1 giây.
- Q: Màn hình trống và lỗi (chưa có bài, thư mục trống, video lỗi, ảnh hỏng, mã lạ)? -> A: Được.
- Q: Thêm phần phân loại ảnh theo album? -> A: Có: xếp ảnh vào album bằng cách chuyển vào thư mục thật, có hỏi trước, có nhật ký.
- Q: Quy tắc riêng cho phần này? -> A: Không.
- Q: Duyệt ba gói `marked` 18.4.1, `exifr` 7.1.3, `libheif-js` 1.23.7 (LGPL-3.0, 89 báo cáo bảo mật năm 2026, `exifr` không còn được cập nhật từ 2021, chưa kiểm tra bản quyền HEVC), và giữ ô "Video" trong khung sửa lịch sử? -> A: Được. (Ghi lại 2026-12-13; Task Plan T-352 nêu ba gói, mục Assumptions ghi "hai gói" vì đọc .heic cần hai gói.)

## Changes

<!-- dated lines: "2026-11-27: added check 4; reset check 2 to not checked" -->
