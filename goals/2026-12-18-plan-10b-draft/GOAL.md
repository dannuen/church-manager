# GOAL

Status: draft
Team version: 0.2.7
Task cap: 60

Bản nháp do một phiên thường soạn ngày 2026-12-18, chưa có Task nào. **Chỉ bắt đầu khi Goal 10a đã `reached`.** Orchestrator đối chiếu lại với những gì 10a đã làm thật, hỏi Mục sư những chỗ còn thiếu, rồi mới đổi thành `approved` và chép ra `GOAL.md` ở thư mục gốc.

Đọc trước:
- `docs/specs/2026-12-18-roster-engine-strategy.md`: mục 0 là yêu cầu cứng và thắng mọi chỗ khác.
- `goals/2026-12-18-plan-10a-draft/GOAL.md` (hoặc bản đã đóng): dữ liệu, trang lịch và 14 kiểu Hội Thánh.
- `design/mockups/roster/index.html`: mẫu bấm được, các bước `Người giữa các lễ`, `Cách chia`, `Luật`, bảng `Số lượt cả năm`. Mẫu là để xem, không chép mã của nó vào app.

## Outcome

Làm phần thứ hai của plan 10: **app tự xếp người vào lịch**, theo cách chia và luật mà mỗi Hội Thánh tự đặt, công bằng, và luôn giữ nguyên những gì Mục sư đã gõ.

Lời của Mục sư:
- "Tất cả mọi người đều được hướng dẫn chương trình bằng nhau. Đặc biệt là các ngày Chủ nhật đầu tháng."
- "Không ai được làm một công việc 2 tuần liên tục."
- "Ai làm hướng dẫn chương trình thì không bao giờ làm những việc khác trong cùng một ngày."
- "Ai để làm trong lễ 1 thì không làm trong lễ 2, lễ 3 chẳng hạn. Họ phải quyết được hết tất cả những cái điều đó."

## User stories

### US1 (P1) Bấm một nút, app xếp cả lịch
- Why it matters: đây là lý do có công cụ này.
- Given lịch có danh sách người, when bấm `Xếp lịch`, then app xếp thử và cho xem trước: bao nhiêu ô được điền, bao nhiêu ô đổi từ ai sang ai, bao nhiêu ô thiếu người.
- Given đang xem trước, when chưa bấm `Dùng kết quả này`, then chưa có tệp nào bị ghi. Bấm `Bỏ` thì lịch y như cũ.
- Given đã dùng kết quả, when bấm `Hoàn tác`, then cả lần xếp được trả lại trong một bước.

### US2 (P1) Không đụng tới điều Mục sư đã quyết
- Why it matters: app chỉ giúp, không ghi đè ý Mục sư.
- Given một ô Mục sư gõ tay (trong app hay trong Obsidian), nhập từ lịch làm tay, để trống, hoặc khoá, when xếp hay xếp lại, then ô đó không đổi, và các ô khác được xếp quanh nó.
- Given lịch đã chạy nửa năm, when bấm `Xếp lại`, then app chỉ xếp từ ngày Mục sư chọn trở đi; ngày trước đó không đổi.
- Given một ô app đã xếp, when bấm `Khoá` hoặc gõ tên khác, then nó thành ô của Mục sư. Bấm `Trả lại cho app xếp` thì ngược lại; làm được cho một ô, hoặc cho cả một tiết mục từ một ngày trở đi (cần cho lịch nhập từ bảng làm tay).
- Given một người bận một ngày, when bấm vào ô của họ và chọn `Không xếp người này ngày này`, then app tìm người khác cho ô đó và nhớ điều này ở những lần xếp sau.

