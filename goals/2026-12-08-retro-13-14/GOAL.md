# GOAL

Status: reached
Team version: 0.2.7
Task cap: 60
Start commit: 4a1f02a

## Outcome

Làm mục 13 và 14 của `docs/kiem-tra-2026-12-07.md`. Dùng được các hộp hỏi và form bằng bàn phím mà không lạc con trỏ. Code chép nhiều nơi còn một bản, để plan 8 đến 11 dùng lại. Ngoài bàn phím, con trỏ và việc trang phía sau bị khoá khi hộp hỏi mở, Mục sư không thấy gì khác.

## User stories

### US1 (P1) Hộp hỏi và form dùng được bằng bàn phím
- Why it matters: không lạc con trỏ.
- Given một hộp hỏi đang mở, when Mục sư bấm Tab, Shift+Tab hoặc Escape, then con trỏ ở trong hộp, Escape chọn lựa chọn an toàn và con trỏ về chỗ cũ.
- Given một form đang mở, when Mục sư đóng bằng Huỷ, Escape hoặc Lưu, then con trỏ về nút đã mở form.

### US2 (P2) Code chép nhiều nơi còn một bản
- Why it matters: để plan 8 đến 11 dùng lại.
- Given code đã gom, when Mục sư dùng app, then mọi thứ chạy như trước.

## Done checks

1. Trong `src/renderer` chỉ còn một nơi có `role="alertdialog"`, và không còn `.ask-scrim`.
   - Story: US1
   - How to check: `rg 'role="alertdialog"' src/renderer` (một dòng) và `rg 'ask-scrim' src/renderer` (không dòng nào)
   - Who checks: team
   - You will see: không thấy gì khác trên màn hình
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-272.md; Orchestrator rg 2026-12-08
2. Test màn hình cho mỗi loại hộp hỏi: Tab đi hết vòng không ra trang sau, Escape chọn an toàn, con trỏ về chỗ cũ.
   - Story: US1
   - How to check: chạy spec e2e của các hộp hỏi
   - Who checks: team
   - You will see: con trỏ ở trong hộp hỏi cho tới khi đóng
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-272.md, handbacks/T-274.md
3. Test màn hình: đóng form bằng Huỷ, Escape và Lưu ở các trang của việc 2 (Families, ChiPhaiList, Family, ChiPhai, Person), con trỏ về đúng nút mở.
   - Story: US1
   - How to check: chạy spec e2e về con trỏ sau khi đóng form
   - Who checks: team
   - You will see: con trỏ về nút đã mở form
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-278.md
4. Chỉ còn một hàm kiểm tra ngày từng phần, có unit test: năm, năm-tháng, năm-tháng-ngày, tháng 13, ngày 45, ô trống.
   - Story: US2
   - How to check: `rg 'realDate' src` và chạy unit test của `src/core/dates.ts`
   - Who checks: team
   - You will see: không thấy gì khác trên màn hình
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-285.md
5. Các test về chữ chưa lưu, sửa bên ngoài và đổi tên vẫn qua. Không bỏ hay nới test nào; test nào phải đổi thì ghi lý do.
   - Story: US1, US2
   - How to check: chạy các spec đó; đọc `git diff 4a1f02a -- tests`
   - Who checks: team
   - You will see: app giữ chữ đã gõ và không ghi đè bản sửa ngoài, như trước
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-287.md, handbacks/T-286.md, handbacks/T-271.md
6. Handback ghi số dòng thêm và bớt trong `src`. Phần B phải làm code ngắn đi.
   - Story: US2
   - How to check: `git diff --shortstat <commit cuối phần A> <commit cuối> -- src`
   - Who checks: team
   - You will see: không thấy gì khác trên màn hình
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-270.md; Orchestrator: part B +42 -54
7. `npm run check:part1` đến `check:part9` đều qua trên commit cuối, mỗi lúc chỉ chạy một lệnh nặng.
   - Story: US1, US2
   - How to check: chạy từng lệnh
   - Who checks: team
   - You will see: tất cả đều qua
   - Status: pass
   - Date: 2026-12-08
   - Evidence: Orchestrator ran check:part1-9 on 0a7c4e4, all exit 0; handbacks/T-270.md
8. Reviewer xem lần cuối, không còn lỗi phải sửa. Chú ý mất chữ đã gõ và ghi đè bản sửa trong Obsidian.
   - Story: US1, US2
   - How to check: Handback của lượt xem cuối
   - Who checks: team
   - You will see: báo cáo không còn lỗi phải sửa
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-271.md
9. Cập nhật `docs/plans/plan-changes.md`, `QUICKSTART.md` nếu bước dùng đổi, và đánh dấu mục 13, 14 trong `docs/kiem-tra-2026-12-07.md`.
   - Story: US1, US2
   - How to check: đọc các tệp
   - Who checks: team
   - You will see: mục 13, 14 được đánh dấu
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-270.md, handbacks/T-271.md

