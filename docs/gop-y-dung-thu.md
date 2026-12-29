# Góp ý khi dùng thử app

Bắt đầu: 8/12/2026. File này gom mọi điều Mục sư muốn thay đổi trong lúc dùng thử. Đây mới là ghi chú: chưa sửa app, `PLAN.md` hay `CONSTITUTION.md`.

## Tóm tắt

| Số | Ý chính | Phần của app | Hiến chương | Trạng thái |
|---|---|---|---|---|
| G1 | Thêm, chuyển và bỏ gia đình ngay tại trang Chi phái | Chi phái | Không | Đã vào kế hoạch |
| G2 | Mục nào tạo được thì cũng phải có nút xoá | Toàn app | Xem lại điều 2, cần điều mới | Mới |
| G3 | Ban ngành gợi ý người hợp tuổi, hợp giới tính | Ban ngành | Không | Đã vào kế hoạch |
| G4 | Thông báo nổi bật trên dashboard (ví dụ: ai đã quá tuổi ban mình) | Dashboard | Không | Mới, Goal sau cùng |
| G5 | Trang Tín hữu lọc được theo Chi phái | Tín hữu | Không | Đã vào kế hoạch |
| G6 | Gắn tag cho tài liệu, lọc và hiển thị theo tag | Tài liệu, Danh sách | Không | Mới |
| G7 | Phân loại tài liệu theo năm | Tài liệu | Không | Mới |
| G8 | Tài liệu hằng năm gửi chính quyền phải nổi bật, dễ mở | Tài liệu | Không | Mới |
| G9 | Trang Tài liệu như tủ hồ sơ: tab tự tạo, tách tài liệu nhận từ ngoài | Tài liệu | Không | Mới |
| G10 | Tự đặt mã và tên chuẩn cho mỗi tài liệu, có khung điền mô tả | Tài liệu | Cần điều mới | Mới |
| G11 | Vị trí nhà (link Google Maps) cho mỗi gia đình, người trong nhà dùng chung | Gia đình, Tín hữu | Xem lại điều 1 | Mới |
| G12 | Bản đồ các gia đình ở đầu trang Gia đình, có đường đi từ nhà thờ | Gia đình | Xem lại điều 1, cần điều mới | Mới |
| G13 | Tính đường đi thăm viếng Tết qua tất cả các nhà cho gần nhất | Gia đình, Thăm viếng | Theo G12 | Mới |
| G14 | Trang từng gia đình chia đôi: các card bên trái, bản đồ bên phải | Trang gia đình, trang từng người | Theo G12 | Mới |
| G15 | Nút `Mở` trên thẻ Tài liệu bị bóp méo (lỗi) | Tài liệu | Không | Mới, sửa lần sau |
| G16 | Thêm người hàng loạt bằng cách nhập file Excel | Tín hữu | Điều 6 (cần duyệt gói đọc Excel) | Mới |
| G17 | App tự cập nhật lên bản mới | Toàn app, Cài đặt | Điều 1 (làm rõ việc lên mạng), điều 6 nếu thêm gói | Mới |

## Thứ tự đề xuất (12/12/2026)

Đề xuất của Claude, đối chiếu với code ngày 12/12/2026. Mục sư chưa duyệt thứ tự này.

1. Làm được ngay, không đổi cách lưu dữ liệu, không đổi hiến chương (Goal: `goals/2026-12-12-gop-y-dot-1/GOAL.md`, Mục sư đã duyệt 12/12/2026, chờ plan 8 đóng):
   - G5: trang Tín hữu đã có lọc trạng thái, và app đã biết Chi phái của một người qua gia đình. Nhỏ nhất, chỉ đọc dữ liệu.
   - G3: đã có luật tính người hợp tuổi, hợp giới tính và lệnh thêm vào ban. Còn thiếu danh sách và nút trên trang ban.
   - G1: đã có lệnh chuyển Chi phái và lệnh lưu nhiều file một lần. Còn thiếu nút, danh sách chọn và thao tác "bỏ ra".
2. Làm sớm, cần một thay đổi nhỏ trong cách lưu: G11. Bước đầu chỉ nhận toạ độ hoặc link dài dán vào, không cần lên mạng, để Mục sư điền dần vị trí các nhà trước Tết (6/2/2027).
3. Nhóm bản đồ, sau G11: kiểm tra bản đồ mở của khu vực trước, rồi G12, G14, G13. Cần sửa hiến chương.
4. Nhóm tài liệu, làm chung một đợt: G10, rồi G9, rồi G6 và G7, rồi G8. Phần tab của G9 dựa trên các nút nhóm đã có, nhưng nên chờ G10 để không phải sửa trang Tài liệu hai lần.
5. G2: rộng, đụng tới toàn app và việc xoá dữ liệu, cần sửa hiến chương. Nên là một Goal riêng. Plan 8 đã có sẵn cách đưa tệp vào Thùng rác của Windows để dùng lại.
6. G4: sau cùng, sau plan 9 đến 11, như Mục sư đã nói.

<!--
Cách ghi (cho Claude):
- Mỗi ý một số: G1, G2, ... Không dùng lại số cũ. Một lời nói có nhiều ý thì tách thành nhiều số.
- Mỗi ý có một dòng trong bảng Tóm tắt và một mục trong Chi tiết. Có ý đầu tiên thì xoá các dòng "Chưa có góp ý nào."
- "Nguyên văn" giữ từng lời từng chữ, không sửa. Ngoại lệ: repo chỉ dùng dữ liệu giả, nên tên và thông tin riêng của tín hữu thật thay bằng [tên], [số điện thoại], ...
- Nói thêm về ý cũ: thêm nguyên văn mới kèm ngày vào mục đó và sửa lại câu tóm tắt. Không xoá lời cũ.
- Cột Hiến chương: "Không", hoặc "Xem lại điều N", hoặc "Cần điều mới". Chỉ sửa CONSTITUTION.md khi Mục sư yêu cầu.
- Trạng thái: Mới, Cần hỏi lại, Đã vào kế hoạch, Đã xong, Bỏ.

Mẫu:
### G1. Ý chính trong một câu ngắn
- Ngày: 
- Tóm tắt: 
- Nguyên văn:
  > 
- Khi lập kế hoạch: phần nào của PLAN.md, plan 8 đến 11 hoặc hiến chương bị ảnh hưởng
- Cần hỏi lại: (bỏ dòng này nếu không có)
-->

## Chi tiết