### US3 (P1) Chia lượt công bằng
- Why it matters: ai cũng phục vụ bằng nhau.
- Given tiết mục chọn `Xoay vòng`, when xếp, then người lâu nhất chưa làm việc đó được xếp trước; ai bị bỏ qua vì vướng luật thì giữ lượt, được xếp sớm nhất có thể.
- Given tiết mục bật `Chúa nhật đầu tháng có vòng riêng`, when xếp, then mọi Chúa nhật đầu tháng được xếp trước theo một vòng riêng; vòng thường bỏ qua người sắp làm đầu tháng và tính Chúa nhật đó là lượt của người ấy; không ai làm việc đó hai tuần liền. Hướng dẫn chương trình bật sẵn.
- Given tiết mục chọn cách khác, when xếp, then chạy đúng: đổi người mỗi tuần, đổi người mỗi tháng, mỗi thứ một người, mẫu lặp sau mỗi N lần, hoặc tự nhập (app để trống).
- Given lịch đã xếp, when xem bảng `Số lượt cả năm`, then thấy từng người bao nhiêu lượt cho từng việc, và bao nhiêu lượt Chúa nhật đầu tháng.

### US4 (P1) Đặt luật bằng câu dễ hiểu
- Why it matters: Mục sư tự đặt luật, không cần ai viết mã.
- Given lịch mới, when mở bước `Luật`, then có sẵn hai luật: "Ai làm Hướng dẫn chương trình thì không bao giờ làm những việc khác trong cùng ngày" (chỉ khi lịch có việc này) và "Mỗi người nên tránh làm cùng một việc hai lần liền nhau". Xoá được cả hai.
- Given bước `Luật`, when thêm một luật, then chọn từng phần của câu: ai làm việc gì (một việc, cả một buổi, hay mọi việc), `không bao giờ` / `nên tránh` / `được làm thêm`, việc gì, trong cùng lễ / ngày / tuần / tháng / hai lần liền; và thấy ngay cả câu đọc lên được.
- Given đổi luật giữa năm, when lưu, then app hỏi đổi từ ngày nào; ngày trước đó không bị xét theo luật mới.

### US5 (P2) Nhiều lễ, ba cách chia người
- Why it matters: có nơi tới năm lễ.
- Given buổi có từ hai lễ, when đặt lịch, then có bước `Người giữa các lễ` với ba cách: cùng người mọi lễ, mỗi lễ người khác, mỗi lễ lịch riêng; đổi riêng được cho từng tiết mục. Hội Thánh một lễ không thấy bước này.
- Given chọn `Mỗi lễ người khác`, when xếp, then không ai làm việc đó ở hai lễ trong một ngày; nếu đánh dấu thêm thì cũng không làm việc nào khác ở lễ khác.

### US6 (P2) Biết vì sao, và biết chỗ chưa ổn
- Why it matters: Mục sư giải thích được với người phục vụ.
- Given một ô app đã xếp, when bấm vào, then có câu "Vì sao?": tới lượt ai, đã bỏ qua ai và vì luật nào.
- Given không đủ người, when xếp, then ô để trống và ghi `Thiếu người`; app không bao giờ phá luật `không bao giờ` để lấp ô.
- Given chỉ vướng luật `nên tránh`, when không còn ai khác, then app vẫn xếp, và nói rõ đã nhả luật nào.
- Given ô Mục sư gõ tay trái luật, when xem lịch, then ô được đánh dấu kèm lý do; app không tự sửa.

### US7 (P2) Sang năm mới
- Why it matters: vòng xoay không bắt đầu lại từ đầu mỗi năm.
- Given lịch 2027 đã có, when tạo 2028, then app xếp tiếp: người thiếu lượt năm trước được ưu tiên, và tuần cuối tháng 12 với tuần đầu tháng 1 cũng không trùng người.

## Done checks

Mỗi check là một việc Mục sư có thể thấy chạy. Status là `not checked`, `pass`, `fail` hoặc `needs your look`. `pass` không có bằng chứng thì không tính.

1. Xếp, xem trước, dùng, hoàn tác
   - Story: US1
   - How to check: lịch mẫu 2 cột, 9 người; bấm `Xếp lịch`, xem, bấm `Bỏ`; làm lại rồi bấm `Dùng kết quả này`; rồi `Hoàn tác`.
   - Who checks: team
   - You will see: bản xem trước có số ô điền và số ô đổi; bấm `Bỏ` thì tệp lịch không đổi một byte; dùng thì lịch đầy; hoàn tác một bước là về như cũ.
   - Status: not checked
   - Date:
   - Evidence:

2. Ô của Mục sư không bao giờ bị đổi
   - Story: US2
   - How to check: gõ 5 tên, để trống 2 ô, cho nghỉ 1 ngày; xếp; đóng app và sửa 2 tên app đã xếp trong tệp lịch, không in đậm; mở lại và xếp lại 10 lần, có đổi danh sách và luật ở giữa; một bài test làm điều này với 1.000 lịch ngẫu nhiên.
   - Who checks: team
   - You will see: 9 ô và ngày nghỉ y nguyên; các ô khác được xếp quanh đó.
   - Status: not checked
   - Date:
   - Evidence:

3. Xếp lại từ giữa năm
   - Story: US2
   - How to check: đặt ngày 2027-06-15, thêm một người mới, bấm `Xếp lại`; rồi xếp lại từ một ngày tự chọn.
   - Who checks: team
   - You will see: mọi ngày trước ngày bắt đầu y nguyên; người mới có tên trong nửa năm sau; bấm `Xếp lại` lần nữa khi không đổi gì thì "không có ô nào đổi".
   - Status: not checked
   - Date:
   - Evidence:

4. Không xếp người này ngày này
   - Story: US2
   - How to check: bấm một ô, chọn `Không xếp người này ngày này`, rồi xếp lại hai lần.
   - Who checks: team
   - You will see: người khác thay vào; người đó không trở lại ô ấy; người bị bỏ qua được xếp sớm sau đó, không mất lượt.
   - Status: not checked
   - Date:
   - Evidence:

5. Hướng dẫn chương trình: đều nhau, đầu tháng đều nhau, không hai tuần liền
   - Story: US3
   - How to check: 9 người, cả năm 2027, rồi một bài test với 6 đến 12 người và 30 năm khác nhau, không có ô gõ tay.
   - Who checks: team
   - You will see: 9 người thì mỗi người 5 đến 6 lượt, trong đó đầu tháng 1 đến 2 lượt; với mọi cỡ danh sách, lượt đầu tháng trong một năm chênh nhau nhiều nhất 1, tổng lượt nhiều nhất 2; không ai hai tuần liền.
   - Status: not checked
   - Date:
   - Evidence:

6. Vòng thường nhường cho Chúa nhật đầu tháng
   - Story: US3, US6
   - How to check: tìm một tuần mà tới lượt người sắp làm Chúa nhật đầu tháng kế tiếp, bấm vào ô.
   - Who checks: team
   - You will see: người khác được xếp; câu "Vì sao?" nói đã bỏ qua người ấy vì lượt này tính cho Chúa nhật đầu tháng đó.
   - Status: not checked
   - Date:
   - Evidence:

7. Các cách chia khác
   - Story: US3
   - How to check: buổi hàng ngày đổi người mỗi ngày, mỗi tuần, mỗi tháng, rồi mỗi thứ một người; một cột mẫu lặp sau 3 lần; một cột tự nhập.
   - Who checks: team
   - You will see: đúng từng cách cho cả 365 ngày; mẫu lặp y như 3 lần đầu, sửa 3 lần đầu thì phần sau theo; cột tự nhập để trống.
   - Status: not checked
   - Date:
   - Evidence:

8. Dâng hiến 2 nam 2 nữ, Tiệc thánh 5 người đầu tháng
   - Story: US3, US4
   - How to check: Ban Chấp sự mẫu 6 nam 3 nữ, cùng Hướng dẫn chương trình lấy từ danh sách đó; xếp cả năm 2027.
   - Who checks: team
   - You will see: 52 tuần đủ 2 nam 2 nữ; 12 ngày Tiệc thánh đủ 5 người; không ngày nào người hướng dẫn chương trình làm thêm việc khác; không ô nào thiếu người.
   - Status: not checked
   - Date:
   - Evidence:

9. Đặt luật bằng câu
   - Story: US4
   - How to check: thêm "Ai làm buổi Thứ Năm thì không bao giờ làm buổi Chúa nhật trong cùng tuần"; xoá một luật có sẵn; thêm một luật `được làm thêm`; xếp lại sau mỗi lần.
   - Who checks: team
   - You will see: câu luật đọc lên được, không có mã hay ký hiệu; lịch đúng luật mới; luật đã xoá không còn tác dụng.
   - Status: not checked
   - Date:
   - Evidence:

