# Chiến lược cho plan 10: xếp được mọi lịch phục vụ trong app

Viết ngày 2026-12-18. Đây là nghiên cứu và đề xuất, chưa phải plan để làm. Chưa có dòng mã nào của app bị đổi.

Tài liệu này không ghi tên thật của tín hữu, vì thư mục này được đưa lên GitHub.

## 0. YÊU CẦU CỨNG: ÁP DỤNG CHO MỌI HỘI THÁNH

Mục sư nhấn mạnh ngày 2026-12-18: lịch của Hội Thánh như thế nào thì công cụ phải đáp ứng được như thế ấy. Việc đặt lịch có thể qua nhiều bước, nhưng trang lịch cuối cùng phải là một roster đàng hoàng. **Mọi plan, Goal và Task của plan 10 phải theo mục này. Phần nào trong tài liệu trái với mục này thì mục này thắng.**

Trường Xuân chỉ là một ví dụ, không phải khuôn mẫu. Các luật bắt buộc:

1. **Không có gì là mặc định.** Lễ, buổi, cột, danh sách, số người, tên gọi và luật đều do mỗi Hội Thánh đặt. Mã không được giả định có Lễ 2, ban hát, hát dẫn, chấp sự chia sẻ, Tiệc thánh, hay bất cứ vai nào.
2. **Thêm, bớt, đổi tên được mọi thứ**, vào lúc nào cũng được. Bớt một cột không làm hỏng lịch đã qua.
3. **Số lễ tuỳ ý:** một, hai, ba, bốn, năm hoặc hơn. Không lễ nào là lễ chính; các lễ ngang hàng nhau. Đặt lịch đi từ rộng vào hẹp, theo các bước ngay dưới đây.
4. **Trang lịch chỉ hiện những gì Hội Thánh đó có.** Không có cột trống, không có mục "Lễ 2" trống, không có chữ nhắc tới vai không dùng. Lịch hai cột phải trông trọn vẹn như lịch mười cột, trên màn hình, trong bản in và ở ô "Tuần này".
5. **Luôn bắt đầu từ trang trắng** (Mục sư quyết ngày 2026-12-18). Không có kiểu Hội Thánh có sẵn để chọn; "Tạo lịch" mở thẳng bước 1.
6. **Không có luật nào phù hợp thì vẫn gõ tay được**, và trang lịch vẫn đẹp như lịch tự xếp.

### Đặt lịch từ rộng vào hẹp

Mục sư quyết ngày 2026-12-18. Mỗi bước chỉ hỏi một điều, và chỉ hỏi những gì còn cần sau bước trước.

| Bước | App hỏi | Lựa chọn |
|---|---|---|
| 1. Các buổi nhóm | Hội Thánh nhóm những ngày nào? Mỗi ngày mấy lễ? Tên, giờ? | Bất kỳ ngày nào trong tuần, số lễ bất kỳ, cả ngày nhóm riêng lẻ |
| 2. Tiết mục | Các lễ có tiết mục giống nhau không? Mỗi tiết mục có vào khi nào? | **Giống hết:** chọn một lần cho mọi lễ. **Khác nhau:** chọn riêng từng lễ. Luôn có **"Tự nhập"** |
| 3. Người giữa các lễ | Các lễ dùng chung lịch phân công không? | Ba cách, ở bảng dưới |
| 4. Danh sách | Ai phục vụ tiết mục này? Mỗi lần mấy người? | Chọn từ `Người`, `Ban ngành`, hoặc gõ tên |
| 5. Cách chia | Chia lượt thế nào? | Xoay vòng, hàng đợi, đổi nguồn, nối tiếp, mẫu lặp, gõ tay |
| 6. Luật | Ai không được trùng với ai? | Các khối "Tránh" và "Giãn cách" ở mục 5 |
| 7. Xem trước | Lịch như thế này được chưa? | Thấy trang lịch thật, quay lại bước nào cũng được |

Bước 3 có ba cách:

| Cách | Nghĩa là |
|---|---|
| **Cùng người mọi lễ** | Một lịch cho cả ngày. Ai HDCT Lễ 1 thì HDCT luôn Lễ 2, Lễ 3 |
| **Mỗi lễ người khác** | Chung một danh sách, chung một vòng. Ai làm lễ này thì không làm lễ khác trong ngày |
| **Mỗi lễ lịch riêng** | Mỗi lễ có danh sách và vòng riêng |