### G1. Thêm, chuyển và bỏ gia đình ngay tại trang Chi phái
- Ngày: 8/12/2026
- Tóm tắt: Trang của một Chi phái có nút `Thêm gia đình`. Bấm vào thì chọn được những gia đình thuộc Chi phái đó, không phải mở từng trang gia đình để đổi. Danh sách chọn có cả gia đình đang ở Chi phái khác để chuyển sang. Cũng bỏ được một gia đình ra khỏi Chi phái ngay tại trang này.
- Nguyên văn ("chi file" là "Chi phái", do máy nghe nhầm):
  > Thứ nhất là đối với cái tab chi file, hiện tại nếu muốn add một gia đình vào trong một chi file thì phải vào bên trong cái trang gia đình rồi chỉnh sửa rồi add chi file bằng cái trang gia đình. Nhưng tôi muốn là mình có thể vào trang chi file và có một cái nút đó là thêm gia đình vào trong cái chi file đó. Để khi mà bấm nút đó thì tôi có thể chọn những gia đình nào nằm trong chi file này.
- Khi lập kế hoạch:
  - Trang Chi phái (`src/renderer/pages/ChiPhaiPage.svelte`) hiện chỉ liệt kê gia đình, chưa có nút thêm.
  - Chi phái được lưu trong file của gia đình, kèm ngày bắt đầu. Có thể dùng lại `moveChiPhai` (`src/core/families.ts`), không cần đổi cách lưu dữ liệu.
  - Chọn nhiều gia đình một lần là ghi nhiều file. Quyết định 6 trong `docs/plans/plan-4.md` đang ghi mỗi thay đổi Chi phái chỉ ghi một file, nên cần cập nhật.
  - `moveChiPhai` luôn ghi một Chi phái mới. Bỏ gia đình ra mà chưa vào Chi phái nào cần thêm một thao tác: ghi ngày kết thúc, giữ lịch sử cũ.
  - Đề xuất của Claude: trong danh sách chọn, ghi tên Chi phái hiện tại bên cạnh mỗi gia đình để khỏi chuyển nhầm.
- Đã hỏi và trả lời (8/12/2026):
  - Gia đình đang ở Chi phái khác có hiện trong danh sách chọn để chuyển sang không? Có.
  - Có cần bỏ một gia đình ra khỏi Chi phái ngay tại trang này không? Có.
  - Nguyên văn câu trả lời:
    > Có cả hai.

### G2. Mục nào tạo được thì cũng phải có nút xoá
- Ngày: 9/12/2026
- Tóm tắt: Mọi thứ tạo được trong app đều có nút `Xoá`, ví dụ Chi phái và quỹ. Mục còn thứ liên quan (Chi phái còn gia đình, quỹ còn dòng thu chi) vẫn xoá được, sau khi app hỏi lại. Riêng biên bản họp giữ cách xoá khó hơn: phải gõ đúng tháng mới xoá được.
- Nguyên văn:
  > Ghi chú tất cả các mục tạo đều phải có nút xóa, ví dụ:
  >
  > * Chi phái
  > * Quỹ
  > * v.v
- Khi lập kế hoạch:
  - Những thứ app đang tạo được, cần rà từng cái: người, gia đình, Chi phái, ban ngành, nhiệm kỳ Ban Chấp sự, quỹ, năm tài chính, lượt thăm viếng, mục trong Danh sách, mốc của tín hữu. Hiện chưa có chức năng xoá cả một ghi chú; trong quỹ chỉ xoá được từng dòng thu chi, còn mục trong Danh sách chỉ có `Ẩn`.
  - Hiến chương: điều 2 đã buộc app hỏi trước khi xoá, nên nút xoá phải có hộp hỏi. Đề xuất thêm một điều mới: "Mục nào tạo được thì phải xoá được", để plan 8 đến 11 cũng theo.
  - `PLAN.md` có quy tắc "History is never lost" (lịch sử không bao giờ mất). Cần ghi rõ khi nào được xoá thật, khi nào chỉ ghi ngày kết thúc.
  - Plan 8 đang định biên bản không có nút xoá thường: nút nằm trong menu `Khác` và phải gõ đúng tháng mới xoá được.
  - Xoá một mục còn phải xử lý các liên kết tới nó và ghi chú riêng của nó trong Hub.
  - Đề xuất của Claude: đưa file vào Thùng rác của Windows thay vì xoá hẳn, để xoá nhầm còn lấy lại được.
  - Hộp hỏi nên nói rõ còn gì liên quan, ví dụ "Chi phái này còn 5 gia đình".
  - Trang Chi phái lấy tên từ cả liên kết trong file gia đình. Nếu chỉ xoá file Chi phái, tên đó vẫn hiện với dòng "Chưa có ghi chú". Vì vậy khi xoá phải đưa các gia đình ra khỏi Chi phái (cùng thao tác "bỏ ra" của G1).
- Đã hỏi và trả lời (9/12/2026):
  - Mục còn thứ liên quan thì không cho xoá, hay hỏi rồi cho xoá?
  - Nguyên văn câu trả lời:
    > Hỏi rồi cho xoá
  - Biên bản họp có giữ cách xoá khó hơn như plan 8 không? Giữ.
  - Nguyên văn câu trả lời:
    > Giữ cách đó

### G3. Ban ngành gợi ý người hợp tuổi, hợp giới tính
- Ngày: 9/12/2026
- Tóm tắt: Với ban ngành theo độ tuổi và theo giới tính, app tự liệt kê những người hợp tuổi hoặc hợp giới tính, dựa vào ngày sinh và giới tính đã nhập cho từng người. App chỉ gợi ý; Mục sư quyết định có thêm vào ban hay không. Trang mỗi ban có mục "Người hợp tuổi chưa vào ban", với nút thêm từng người hoặc thêm tất cả.
- Nguyên văn (cùng một lần nói với G4):
  > Ban ngành phải được tự động liệt kê theo số tuổi. Ví dụ như nếu mà tôi có nhập tuổi cho người đó ở trong danh mục của mỗi người thì ban ngành phải có một cái gợi ý rằng người đó nằm trong độ tuổi đó hoặc người đó nằm trong cái giới tính đó thì sẽ nằm trong ban ngành nào. Và tôi đang nói đến ban ngành theo độ tuổi và theo giới tính. Và nếu mà qua năm mà người đó có hay là có một số người nào mà lên cái tuổi cao hơn và phải đổi ban ngành thì phải có thông báo notification. Nhưng mà tôi nghĩ rằng cái hệ thống notification này phải được thiết kế một cách khác. Nó phải được pop up trên cái dashboard như thế nào đó cho thật là đặc biệt. Nhưng mà cái này chắc phải để thêm một cái goal sau cùng.
