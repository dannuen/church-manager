# GOAL

Status: approved
Team version: 0.2.7
Task cap: 64

Soạn ngày 2026-12-18 cùng Mục sư; Orchestrator đã hỏi những chỗ còn thiếu. Mục sư đã duyệt ngày 2026-12-18. Luật riêng của app cho Goal này: không có (đã hỏi).

Đọc trước:
- `docs/specs/2026-12-18-roster-engine-strategy.md`: chiến lược cả plan 10. **Mục 0 là yêu cầu cứng** và thắng mọi chỗ khác.
- `design/mockups/roster/index.html`: mẫu bấm được mà Mục sư đã xem và góp ý. Mẫu là để xem, không chép mã của nó vào app.

Goal này thay `docs/plans/2026-11-28-vault-app-10-roster-display.md`, vốn chỉ hiện tệp đã xuất.

## Outcome

Làm phần đầu của plan 10: **tạo, gõ tay và xem lịch phục vụ ngay trong app, cho mọi kiểu Hội Thánh.** App chưa tự xếp người ở phần này; việc đó là của 10b.

Lời của Mục sư:
- "Tôi muốn cái lịch của tôi như thế nào thì nó cũng có thể đáp ứng được."
- "Cái sản phẩm cuối cùng khi display ra trang thì nó phải là một cái roster thật là đàng hoàng."
- "Phải có một cái general option giống như là cái gì đó để, đánh máy một cách manual vào."
- "Gộp lại tất cả mọi lịch đều hiện cùng một lịch hết."

## User stories

### US1 (P1) Tạo lịch từ trang trắng
- Why it matters: mỗi Hội Thánh một khác, nên không có kiểu nào đặt sẵn.
- Given chưa có lịch, when mở trang `Lịch phục vụ`, then thấy bước 1 trắng với nút `Thêm buổi nhóm`.
- Given đang ở bước 1, when thêm một buổi, then chọn được tên, ngày (một thứ trong tuần, hàng ngày, hoặc ngày riêng lẻ), bao lâu một lần, số lễ bất kỳ và giờ từng lễ.
- Given buổi có hai lễ trở lên, when sang bước 2, then chọn được tiết mục giống nhau cho mọi lễ, hoặc riêng từng lễ.
- Given đang ở bước 2, when chọn tiết mục, then chọn từ gợi ý hoặc gõ tên bất kỳ, đặt số người mỗi lần, và tiết mục có vào khi nào (mọi tuần, đầu tháng, tuần thứ 2, 3, 4, cuối tháng, đầu quý, trừ đầu tháng, tự chọn ngày).
- Không có trang chọn mẫu Hội Thánh.

### US2 (P1) Xem lịch đàng hoàng
- Why it matters: đây là trang Mục sư và Hội Thánh nhìn vào.
- Given lịch đã tạo, when mở trang, then mọi buổi nằm chung một trang, mỗi buổi một bảng, xem theo quý.
- Given Hội Thánh chỉ có hai tiết mục, when xem, then trang chỉ có hai cột, không có cột trống, không nhắc tới lễ hay vai không dùng.
- Given tiết mục thưa như Tiệc thánh, when xem, then nó có danh sách riêng ngay dưới bảng của buổi, và ngày đó trong bảng chính có ghi "Tiệc thánh".
- Given buổi hàng ngày, when xem, then nó hiện thành ô lịch tháng.
- Given nhiều buổi, when bấm `Theo tuần`, then mỗi tuần một thẻ, các buổi xếp theo ngày.

### US3 (P1) Gõ tay và cho nghỉ
- Why it matters: ô nào cũng phải gõ được, kể cả khách, đề tài hay ghi chú.
- Given đang xem lịch, when bấm một ô và gõ, then chữ được lưu; tên trong danh sách và trong `Người` hiện gợi ý nhưng không bắt chọn.
- Given một ô không cần ai, when chọn `Để trống`, then ô hiện "–" và được hiểu là cố ý trống.
- Given một ngày không nhóm, when bấm vào ngày và ghi lý do, then cả dòng hiện lý do; nhóm lại được, và tên đã gõ trước đó vẫn còn.
- Given gõ nhầm, when bấm `Hoàn tác` hoặc Ctrl+Z, then ô trở về như trước.