- Chọn một cách cho cả Hội Thánh, rồi đổi riêng cho từng tiết mục nếu cần. Ví dụ ban hát cùng người mọi lễ, còn dâng hiến mỗi lễ người khác.
- Với "Mỗi lễ người khác", app hỏi thêm phạm vi: không làm **tiết mục này** ở lễ khác, hay không làm **bất cứ việc gì** ở lễ khác.
- Cũng có thể chỉ áp dụng cho vài lễ. Ví dụ Lễ 1 và Lễ 2 cùng người, Lễ 3 người khác.
- **Báo thiếu người ngay ở bước 4**, trước khi xếp: "5 lễ cần 15 người mỗi Chúa nhật, danh sách có 14."
- Hội Thánh một lễ không thấy bước 3. Câu hỏi về các lễ ở bước 2 cũng không hiện.

**Bản mẫu bấm được:** `design/mockups/roster/index.html` (tên giả, chờ Mục sư duyệt). Mẫu chưa có: hàng đợi, đổi nguồn, nối tiếp, giãn cách, luật có ngày hiệu lực, lưu, nhập và in.

### Ngày khác trong tuần

Mục sư nhấn mạnh ngày 2026-12-18: roster không chỉ cho Chúa nhật.

- Một **buổi nhóm** là bất kỳ lần nhóm nào: Chúa nhật, Bồi linh Thứ Năm, cầu nguyện Thứ Tư, nhóm thanh niên Thứ Bảy. Các buổi ngang hàng nhau; Chúa nhật chỉ là một buổi.
- Buổi có thể lặp mỗi tuần, hai tuần một lần, hay chỉ tuần thứ 2 của tháng. Cũng có thể là một ngày riêng lẻ như 24/12 hoặc ngày truyền giảng.
- Mỗi buổi có tiết mục riêng. Buổi trong tuần có thể chỉ có một việc, hoặc chưa có việc nào, và trang lịch vẫn gọn.
- Mọi buổi nằm chung một trang lịch, mỗi buổi một bảng. Xem "Theo tuần" thì các buổi gộp theo ngày.
- Thêm khối tránh **"cùng tuần"**: ai làm Thứ Năm thì không làm Chúa nhật tuần đó.

### Buổi hàng ngày

Mục sư yêu cầu ngày 2026-12-18, ví dụ cầu nguyện hàng ngày.

- "Hàng ngày" là một lựa chọn ở bước 1, kèm chọn những thứ nào trong tuần (ví dụ bỏ Chúa nhật).
- **Đổi người:** mỗi ngày, mỗi tuần hoặc mỗi tháng. Cũng có thể cố định mỗi thứ một người.
- **Có bảng riêng, nhưng nằm chung trang** (Mục sư quyết ngày 2026-12-18). Mọi lịch của Hội Thánh hiện trên cùng một trang; không có lựa chọn trang riêng hay chung. Luật tránh trùng tính giữa mọi buổi.
- Trang lịch hàng ngày hiện thành ô lịch tháng, không phải bảng dài 365 dòng. Trên màn hình hẹp thì thành danh sách.

### Tiết mục không có mỗi tuần

Mục sư yêu cầu ngày 2026-12-18: Tiệc thánh chỉ có vào đầu tháng, không chia cho mọi Chúa nhật.

- Ngay ở bước 2, mỗi tiết mục đã chọn có câu hỏi **"Có vào khi nào?"**: mọi tuần, đầu tháng, tuần thứ 2, 3, 4, cuối tháng, đầu mỗi quý, mọi tuần trừ đầu tháng, hoặc tự chọn từng ngày. Chọn Tiệc thánh thì app gợi ý sẵn "đầu tháng", sửa được.
- Vòng xoay của tiết mục chỉ tính những ngày có tiết mục đó. "Tránh hai lần liền" với Tiệc thánh nghĩa là tránh người của lần Tiệc thánh trước.
- Trên trang lịch, tiết mục thưa có **danh sách riêng** (ngày và người) ngay dưới bảng của buổi, để bảng chính không có cột gần như trống. Ngày đó trong bảng chính có ghi tên tiết mục.

### Nhiều người một việc, chia nam và nữ