- Khi lập kế hoạch:
  - App đã làm được một phần (plan 5, quyết định 7, 8 và 23 trong `docs/plans/plan-5.md`):
    - Trang của từng người: nếu người đó chưa ở ban nào theo tuổi hoặc theo giới tính, app hiện "Gợi ý: <ban>" và nút `Thêm vào <ban>`.
    - Trang của từng ban: app hiện những thành viên đã quá tuổi hoặc không hợp giới tính, kèm nút `Chuyển`.
  - Phần còn thiếu: trang của từng ban chưa liệt kê những người hợp tuổi hoặc hợp giới tính mà chưa ở trong ban. Mục sư phải mở trang từng người mới thấy gợi ý.
  - Đề xuất của Claude: trang ban có một mục "Người hợp tuổi chưa vào ban", có nút thêm từng người và thêm tất cả một lần. Thêm nhiều người một lần là ghi nhiều file, giống G1.
  - Người chưa có ngày sinh thì không được gợi ý (quyết định 10 của plan 5).
- Đã hỏi và trả lời (9/12/2026):
  - Đề xuất trên có đúng ý anh không? Đúng.
  - Nguyên văn câu trả lời:
    > Đúng ý tôi

### G4. Thông báo nổi bật trên dashboard
- Ngày: 9/12/2026
- Tóm tắt: Cần một kiểu thông báo riêng, hiện nổi bật trên dashboard. Ví dụ đầu tiên: qua năm mới, có người lên tuổi và phải đổi ban ngành. Mục sư muốn để việc này thành một Goal riêng, làm sau cùng.
- Nguyên văn: xem G3 (cùng một lần nói).
- Khi lập kế hoạch:
  - Hiện app chưa có hệ thống thông báo chung. Cảnh báo quá tuổi chỉ nằm trên trang của từng ban, nên phải mở từng ban mới thấy.
  - Dashboard đã có các ô (tile), ví dụ ô Ban Chấp sự hiện "Nhiệm kỳ sắp hết". Thông báo mới có thể gom những nhắc nhở loại này về một chỗ.
  - Làm sau cùng, sau plan 8 đến 11. Cách hiện thông báo thì thiết kế riêng và duyệt bằng hình mẫu trước khi làm.
  - Cần quyết định khi thiết kế: thông báo nào thì hiện, đã xem thì ẩn thế nào, có báo lại không.

### G5. Trang Tín hữu lọc được theo Chi phái
- Ngày: 9/12/2026
- Tóm tắt: Trang danh sách tín hữu có thêm nút lọc theo Chi phái, để chỉ xem những người thuộc một Chi phái.
- Nguyên văn:
  > Trang tín hữu cần thêm nút lọc theo Chi phái
- Khi lập kế hoạch:
  - Trang tín hữu (`src/renderer/pages/PeoplePage.svelte`) hiện có ô tìm kiếm và các nút lọc theo nhóm trạng thái (Trong, Ngoài, Đang đến, Kết thúc, Tất cả). App đã nhớ lựa chọn lọc khi rời trang rồi quay lại (`kept` trong `nav.svelte`); lọc Chi phái nên nhớ như vậy.
  - File của tín hữu không ghi Chi phái. Chi phái của một người lấy qua gia đình: người đó đang là thành viên của gia đình nào, gia đình đó thuộc Chi phái nào. Đây cũng là cách trang Chi phái đếm người (`src/core/chiphai.ts`). Không cần đổi cách lưu dữ liệu.
  - Đề xuất của Claude:
    - Lọc Chi phái dùng chung được với lọc trạng thái, ví dụ "Trong" và "Chi phái 1".
    - Có thêm lựa chọn "Chưa có Chi phái" cho người chưa ở gia đình nào, để dễ thấy ai còn sót.
    - Người ở hai gia đình thuộc hai Chi phái khác nhau thì hiện ở cả hai.

### G6. Gắn tag cho tài liệu, lọc và hiển thị theo tag
- Ngày: 12/12/2026
- Tóm tắt: Mỗi tài liệu gắn được tag. Mục sư chọn, tạo, xoá tag và gắn tag vào tài liệu. Danh sách tag có thể nằm trong trang Danh sách. Trang Tài liệu lọc được theo tag và hiển thị được theo tag.
- Nguyên văn:
  > Đối với trang tài liệu thì tài liệu phải được gắn tag. Cho tôi chọn tag, tạo tag, xóa tag và gắn vào trong tài liệu. Có thể cái danh sách tag đó nằm trong cái mục danh sách cũng được. Phải có những cái bộ lọc, như là lọc theo tag, hiển thị theo tag cho tài liệu.
- Khi lập kế hoạch:
  - Trang Tài liệu (`src/renderer/pages/DocumentsPage.svelte`, plan 8) hiện có ô tìm theo tên, nút lọc theo nhóm (mỗi thư mục con là một nhóm) và hai cách xem `Dạng thẻ`, `Dạng bảng`. Chưa có tag.
  - Thiết kế gốc (`docs/specs/2026-11-27-markdown-vault-redesign-design.md`, mục 6.9) ghi là không lưu thêm thông tin nào cho tài liệu. Góp ý này thay đổi điều đó, nên cần sửa thiết kế và có Task "Plan change" trước (điều 8 của hiến chương).
  - Tài liệu là PDF, ảnh, Word... nên app không ghi tag vào trong tệp. Cần chọn chỗ lưu "tài liệu nào có tag nào" trong thư mục Hội Thánh.
  - Nếu tệp bị đổi tên hoặc chuyển thư mục bên ngoài app, app có thể không còn biết tag của nó. Mã tài liệu ở G10 giải quyết được điều này, miễn là mã vẫn còn trong tên tệp.
  - Trang Danh sách đã có bốn danh sách (`LISTS` trong `src/core/lists.ts`) với thêm, đổi tên và ẩn. Danh sách tag có thể là danh sách thứ năm. Xoá tag thì theo G2: hỏi rồi cho xoá, và chỉ gỡ tag, không xoá tài liệu.
  - Đề xuất của Claude:
    - Một tài liệu gắn được nhiều tag. Tạo được tag mới ngay lúc đang gắn, không phải sang trang Danh sách.
    - Giữ lọc theo nhóm như hiện nay; lọc theo tag dùng chung được với lọc theo nhóm và ô tìm kiếm.
    - "Hiển thị theo tag": xếp tài liệu thành từng phần theo tag, phần cuối là "Chưa có tag". Tài liệu có nhiều tag thì hiện ở mỗi phần.

