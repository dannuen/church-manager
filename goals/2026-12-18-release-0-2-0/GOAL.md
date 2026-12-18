# GOAL

Status: reached
Team version: 0.2.7
Task cap: 60

## Outcome

Mục sư muốn có một bản cài đặt thử (pre-release) mới của Church Manager cho đợt cập nhật vừa xong (trang Lịch sử Hội Thánh và Album ảnh, cùng các thay đổi từ bản 0.1.1). Số phiên bản là 0.2.0. Team chuẩn bị mọi thứ trên máy này; Mục sư tự đẩy thẻ phiên bản lên GitHub để GitHub dựng bộ cài Windows và Mac.

## User stories

### US1 (P1) Bản 0.2.0 sẵn sàng để phát hành thử
- Why it matters: Mục sư muốn gửi bản mới cho người khác dùng thử.
- Given dự án đã xong plan 9, when team làm xong, then có bộ cài Windows 0.2.0 chạy được, có ghi chú cập nhật bằng tiếng Việt dễ hiểu, và một thẻ `v0.2.0` nằm trên máy, chỉ còn chờ Mục sư đẩy lên.

## Done checks

1. Phiên bản 0.2.0 và bộ cài Windows
   - Story: US1
   - How to check: đọc `version` trong `package.json` (và `package-lock.json`); chạy `npm run dist:win`; xem tệp `dist/Church-Manager-Setup-0.2.0.exe`.
   - Who checks: team
   - You will see: phiên bản là 0.2.0 ở mọi nơi; có tệp `Church-Manager-Setup-0.2.0.exe`; mọi chỗ trong README và hướng dẫn cài đặt nêu số phiên bản (nếu có) đều đúng.
   - Status: pass
   - Date: 2026-12-18
   - Evidence: handbacks/T-404.md, T-405.md (version 0.2.0, Setup-0.2.0.exe 114,168,555 bytes)

2. App đã đóng gói mở được
   - Story: US1
   - How to check: chạy `npm run dist:try -- <tệp chương trình trong dist/win-unpacked>` (cách GitHub thử).
   - Who checks: team
   - You will see: lệnh in "packaged app works on win32"; app tạo được Hội Thánh thử trong thư mục tạm, thoát rồi mở lại vẫn thấy. Không dùng thư mục thật của Mục sư.
   - Status: pass
   - Date: 2026-12-18
   - Evidence: handbacks/T-405.md (dist:try run by the Tester, exit 0, "packaged app works on win32 x64")

3. Ghi chú cập nhật
   - Story: US1
   - How to check: đọc phần đầu của `CHANGELOG.md`.
   - Who checks: team
   - You will see: một mục "0.2.0 (bản thử)" bằng tiếng Việt đơn giản, nói những gì mới từ 0.1.1 (Tài liệu và Biên bản, Lịch sử Hội Thánh, Ảnh & Video, xoá và xếp ảnh, ảnh .heic, và các sửa lỗi lớn), mỗi điều một dòng, không có tên tệp hay từ kỹ thuật, và nói rõ những gì chưa thử (ổ mạng, USB, OneDrive).
   - Status: pass
   - Date: 2026-12-18
   - Evidence: handbacks/T-405.md (CHANGELOG 0.2.0 section read and cross-checked with the plan 9 report)

4. Thẻ trên máy, chưa đẩy lên
   - Story: US1
   - How to check: `git tag`, `git log -1 v0.2.0`, `git remote -v`, `git status`.
   - Who checks: team
   - You will see: thẻ `v0.2.0` nằm trên lần commit phát hành; không có gì bị đẩy lên; `REPORT.md` ghi đúng lệnh Mục sư cần gõ để đẩy thẻ.
   - Status: pass
   - Date: 2026-12-18
   - Evidence: handbacks/T-405.md (tag v0.2.0 annotated on 1b07e86, nothing pushed); push command in REPORT.md

## Edge cases

- Bộ cài Mac chỉ dựng được trên GitHub (cần máy Mac): team không dựng và không nói là đã thử.
- Có thay đổi chưa commit không thuộc việc này (`docs/gop-y-dung-thu.md`, một tệp trong `goals/2026-12-07-retro-2-draft/`, một tệp `docs/plans/2026-11-28-vault-app-8-...`): không đụng, không đưa vào commit.

## Assumptions

- Chọn 0.2.0 vì có tính năng lớn mới (Mục sư đã đồng ý ngày 2026-12-18).
- Bản này là pre-release: workflow GitHub tự đánh dấu pre-release khi có thẻ `v*`.
- Bộ cài không ký số, như các bản trước.

## Out of scope

- Đẩy thẻ hoặc mã lên GitHub (team không được phép; Mục sư làm).
- Tính năng mới, sửa lỗi mới, plan 10.
- Dựng bộ cài Mac trên máy này.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Không `git push`, không thêm remote. Chỉ commit và thẻ trên máy.
- Không dùng thư mục thật của Mục sư; mọi thử nghiệm trong thư mục tạm.

## Clarifications

### 2026-12-18
- Q: Làm bản pre-release mới cho đợt cập nhật; số nào? -> A: 0.2.0 (Mục sư: "yes" với đề nghị 0.2.0).
- Q: Ai đẩy thẻ? -> A: Team không được đẩy; Mục sư đẩy thẻ (đã nói ở câu hỏi trước).

## Changes

<!-- dated lines: "2026-11-27: added check 4; reset check 2 to not checked" -->
