# Bàn giao: chức năng Lịch phục vụ (church schedule, plan 10)

Viết ngày 2026-12-28, trên commit `e2486fb` (nhánh `master`). Dành cho người hoặc phiên AI làm tiếp mà chưa biết gì về việc này.

"Church schedule" ở đây là trang `Lịch phục vụ`: ai phục vụ việc gì, ngày nào. Trang Lịch (Calendar) chung của app là việc khác, chưa làm.

## 1. Tình trạng

- **10a (tạo, gõ tay, xem, nhập lịch) đã làm xong, trừ một check.** 16 trên 17 check đạt. Check 12 (nhập lịch thật của Mục sư) **không đạt** ngày 2026-12-20.
- **10b (app tự xếp người) chưa bắt đầu.** Goal mới là bản nháp, và chỉ được bắt đầu khi 10a đã `reached`.
- **10c, 10d chưa có Goal nháp.**
- Ngày 2026-12-28, kiểm tra kiểu (`tsc`) không lỗi và 1355 bài thử đơn vị đều đạt. Bài thử trên màn hình không chạy lại hôm nay; lần cuối chạy đủ và xanh là trên `56cbcb5` (2026-12-20). Hai commit sau đó chỉ đổi tài liệu.
- **Người dùng chưa có chức năng này.** Bản phát hành 0.2.0 không có mã lịch. 33 commit trên máy chưa đẩy lên GitHub.
- **Sáu tệp tài liệu đang sửa dở, chưa commit:** `BOARD.md`, `GOAL.md`, `docs/gop-y-dung-thu.md`, `docs/specs/2026-12-18-roster-engine-strategy.md`, và `GOAL.md` của hai bản nháp 10a, 10b. Trong đó có kết quả "không đạt" của check 12. Đừng bỏ chúng.
- `REPORT.md` đã cũ ở check 12: còn ghi "needs your look". `GOAL.md` và `BOARD.md` mới đúng.

## 2. Việc đang chặn: check 12

**Chuyện gì xảy ra.** App chỉ nhập bảng markdown. Mục sư cho biết công cụ cũ (Church Roster) không xuất ra tệp mà app nhập được.

**Vì sao không phát hiện sớm.** Tệp mẫu `tests/fixtures/roster/xuat-cong-cu-cu.md` là do team đoán hình dạng bản xuất. Vì vậy check 11 đạt với tệp mẫu nhưng chưa bao giờ chứng minh được hình dạng thật.

**Đang chờ Mục sư trả lời.** Team đã hỏi có được đọc phần xuất tệp của công cụ cũ không. Chưa thấy câu trả lời nào được ghi lại.

**Điều đã đổi từ lúc đó.** Ngày 2026-12-24 công cụ cũ được dựng lại mã nguồn và lên bản 1.30.0, trong kho riêng `~/Projects/church-roster`. Người viết bản bàn giao này chưa mở mã đó, vì Goal cấm agent đọc engine cũ.

Các cách gỡ:

| Cách | Được | Cần gì |
|---|---|---|
| **A. Thêm nút xuất markdown vào công cụ cũ** (đề xuất) | App không phải đổi; vẫn đúng quyết định "không nhận tệp `.roster`" | Mục sư đồng ý sửa công cụ cũ. Goal 10a đang ghi việc này là "Không làm". Làm trong kho của công cụ đó |
| B. Mục sư gửi một bản xuất đã thay hết tên | Biết hình dạng thật, rồi sửa bộ nhập nếu cần | Bản xuất phải là chữ đọc được, không phải ảnh |
| C. Cho app đọc `.roster` | Không cần bước xuất | Đảo quyết định ngày 2026-12-18; Mục sư phải nói rõ |
| D. Bỏ check 12 cho lịch Trường Xuân | Đóng 10a ngay | Mục sư gõ tay lịch đó, hoặc bắt đầu lịch mới trong app |

Với cách A, định dạng đích là các bảng trong `tests/fixtures/roster/`. Các lịch markdown khác của Mục sư (Tam Dân, Ban Đàn, Truyền Thông) có thể thử nhập ngay, không cần chờ. Chưa có ghi chép nào cho biết đã thử chưa.

Goal 10a đã dùng 62 trên 64 Task. Sửa thêm nhiều thì phải xin nâng giới hạn.

## 3. Phải đọc, theo thứ tự

1. `docs/specs/2026-12-18-roster-engine-strategy.md`: chiến lược cả plan 10. **Mục 0 là yêu cầu cứng, thắng mọi chỗ khác.**
2. `CONSTITUTION.md`: luật chung của app.
3. `docs/plans/plan-10a.md`: hình dạng hai loại tệp, mã, trang, dòng nhật ký, mã lỗi, các quyết định.
4. `GOAL.md` (10a) và `REPORT.md`.
5. `goals/2026-12-18-plan-10b-draft/GOAL.md`: chỉ khi làm 10b.