### G7. Phân loại tài liệu theo năm
- Ngày: 12/12/2026
- Tóm tắt: Tài liệu được phân loại theo năm, để mở một năm là thấy tài liệu của năm đó.
- Nguyên văn (cùng một lần nói với G8):
  > Tài liệu cũng phải được phân loại theo năm. Và có những tài liệu mà hàng năm đều phải gửi cho chính quyền thì phải có một cái cách nào đó để cho nó nổi bật hơn và dễ tiếp cận.
- Khi lập kế hoạch:
  - Trang Tài liệu hiện chỉ có `Ngày sửa` của tệp, chưa có năm của tài liệu. Hai điều này khác nhau: báo cáo năm 2025 có thể được sửa trong năm 2026.
  - Năm là thông tin thêm của tài liệu, giống tag, nên làm chung với G6 và lưu cùng một chỗ.
  - Đề xuất của Claude: app tự điền năm theo số năm có trong tên tệp; nếu không có thì theo ngày sửa. Mục sư sửa lại được. Lọc theo năm dùng chung được với lọc theo tag và theo nhóm.

### G8. Tài liệu hằng năm gửi chính quyền phải nổi bật, dễ mở
- Ngày: 12/12/2026
- Tóm tắt: Có những tài liệu năm nào cũng phải gửi cho chính quyền. Những tài liệu này cần nổi bật hơn các tài liệu khác và mở được nhanh. App không theo dõi đã gửi hay chưa gửi.
- Nguyên văn: xem G7 (cùng một lần nói).
- Khi lập kế hoạch:
  - Thiết kế gốc (mục 6.9) ghi tài liệu gửi đi chỉ là tệp bình thường trong trang Tài liệu, không có phần riêng. Góp ý này thay đổi điều đó.
  - Cần G6 (tag) và G7 (năm) làm trước, vì phần này dựa vào hai điều đó.
  - Đề xuất của Claude: một khu riêng ở đầu trang Tài liệu, tên "Gửi chính quyền hằng năm". Mỗi loại giấy tờ là một dòng, có tệp của năm nay và các năm trước để mở xem lại. Từ khi có G9, khu này là tab đứng ngay sau `Tất cả`.
- Đã hỏi và trả lời (12/12/2026):
  - App chỉ cần làm các tài liệu này nổi bật, hay còn theo dõi năm nay đã gửi hay chưa? Chỉ cần nổi bật.
  - Nguyên văn câu trả lời:
    > Chỉ cần nổi bật

### G9. Trang Tài liệu như tủ hồ sơ: tab tự tạo, tách tài liệu nhận từ ngoài
- Ngày: 12/12/2026
- Tóm tắt: Tài liệu Hội Thánh nhận từ bên ngoài (Tổng Liên hội, chính quyền...) có chỗ riêng trong trang Tài liệu, phân biệt rõ với tài liệu Hội Thánh giữ. Trang Tài liệu chia thành các tab như một tủ hồ sơ: một tab chung liệt kê tất cả tài liệu, rồi các tab cho từng loại tài liệu. Người dùng tự tạo tab và đặt tên tab. Không gắn tag cho tab. Phải thật gọn, đơn giản và dễ hiểu.
- Nguyên văn:
  > Bên cạnh đó thì có những tài liệu của Tổng Liên hội Thánh Tin lành Việt Nam gửi cho Hội Thánh, hoặc là của chính quyền cũng chẳng hạn. Những tài liệu mà mình nhận á, chứ không phải mình gửi đi á, thì cũng phải có một cái chỗ khác biệt để lưu trữ. Dĩ nhiên là nó vẫn trong tài liệu thôi, nhưng mà nó phải phân biệt với lại tài liệu mà mình giữ của Hội Thánh với lại tài liệu mình nhận từ bên ngoài vô. Phải suy nghĩ nhiều về cái này để cho nó thật là gọn, thật là đơn giản, nhưng mà phải dễ hiểu.
- Nguyên văn nói thêm (12/12/2026):
  > Bổ sung cho cái ý mà tôi vừa nói đó, tôi nghĩ là mình nên tạo tabs cho cái mục tài liệu và cho người sử dụng có thể tạo tab mới tùy thích và đặt tên tab đó, rồi có thể gắn tags for tab. Và nó sẽ như một cái tủ hồ sơ vậy.

  > Một tab chung là liệt kê tất cả tài liệu rồi xong có những tab cho từng loại tài liệu. Bỏ qua phần tags cho tab đi, không cần cái đó nữa.
- Khi lập kế hoạch:
  - Đề xuất của Claude, gom G6 đến G9 vào một cách sắp xếp (thay cho đề xuất đầu tiên chia hai bên `Của Hội Thánh` và `Nhận từ ngoài`):
    - Tab đầu tiên là `Tất cả`, liệt kê mọi tài liệu. Tab này không đổi tên, không xoá được.
    - Mỗi tab còn lại là một ngăn tủ. Mỗi tài liệu nằm trong nhiều nhất một ngăn.
    - Bốn ngăn có sẵn: `Gửi chính quyền hằng năm` (G8, đứng ngay sau `Tất cả` cho nổi bật), `Của Hội Thánh`, `Tổng Liên hội gửi đến`, `Chính quyền gửi đến`. Mục sư thêm, đổi tên, xoá tab tuỳ ý.
    - Tên tab đủ để phân biệt tài liệu nhận ("... gửi đến") với tài liệu của Hội Thánh. Không có tag cho tab.
    - Năm (G7) và tag của từng tài liệu (G6) là bộ lọc, dùng được trong mọi tab, kể cả `Tất cả`.

    ```
    [ Tất cả ] [ Gửi chính quyền hằng năm ] [ Của Hội Thánh ] [ Tổng Liên hội gửi đến ] [ Chính quyền gửi đến ] [ + ]
      Năm: 2026       Tag: ...       Tìm: ...
    ```

  - Cách lưu: mỗi tab là một thư mục thật trong `Tài liệu/`. App đã coi mỗi thư mục con đầu tiên là một nhóm và đã có nút lọc theo nhóm (`group` trong `src/main/files.ts`), nên tab thay cho các nút nhóm đó. Mở bằng Windows hay Obsidian cũng thấy các ngăn giống như trong app.
  - Hiện nút nhóm chỉ hiện khi thư mục có tệp. Tab mới tạo chưa có tệp vẫn phải hiện.
  - `Biên bản` là thư mục đặc biệt, giữ nút riêng như hiện nay, không cho đổi tên hay xoá như tab thường.
  - Tệp nằm thẳng trong `Tài liệu/`, chưa thuộc ngăn nào, chỉ hiện ở tab `Tất cả`.
  - Kéo tệp vào khi đang mở tab nào thì tệp vào tab đó; đang mở `Tất cả` thì tệp nằm thẳng trong `Tài liệu/`. Cần có cách chuyển tệp sang tab khác.
  - Xoá tab theo G2: hỏi rồi cho xoá. Đề xuất: tài liệu trong tab không bị xoá theo, vẫn còn ở tab `Tất cả`.
  - Vì đây là thay đổi lớn của trang Tài liệu, nên làm hình mẫu cho Mục sư duyệt trước khi viết code.