### US4 (P2) Danh sách người phục vụ
- Why it matters: gợi ý tên khi gõ, và để 10b dùng xếp tự động.
- Given một tiết mục, when mở bước `Danh sách`, then thêm người từ `Người`, `Ban Chấp sự`, `Ban ngành`, hoặc gõ tên tự do.
- Given danh sách Ban Chấp sự, when chọn chia `Nam và nữ`, then app tách theo ô giới tính trong hồ sơ, hỏi những người chưa ghi, và mỗi bên có số người riêng.
- Given cách chia khác, when chọn `Nhóm tự đặt`, then đặt được tên và số nhóm bất kỳ.
- Given một người ngưng phục vụ, when đánh dấu `Nghỉ` và chọn từ ngày nào (mặc định hôm nay), then từ ngày đó người ấy không còn được gợi ý, còn lịch giữ nguyên tên đã có. Cho phục vụ lại được.
- Given một người đã có tên trong lịch, when đổi tên người ấy trong `Người`, then app cho biết bao nhiêu ô lịch sẽ đổi và hỏi; đồng ý thì danh sách, gợi ý và các ô (ngày đã qua và sắp tới) đều mang tên mới.

### US5 (P2) Đổi cách đặt lịch giữa năm
- Why it matters: lịch Ban Đàn đổi Organ thành Keyboard, Ban Truyền Thông đổi số người chụp hình giữa năm.
- Given lịch đã có tên, when thêm, bớt, đổi tên tiết mục hoặc đổi số người, then app hỏi đổi từ ngày nào; những ngày trước đó không đổi.
- Given bớt một tiết mục đang có tên, when đồng ý, then app nói rõ bao nhiêu ô sẽ mất trước khi làm.

### US6 (P2) Đưa lịch cũ vào
- Why it matters: lịch 2026 và 2027 đang nằm trong công cụ cũ và trong Obsidian.
- Given tệp markdown có bảng và cột ngày, when nhập, then mỗi bảng thành một buổi với đúng các cột của nó.
- Lịch Trường Xuân của công cụ cũ: Mục sư xuất sang markdown rồi nhập. App không đọc tệp `.roster`.
- Given chỗ app không hiểu, when nhập, then app liệt kê từng chỗ trước khi ghi; không đoán và không bỏ im lặng. Tệp gốc không bao giờ bị đổi.
- Lịch cũ được giữ nguyên, kể cả chỗ trái luật hiện nay.

### US7 (P3) Ô "Tuần này" trên Trang chủ
- Why it matters: mở app là thấy tuần này ai phục vụ.
- Given tuần này có lịch, when ở Trang chủ, then ô `Tuần này` hiện các buổi trong tuần và người phục vụ; bấm vào thì mở trang lịch.
- Given tuần này chưa có gì, when ở Trang chủ, then ô nói "Tuần này chưa có lịch phân công".

## Done checks

Mỗi check là một việc Mục sư có thể thấy chạy. Status là `not checked`, `pass`, `fail` hoặc `needs your look`. `pass` không có bằng chứng thì không tính.

1. Tạo lịch từ trang trắng
   - Story: US1
   - How to check: church mẫu chưa có lịch; mở `Lịch phục vụ`, thêm Chúa nhật một lễ, chọn Hướng dẫn chương trình và Dâng hiến, đi tới `Dùng lịch này`.
   - Who checks: team
   - You will see: không có trang chọn mẫu; lịch cả năm với đúng hai cột, ô trống chờ gõ; tắt app mở lại vẫn còn.
   - Status: pass (handbacks/T-430.md)
   - Date:
   - Evidence:

2. Mười bốn kiểu Hội Thánh đều dựng được và hiện gọn
   - Story: US1, US2
   - How to check: dựng trên màn hình từng kiểu trong bảng "Kiểu phải thử" ở dưới.
   - Who checks: team
   - You will see: mỗi kiểu đúng các buổi, lễ và cột đã chọn; không cột trống, không mục trống, không chữ nhắc tới vai không có.
   - Status: pass (handbacks/T-426.md, handbacks/T-430.md: 14 shapes built)
   - Date:
   - Evidence:

3. Mọi ngày trong tuần, hàng ngày và ngày riêng lẻ
   - Story: US1, US2
   - How to check: tạo Chúa nhật, Thứ Năm hàng tuần, Thứ Tư tuần thứ 2, buổi hàng ngày trừ Chúa nhật, và ngày 24/12.
   - Who checks: team
   - You will see: đúng ngày của từng buổi trong cả năm; buổi hàng ngày là ô lịch tháng; tất cả trên cùng một trang.
   - Status: pass (handbacks/T-418.md, handbacks/T-426.md, handbacks/T-430.md)
   - Date:
   - Evidence:

4. Tiệc thánh chỉ đầu tháng
   - Story: US1, US2
   - How to check: thêm Tiệc thánh 5 người vào Chúa nhật; rồi thử từng lựa chọn "có vào khi nào".
   - Who checks: team
   - You will see: app gợi ý sẵn "đầu tháng"; 12 ngày trong năm, mỗi ngày 5 ô; danh sách riêng dưới bảng Chúa nhật; các lựa chọn khác ra đúng ngày.
   - Status: pass (handbacks/T-418.md, handbacks/T-426.md, handbacks/T-430.md)
   - Date:
   - Evidence:

5. Gõ tay ô bất kỳ
   - Story: US3
   - How to check: gõ một tên có trong `Người`, một tên lạ, một câu dài có dấu, và `<b>x</b>`; dùng cả chuột và bàn phím.
   - Who checks: team
   - You will see: bốn ô hiện đúng nguyên văn; mở lại app vẫn còn; không có mã nào chạy.
   - Status: pass (handbacks/T-436.md)
   - Date:
   - Evidence:

6. Để trống, ngày nghỉ, hoàn tác
   - Story: US3
   - How to check: để trống một ô; cho nghỉ một ngày đã có tên rồi nhóm lại; hoàn tác năm lần.
   - Who checks: team
   - You will see: ô hiện "–"; ngày nghỉ hiện lý do; nhóm lại thì tên cũ trở về; hoàn tác đúng từng bước.
   - Status: pass (handbacks/T-436.md)
   - Date:
   - Evidence:

7. Buổi "Tự nhập hết"
   - Story: US1, US3
   - How to check: tạo một buổi, chọn `Tự nhập hết`, thêm hai cột tên tuỳ ý.
   - Who checks: team
   - You will see: app chỉ kẻ bảng và điền ngày, không hỏi danh sách hay số người; bảng trông như các bảng khác.
   - Status: pass (handbacks/T-430.md)
   - Date:
   - Evidence:

8. Dâng hiến 2 nam 2 nữ
   - Story: US4
   - How to check: lấy danh sách Ban Chấp sự mẫu, trong đó một người chưa ghi giới tính; chia `Nam và nữ`, mỗi bên 2.
   - Who checks: team
   - You will see: hai danh sách đúng người; app hỏi người chưa ghi; trang lịch có cột "Dâng hiến · Nam" và "Dâng hiến · Nữ", mỗi ô 2 chỗ.
   - Status: pass (handbacks/T-440.md)
   - Date:
   - Evidence:

9. Người nghỉ không làm mất lịch cũ
   - Story: US4
   - How to check: đánh dấu `Nghỉ` từ 01/07 một người đã có tên trong lịch; đổi tên một người khác trong `Người`, người này đã có tên ở cả ngày đã qua và ngày sắp tới; làm lại với một tên mà hai người cùng mang.
   - Who checks: team
   - You will see: người nghỉ không còn trong gợi ý từ 01/07, vẫn được gợi ý cho ngày trước đó, và tên đã có vẫn nguyên; khi đổi tên, app nói số ô sẽ đổi và hỏi; đồng ý thì danh sách, gợi ý và mọi ô của người ấy mang tên mới, tên cũ không còn được gợi ý, vẫn nối đúng hồ sơ; tên trùng hai người thì các ô đó giữ nguyên và app nói rõ.
   - Status: pass (handbacks/T-464.md, on 56cbcb5: rename and Nghỉ on screen; Nghỉ also handbacks/T-440.md)
   - Date:
   - Evidence:

10. Đổi giữa năm không đụng ngày cũ
    - Story: US5
    - How to check: từ 01/04 đổi cột Organ thành Keyboard, đổi người chụp hình từ 2 xuống 1, rồi bớt một cột đang có tên.
    - Who checks: team
    - You will see: quý 1 giữ nguyên cột và tên cũ; quý 2 có cột mới; trước khi bớt, app nói số ô sẽ mất và chờ đồng ý.
    - Status: pass (handbacks/T-450.md)
    - Date:
    - Evidence:

11. Nhập bảng markdown mẫu
    - Story: US6
    - How to check: nhập bốn tệp tên giả cùng hình dạng với: lịch hai ngày một hàng (Thứ Năm và Chúa nhật), lịch ban đàn đổi cột theo quý, lịch truyền thông, bản xuất của công cụ cũ.
    - Who checks: team
    - You will see: đúng ngày, đúng cột, đúng tên; chữ gạch ngang và mũi tên "→" được giữ hoặc nêu ra để hỏi, không mất im lặng; tháng 12 sang tháng 1 thì năm tăng đúng; mọi tên đều là ô khoá, dù trong tệp có in đậm hay không.
    - Status: pass (handbacks/T-458.md, handbacks/T-460.md: 11 of 11 second imports)
    - Date:
    - Evidence:

12. Nhập lịch thật của Mục sư
    - Story: US6
    - How to check: trên máy thật, nhập các lịch markdown đang dùng (kể cả bản Trường Xuân đã xuất từ công cụ cũ) vào đúng Hội Thánh, rồi so với bản gốc.
    - Who checks: you
    - You will see: các lịch đang dùng trong app; app nêu ra những chỗ lạ của lịch cũ thay vì bỏ im lặng.
    - Status: fail (2026-12-20, the pastor: his old roster tool does not export a file the app can import)
    - Date:
    - Evidence:

13. Tệp lịch đọc được trong Obsidian, sửa ngoài app thì app thấy
    - Story: US2, US3
    - How to check: mở tệp lịch bằng trình soạn chữ; đổi một tên ngoài app lúc app đang mở, rồi một tên khác lúc app đang đóng, cả hai không in đậm; rồi làm hỏng phần đầu tệp; rồi sửa cùng một ô ở cả hai nơi.
    - Who checks: team
    - You will see: bảng dễ đọc, ô khoá in đậm; app hiện tên mới trong 2 giây; cả hai tên sửa ngoài app đều thành ô khoá; tệp hỏng thì app báo và không ghi vào; sửa trùng nhau thì app hỏi, không đè.
    - Status: pass (handbacks/T-436.md)
    - Date:
    - Evidence:

14. Xoá lịch an toàn
    - Story: US1
    - How to check: xoá một buổi, rồi xoá cả lịch của một năm; thử huỷ rồi thử đồng ý.
    - Who checks: team
    - You will see: câu hỏi nêu rõ sẽ mất gì; đồng ý thì tệp vào Thùng rác Windows và nhật ký có một dòng.
    - Status: pass (handbacks/T-450.md)
    - Date:
    - Evidence:

15. Ô "Tuần này" trên Trang chủ
    - Story: US7
    - How to check: đặt ngày 2027-01-05 rồi 2027-01-03; xem ô ở cỡ nhỏ và cỡ lớn; rồi một tuần chưa có lịch.
    - Who checks: team
    - You will see: đúng các buổi và tên trong tuần, kể cả buổi hàng ngày; bấm vào mở trang lịch; tuần trống có câu "Tuần này chưa có lịch phân công".
    - Status: pass (handbacks/T-459.md)
    - Date:
    - Evidence:

16. Vừa màn hình và dùng được bằng bàn phím
    - Story: US1, US2
    - How to check: chạy `tests/e2e/fullscreen.spec.ts` với trang lịch và từng bước đặt lịch, có lịch 2 cột, 12 cột, và tên dài 200 chữ; đi hết các bước chỉ bằng bàn phím.
    - Who checks: team
    - You will see: đạt từ 1280 đến 3840; trang không cuộn ngang, bảng rộng thì cuộn trong khung của nó; ô đang chọn luôn thấy rõ.
    - Status: pass (handbacks/T-460.md fit 1280-3840 and keyboard; full check parts 1-21 green on 56cbcb5, includes fullscreen.spec.ts)
    - Date:
    - Evidence:

17. Hình thức trang lịch
    - Story: US2
    - How to check: team gửi ảnh chụp lịch tối giản 2 cột, lịch đầy đủ hai lễ, lịch năm lễ, Tiệc thánh, buổi hàng ngày, `Theo tuần`, và từng bước đặt lịch.
    - Who checks: you
    - You will see: ảnh chụp và một câu hỏi: được, hay cần đổi gì. Câu "được" của Mục sư là pass.
    - Status: pass (the pastor said "yes" on 2026-12-20 to 11 pictures from evidence/T-417/check17-v3/)
    - Date:
    - Evidence:

### Kiểu phải thử (check 2)