`docs/plans/2026-11-28-vault-app-10-roster-display.md` đã bị thay thế, không theo nữa. `QUICKSTART.md`, các phần "Plan 10a", chỉ cách dùng từng bước.

## 4. Những luật không được phá

- **Không giả định gì về một Hội Thánh nào.** Trường Xuân chỉ là ví dụ. Mã không được có lễ, vai hay luật riêng của nơi nào. Ngoại lệ duy nhất là danh sách chữ gợi ý `SUGGESTED_ITEMS`.
- **Luôn bắt đầu từ trang trắng**, không có mẫu Hội Thánh. Trang chỉ hiện những gì Hội Thánh đó có.
- **Mọi lịch nằm chung một trang.** Ô nào cũng gõ tay được.
- **Chữ của Mục sư là ô khoá.** App không tự đổi. Chi tiết ở mục 5.
- **Chỉ dùng tên giả** trong mã và bài thử. Kho GitHub này công khai. Không agent nào đọc lịch thật hay chép mã engine cũ.
- **Không hiện bước chưa làm**, kể cả nút mờ.
- **Tính năng mới do Claudian Team làm**, không làm trong phiên thường (Mục sư, 2026-12-07).

## 5. Dữ liệu

```
Vault/Roster/Lịch phục vụ/Cách đặt lịch.md   buổi, lễ, tiết mục, danh sách, luật
Vault/Roster/Lịch phục vụ/<năm>.md            bảng lịch của một năm
```

- Cách đặt lịch có nhiều **phiên bản theo ngày** (`phien`, mỗi phiên bản có `tu`). Đổi từ một ngày thì thêm phiên bản mới, nên các ngày trước giữ nguyên.
- Mọi thứ nối với nhau bằng `id`, không bằng tên. Khoá cột là `<lễ>:<tiết mục>:<phần>`.
- Trong bảng năm: `**tên**` là ô khoá, `-` là cố ý để trống, `dd/mm (nghỉ: lý do)` là ngày nghỉ.
- Một ô là của Mục sư nếu in đậm, hoặc khác với tên ghi trong `may_xep`, hoặc không có trong `may_xep`. Ở 10a `may_xep` luôn trống, nên mọi tên đều khoá.
- **Chỗ cho 10b đến 10d đã có sẵn:** `giua_cac_le`, `cach_chia`, `thu_tu`, `dau_thang_rieng`, `danh_sach_le`, `chi_khi`, `luat`, `may_xep`, `khong_xep`. App giữ các khoá này nhưng chưa dùng để xếp. Đừng đặt hình dạng mới; muốn đổi thì phải có Task "Plan change" trước.

## 6. Mã nằm ở đâu

| Phần | Tệp |
|---|---|
| Đọc, ghi cách đặt lịch; phiên bản; cột | `src/core/roster.ts` |
| Tính ngày nhóm, "có vào khi nào" | `src/core/roster-dates.ts` |
| Đọc, ghi tệp năm; ô khoá; ô sẽ mất; đổi tên trong ô | `src/core/roster-file.ts` |
| Đọc bảng markdown để nhập | `src/core/roster-import.ts` |
| Dữ liệu cho ô "Tuần này" | `src/core/roster-week.ts` |
| Đưa tệp lịch vào Thùng rác (`trashRoster`) | `src/main/roster.ts` |
| Ba trang: xem, đặt lịch, nhập | `src/renderer/pages/Roster{,Setup,Import}Page.svelte` |
| Bảng lịch, hộp ô, hộp ngày nghỉ, danh sách | `src/renderer/components/Roster*.svelte` |
| Ô "Tuần này" ở Trang chủ | `src/renderer/modules/RosterWeekTile.svelte` |
| Phần tính toán của các trang | `src/renderer/roster-*.ts` |
| Đổi tên người thì lịch đổi theo | `src/renderer/roster-rename.ts`, gọi từ `PersonPage.svelte` |

`src/core/` không được dùng mã Node, Electron hay màn hình.

Bài thử: `tests/core/roster*.test.ts`, `tests/renderer/roster-*.test.ts`, `tests/main/roster-trash.test.ts`, `tests/e2e/roster-*.spec.ts`. Mười bốn kiểu Hội Thánh nằm ở `tests/roster-fake.ts`.

```powershell
npm run check
```

```powershell
npm run build
```

```powershell
npx playwright test roster
```