Mục sư yêu cầu ngày 2026-12-18. Ví dụ Trường Xuân: Dâng hiến lấy từ danh sách Ban Chấp sự, chia nam và nữ, mỗi tuần 2 nam và 2 nữ.

- **Số người** chọn ngay ở bước 2, và sửa được ở bước "Danh sách". Tiệc thánh gợi ý 5, Dâng hiến gợi ý 2; nơi chỉ có một người thì bớt xuống 1.
- **Chia danh sách** của một tiết mục: không chia; **nam và nữ**; hoặc **nhóm tự đặt** (tên nhóm và số nhóm tuỳ ý). Mỗi phần có danh sách, số người và vòng xoay riêng.
- Chia nam và nữ lấy từ ô giới tính trong hồ sơ `Người` (`gender`). Ai chưa ghi thì app hỏi, không tự đoán từ tên.
- Trên trang lịch mỗi phần là một cột: "Dâng hiến · Nam", "Dâng hiến · Nữ".
- **Báo thiếu người:** app xếp thử cả năm rồi nói còn bao nhiêu ô không đủ người, việc nào, bắt đầu từ ngày nào. Không chỉ đếm từng danh sách.
- **Luật cho phép:** có mức "được làm thêm" để đặt ngoại lệ khi Mục sư tự thêm một luật cấm rộng.

### Chúa nhật đầu tháng có vòng riêng

Mục sư quyết ngày 2026-12-18 cho Hướng dẫn chương trình (HDCT). Mục đích: ai cũng hướng dẫn bằng nhau, và ai cũng có phần Chúa nhật đầu tháng. Đây là một lựa chọn bật tắt cho từng tiết mục.

1. Hai vòng, một danh sách. Vòng đầu tháng được xếp **trước**, cho cả năm.
2. Vòng các Chúa nhật còn lại xếp sau. Khi tới lượt người sẽ làm Chúa nhật đầu tháng kế tiếp thì **bỏ qua**, và Chúa nhật đầu tháng đó **tính là lượt** của người ấy.
3. **Không ai làm cùng việc hai tuần liền.** Người bị vướng điều này chỉ chờ sang tuần sau, không mất lượt.
4. Bổ sung khi thử: Chúa nhật đầu tháng **luôn** tính là một lượt trong vòng kia, kể cả khi vòng kia chưa chạy tới người đó. Nếu chỉ bỏ qua khi tới lượt (điều 2), tổng số lượt trong năm chênh nhau tới 3. Thêm điều này thì chênh nhiều nhất 1 với 6, 8, 9 và 12 người, 2 với 10 người (40 năm thử).

| 9 người, năm 2027 | Tổng lượt mỗi người | Lượt đầu tháng mỗi người |
|---|---|---|
| Một vòng chung | 5 đến 6 | **0 đến 4** |
| Vòng riêng đầu tháng | 5 đến 6 | **1 đến 2** |

- **Khác v24:** v24 có hai vòng riêng nhưng không trừ lượt, nên HDCT của bản mới không giống v24 từng ô.
- **Việc của 10b:** nối năm. Hai tuần cuối tháng 12 và đầu tháng 1 phải xét cùng nhau. Qua nhiều năm, phần chênh 1 lượt có thể dồn vào cùng một người (9 người: tới 11 lượt sau 40 năm), nên năm mới cần ưu tiên người đang thiếu.
- Trang lịch có bảng **"Số lượt cả năm"** cho từng tiết mục, để Mục sư tự thấy có đều không.
- Thử lại: `node docs/research/roster-thu-nghiem/first-sunday.cjs`.

### Luật mặc định

Mục sư quyết ngày 2026-12-18. Lịch mới có sẵn hai luật, luật nào cũng xoá hay đổi được:

1. **Ai làm Hướng dẫn chương trình thì không bao giờ làm những việc khác trong cùng ngày.** Tính cho mọi lễ và mọi buổi trong ngày, kể cả cầu nguyện hàng ngày. Luật chỉ hiện khi lịch có tiết mục này. Hướng dẫn chương trình ở lễ khác là cùng một việc, nên do bước "Người giữa các lễ" quyết định.
2. **Nên tránh làm cùng một việc hai lần liền nhau.**

