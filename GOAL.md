# GOAL

Status: approved
Team version: 0.2.7
Task cap: 25

Start commit: b900944

## Outcome

Làm ba góp ý đầu tiên khi dùng thử app (G5, G1, G3 trong `docs/gop-y-dung-thu.md`): lọc tín hữu theo Chi phái; thêm, chuyển và bỏ gia đình ngay tại trang Chi phái; trang ban ngành liệt kê những người hợp tuổi hoặc hợp giới tính mà chưa vào ban. Cả ba dùng lại những gì app đã có, không thêm ô nào vào tệp của Hội Thánh.

Lời của Mục sư:
- "Trang tín hữu cần thêm nút lọc theo Chi phái"
- "tôi muốn là mình có thể vào trang chi file và có một cái nút đó là thêm gia đình vào trong cái chi file đó. Để khi mà bấm nút đó thì tôi có thể chọn những gia đình nào nằm trong chi file này." ("chi file" là "Chi phái")
- "ban ngành phải có một cái gợi ý rằng người đó nằm trong độ tuổi đó hoặc người đó nằm trong cái giới tính đó thì sẽ nằm trong ban ngành nào."

## User stories

### US1 (P1) Lọc tín hữu theo Chi phái
- Why it matters: xem nhanh ai thuộc một Chi phái, và ai chưa thuộc Chi phái nào (G5).
- Given trang Tín hữu có người thuộc nhiều Chi phái, when Mục sư bấm nút của một Chi phái, then chỉ còn những người đang ở gia đình thuộc Chi phái đó, và lọc này dùng chung được với lọc trạng thái và ô tìm.
- Given có người chưa thuộc Chi phái nào, when Mục sư bấm `Chưa có Chi phái`, then thấy đúng những người đó.

### US2 (P2) Thêm, chuyển, bỏ gia đình tại trang Chi phái
- Why it matters: không phải mở từng trang gia đình để đổi Chi phái (G1).
- Given trang của một Chi phái, when Mục sư bấm `Thêm gia đình`, chọn một hay nhiều gia đình rồi bấm `Lưu`, then các gia đình đó vào Chi phái này; gia đình đang ở Chi phái khác thì được chuyển sang, và lịch sử cũ còn nguyên.
- Given một gia đình trong Chi phái, when Mục sư bấm `Bỏ khỏi Chi phái` rồi `Lưu`, then gia đình đó không còn trong Chi phái nào, và lịch sử vẫn ghi từng ở đây từ ngày nào đến ngày nào.

### US3 (P3) Trang ban ngành gợi ý người chưa vào ban
- Why it matters: không phải mở từng người mới biết ai hợp ban nào (G3).
- Given một ban theo tuổi hoặc theo giới tính, when Mục sư mở trang ban đó, then thấy danh sách người hợp mà chưa vào ban, thêm được từng người hoặc tất cả. App chỉ gợi ý, không tự thêm ai.

## Done checks

1. Lọc theo một Chi phái.
   - Story: US1
   - How to check: mở Tín hữu trên hội thánh giả; bấm một Chi phái; so với số người ở trang của Chi phái đó; đổi lọc trạng thái; gõ một tên vào ô tìm.
   - Who checks: team
   - You will see: một hàng nút Chi phái cùng kiểu với hàng nút trạng thái, có nút `Mọi Chi phái`; chọn `Tất cả` trạng thái và một Chi phái thì số người bằng số người ở trang Chi phái đó; ba cách lọc dùng chung được với nhau.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-331.md, handbacks/T-336.md, evidence/T-336/

2. Lọc `Chưa có Chi phái`, và người ở hai gia đình.
   - Story: US1
   - How to check: bấm `Chưa có Chi phái`; dựng một người ở hai gia đình thuộc hai Chi phái rồi lọc từng Chi phái.
   - Who checks: team
   - You will see: `Chưa có Chi phái` gồm người chưa ở gia đình nào và người ở gia đình chưa có Chi phái; người ở hai Chi phái hiện ở cả hai.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-331.md, handbacks/T-336.md, evidence/T-336/

3. App nhớ lựa chọn lọc.
   - Story: US1
   - How to check: chọn một Chi phái, mở một người, bấm `Quay lại`; đổi tên Chi phái đang chọn; mở một hội thánh khác.
   - Who checks: team
   - You will see: quay lại vẫn còn lọc; Chi phái đang chọn không còn tên đó thì lọc về `Mọi Chi phái`, không hiện trang trống khó hiểu; mở hội thánh khác thì lọc trở về ban đầu.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-331.md, handbacks/T-336.md, evidence/T-336/