10. Không bao giờ phá luật "không bao giờ"
    - Story: US4, US6
    - How to check: một bài test tạo 2.000 lịch ngẫu nhiên (số lễ, tiết mục, số người, danh sách, luật, ô gõ tay) rồi soát lại bằng một bộ kiểm tra viết riêng, không dùng chung mã với bộ xếp.
    - Who checks: team
    - You will see: không ô nào app xếp phạm luật `không bao giờ`; ô không thể xếp thì ghi `Thiếu người`.
    - Status: not checked
    - Date:
    - Evidence:

11. Ba cách chia người, từ 2 đến 5 lễ
    - Story: US5
    - How to check: năm lễ, Hướng dẫn chương trình 1 người và Dâng hiến 2 người, danh sách 20 người; thử từng cách; rồi ban hát cùng người mọi lễ trong khi dâng hiến mỗi lễ người khác; rồi bớt danh sách còn 14.
    - Who checks: team
    - You will see: đúng từng cách; với `Mỗi lễ người khác` và danh sách 14 người, app báo thiếu ngay ở bước `Danh sách`, nói việc nào và từ ngày nào.
    - Status: not checked
    - Date:
    - Evidence:

12. Vì sao người này, và đánh dấu chỗ trái luật
    - Story: US6
    - How to check: bấm 5 ô bất kỳ; gõ tay một người vào hai tuần liền; gõ người hướng dẫn chương trình vào Dâng hiến cùng ngày; gõ một tên hai lần vào Tiệc thánh.
    - Who checks: team
    - You will see: mỗi ô có lý do đúng với lịch; ba chỗ gõ tay được đánh dấu kèm lý do và vẫn giữ nguyên.
    - Status: not checked
    - Date:
    - Evidence:

13. Bảng số lượt cả năm
    - Story: US3
    - How to check: so bảng với tên đếm tay trong tệp lịch, trước và sau khi gõ thêm 3 tên.
    - Who checks: team
    - You will see: số khớp; người trong danh sách mà 0 lượt cũng hiện.
    - Status: not checked
    - Date:
    - Evidence:

14. Nối sang năm sau
    - Story: US7
    - How to check: xếp 2027, rồi tạo và xếp 2028; một bài test nối 10 năm với 9 người.
    - Who checks: team
    - You will see: tuần cuối 2027 và tuần đầu 2028 khác người; cộng cả 10 năm, số lượt của mọi người chênh nhau nhiều nhất 2.
    - Status: not checked
    - Date:
    - Evidence:

15. Đổi luật hay danh sách giữa năm
    - Story: US4
    - How to check: từ 01/07 thêm một luật mà quý 1 đang trái, và cho một người `Nghỉ` từ 01/07; xếp lại từ 01/07.
    - Who checks: team
    - You will see: ngày trước 01/07 không đổi và không bị đánh dấu trái luật; người nghỉ không còn được xếp từ 01/07.
    - Status: not checked
    - Date:
    - Evidence:

16. Mười bốn kiểu Hội Thánh của 10a đều xếp được
    - Story: US1
    - How to check: bấm `Xếp lịch` trên từng kiểu trong bảng của Goal 10a; rồi trên lịch nhập từ các bảng markdown mẫu, kể cả bản xuất của công cụ cũ.
    - Who checks: team
    - You will see: mỗi kiểu ra lịch đúng luật hoặc báo thiếu người; kiểu tự nhập hết thì nói không có gì để xếp; lịch nhập từ markdown không đổi ô nào, kể cả Hát Dẫn và Chia sẻ Lễ 2, cho tới khi bấm `Trả lại cho app xếp`.
    - Status: not checked
    - Date:
    - Evidence:

17. Nhanh, và lần nào cũng ra kết quả như nhau
    - Story: US1
    - How to check: lịch năm lễ, 10 tiết mục, một buổi hàng ngày, 60 người; xếp cả năm hai lần từ cùng một tệp.
    - Who checks: team
    - You will see: xong dưới 2 giây, cửa sổ không đơ; hai lần giống hệt nhau.
    - Status: not checked
    - Date:
    - Evidence:

18. Các bước và màn hình mới vừa từ 1280 đến 3840, dùng được bằng bàn phím
    - Story: US1, US4
    - How to check: thêm bước `Người giữa các lễ`, `Cách chia`, `Luật`, bản xem trước và bảng số lượt vào `tests/e2e/fullscreen.spec.ts`; đi hết chỉ bằng bàn phím.
    - Who checks: team
    - You will see: đạt ở mọi độ rộng; trang không cuộn ngang; chỗ đang chọn luôn thấy rõ.
    - Status: not checked
    - Date:
    - Evidence:

19. Thử trên lịch thật
    - Story: US1, US2
    - How to check: trên máy thật, sao lưu lịch, rồi bấm `Xếp lại` từ một tháng sắp tới của Trường Xuân và của Tam Dân.
    - Who checks: you
    - You will see: bản xem trước; Mục sư đọc và nói lịch có hợp lý không. Bấm `Bỏ` là không có gì đổi.
    - Status: not checked
    - Date:
    - Evidence:

20. Hình thức và lời chữ
    - Story: US4, US6
    - How to check: team gửi ảnh chụp ba bước mới, bản xem trước, câu "Vì sao?", ô thiếu người và bảng số lượt.
    - Who checks: you
    - You will see: ảnh chụp và một câu hỏi: được, hay cần đổi gì. Câu "được" của Mục sư là pass.
    - Status: not checked
    - Date:
    - Evidence:

## Edge cases

- Danh sách ít hơn số người cần, danh sách trống, hoặc chỉ có một người mà không được làm hai tuần liền: để trống và báo, không phá luật.
- Hai luật trái nhau (`không bao giờ` và `được làm thêm` cho cùng một cặp): `được làm thêm` là ngoại lệ và thắng; app nói rõ ở bước `Luật`.
- Chúa nhật đầu tháng là ngày nghỉ: tháng đó không có lượt đầu tháng, không ai mất lượt.
- Mục sư đã khoá một người vào ngày sắp tới: người đó không được xếp ngay trước ngày ấy, và ngày khoá tính là lượt của họ.
- Một người đứng trong hai danh sách dưới hai tên ngắn: vẫn là một người.
- Hai buổi cùng ngày, một buổi hàng ngày: luật "cùng ngày" tính cả hai.
- Một tên bị xoá trắng, trong app hay trong Obsidian: ô đó lại do app xếp. Muốn giữ trống thì dùng `Để trống` hoặc "-".
- Tên gõ tay không có trong danh sách nào: giữ nguyên, không tính vào vòng xoay.
- Tệp lịch bị sửa ngoài app trong lúc đang xem trước: app báo bản xem trước đã cũ, không ghi.

## Assumptions

- 10a đã có: tệp cách đặt lịch, tệp lịch mỗi năm, danh sách người, nam và nữ, ngày nghỉ, người nghỉ từ ngày nào, khoá, hoàn tác, và chỗ trong tệp cho mọi thứ 10b cần (danh sách ở phần Constraints của Goal 10a). Mọi tên không do máy xếp là ô khoá.
- Xếp từng tiết mục một cho cả khoảng ngày, theo thứ tự ưu tiên Mục sư đặt; tiết mục sau thấy kết quả của tiết mục trước.
- Vòng xoay là "ai lâu nhất chưa làm thì trước". Thử với luật Lễ 1 của Trường Xuân (300 năm ngẫu nhiên), cách này chia đều bằng hoặc hơn vòng của engine v24 ở gần như mọi việc, và không cần luật giãn cách riêng. Số đo: `docs/research/roster-thu-nghiem/pick.cjs`.
- Không bắt buộc giống engine v24 từng ô: Mục sư đã đổi luật. Bộ xếp được chứng minh bằng luật và số lượt, không bằng v24.
- Không cần gói mới.

## Out of scope