Lệnh `playwright` chạy trên bản đã build, nên phải build trước. Bộ đầy đủ là `check:part1` đến `check:part21`. Máy ít bộ nhớ thì chạy từng phần.

## 7. Lỗi và chỗ còn hở đã biết

Không lỗi nào dưới đây làm mất dữ liệu. Danh sách đầy đủ ở `REPORT.md` mục 6.

- **Đổi ngày nhóm từ giữa năm:** tên đã gõ ở các ngày cũ phía sau vẫn còn trong tệp nhưng trang không hiện, và app không báo (`handbacks/T-444.md`, mục 4). Mục sư chưa quyết. Điểm này không có trong `REPORT.md`.
- **Tiêu đề `#` có hàng nghìn dấu cách** làm khung xem trước nhập treo vài giây (`src/core/roster-import.ts:70`).
- **Hoàn tác** không phủ việc đổi cách đặt lịch hay xoá năm. Chỉ có bản trong Thùng rác.
- **Đổi tên người:** vài trường hợp hiếm báo chưa rõ (`handbacks/T-463.md`, `T-464.md`, `T-466.md`).
- **`docs/plans/plan-10a.md` còn thiếu ba điều:** việc đổi tên người theo vào lịch, lỗi `note_changed` của `trashRoster`, và dòng nhật ký "Ghi nốt lịch năm theo cách đặt lịch". Bổ sung trước khi làm 10b.
- **Chưa kiểm:** gõ Unikey/Telex thật, trình đọc màn hình, độ tương phản màu, giao diện Obsidian thật.

## 8. Các phần tiếp theo

| Phần | Làm gì |
|---|---|
| **10b** | Nút `Xếp lịch`, xem trước, giữ ô khoá, ba bước mới (người giữa các lễ, cách chia, luật), "Vì sao?", số lượt cả năm, nối sang năm sau |
| **10c** | Đổi nguồn và người thay, nối tiếp việc khác, người chỉ phục vụ đầu tháng, giãn cách tự đặt |
| **10d** | Word, JPG, in, bảng công bằng. Xong phần này mới bỏ được công cụ cũ |

Cho 10b, những điều dễ làm sai:

- Vòng xoay là "ai lâu nhất chưa làm thì trước". Không cần khớp engine cũ từng ô.
- Chúa nhật đầu tháng của Hướng dẫn chương trình được xếp trước và luôn tính là một lượt. Nếu bỏ điều này, tổng lượt chênh nhau tới 3.
- Bộ xếp và bộ kiểm tra luật phải là hai phần mã riêng.
- Lịch nhập từ markdown toàn ô khoá, nên app không xếp được gì cho tới khi Mục sư bấm `Trả lại cho app xếp`.
- **Nhu cầu mới từ công cụ cũ (2026-12-24):** Mục sư đã thêm luật Ban hát hai lễ không trùng nhau trong cùng ngày. Cách chia `Mỗi lễ người khác` cho riêng tiết mục đó có vẻ đáp ứng được. Nên thêm trường hợp này vào check 11 của 10b.

Mã thử nghiệm ở `docs/research/roster-thu-nghiem/` chỉ để tham khảo, không dùng cho app.

## 9. Câu hỏi chờ Mục sư

**Để đóng 10a**
1. Gỡ check 12 theo cách nào: A, B, C hay D ở mục 2?
2. Khi đổi ngày nhóm làm ẩn tên đã gõ, app có nên báo không? Đề xuất: báo số ô và hỏi.
3. Các câu nhỏ về chữ và hình thức ở `REPORT.md` mục 4. Không chặn việc gì.

**Trước khi duyệt 10b**

4. `Xếp lại` mặc định từ ngày nào? Đề xuất: đầu tháng sau.
5. Người mới vào giữa năm được xếp ngay hay vào cuối vòng? Đề xuất: cuối vòng.
6. "Không hai tuần liền" là `không bao giờ` cho mọi việc, hay chỉ Hướng dẫn chương trình? Đề xuất: chỉ Hướng dẫn chương trình.
7. Có làm G11 (vị trí nhà các gia đình) trước 10b để kịp Tết không? Đã đề xuất ngày 2026-12-20, chưa thấy trả lời.

## 10. Bước đầu tiên cho người làm tiếp

1. Xem `git status`, rồi commit sáu tệp tài liệu đang dở.
2. Hỏi Mục sư câu 1, rồi gỡ check 12.
3. Khi check 12 đạt: sửa `REPORT.md`, đổi Goal 10a sang `reached`, bổ sung ba điều còn thiếu vào `plan-10a.md`.
4. Hỏi câu 4 đến 7, đối chiếu bản nháp 10b với mã đã làm, rồi giao cho Claudian Team.