| Kiểu | Có gì |
|---|---|
| Đầy đủ | Hai lễ khác nhau, Tiệc thánh đầu tháng, hát dẫn |
| Tối giản | Một lễ, chỉ Hướng dẫn chương trình và Dâng hiến |
| Một lễ, có ban hát | Không hát dẫn |
| Một lễ, không ban hát | Không hát dẫn |
| Hai lễ giống hệt nhau | Cùng các cột |
| Lễ 2 rút gọn | Lễ 2 không có chia sẻ, không có ban hát |
| Năm lễ giống nhau | Cùng các cột |
| Ba lễ khác nhau | Mỗi lễ một bộ cột |
| Chúa nhật và Thứ Năm | Tiết mục khác nhau |
| Buổi không đều | Thứ Tư tuần thứ 2, và vài ngày riêng lẻ |
| Cầu nguyện hàng ngày | Một người mỗi ngày |
| Không nhóm Chúa nhật | Chỉ có buổi ngày khác |
| Một cột | Chỉ một tiết mục |
| Tự nhập hết | Không danh sách, không số người |

## Edge cases

- Năm có 53 Chúa nhật; ngày 29/02; tháng có 5 Chúa nhật (tuần thứ 4 khác cuối tháng).
- Hai buổi cùng ngày, hoặc hai buổi cùng tên: không lẫn ô của nhau.
- Hai người trùng tên trong `Người`: app hỏi là ai, không tự chọn.
- Tên có dấu `|`, `*`, `-` ở đầu, hoặc xuống dòng: lưu vào bảng rồi đọc lại vẫn đúng.
- Bớt số lễ từ 3 xuống 2 khi Lễ 3 đã có tên: hỏi trước, nói rõ số ô.
- Đổi ngày của một buổi (Thứ Năm sang Thứ Sáu) từ giữa năm: ngày cũ giữ nguyên.
- Bảng nhập vào có tiết mục nằm trong bảng riêng (như Hát Dẫn của bản xuất cũ): bước xem trước hỏi gộp vào lễ nào, không tự đoán.
- Nhập lại cùng một tệp: app nói lịch đã có và hỏi, không ghi đè im lặng.
- Lịch chưa có buổi nào, hoặc buổi chưa có tiết mục: có câu hướng dẫn, không có bảng rỗng.

## Assumptions

- Mỗi Hội Thánh có một lịch phục vụ, gồm nhiều buổi, hiện trên một trang. Tam Dân là một Hội Thánh riêng trong app nên có lịch riêng.
- Ban Đàn và Ban Truyền Thông vào app như hai buổi "Chúa nhật" có tên riêng, mỗi buổi một bảng.
- Tệp lịch nằm trong `Roster/` của vault, là markdown đọc được, một tệp cho cách đặt lịch và một tệp cho mỗi năm. Hình dạng chính xác do Task Plan quyết, trước khi viết mã.
- **Ô nào là của Mục sư.** Mọi tên đều là của Mục sư, trừ ô do chính app (từ 10b) hoặc công cụ cũ tự xếp. App phải nhớ được ô nào do máy xếp và máy đã xếp tên gì; ô nào khác với điều đó là của Mục sư, kể cả khi sửa trong Obsidian lúc app đang đóng. Ô của Mục sư là ô khoá, và được ghi in đậm trong tệp khi app ghi tệp đó lần kế. "-" là để trống. Ở 10a việc khoá chỉ được giữ và hiện; nó có tác dụng từ 10b.
- **Khi nhập bảng markdown:** mọi tên đều là của Mục sư. In đậm trong các bảng đó không có nghĩa là khoá (ở Tam Dân, in đậm là Chúa nhật đầu tháng).
- **Hát Dẫn** là một tiết mục thường: lễ nào cũng thêm hoặc bớt được, không bảng riêng.
- Gợi ý tiết mục (Hướng dẫn chương trình, Dâng hiến, Tiệc thánh...) chỉ là chữ gợi ý. Số người gợi ý: Tiệc thánh 5, Dâng hiến 2, còn lại 1; sửa được.
- Không cần gói mới.

## Out of scope

Để cho 10b (bộ xếp lịch):
- Tự xếp người, xếp lại, bảng "Số lượt cả năm", "Vì sao người này?", báo thiếu người.
- Vòng riêng Chúa nhật đầu tháng; người hướng dẫn chương trình không làm việc khác cùng ngày; mọi luật khác.
- Ba cách chia người giữa các lễ (bước `Người giữa các lễ`); bước `Cách chia`, bước `Luật`, mẫu lặp.