**Không có** luật mặc định "một người không làm hai việc". Ngoài người hướng dẫn chương trình, một người được làm nhiều việc trong một ngày, ví dụ Dâng hiến và Tiệc thánh.

### Tự nhập

Đây là lựa chọn chung cho mọi thứ app không liệt kê sẵn. Nó có ở cả bốn mức, và không phải là chế độ phụ:

| Mức | Mục sư làm được gì |
|---|---|
| **Buổi nhóm** | Gõ tên buổi, chọn ngày giờ bất kỳ |
| **Tiết mục** | Gõ tên tiết mục bất kỳ |
| **Ô** | Gõ chữ bất kỳ: tên người, khách, đề tài, câu gốc, ghi chú. Không cần có trong danh sách |
| **Cả buổi** | Đặt "Tự nhập hết": app chỉ kẻ bảng và điền ngày, không hỏi cách chia hay luật |

- App không bao giờ đổi hay xoá chữ gõ tay khi xếp lại.
- Gợi ý tên từ `Người` hiện khi gõ, nhưng không bắt chọn.
- Tiết mục tự nhập có thể đổi sang xếp tự động sau này, và ngược lại, mà không mất chữ đã gõ.

### Các kiểu Hội Thánh phải qua được

Đây là danh sách kiểm tra cho 10a đến 10d. Mỗi phần phải chạy hết các kiểu này, không chỉ kiểu Trường Xuân.

| Kiểu | Có gì |
|---|---|
| Đầy đủ | Như Trường Xuân: hai lễ khác nhau và hát dẫn |
| Tối giản | Như Tam Dân: chỉ HDCT và dâng hiến |
| Một lễ, có ban hát | Không có Lễ 2, không có hát dẫn |
| Một lễ, không ban hát | Không có Lễ 2, hát dẫn, ban hát |
| Hai lễ giống hệt nhau | Lễ 2 cùng các cột với Lễ 1 |
| Lễ 2 rút gọn | Lễ 2 không có chấp sự chia sẻ, không có ban hát |
| Ba đến năm lễ, tiết mục giống hết | Thử đủ ba cách chia người ở bước 3 |
| Ba đến năm lễ, tiết mục khác nhau | Mỗi lễ một bộ cột |
| Trộn cách chia người | Ban hát cùng người mọi lễ, dâng hiến mỗi lễ người khác |
| Có buổi trong tuần | Chúa nhật và Bồi linh Thứ Năm, tiết mục khác nhau |
| Buổi trong tuần rất đơn giản | Chỉ có ngày và một ô tự nhập |
| Buổi không đều | Thứ Tư tuần thứ 2 mỗi tháng, và vài ngày riêng lẻ |
| Cầu nguyện hàng ngày | Mỗi ngày một người, hoặc mỗi tuần một người |
| Dâng hiến 2 nam, 2 nữ | Một danh sách Ban Chấp sự chia đôi, mỗi tuần đúng 2 và 2 |
| Có Tiệc thánh đầu tháng | Tiệc thánh 12 lần một năm, các tiết mục khác mọi tuần |
| Không nhóm Chúa nhật | Chỉ có buổi ngày khác trong tuần |
| Một cột | Ví dụ chỉ có người cầu nguyện |
| Gõ tay hoàn toàn | Không có luật nào |

## 1. Kết luận

- **Làm được.** Đề xuất: một bộ xếp lịch chung, đọc luật từ các "khối luật" mà Mục sư chọn trong app. Không có luật nào của một Hội Thánh cụ thể nằm trong mã.
- **Đã thử.** Một bản nháp khoảng 120 dòng đọc luật Trường Xuân dưới dạng dữ liệu, rồi so với engine v24. Kết quả: 2.000 năm ngẫu nhiên, khoảng 2,9 triệu ô, không ô nào khác. Trong đó có 2.000 lần "Xếp lại" Lễ 1 với ô khoá và ô "-". Những gì chưa thử nằm ở mục 9.
- **Plan 10 hiện có không đạt mục tiêu này.** Plan viết ngày 2026-11-28 chỉ đọc và hiện tệp đã xuất ("Display only: no editing, no engine"). Cần viết lại.
- **Giới hạn phải nói trước.** Không có bộ khối luật nào tự xếp được mọi lịch trên đời. Cách bảo đảm "lịch nào cũng vào được app" là ba tầng ở mục 4: gõ tay luôn được, mẫu lặp, rồi mới đến khối luật.