- Đã hỏi và trả lời (12/12/2026):
  - Gắn tag cho tab thì tag hoạt động thế nào? Bỏ, không cần tag cho tab (xem nguyên văn nói thêm ở trên).

### G10. Tự đặt mã và tên chuẩn cho mỗi tài liệu, có khung điền mô tả
- Ngày: 12/12/2026
- Tóm tắt: Khi thêm một tài liệu, app tự đặt cho nó một mã riêng không trùng (UUID, có thể theo thời gian) và đổi tên tệp theo một mẫu chung: mã, rồi mô tả. Mục sư không phải nghĩ cách đặt tên. Có khung điền mô tả, không bắt buộc; nếu điền thì mô tả hiện chung với tên tài liệu. Phải bàn thật kỹ trước khi làm.
- Nguyên văn:
  > Phải có một cái script, hoặc là nếu có rồi thì thôi, nhưng mà tôi đang muốn có là khi mà mình add một cái tài liệu nào vô á, thì cái phần mềm nó phải tự viết một cái UUID cho cái tài liệu đó, có thể là rename cái tài liệu đó hoàn toàn luôn, và thêm UUID vào trong đó theo thời gian chẳng hạn, hoặc là theo một cái công việc nào đó. Phải bàn về cái điều này thiệt là kỹ để cho tất cả mọi tài liệu đều được chuẩn hóa cái tên file, và không cần phải suy nghĩ là cái tài liệu này nó chứa cái gì ở trong đó. Có thể là cho một cái khung để điền description của cái tài liệu đó luôn cũng được. Nếu có điền thì sẽ hiện ra chung với cái tên tài liệu.
- Khi lập kế hoạch:
  - Hiện chưa có. App chép tệp vào và giữ tên gốc; trùng tên thì thêm `(2)`, `(3)` (`copyIn` trong `src/main/files.ts`).
  - Đề xuất của Claude về tên tệp: mã thời gian, rồi mô tả nếu có.

    ```
    20261212-143052 Báo cáo năm 2026.pdf     (có mô tả)
    20261212-143052.pdf                      (không có mô tả)
    ```

    - Mã là ngày và giờ thêm vào app, tính đến giây. Hai tệp trùng giây thì tệp sau lấy giây kế tiếp còn trống. Mã ngắn, đọc được và tự xếp theo thời gian; UUID thật dài 36 ký tự, rất khó đọc trong tên tệp.
    - Không đưa công việc hay tên tab vào mã, vì khi chuyển tài liệu sang tab khác thì mã sẽ sai. Tab (G9) và tag (G6) đã cho biết tài liệu thuộc việc gì.
    - Mã không bao giờ đổi. Sửa mô tả thì app chỉ đổi phần sau mã.
  - Đề xuất về khung mô tả: khi thêm tệp, app hiện một khung cho mỗi tệp, điền sẵn tên gốc. Mục sư sửa, xoá trống hoặc bấm Lưu luôn. Trong app, mô tả hiện to, mã hiện nhỏ bên dưới. Tìm kiếm tìm được cả mô tả, mã và tên gốc.
  - App nhớ tên gốc, để về sau vẫn tìm được theo tên cũ. Năm của G7 phải đoán từ tên gốc, trước khi đổi tên. Ngày trong mã là ngày thêm vào app, không phải năm của tài liệu.
  - Tag, năm và tên gốc lưu theo mã. Nhờ vậy, tệp bị đổi phần mô tả hay chuyển thư mục bên ngoài app vẫn giữ được thông tin. Vì thế nên làm G10 trước G6 và G7.
  - App chỉ đổi tên bản chép trong thư mục Hội Thánh. Tệp gốc ở nơi khác giữ nguyên.
  - Tài liệu đã có sẵn trong app, hoặc được bỏ thẳng vào thư mục bằng Windows: app không tự ý đổi tên. Đề xuất: một nút "Chuẩn hoá tên", cho xem trước tên cũ và tên mới, Mục sư đồng ý thì mới đổi. Ghi chú nào có liên kết đến tệp đó thì liên kết phải được sửa theo.
  - `Biên bản` giữ cách đặt tên riêng theo tháng, vì app tìm biên bản theo tên đó.
  - Mô tả thành tên tệp nên phải bỏ các ký tự Windows không cho dùng (`\ / : * ? " < > |`) và giới hạn độ dài.
  - Đây là thay đổi hình dạng dữ liệu, nên cần Task "Plan change" trước (điều 8 của hiến chương).
  - Hiến chương: đề xuất điều mới "Mỗi tài liệu thêm qua app có một mã riêng, và mã đó không bao giờ đổi".
- Đã hỏi và trả lời (12/12/2026):
  - Tên tệp gồm mã rồi mô tả, hay chỉ có mã, còn mô tả chỉ hiện trong app? Mã rồi mô tả.
  - Nguyên văn câu trả lời:
    > Mã rồi mô tả