Không làm: nhập tệp `.roster` của công cụ cũ (Mục sư quyết 2026-12-18).

Để cho 10c và 10d:
- Cách chia hiếm hơn: đổi nguồn và người thay (MSQN/TĐPT), nối tiếp việc khác, người chỉ phục vụ đầu tháng.
- Xuất Word, ảnh JPG, in.

Không làm: gửi lịch qua Zalo hay email; trang Lịch (Calendar) của plan sau; sửa công cụ Church Roster hay plugin Obsidian cũ.

Những bước chưa làm thì không hiện trong app, cũng không hiện nút mờ.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- **Không giả định gì về Hội Thánh.** Mã không được có tên lễ, vai hay luật của một Hội Thánh nào như một trường hợp riêng, trừ danh sách chữ gợi ý. Reviewer coi vi phạm điều này là phải sửa.
- **Không có tên thật trong kho mã** (CONSTITUTION 13). Tệp mẫu để nhập phải có tên giả ngay từ đầu. Không agent nào đọc tệp lịch thật của Mục sư; hình dạng tệp đã tả ở phần "Hình dạng tệp cũ" dưới đây. Không chép mã engine v24 vào kho, vì trong đó có tên thật.
- Phần đọc, ghi và tính ngày nằm trong `src/core/`, không phụ thuộc màn hình (CONSTITUTION 11).
- App chỉ ghi vào tệp lịch do nó tạo. Tệp khác trong `Roster/` chỉ được đọc khi Mục sư bấm nhập.
- Mọi chỗ xoá: hỏi lại, vào Thùng rác của Windows, một dòng nhật ký.
- Dữ liệu phải đủ chỗ cho 10b đến 10d mà sau này không phải đổi hình dạng tệp. Task Plan phải chỉ ra chỗ cho từng thứ sau, dù 10a chưa hiện chúng trên màn hình:
  - danh sách của từng tiết mục, từng phần (nam, nữ, nhóm tự đặt) và từng lễ khi mỗi lễ có lịch riêng;
  - người nghỉ từ ngày nào, và người chỉ phục vụ Chúa nhật đầu tháng;
  - cách chia của từng tiết mục (xoay vòng, đổi người mỗi tuần hay tháng, mỗi thứ một người, mẫu lặp mỗi N lần, tự nhập), và thứ tự tiết mục nào xếp trước;
  - Chúa nhật đầu tháng có vòng riêng hay không;
  - người giữa các lễ: cùng người, người khác, lịch riêng; đặt chung cho buổi hoặc riêng từng tiết mục; một tên dùng cho mọi lễ chỉ ghi một lần;
  - các luật, mỗi luật có ngày bắt đầu hiệu lực;
  - ô nào do máy xếp, và "không xếp người này ngày này".
- Dùng giao diện có sẵn trong `design/STYLE.md`.

### Hình dạng tệp cũ

- Bảng markdown: ngày `dd/mm` không có năm, có khi in đậm; năm lấy từ tiêu đề hoặc tên tệp; trống là `-` hoặc `—`; có ô `OFF`, `~~tên~~`, `~~tên~~ → tên khác`, `==tên==`, và ô ghi sự kiện thay cho tên.

## Clarifications

### 2026-12-18
- Q: Công cụ phục vụ kiểu Hội Thánh nào? -> A: Mọi kiểu. Trường Xuân chỉ là ví dụ; có nơi không có Lễ 2, ban hát, hát dẫn hay chấp sự chia sẻ.
- Q: Đặt lịch theo thứ tự nào? -> A: Từ rộng vào hẹp: các buổi và số lễ (có nơi tới 5 lễ), rồi tiết mục, rồi người, rồi cách chia và luật.
- Q: Chỉ Chúa nhật? -> A: Không. Có buổi trong tuần, có buổi hàng ngày như cầu nguyện hàng ngày.
- Q: Có mẫu Hội Thánh để chọn không? -> A: Không, luôn bắt đầu từ trang trắng.
- Q: Lịch hàng ngày ở trang riêng hay chung? -> A: Bảng riêng, nhưng mọi lịch cùng một trang. Không có lựa chọn riêng hay chung.
- Q: Tiệc thánh? -> A: Chỉ đầu tháng, nhiều người, chọn được số lượng.
- Q: Dâng hiến? -> A: Nhiều người; chia được danh sách Ban Chấp sự thành nam và nữ, ví dụ 2 nam 2 nữ mỗi tuần.
- Q: Chúa nhật đầu tháng của Hướng dẫn chương trình? (cho 10b) -> A: Vòng riêng, xếp trước; vòng thường bỏ qua người sắp làm đầu tháng và tính đó là lượt; không ai làm hai tuần liền; mọi người đều nhau.
- Q: Luật mặc định? (cho 10b) -> A: Ai làm Hướng dẫn chương trình thì không bao giờ làm việc khác trong cùng ngày. Bỏ luật "một người không làm hai việc".

