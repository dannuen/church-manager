# People screens rounds

## Decisions
- Archived the shipped DF run to cook-archive/2026-12-03-DF/.
- Intake skipped: the task brief from the starting session answers every question.
- Stills come from the D2 mock harness (cook/harness, vite on 127.0.0.1:5199), viewport w x (0.5625w - 80).
- FIELDS (key order of a new file) is not touched; the form gets a separate look-only section list.

## Round 0: critique (baseline)
Stills: cook/stills/r00/ (person, edit, people at 5 widths); measured rows: align-<w>.json.
Sửa form (measured at 1920):
1. Ảnh box sits 14px below its row (caption "Ảnh (tệp trong thư mục ảnh)" wraps to two lines in one column); Chọn ảnh… squeezed.
2. Boxes in one row differ in height: Điện thoại 66, Email 46, Địa chỉ 44; Ngày đáng nhớ khác 46 beside 44s.
3. Holes: row Ngày sinh/Ảnh leaves two empty columns; Zalo/Facebook leaves two; Cách gặp/Trạng thái/Ghi chú chung leaves one. Spans come from nth-of-type rules that depend on the column count.
4. Chức vụ (a short value) spans three columns; Điện thoại three.
5. Grouping: Ngày đáng nhớ khác sits under Công việc; Trạng thái and Ghi chú chung under Hội Thánh; Trạng thái (most used) is the last field.
6. At 1280 the sticky page shade covers the "Cơ bản" heading when the form scrolls in.
7. While Sửa is open, all the fact cards stay below and repeat the same data (clutter).
Person view:
8. Tên gọi and Giới tính sit in the Hội Thánh card; Ngày sinh in a separate Ngày đáng nhớ card.
9. Người phụ trách / Người chăm sóc are sentences ("Người phụ trách: …"), not label-over-value like every other fact.
10. Card grid: Liên hệ and Hội Thánh tall on the left, Công việc and Gia đình wide on the right, then a half-empty row (Gia đình trước đây "Chưa có", Ngày đáng nhớ) — cards of unequal widths, no shared column edges.
People list:
11. Count label "16 NGƯỜI" starts 4px right of the table edge but 24px left of the first column text.

## Round 1 (r02; r01 stills dropped, same layout)
Changes: PersonForm shows its fields in five `fieldset.form-section`s, each a 4-column grid of equal width (look-only `SECTIONS` list; FIELDS untouched). Spans set per field (`.span-2`), not by nth-of-type. Captions one line. Person page cards regrouped (Cơ bản card with Tên gọi, Giới tính, Ngày sinh, Ngày đáng nhớ khác; Hội Thánh facts all label-over-value, phụ trách/chăm sóc included); 4 equal columns, timeline/notes half, links full. Fact cards hidden while Sửa is open.
Measured (check-align.mjs): every width OK, 4 shared column edges, every row one caption top and one box top.
Critic A (fresh Opus, images only, r02): alignment 7, grouping 5, clarity 4, People list 7. Acted on: Email stretched empty beside 2-line phone (stretch removed); Trạng thái belongs in Hội Thánh; photo beside the name; Cơ bản first on the person page; Ghi chú card repeats the form while editing (hidden); Cách gặp cut at 1280 (now full width); Thêm người 4px shorter than search (now 42px). Not acted on, out of scope or data: family card vs backlink mismatch (mock data has no family note), ISO dates, "nữ" lowercase, Quay lại on People, Tuổi/Lớp column (logic), header far left at 3840 (DF decision), Họ tên in serif (house style: names in the serif).

## Round 2 (r03)
Sections now: Cơ bản (Họ tên, Danh xưng, Tên gọi / Giới tính, Ngày sinh, Ảnh), Hội Thánh (Trạng thái, Chức vụ, Người phụ trách, Người chăm sóc / Cách gặp), Liên hệ, Công việc, Ngày đáng nhớ và ghi chú. Person cards follow the same order.
Measured: check-align OK at 1280, 1920, 2560, 3072, 3840 (8 rows, 4 edges each).
Critic B (fresh Opus, images only, r03): alignment 7 (form grid PASS at every width; the FAIL is the church header staying at the window edges at 3840 while content centres, a DF layout outside this pass), grouping 8 (PASS), clarity 6, People list 8 (PASS).
Acted on: two Lưu buttons while editing (the private note card now steps aside with the others; only timeline and links stay).
Not acted on: header in the centred column (DF scope, proposed as a follow-up); empty Gia đình / Gia đình trước đây cards (tests require their "Chưa có" text); photo thumbnail (logic); terracotta focus ring and navy Thêm người (house style, D2 r3b); 2px serif/sans baseline.

## Round 3 (r04)
Measured: check-align OK at all five widths. Stills: cook/stills/r04/ (final), before: cook/stills/r00/.