### G11. Vị trí nhà (link Google Maps) cho mỗi gia đình, người trong nhà dùng chung
- Ngày: 12/12/2026
- Tóm tắt: Một số nơi không có địa chỉ nhà, nên mỗi gia đình có một link Google Maps để định vị nhà. Người trong gia đình dùng chung địa chỉ và vị trí đó, và trang của từng người cũng hiện ra.
- Nguyên văn (một lần nói, gồm cả G12 và G13):
  > Nơi danh sách của từng người thì mỗi người phải có, hoặc là ít nhất là mỗi gia đình, khi cái người đó nằm trong gia đình đó. Nhưng mà tôi nghĩ là mỗi người cũng sẽ hiện cái đó chung. Này là người và gia đình đều có chung một cái địa chỉ nhà. Vậy nên gia đình phải có một cái, tôi đang suy nghĩ là link Google Maps để định vị cái nhà đó. Tại vì một số nơi thì sẽ không có địa chỉ nhà. Vậy nên mỗi gia đình sẽ có một cái link Google Maps. Và trong cái tab gia đình đó, phía trên cùng, trước khi hiện những cái gia đình thì sẽ hiện cái bản đồ khu vực và có những cái ký hiệu của từng gia đình trên bản đồ đó. Và nếu bấm vào trong những cái ký hiệu đó thì nó sẽ hiện ra cái đó là nhà của ai, và đường đến từ nhà thờ đi đến đó là đường đi như thế nào. Và nhân tiện cái này thì mỗi năm đó, sẽ có một chương trình thăm viếng Tết. Thì chương trình thăm viếng Tết đó, nó sẽ là mục sư và ban chấp sự đi thăm viếng toàn bộ gia đình của tất cả mọi người trong hội thánh. Nên cái chương trình hay là cái bản đồ đó, nó phải có một cái tính năng là tính đường đi thăm cho gần nhất. Chọn một điểm khởi đầu, chọn một điểm kết thúc, hoặc là không cần điểm kết thúc, chỉ cần chọn điểm khởi đầu thôi. Và app nó sẽ tính một cái đường đi qua tất cả các nhà một cách hiệu quả nhất.
- Khi lập kế hoạch:
  - Đã có: gia đình có ô `Địa chỉ`, và trang của người trong gia đình đã hiện địa chỉ của gia đình. Vị trí nhà nên theo đúng cách này.
  - Chưa có: ô vị trí nhà. Cần thêm vào tệp gia đình, nên cần Task "Plan change" trước (điều 8 của hiến chương).
  - Đề xuất của Claude:
    - Người chưa thuộc gia đình nào có ô vị trí riêng, giống ô `Địa chỉ` hiện nay. Khi lập gia đình một người thì vị trí được chép theo địa chỉ.
    - App lưu cả link và toạ độ. Bản đồ (G12) và đường đi (G13) cần toạ độ, không dùng được link.
    - Ô này nhận link Google Maps hoặc toạ độ dán vào (Google Maps cho chép toạ độ của một điểm).
    - Có thêm nút `Mở Google Maps`, mở link bằng trình duyệt. Hiện app chặn mọi link ra ngoài.
  - Link chia sẻ ngắn từ điện thoại (`maps.app.goo.gl`) không chứa toạ độ. App phải lên mạng một lần để lấy toạ độ, mà hiện app chặn mọi kết nối mạng. Nếu không cho lên mạng thì Mục sư phải dán toạ độ hoặc chấm điểm trên bản đồ.
  - Vị trí nhà tín hữu là thông tin riêng tư. Dữ liệu thử phải dùng vị trí giả (điều 13).

### G12. Bản đồ các gia đình ở đầu trang Gia đình, có đường đi từ nhà thờ
- Ngày: 12/12/2026
- Tóm tắt: Đầu trang Gia đình, trước danh sách, có bản đồ khu vực với ký hiệu của từng gia đình. Bấm vào một ký hiệu thì biết đó là nhà của ai và đường đi từ nhà thờ đến đó. Bản đồ nằm trong máy, không dùng bản đồ Google trên mạng.
- Nguyên văn: xem G11 (cùng một lần nói).
- Khi lập kế hoạch:
  - Cần G11 trước. Cần thêm vị trí nhà thờ, đặt trong trang Cài đặt.
  - Vướng mắc lớn: hiến chương điều 1 không cho gửi dữ liệu ra khỏi máy, và app đang chặn mọi kết nối mạng (`src/main/index.ts`). Có hai cách:
    - Cách A, bản đồ nằm trong máy: tải bản đồ và đường sá của khu vực một lần (dữ liệu mở OpenStreetMap). App tự vẽ bản đồ và tính đường ngay trong máy. Vị trí nhà tín hữu không gửi đi đâu, và mất mạng vẫn dùng được. Điểm yếu: đường nhỏ, đường hẻm ở quê có thể thiếu.
    - Cách B, bản đồ Google trên mạng: bản đồ đầy đủ hơn, nhưng vị trí nhà tín hữu được gửi cho Google, phải có mạng, có khoá Google và có thể mất phí.
  - Đề xuất của Claude: cách A, kèm nút `Chỉ đường bằng Google Maps` cho từng nhà. Vị trí nhà đó chỉ gửi cho Google khi Mục sư bấm nút.
  - Mục sư đã chọn cách A. Trước khi làm, Researcher phải kiểm tra bản đồ mở của khu vực Hội Thánh có đủ đường nhỏ không, dung lượng tải và điều kiện sử dụng. Claude chưa kiểm tra những điều này.
  - Hiến chương: cần điều mới ghi rõ app được lên mạng để làm gì (tải bản đồ, mở link bản đồ khi Mục sư bấm), ngoài ra không được.
  - Gói phần mềm vẽ bản đồ phải được Mục sư duyệt (điều 6).
  - Đề xuất thêm: ký hiệu đổi màu theo Chi phái; hai gia đình chung một nhà thì chung một ký hiệu; bản đồ thu gọn được; bên dưới có danh sách "Chưa có vị trí" để điền dần.
  - Nên làm hình mẫu cho Mục sư duyệt trước khi viết code.
- Đã hỏi và trả lời (12/12/2026):
  - Bản đồ nằm trong máy (cách A) hay bản đồ Google trên mạng (cách B)? Trong máy.
  - Nguyên văn câu trả lời:
    > Trong máy