## 2. Đã nghiên cứu những gì

| Nguồn | Nội dung |
|---|---|
| `D:\Backup\Church Roster.html` | Engine v24, đọc phần luật và phần xếp lịch của Lễ 1, Lễ 2, Hát Dẫn |
| `Church Roster.roster` trong vault | Dữ liệu thật 2026 và 2027, cùng engine v24 |
| Lịch HDCT Quý 4 (Trường Xuân) | Bản xuất từ công cụ |
| Lịch HDCT 2026 và 2027 (Tam Dân) | Làm ngoài công cụ; bản 2027 là AI gợi ý |
| Lịch Ban Đàn Lễ 2 | Làm ngoài công cụ |
| Lịch Ban Truyền Thông | Làm ngoài công cụ |

### 2.1 Luật của v24

Số luật lấy từ mã. Phần mô tả đầy đủ của các luật mà mã nhắc tới không nằm trong tệp, nên cột giữa là điều mã đang thật sự làm.

| Luật | v24 làm gì | Khối luật tương ứng |
|---|---|---|
| 1 | Đi hết một vòng rồi mới lặp lại | Cách chọn: xoay vòng |
| 1b | HDCT đầu tháng và HDCT tuần là hai vòng riêng trên cùng danh sách. Đầu tháng được xếp trước cho cả năm | Hai vai dùng chung danh sách, có thứ tự ưu tiên |
| 2 | Không làm hai tuần liền (trừ Dâng hiến Nữ) | Tránh: lần trước, lần tới |
| 3 | Cầu nguyện tránh HDCT cùng ngày. Cầu nguyện và Dâng hiến được trùng nhau | Tránh: cùng ngày |
| 4a | HDCT không bao giờ làm Dâng hiến hay Tiệc thánh cùng ngày | Tránh: cùng ngày, mức tuyệt đối |
| 4b | Người làm HDCT đầu tháng không làm HDCT tuần trong tháng đó | Tránh: cùng tháng, mức tuyệt đối |
| 5 | Tiệc thánh tránh người của tháng trước | Tránh: lần trước |
| 6 | Người nghỉ vẫn ở trong danh sách nhưng không được xếp | Người: nghỉ |
| 7 | Ngày đặc biệt không mất lượt, không xoá trí nhớ | Ngày nghỉ |
| 9, 9b | Khoá cả dòng (X), khoá từng ô (in đậm), "-" để trống | Khoá |
| 9c | Người đã khoá ở một ô thì tránh các ô khác cùng ngày | Có sẵn khi khoá |
| 10 | Nối vòng từ năm trước | Có sẵn |
| 11 | Phải phá luật thì báo, không im lặng | Có sẵn |
| 12 | Cầu nguyện, HDCT: cách ít nhất (số người − 1) lượt | Giãn cách |
| 13 | Nhìn trước 6 tuần: ai đã khoá sắp tới thì bỏ qua lần này | Có sẵn khi khoá |
| 14a | Hát Dẫn không trùng HDCT cùng ngày, dù tên ngắn khác nhau | Tránh giữa hai lịch, so theo người chứ không theo chữ |
| 14b | Có người chỉ phục vụ Chúa nhật đầu tháng, lượt được giữ lại | Người: chỉ khi; cách chọn: hàng đợi |
| Lễ 2 | Chấp sự và MSQN/TĐPT đổi lượt. Chúa nhật cuối tháng MSQN thay TĐPT, TĐPT vẫn giữ lượt | Cách chọn: đổi nguồn, có người thay |

Khi không đủ người, v24 nhả luật theo thứ tự cố định: đủ vòng, rồi luật mềm, rồi giãn cách, rồi luật chắc. Luật tuyệt đối không bao giờ nhả. Bộ chung giữ nguyên thang này.

### 2.2 Các lịch còn lại cần thêm gì