4. Thêm nhiều gia đình một lần, có cả gia đình ở Chi phái khác.
   - Story: US2
   - How to check: ở trang một Chi phái, bấm `Thêm gia đình`; tìm không dấu; chọn một gia đình chưa có Chi phái và một gia đình đang ở Chi phái khác; `Lưu`; mở trang của Chi phái cũ và của từng gia đình.
   - Who checks: team
   - You will see: mỗi gia đình trong danh sách chọn ghi rõ Chi phái hiện tại hoặc "Chưa có Chi phái"; gia đình đã ở đây thì không nằm trong danh sách; trước khi lưu thấy số gia đình sẽ thêm và số gia đình chuyển từ nơi khác; lưu xong cả hai ở Chi phái này, không còn ở Chi phái cũ; trong tệp, lần ở Chi phái cũ còn nguyên và có ngày kết thúc; nhật ký có đúng một dòng cho cả lần lưu.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-333.md, T-338.md, T-339.md; evidence/T-339/

5. Bỏ một gia đình khỏi Chi phái.
   - Story: US2
   - How to check: bấm `Bỏ khỏi Chi phái` ở một gia đình, thử `Huỷ`, rồi làm lại và `Lưu`; thêm lại chính gia đình đó vào Chi phái này.
   - Who checks: team
   - You will see: `Huỷ` không đổi gì; lưu xong gia đình rời danh sách, trang gia đình ghi "Chưa có Chi phái"; tệp gia đình chỉ thêm ngày kết thúc, không mất dòng nào; nhật ký có một dòng; thêm lại được.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-333.md, T-338.md, T-339.md; evidence/T-339/

6. Lưu gặp trục trặc thì không hỏng dữ liệu.
   - Story: US2
   - How to check: trong lúc danh sách chọn đang mở, sửa tệp của một gia đình đã chọn từ bên ngoài rồi bấm `Lưu`; lần khác, khoá tệp của gia đình thứ hai trong ba gia đình rồi `Lưu`, mở khoá và `Lưu` lại; gõ ngày sớm hơn ngày gia đình vào Chi phái cũ.
   - Who checks: team
   - You will see: một câu tiếng Việt nêu tên gia đình bị vướng; sửa bên ngoài thì không bị ghi đè; lưu lại thì làm nốt phần còn lại, không gia đình nào bị ghi hai lần vào cùng Chi phái; ngày quá sớm bị từ chối trước khi ghi bất cứ tệp nào.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-333.md, T-338.md, T-339.md; evidence/T-339/

7. Danh sách gợi ý trên trang ban theo tuổi và ban theo giới tính.
   - Story: US3
   - How to check: mở một ban theo tuổi, một ban theo giới tính và một ban chức năng trên hội thánh giả; với ba người trong danh sách, mở trang của từng người.
   - Who checks: team
   - You will see: mục "Người hợp tuổi chưa vào ban" ở ban theo tuổi, "Người hợp giới tính chưa vào ban" ở ban theo giới tính; mỗi dòng có tên, tuổi, trạng thái và nút `Thêm`; trang của từng người cũng gợi ý đúng ban đó; ban chức năng không có mục này; không ai bị tự thêm vào ban.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-334.md, T-341.md; evidence/T-341/

8. Thêm từng người và thêm tất cả.
   - Story: US3
   - How to check: bấm `Thêm` ở một người; bấm `Thêm tất cả`, thử `Huỷ`, rồi đồng ý.
   - Who checks: team
   - You will see: người được thêm chuyển xuống bảng thành viên với vai trò `Ban viên`, từ tháng này; `Thêm tất cả` hỏi lại và nêu số người; `Huỷ` không đổi gì; đồng ý thì mọi người trong danh sách vào ban, mục gợi ý biến mất, nhật ký có một dòng cho cả lần.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-334.md, T-341.md; evidence/T-341/

9. Ai không được gợi ý.
   - Story: US3
   - How to check: chạy bài kiểm tra của app với người chưa có ngày sinh, người đã ở một ban theo tuổi khác, người có trạng thái thuộc nhóm "Đã kết thúc", người chưa có giới tính, và một ghi chú bị lỗi.
   - Who checks: team
   - You will see: không người nào trong số đó có trong danh sách gợi ý (người đã ở ban theo tuổi vẫn được gợi ý cho ban theo giới tính); ban chưa có độ tuổi hoặc chưa có giới tính thì không gợi ý ai.
   - Status: pass
   - Date: 2026-12-12
   - Evidence: handbacks/T-334.md, T-341.md; evidence/T-341/

10. Dùng được bằng bàn phím và đúng ở màn hình lớn.
    - Story: US1
    - How to check: làm lại check 1, 4, 5 và 8 chỉ bằng bàn phím; chạy `tests/e2e/fullscreen.spec.ts`, có thêm danh sách chọn gia đình đang mở và mục gợi ý có nhiều người.
    - Who checks: team
    - You will see: mọi nút bấm được bằng phím, luôn thấy đang ở nút nào, `Escape` là `Huỷ`, đóng xong con trỏ về đúng chỗ; từ 1280 đến 3840 rộng không cuộn ngang, hàng nút Chi phái tự xuống dòng khi có nhiều Chi phái.
    - Status: pass
    - Date: 2026-12-12
    - Evidence: handbacks/T-331.md, T-333.md, T-336.md, T-337.md, T-339.md, T-341.md (keyboard, widths); tests/e2e/fullscreen.spec.ts green in evidence/final/part2-9.log; handbacks/T-350.md