### G13. Tính đường đi thăm viếng Tết qua tất cả các nhà cho gần nhất
- Ngày: 12/12/2026
- Tóm tắt: Mỗi năm Mục sư và Ban Chấp sự thăm Tết tất cả các gia đình. Mục sư chọn điểm khởi đầu, có thể chọn thêm điểm kết thúc hoặc không. App tính thứ tự đi qua tất cả các nhà sao cho gần nhất.
- Nguyên văn: xem G11 (cùng một lần nói).
- Khi lập kế hoạch:
  - Cần G11 và G12 trước. Tết Nguyên đán năm 2027 là ngày 6/2/2027, nên nếu muốn dùng cho Tết này thì phải xếp ba góp ý này lên sớm.
  - Đã có trang Thăm viếng để ghi từng lần thăm (người đi, loại, ghi chú). Chưa có lộ trình.
  - Đề xuất của Claude:
    - Mặc định chọn tất cả các gia đình, bỏ chọn được từng nhà. Điểm khởi đầu mặc định là nhà thờ.
    - Nếu đi nhiều ngày hoặc chia nhiều nhóm, chia được lộ trình thành từng phần.
    - Kết quả là danh sách có số thứ tự và đường vẽ trên bản đồ, kèm tổng quãng đường. Mục sư kéo để đổi thứ tự được, và in ra được.
    - Đến nhà nào thì đánh dấu nhà đó, app ghi luôn một lần thăm cho gia đình.
    - Nhà chưa có vị trí hiện thành danh sách riêng, không bị bỏ sót mà không báo.
  - Với nhiều nhà, app tìm lộ trình rất gần với ngắn nhất, không bảo đảm ngắn nhất tuyệt đối. Quãng đường phải tính theo đường sá thật, không theo đường chim bay.
  - App chỉ chạy trên máy tính (điều 10). Cần quyết định cách mang lộ trình theo khi đi: in ra giấy, hoặc link Google Maps cho từng chặng để mở trên điện thoại.

### G14. Trang từng gia đình chia đôi: các card bên trái, bản đồ bên phải
- Ngày: 12/12/2026
- Tóm tắt: Bản đồ ở G12 cũng hiện ngay trong trang của từng gia đình, từng người. Phần dưới của trang chia đôi: các card Cần thăm, Các lần thăm, Thành viên cũ, Ghi chú chung, Ghi chú riêng dồn hết qua nửa trái. Nửa phải là bản đồ.
- Nguyên văn (kèm hình chụp trang của một gia đình; hình có tên thật nên không lưu ở đây):
  > Nói về cái bản đồ mà mình vừa nói xong đó, thì bản đồ phải được thể hiện ngay trong trang của từng người, dồn tất cả những task cần thăm nè, những cái card á cần thăm, các lần thăm, thành viên cũ, ghi chú chung, ghi chú riêng sẽ được dồn hết ở bên trái, chia ra làm đôi đó. Tất cả những cái card này sẽ được dồn qua bên trái, và bên phải cái phần còn lại trống ra, một nửa còn lại đó sẽ là cái bản đồ.

  ("task" là card.)
- Khi lập kế hoạch:
  - Cần G11 và G12 trước.
  - Hình chụp và năm card được nhắc tên đều là của trang gia đình (`src/renderer/pages/FamilyPage.svelte`), nên cách chia đôi này áp dụng cho trang gia đình. Tên, các nút và bảng thành viên ở trên vẫn rộng cả trang.

    ```
    [ Tên gia đình, các nút                    ]
    [ Bảng thành viên                          ]
    [ Cần thăm         ] [                     ]
    [ Các lần thăm     ] [                     ]
    [ Thành viên cũ    ] [       Bản đồ        ]
    [ Ghi chú chung    ] [                     ]
    [ Ghi chú riêng    ] [                     ]
    ```

  - Mục sư nói "trang của từng người". Đề xuất của Claude: trang từng người (`PersonPage.svelte`) cũng có bản đồ nhà của gia đình người đó. Trang này có nhiều card khác hơn, nên cách xếp phải làm hình mẫu riêng.
  - Đề xuất của Claude:
    - Bản đồ hiện nhà này và đường đi từ nhà thờ, kèm quãng đường và nút `Chỉ đường bằng Google Maps`.
    - Bản đồ đứng yên khi cuộn các card bên trái, để không có khoảng trống dài bên phải.
    - Gia đình chưa có vị trí thì nửa phải hiện "Chưa có vị trí nhà" và nút để thêm.
    - Cửa sổ hẹp thì bản đồ xuống dưới các card.
  - Phải đúng điều 14 của hiến chương (từ 1280 đến 3840 điểm ngang). Nên làm hình mẫu cho Mục sư duyệt trước khi viết code.

### G15. Nút `Mở` trên thẻ Tài liệu bị bóp méo
- Ngày: 18/12/2026
- Tóm tắt: Lỗi giao diện, Claude thấy khi chụp ảnh cho README. Ở trang `Tài liệu`, `Dạng thẻ`, cửa sổ rộng 1600 điểm, nút `Mở` ở chân mỗi thẻ bị bóp thành một vòng tròn nhỏ, chữ gãy làm hai dòng "M / ở", nằm sát chữ `Xoá ở trang Biên bản`. `Dạng bảng` không bị.
- Nguyên văn:
  > Ghi chú vào trong góp ý và sửa lần sau
- Khi lập kế hoạch:
  - Nút ở `src/renderer/pages/DocumentsPage.svelte` (dòng có `aria-label="Mở {f.name}"` trong thẻ); kiểu thẻ ở `src/renderer/theme.css` (`.doc-card`).
  - Có lẽ chân thẻ không đủ chỗ cho cả `Mở` và chữ xoá dài, nên nút bị co lại. Cần cho nút không co và không gãy chữ, hoặc cho chữ xoá xuống dòng.
  - Kiểm tra ở mọi bề ngang từ 1280 đến 3840 (điều 14 của hiến chương); màn hình "Tài liệu" trong `tests/e2e/fullscreen.spec.ts` chưa bắt được lỗi này, nên thêm một kiểm tra nút không bị co.
  - Sửa xong thì chụp lại ảnh README nếu muốn thẻ: `npx tsx scripts/readme-shots.ts`.

### G16. Thêm người hàng loạt bằng cách nhập file Excel
- Ngày: 18/12/2026
- Tóm tắt: App cho tải về một file Excel mẫu, cột định sẵn. Người dùng điền cả danh sách tín hữu của Hội Thánh vào đó, rồi nhập file vào app; app tự đưa từng người và thông tin vào đúng chỗ, thay vì gõ từng người bằng nút `Thêm người`.
- Nguyên văn:
  > cho phép thêm người bằng cách import file Excel.