10. App không hiện hộp lỗi "A JavaScript error occurred in the main process" (EPIPE) khi nơi nhận dòng log của app đã đóng.
   - Story: US2
   - How to check: test mở app, đóng đầu đọc stdout và stderr, làm cho việc đọc lại tệp bị lỗi; app vẫn chạy, không có lỗi chưa bắt
   - Who checks: team
   - You will see: hộp lỗi đó không hiện nữa
   - Status: pass
   - Date: 2026-12-08
   - Evidence: handbacks/T-276.md

## Việc phải làm (lời của người dùng)

Làm lần lượt vì cùng sửa một số tệp. Phần A trước, phần B sau.

### Phần A: mục 13

**Việc 1. Một component hộp hỏi chung**, dùng `<dialog>` có sẵn với `showModal()`. Thay cả 8 bản: LeaveAsk, VisitForm, MoneyFundView, Frame, MoneyPage, MoneyReportPage, PeoplePage, PersonPage.
- Tab và Shift+Tab không chạy vào trang phía sau. Escape là lựa chọn an toàn (Ở lại hoặc Huỷ). Mở ra thì con trỏ ở nút an toàn.
- Đóng bằng lựa chọn an toàn thì con trỏ về chỗ cũ.
- Escape trong hộp hỏi không được đóng luôn form bên dưới. Escape trong form mở hộp hỏi thì hộp phải ở lại.
- Giữ role `alertdialog`, tiêu đề, câu chữ, tên nút và hình thức hiện tại. Hộp Gộp quỹ có ô nhập bên trong, phải giữ.
- LeaveAsk giữ `holdLeave` và `closing(fn, typed)`. Các câu hỏi "Bỏ chữ chưa lưu?" tự viết ở PersonPage, PeoplePage, VisitForm, MoneyPage chuyển sang LeaveAsk nếu hành vi giữ nguyên.
- Lưu ý: `.ask-scrim` đang có `pointer-events: none`, nên hiện nay vẫn bấm được trang phía sau. `showModal()` sẽ khoá trang đó. Kiểm tra Frame (Sửa bố cục, nút Xong) trước khi đổi.

**Việc 2. Đóng form thì con trỏ về nút đã mở nó.** Lỗi đã biết: FamiliesPage và ChiPhaiListPage nhớ nút cũ, nhưng nút đó được vẽ lại khi form đóng. Kiểm tra cả form ở FamilyPage, ChiPhaiPage, PersonPage. MinistriesPage, MinistryPage và BcsPage đã làm đúng, dùng làm mẫu.

### Phần B: mục 14

**Việc 3. Kiểm tra ngày:** `realDate` có 5 bản (FamilyForm, ChiPhaiPage, FamilyPage, MinistryPage, PersonPage) và câu "Ngày chưa đúng. Hãy gõ năm, năm-tháng…" chép theo. Gom hàm về `src/core/dates.ts` (có unit test), câu về `src/shared/errors.ts`. Giữ nguyên ví dụ 2026-11 hoặc 2026-11-28 của từng ô. `VISIT_DATE` và `FUND_DAY` là luật khác, không gộp.

**Việc 4.** Chỉ gom tiếp các phần sau nếu code ngắn hơn và hành vi giữ nguyên; nếu không thì để lại và ghi lý do:
- 4a. Lưu có mốc (`base` và `changed(e)`): PersonPage, FamilyPage, ChiPhaiPage, MinistryPage, BcsPage. Hai chỗ tiền có mốc riêng theo dòng, không ép gộp.
- 4b. Đổi tên: PersonPage chép phần chuyển tệp của `moveGroupFile` trong `rename-group.ts`; `done` và `retry` giống nhau ở FamilyPage và ChiPhaiPage.
- 4c. Kiểm tra tên mới: FamilyForm, ChiPhaiListPage, MinistriesPage, `rename-group.ts`.

## Edge cases

- Hộp hỏi mở từ trong form: Escape chỉ đóng hộp, form còn nguyên chữ.
- Nút mở form được vẽ lại khi form đóng.
- Ngày: ô trống, tháng 13, ngày 45.

## Assumptions

- Lời yêu cầu ngày 2026-12-07 đã có đủ kết quả, việc làm và Done checks, nên được coi là đã duyệt.
- Các Task không gắn thẻ `design`: người dùng yêu cầu không đổi giao diện.

## Out of scope

- Không tính năng mới, không package mới, không đổi khoá hay định dạng tệp dữ liệu, không đổi giao diện.
- Không làm mục 17 đến 20, không làm plan 8.
- Không push, không thêm remote.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Chỉ dùng dữ liệu giả trong thư mục tạm ngoài OneDrive. Cửa sổ test không được hiện lên màn hình.
- Chỉ hỏi người dùng khi phải đổi điều Mục sư nhìn thấy ngoài những gì ghi ở trên.

## Clarifications

## Changes

- 2026-12-07: thêm Done check 10. Người dùng báo hộp lỗi EPIPE hiện nhiều lần ("Check your stuff this kept happening").