11. Kiểm tra toàn bộ xanh.
    - Story: US1
    - How to check: chạy lần lượt `check:part1` đến `check:part9` trên commit cuối; mở rồi đóng app trên hội thánh giả đã commit git, rồi `git status`.
    - Who checks: team (Orchestrator chạy một lần ở cuối)
    - You will see: mọi phần xanh; mở và đóng app không ghi gì; mỗi lần lưu chỉ đổi đúng các tệp liên quan và có một dòng nhật ký.
    - Status: pass
    - Date: 2026-12-12
    - Evidence: Orchestrator ran check:part1 to part9 on 3a37adf, all exit 0: evidence/final/part1.log to part9.log (956 unit tests; 30 or 31 screen tests per part); open and close on a git-committed fake church leaves git status empty: evidence/final/probe-open-close.spec.ts; handbacks/T-350.md

## Edge cases

- Hội thánh chưa có Chi phái nào: trang Tín hữu không hiện hàng nút Chi phái.
- Không còn gia đình nào để thêm: danh sách chọn nói rõ, không để trống.
- Không ai khớp cả ba cách lọc: trang nói rõ và chỉ cách bỏ bớt lọc.
- Tệp gia đình bị lỗi: không có trong danh sách chọn, không bị ghi; app nói có bao nhiêu gia đình không đọc được.
- Gia đình không còn thành viên nào: không có trong danh sách chọn, như trang Chi phái hiện nay.
- Ban có rất nhiều người hợp: danh sách vẫn đọc được, bảng thành viên không bị đẩy xuống quá xa (ví dụ hiện 10 người đầu và nút `Xem hết`).

## Assumptions

- Danh sách gợi ý ở trang ban dùng đúng luật trang từng người đang dùng, để hai trang không nói khác nhau. Vì vậy người thân hữu và người đang đến cũng được gợi ý, chỉ trừ nhóm "Đã kết thúc". Trạng thái hiện ở mỗi dòng để Mục sư biết.
- Người đã ở một ban theo tuổi thì không được gợi ý thêm ban theo tuổi khác. Người quá tuổi đã có nút `Chuyển` sẵn.
- Thêm từng người thì lưu ngay, không hỏi lại. `Thêm tất cả` thì hỏi lại vì ghi nhiều tệp.
- `Thêm gia đình` và `Bỏ khỏi Chi phái` có ô ngày; để trống là tháng này, giống các nút hiện nay.
- Hai nút này chỉ có ở Chi phái đã có ghi chú. Chi phái mới chỉ có tên thì bấm `Tạo ghi chú` trước, như hiện nay.
- Trang gia đình vẫn giữ nút `Đổi Chi phái`.
- Không thêm gói mới.

## Out of scope

- Các góp ý còn lại: G2, G4, G6 đến G14, và plan 9 đến 11.
- Xoá Chi phái, gia đình hay ban (G2).
- Thông báo trên dashboard khi có người lên tuổi (G4).
- Thay đổi hiến chương, hoặc thêm ô mới vào tệp của Hội Thánh.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Dùng lại: `gatherChiPhai` (`src/core/chiphai.ts`), `familiesOf`, `moveChiPhai`, `endsBefore` (`src/core/families.ts`), `ageSuggestion`, `genderSuggestion`, `joinMinistry` (`src/core/ministries.ts`), `saveMany`, và `kept` (`src/renderer/nav.svelte.ts`).
- "Bỏ khỏi Chi phái" cần một hàm mới trong `src/core/families.ts`: chỉ ghi ngày kết thúc cho lần ở Chi phái đang mở, không đụng lần cũ.
- `saveMany` có thể dừng giữa chừng khi một tệp bị khoá. Lần `Lưu` sau phải tính lại từ dữ liệu mới nhất, để gia đình hay người đã ghi xong không bị ghi thêm một lần.
- Plan Task phải cập nhật quyết định 6 của `docs/plans/plan-4.md` và quyết định 5 của `docs/plans/plan-5.md`: hai quyết định đó đang ghi mỗi thay đổi chỉ ghi một tệp.
- Chỉ dùng hội thánh giả trong thư mục tạm (CONSTITUTION 13). Mọi test khởi động app phải đóng nó bằng `app.close()` (CONSTITUTION 15).
- Giao diện theo `design/STYLE.md` và các nút, bảng đang có.

## Clarifications

### 2026-12-08
- Q: Gia đình đang ở Chi phái khác có hiện trong danh sách chọn để chuyển sang không? Có cần bỏ một gia đình ra khỏi Chi phái ngay tại trang này không? -> A: "Có cả hai."

### 2026-12-09
- Q: Trang mỗi ban có mục "Người hợp tuổi chưa vào ban", có nút thêm từng người và thêm tất cả, đúng ý không? -> A: "Đúng ý tôi"

### 2026-12-12
- Q: Duyệt bản nháp Goal này, kể cả hai điều Claude tự chọn (thân hữu và người đang đến cũng được gợi ý vào ban; `Thêm` lưu ngay còn `Thêm tất cả` hỏi lại)? -> A: "Duyệt"

## Changes