- Khi lập kế hoạch:
  - Hiện có: mỗi người là một file Markdown; form `PersonForm.svelte` thêm từng người, người mới bắt đầu là Khách. Đã có lệnh lưu nhiều file một lần (`writeMany` trong `src/main/writer.ts`).
  - Hiện thiếu: app chưa đọc được Excel. `package.json` chưa có gói nào cho Excel, nên phải chọn một gói và Mục sư duyệt theo điều 6 của hiến chương. Cách tránh gói: nhận file `.csv` (Excel lưu được ra `.csv`), app tự đọc.
  - Đề xuất của Claude:
    - App có sẵn một file Excel mẫu với đúng tên cột (họ tên, giới tính, ngày sinh, điện thoại, gia đình…), để Mục sư điền rồi nhập.
    - Trước khi lưu, app hiện bảng xem trước: dòng nào được thêm, dòng nào lỗi (thiếu tên, ngày sai) và vì sao. Mục sư bấm `Thêm` mới lưu.
    - Người trùng tên với người đã có thì không thêm chồng, mà đánh dấu để Mục sư chọn bỏ qua hay vẫn thêm.
    - Người nhập vào bắt đầu là Khách như khi thêm tay, trừ khi file có cột trạng thái.
    - Ghi một dòng nhật ký cho lần nhập (điều 12).
  - File Excel là dữ liệu từ ngoài vào: phải kiểm tra từng ô (độ dài, ký tự lạ, công thức Excel bắt đầu bằng `=`) trước khi ghi ra file Markdown.
  - Kiểm thử chỉ dùng dữ liệu giả (điều 13).
- Đã hỏi và trả lời (18/12/2026):
  - Hỏi: nhận thẳng file `.xlsx` (cần duyệt một gói), hay chỉ `.csv` lưu từ Excel? Đáp:
    > Nhận thẳng .xlsx
  - Vì vậy khi lập kế hoạch, Researcher phải so vài gói đọc `.xlsx` (chạy hoàn toàn trong máy, không lên mạng, còn được cập nhật, giấy phép dùng được, không có lỗi bảo mật đã biết), rồi trình Mục sư duyệt một gói theo điều 6.
  - Hỏi: nhập cả gia đình một lần (mỗi dòng ghi tên gia đình) hay chỉ từng người? Đáp:
    > Ví dụ như tôi có một cái danh sách tín hữu trong hội thánh trong file Excel theo đúng format mà app cần, nghĩa là phải cung cấp một cái file Excel mẫu để người ta có thể tải về, cột và hàng được định sẵn. Thì trong cái danh sách đó có thể họ sẽ điền hết tất cả những thông tin cần, và sau đó thì họ add vào thì nó tự vào trong cái của mình thôi.
  - Hiểu là:
    - Trong app có nút tải file Excel mẫu, cột và hàng định sẵn đúng như app cần.
    - Người dùng điền cả danh sách tín hữu của Hội Thánh vào file đó, mọi thông tin cần có.
    - Nhập file vào thì app tự đặt từng thông tin vào đúng chỗ, không phải gõ lại.
  - Đã duyệt 18/12/2026 ("Đồng ý cả hai đề xuất"): vì "điền hết tất cả những thông tin cần", file mẫu có cột `Gia đình` (và có thể `Chi phái`). App tự xếp người vào gia đình đã có trùng tên, hoặc tạo gia đình mới, và hiện rõ điều đó ở bảng xem trước.
  - Đã duyệt 18/12/2026 ("Đồng ý cả hai đề xuất"): file mẫu có một trang hướng dẫn ngắn (cột nào bắt buộc, ngày ghi thế nào, giá trị cho phép của giới tính và trạng thái), và ô có danh sách chọn ở những cột chỉ nhận vài giá trị.

### G17. App tự cập nhật lên bản mới
- Ngày: 19/12/2026
- Tóm tắt: Khi có bản mới, app tự biết và tự cập nhật, người dùng không phải tự tìm, tải và cài lại.
- Nguyên văn:
  > auto update app
- Khi lập kế hoạch:
  - Hiện có: GitHub tự đóng gói bản Windows (`.exe`) và Mac (`.dmg`) khi có tag phiên bản (`.github/workflows/release.yml`). Kho `dannuen/church-manager` đang công khai, nên app tải được bản mới mà không cần mật khẩu.
  - Hiện thiếu: app chưa có phần kiểm tra bản mới. App cũng đang chặn mọi kết nối mạng của cửa sổ (`src/main/index.ts`), nên phải mở đúng một đường tới GitHub, chỉ từ phần chính của app.
  - Các bản 0.1.1 và 0.2.0 đang là "bản thử" (pre-release). Phải quyết định app có nhận bản thử không.
  - Hiến chương: việc kiểm tra không được gửi dữ liệu Hội Thánh ra ngoài (điều 1); nên ghi rõ ngoại lệ này vào hiến chương. Nếu dùng gói `electron-updater` thì Mục sư duyệt gói (điều 6).
  - An toàn: chỉ tải từ đúng kho đó qua https và kiểm tra mã băm trước khi cài. Bản cài hiện chưa có chữ ký số, nên ai chiếm được tài khoản GitHub thì có thể đẩy bản xấu tới mọi máy.
  - Mac: tự cài bản mới cần app có chữ ký của Apple (tài khoản nhà phát triển, có phí), hiện chưa có. Researcher cần xác nhận lại.
  - Đề xuất của Claude:
    - Windows: app kiểm tra khi mở, tải ngầm, rồi tự cài khi người dùng đóng app (Mục sư đã chọn, xem dưới). Không tự đóng app khi đang dùng.
    - Mac: chỉ báo có bản mới và mở trang tải, cho tới khi có chữ ký.
    - Không có mạng thì app vẫn chạy bình thường, không báo lỗi. `Cài đặt` hiện phiên bản đang dùng, nút `Kiểm tra bản mới` và chỗ tắt tự kiểm tra.
    - Cập nhật không được đụng tới thư mục dữ liệu của Hội Thánh.
  - Máy đang dùng bản cũ phải cài tay một lần cuối để có tính năng này.
- Đã hỏi và trả lời (19/12/2026):
  - Hỏi: app tải sẵn rồi hỏi trước khi cài, hay tự cài luôn khi đóng app mà không hỏi? Đáp:
    > Tự cài luôn
  - Vì không hỏi trước, một bản lỗi sẽ tới mọi máy. Đề xuất của Claude: chỉ phát hành bản đã qua đủ kiểm tra; sau khi cập nhật, lần mở đầu tiên hiện một dòng "Đã cập nhật lên bản …" kèm những gì mới; có cách cài lại bản trước.