- Q: Tên trên thanh bên trái? -> A: `Lịch phục vụ`, đứng sau `Thăm viếng`. (2026-12-18)

- Q: Khi nhập lịch Trường Xuân, Hát Dẫn là tiết mục của lễ hay một buổi có bảng riêng? -> A: Là tiết mục, tính chung vào lễ nào có tiết mục đó; không có bảng riêng. (2026-12-18)

### Còn phải hỏi Mục sư khi duyệt Goal
- Q: Hát Dẫn của Trường Xuân thuộc Lễ 1, Lễ 2 hay cả hai? -> A: "Lễ nào cũng có thể có hoặc không có hát dẫn." Hát Dẫn là một tiết mục thường, lễ nào cũng thêm hoặc bớt được. (2026-12-18)
- Q: Nhập tệp `.roster`? -> A: "Không nhận tệp roster nữa." App không nhập `.roster`. Câu hỏi "Hát Dẫn thuộc lễ nào khi nhập" không còn. (2026-12-18)
- Q: Luật riêng cho app này? -> A: Không. (2026-12-18)
- Q: Liên kết `[[Tên]]` gõ trong ô lịch ở Obsidian: khi app ghi lại hàng đó có giữ là liên kết không? -> A: Có, giữ nguyên là liên kết. (2026-12-19)
- Q: Khi đổi tên một người trong `Người`, tên trong danh sách lịch có đổi theo không? -> A: "It should be renamed accordingly": có, danh sách và gợi ý đổi theo tên mới. (2026-12-20)
- Q: Tên đã nằm trong các ô lịch (ngày đã qua và sắp tới) có đổi theo không? -> A: Có. App cho biết trước bao nhiêu ô sẽ đổi rồi hỏi; nếu hai người trùng tên đó thì để nguyên các ô ấy và nói rõ. (2026-12-20)
- Q: Hình thức trang lịch (check 17, 11 ảnh): được, hay cần đổi gì? -> A: "yes", được. (2026-12-20)
- Q: Còn nhập gì? -> A: Yes. Chỉ nhập bảng markdown; lịch Trường Xuân Mục sư xuất sang markdown bằng công cụ cũ rồi nhập. (2026-12-18)

## Changes

- 2026-12-18: soạn bản nháp.
- 2026-12-18: thêm giả định "chữ gõ tay là ô khoá" khi soạn Goal 10b.
- 2026-12-18: Hát Dẫn là tiết mục nằm trong lễ có nó, không phải bảng riêng. Bỏ hẳn việc nhập tệp `.roster` (US6, check 11 cũ và 13 cũ, Assumptions, Constraints, Out of scope); đánh số lại các check, nay còn 17.
- 2026-12-18: sửa cho khớp Goal 10b, Mục sư đồng ý: tên sửa ngoài app và tên nhập từ markdown là ô khoá; `Nghỉ` có ngày bắt đầu; Hát Dẫn và Chia sẻ Lễ 2 nhập vào là "Tự nhập"; liệt kê dữ liệu phải có chỗ (checks 9, 11, 12, 14).
- 2026-12-18: Mục sư duyệt Goal; Status approved.
- 2026-12-19: Mục sư quyết: liên kết `[[...]]` gõ trong ô lịch phải giữ là liên kết khi app ghi lại hàng (không đổi thành chữ thường). Không đổi check nào; thêm vào Task sửa T-437 (check 5, 13).
- 2026-12-20: Mục sư quyết: đổi tên một người trong `Người` thì danh sách, gợi ý và các ô lịch đã có (đã qua và sắp tới) đổi theo, sau khi app cho biết số ô và hỏi. US4 và check 9 đổi theo; check 9 về `not checked`. Task T-462.
- 2026-12-20: Mục sư cho nâng Task cap từ 60 lên 64 để sửa lỗi ở T-463 và làm xong Goal.