- **Tam Dân 2027:** HDCT tuần đi tiếp từ người vừa làm đầu tháng (khớp 40/40 lượt). Khác hẳn v24, nơi hai vòng độc lập. Cần khối "nối tiếp vai khác".
- **Tam Dân:** một hàng có hai ngày, Thứ Năm và Chúa nhật. Cần nhiều buổi trong một lịch.
- **Ban Đàn:** quý 1 và đầu quý 2 lặp đúng 100% mỗi 3 tuần. Sau đó không còn một chu kỳ chung cho cả bảng.
- **Truyền Thông:** quý 1 đến 3 lặp 100% mỗi 6 tuần, quý 4 lặp 94% mỗi 4 tuần. Cần khối "mẫu lặp mỗi N tuần".
- **Cột thay đổi giữa năm:** Organ thành Keyboard, hai người chụp hình thành một rồi lại hai. Luật phải có ngày bắt đầu hiệu lực.

### 2.3 Điều dữ liệu thật cho thấy

1. Năm 2026 có ngày không phải Chúa nhật (03/04, 24/12, 25/12) và một dòng không có ngày. Công cụ hiện chỉ tự tạo Chúa nhật.
2. Lễ 2 năm 2026 thiếu dòng 13/09.
3. Tiệc thánh 02/08/2026 có một người ghi hai lần mà không có cảnh báo.
4. Ban Đàn 16/08/2026 có một người vừa Piano vừa Trống.
5. Tệp xuất Quý 4 khác tệp `.roster` ở một ô: Chia sẻ Lễ 2 ngày 29/11. Giữ hai bản thì sẽ lệch, nên lịch nên nằm một chỗ trong app.
6. Tháng 1 đến 7/2026 có 11 Chúa nhật HDCT trùng Dâng hiến hoặc Tiệc thánh, điều luật hiện nay cấm. Lịch cũ phải được nhập nguyên trạng, không bắt theo luật mới.
7. Trong v24, khi danh sách có người nghỉ, "một vòng" không khép lại được, vì mã đếm cả người nghỉ. Với Dâng hiến Nam, chênh lệch số lượt giữa người nhiều nhất và ít nhất trung bình là 2,1 thay vì 1,6 mỗi năm (30 năm thử). Ảnh hưởng nhỏ.

## 3. Các hướng đã cân nhắc

| Hướng | Được | Mất |
|---|---|---|
| A. Nhúng nguyên v24 vào app | Nhanh nhất | Chỉ chạy cho Trường Xuân. Mỗi luật mới lại phải sửa mã |
| **B. Khối luật và một bộ xếp chung** | Mọi Hội Thánh tự đặt luật. Giải thích được từng ô. Đã thử khớp v24 | Phải làm màn hình đặt luật cho dễ hiểu |
| C. Bộ giải tối ưu tổng quát | Nhận được nhiều loại luật nhất | Khó giải thích vì sao chọn một người. Sửa một ô có thể đổi cả năm. Thường cần thêm thư viện |
| D. Cho viết công thức hoặc mã | Linh hoạt nhất | Không hợp với người không viết mã |

Chọn B.

## 4. Ba tầng để lịch nào cũng vào được

1. **Bảng tự do.** Tạo lịch với bất kỳ buổi, cột và ngày nào rồi gõ tay. Không cần luật nào. Tầng này giữ được cả những lịch không khối luật nào tả nổi.
2. **Mẫu lặp.** Điền tay vài tuần đầu, app lặp lại mỗi N tuần. Đủ cho Truyền Thông và một phần Ban Đàn.
3. **Khối luật.** App tự xếp theo luật Hội Thánh đó đặt.

Mỗi cột chọn tầng riêng, nên một lịch có thể trộn cả ba. Ở tầng nào, ô khoá bằng tay cũng thắng.

## 5. Các khối luật

| Nhóm | Lựa chọn |
|---|---|
| **Buổi và ngày** | Hàng ngày; thứ bất kỳ; mỗi tuần, cách tuần, hoặc tuần thứ mấy của tháng; ngày riêng lẻ; ngày nghỉ |
| **Vai chạy khi nào** | Mọi tuần; đầu tháng; không phải đầu tháng; cuối tháng |
| **Số người** | 1 đến n; chia nam và nữ hoặc nhóm tự đặt, mỗi phần một số người riêng |
| **Cách chọn** | Xoay vòng; hàng đợi (bị bỏ qua thì giữ lượt); đổi nguồn (có người thay); nối tiếp vai khác; mỗi thứ một người; mẫu lặp; gõ tay. Đổi người mỗi lần, mỗi tuần hoặc mỗi tháng |
| **Tránh** | Cùng ngày, cùng tuần, cùng tháng, lần trước, lần tới; với vai nào, kể cả vai ở lịch khác |
| **Giãn cách** | Ít nhất k lượt, hoặc "một vòng trừ một" |
| **Từng người** | Nghỉ; chỉ phục vụ khi (ví dụ đầu tháng) |
| **Mức của mỗi luật** | Tuyệt đối; chắc; nên tránh; được phép (ngoại lệ) |