Để cho 10c:
- Đổi nguồn và người thay (chấp sự đổi lượt với MSQN/TĐPT, MSQN thay TĐPT Chúa nhật cuối tháng); vòng nối tiếp việc khác (Tam Dân 2027); người chỉ phục vụ Chúa nhật đầu tháng; giãn cách tối thiểu tự đặt; cùng người ở vài lễ thôi. Trong 10b những việc này đặt cách chia là "Tự nhập" và gõ tay như ở 10a; app không xếp chúng, nhưng vẫn tính chúng khi xét luật cho việc khác.

Để cho 10d: Word, ảnh JPG, in.

Không làm: gửi lịch cho người phục vụ; nhận báo bận từ người phục vụ; gợi ý bằng AI.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- **Không luật nào của một Hội Thánh nằm trong mã.** Hai luật có sẵn là dữ liệu của lịch mới, sửa và xoá được. Reviewer coi vi phạm điều này là phải sửa.
- Bộ xếp và bộ kiểm tra là hai phần riêng trong `src/core/`, không phụ thuộc màn hình (CONSTITUTION 11), không dùng số ngẫu nhiên.
- Mỗi ô app xếp được ghi nhớ là do máy xếp, cùng tên đã xếp. Trước mỗi lần xếp, ô nào có tên khác với điều đã nhớ được coi là của Mục sư.
- Không ghi tệp nào trước khi Mục sư bấm `Dùng kết quả này`. Mỗi lần dùng là một dòng nhật ký, nêu số ô đổi.
- Chỉ dùng tên giả trong mã và bài kiểm tra. Không agent nào đọc lịch thật hay engine v24.
- Đổi hình dạng tệp của 10a thì phải có Task "Plan change" trước, và lịch đã lưu vẫn mở được.
- Câu chữ trong app là lời thường: không có "engine", "constraint", "hard", "soft".
- Dùng giao diện có sẵn trong `design/STYLE.md`.

## Clarifications

### 2026-12-18
- Q: Chúa nhật đầu tháng của Hướng dẫn chương trình? -> A: Vòng riêng, cùng danh sách, xếp trước các Chúa nhật còn lại. Tới lượt người sắp làm đầu tháng thì bỏ qua, và Chúa nhật đầu tháng tính là lượt của người đó.
- Q: Có được làm cùng việc hai tuần liền không? -> A: Không.
- Q: Chúa nhật đầu tháng có luôn tính là một lượt không, kể cả khi vòng thường chưa tới người đó? -> A: Có. Đây là bổ sung khi thử: thiếu nó thì tổng lượt chênh nhau tới 3. Mục sư đã được báo và không phản đối.
- Q: Luật mặc định? -> A: Ai làm Hướng dẫn chương trình thì không bao giờ làm việc khác trong cùng ngày. Bỏ luật "một người không làm hai việc trong một ngày".
- Q: Nhiều lễ? -> A: Mỗi Hội Thánh tự quyết: cùng người mọi lễ, mỗi lễ người khác, hoặc mỗi lễ lịch riêng.

### Còn phải hỏi Mục sư khi duyệt Goal
- `Xếp lại` mặc định từ ngày nào? Đề xuất: từ đầu tháng sau, vì lịch tháng này có thể đã báo cho mọi người; đổi được.
- Người mới vào giữa năm: được xếp ngay lượt gần nhất, hay vào cuối vòng? Đề xuất: cuối vòng, và không xếp dồn cho kịp số lượt của người cũ.
- "Không hai tuần liền" là `không bao giờ` cho mọi việc, hay chỉ cho Hướng dẫn chương trình? Đề xuất: chỉ Hướng dẫn chương trình. Việc khác là `nên tránh`, vì Dâng hiến nữ có 3 người mà mỗi tuần cần 2.

## Changes

- 2026-12-18: soạn bản nháp.
- 2026-12-18: sửa cho khớp Goal 10a, Mục sư đồng ý (checks 2, 15, 16; ô sửa ngoài app, lịch nhập, Hát Dẫn và Chia sẻ Lễ 2).
- 2026-12-20: check 16 bỏ tệp `.roster`, chỉ còn bảng markdown, theo quyết định của Mục sư ngày 2026-12-18 (Goal 10a).