Mục sư đọc luật thành câu, ví dụ: "**Dâng hiến Nam** · 2 người · mọi Chúa nhật · xoay vòng · **không bao giờ** trùng **HDCT** cùng ngày · **nên tránh** người tuần trước."

### Cách xếp

Xếp từng vai một, hết cả khoảng thời gian, theo thứ tự ưu tiên của Mục sư. Vai xếp sau thấy kết quả của vai xếp trước. Nhờ vậy, việc xếp HDCT hai bước riêng của v24 không còn là trường hợp đặc biệt.

### Bốn điều nên có ngay

- **Xem trước khi ghi.** "Xếp lại sẽ đổi 14 ô", hiện cũ và mới, rồi mới hỏi. Luật 2 của CONSTITUTION đòi phải hỏi trước khi ghi đè.
- **"Vì sao người này?"** Bấm vào ô thấy lý do và luật nào đã phải nhả.
- **Bộ kiểm tra riêng.** Soi mọi ô, kể cả ô khoá và gõ tay. Nó sẽ bắt được hai lỗi trùng người ở mục 2.3.
- **Luật có ngày hiệu lực.** Đổi luật từ 01/04 thì tháng 1 đến 3 không bị đụng tới.

## 6. Dữ liệu nằm ở đâu

```
Vault/Roster/<Tên lịch>/Luật.md    luật và danh sách, ở phần đầu tệp
Vault/Roster/<Tên lịch>/2026.md    bảng lịch, mở được trong Obsidian
```

- Giữ quy ước Mục sư đang dùng: in đậm là khoá, "-" là để trống. Tên nào không do máy xếp thì là của Mục sư và được khoá, kể cả tên sửa trong Obsidian hay nhập từ lịch làm tay (chi tiết ở Goal 10a).
- Danh sách nối với hồ sơ trong `Người` và `Ban ngành`, hoặc là chữ tự do (MSQN, TĐPT, khách). Nối theo người thì app biết hai tên ngắn là cùng một người.
- Người nghỉ được giữ trong danh sách, không xoá.

## 7. Chia việc

Không nên làm trong một Goal. Mỗi phần dưới đây dùng được ngay khi xong. Bản nháp Goal 10a: `goals/2026-12-18-plan-10a-draft/GOAL.md`.

| Phần | Làm gì | Xong khi |
|---|---|---|
| **10a. Lịch trong app** | Tạo lịch từ trang trắng: bước 1, 2, 4 và 7 ở mục 0 (gồm câu hỏi "Có vào khi nào?"); gõ tay, khoá, ngày nghỉ; trang lịch đẹp cho mọi kiểu ở mục 0; nhập bảng markdown, không nhập tệp `.roster` (Mục sư quyết 2026-12-18); trang Roster và ô "Tuần này" | Mọi kiểu ở mục 0 dựng được và hiện ra gọn, không cột trống; cả năm lịch thật mở được, đúng từng ô |
| **10b. Bộ xếp lịch** | Xếp, xếp lại, xem trước, giữ ô gõ tay, "Vì sao?", số lượt cả năm, nối năm; màn hình cho bước 3, 5 và 6 như trong mẫu. Bản nháp Goal: `goals/2026-12-18-plan-10b-draft/GOAL.md` | Không phạm luật "không bao giờ" trên 2.000 lịch ngẫu nhiên; mọi người đều lượt; mọi kiểu ở mục 0 |
| **10c. Cách chia hiếm hơn** | Đổi nguồn và người thay (MSQN/TĐPT), nối tiếp việc khác, người chỉ phục vụ đầu tháng, giãn cách tự đặt, cùng người ở vài lễ | Dựng lại lịch Chia sẻ Lễ 2, Hát Dẫn và Tam Dân 2027 từ màn hình, không đụng mã |
| **10d. Xuất và in** | Word, JPG theo người, bảng công bằng | Thay hẳn được công cụ cũ |

"Cả năm lịch" ở 10a là: Trường Xuân, Tam Dân 2026, Tam Dân 2027, Ban Đàn, Truyền Thông. Mục sư tự kiểm bản thật; các agent chỉ dùng bản đã đổi tên.

Trong lúc làm 10a đến 10c, Mục sư vẫn dùng công cụ hiện tại. Chỉ bỏ nó khi 10d xong.

## 8. Rủi ro

- **Màn hình đặt luật khó hiểu.** Đây là rủi ro lớn nhất, hơn cả thuật toán. Nên vẽ mẫu cho Mục sư duyệt trước khi làm 10c.
- **Tên thật.** Engine v24 có tên thật trong mã. Không chép nó vào kho mã. Bài kiểm tra phải đổi sang tên giả trước khi lưu (luật 13 của CONSTITUTION).
- **Sửa cùng lúc trong Obsidian và app.** Dùng cách theo dõi tệp mà app đã có.

## 9. Đã thử và chưa thử

Mã thử nằm ở `docs/research/roster-thu-nghiem/`. Đây là mã bỏ đi, không dùng cho app. Chạy: `node docs/research/roster-thu-nghiem/parity.cjs 2000`. Mã đọc v24 từ `D:\Backup\Church Roster.html`.

**Đã thử:** tạo lịch cả năm cho Lễ 1, Lễ 2, Hát Dẫn, với danh sách đảo ngẫu nhiên, người nghỉ, ngày đặc biệt, điểm bắt đầu ngẫu nhiên. Xếp lại Lễ 1 từ một dòng bất kỳ, với 1 đến 5 ô khoá hoặc "-".

**Đã thử với nhiều kiểu Hội Thánh** (`shapes.cjs`, tên giả, 30 năm mỗi kiểu): tối giản hai cột, một lễ có và không có ban hát, hai lễ giống nhau, Lễ 2 rút gọn, ba lễ, một cột, chưa có cột nào. Không sửa bộ xếp; không ô trống, không phá luật nào, chỉ có đúng các cột đã khai. Các danh sách thử đều đủ người; chưa thử màn hình.

**Đã thử 2 đến 5 lễ với ba cách chia người** (`services.cjs`, HDCT 1 người và dâng hiến 2 người, 30 năm mỗi trường hợp): khi đủ người thì không ô trống và không ai làm hai việc một ngày; số lượt trong năm chênh nhau nhiều nhất 2. Thiếu một người thì đúng một ô trống mỗi Chúa nhật. Phạm vi "không làm bất cứ việc gì" đã thử.

**Đã thử ngày trong tuần** (`weekdays.cjs`, 30 năm): một lịch có Chúa nhật, Thứ Năm, Thứ Tư tuần thứ 2, ngày 24 và 25/12, và một cột tự nhập. Mỗi buổi chỉ có đúng tiết mục của nó; chữ gõ tay giữ nguyên.

**Chưa thử:** phạm vi "chỉ tiết mục này", trộn cách chia, áp dụng cho vài lễ, khối tránh "cùng tuần", buổi cách tuần, xếp lại Lễ 2 và Hát Dẫn, ô "-tên", dòng X, nối năm, lời cảnh báo. Khối "nối tiếp vai khác" và "mẫu lặp" mới chỉ được đối chiếu với lịch thật, chưa viết trong bản nháp.

## 10. Mục sư cần quyết định

1. Chia thành 10a đến 10d như trên không? Đề xuất: có.
2. Cách xoay vòng: **"ai lâu nhất chưa làm thì trước"**, không chép vòng của v24. Thử cùng luật Trường Xuân trên 300 năm ngẫu nhiên (`pick.cjs`): Dâng hiến Nam chênh trung bình 1,10 lượt thay vì 1,66, Tiệc thánh 0,98 thay vì 1,76, Dâng hiến Nữ 1,92 thay vì 2,19; HDCT tuần gần như bằng nhau (1,08 và 1,03). Không cần luật giãn cách riêng, và không còn lỗi "vòng không khép khi có người nghỉ". Vì vậy 10b không còn phải khớp v24 từng ô.
3. Một người có tên trong hai lịch cùng một ngày (ví dụ Hát Dẫn và Truyền Thông): cấm, cảnh báo, hay bỏ qua? Đề xuất: cảnh báo.
