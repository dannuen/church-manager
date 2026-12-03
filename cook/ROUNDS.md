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

# Families and Chi phái pass (round 2 of the user's feedback)
User's words (via the starting session): the Families list with "Lập gia đình mới" open still looks wrong. Labels and inputs on one line, textarea alone, placeholders cut; Lưu/Huỷ stuck to the count and the count's left edge off; the table shows only a header, columns spread far, "Chưa có gia đình" outside the table; "Chưa có gia đình" / "Gia đình cũ" not styled as headings, the "Lập gia đình một người" list not aligned. Also check the Chi phái pages and the family page.

## Round 10 (r10, before)
Stills: cook/stills/r10/ (fam-empty-open, fam-list, fam-list-open, family, family-edit, family-add, cp-list-open, cp, cp-leader, cp-notes at 5 widths). check-fam.mjs: FAIL at every width (captions beside boxes, box tops differ).

## Round 11-12 (r11, r12)
Changes: FamilyForm in three `fieldset.form-section`s (Gia đình, Thành viên đầu tiên, Ghi chú) on the person form's four-column grid; short forms on the family and Chi phái pages on one four-column grid with captions above (names `.span-2`, notes `.wide`); forms in cards. Families table empty state moved into a `tfoot` row (tests count tbody rows). Counts start at the table edge. Chưa có gia đình / Gia đình cũ as two cards with section labels; rows split by hairlines, buttons at the row end. Family and Chi phái pages: titles, actions row, past lists as plain lines, notes full width.
Measured (check-fam.mjs r12): OK at 1280, 1920, 2560, 3072, 3840 (23 fields: every caption above its box, one caption top and one box top per row).
Critic C (fresh Opus, images only, r12): form alignment 7, hierarchy 6, tables 7, lists 7, polish 6.5.
Acted on (r13, r14): Từ ngày placeholder cut at 1280 (first member now full width, Vai trò and Từ ngày two columns each); family Sửa card sat against the address line (card margin now above and below); Địa chỉ half width in Sửa (now full); Ghi chú chung shown twice while editing (the note card steps aside; Thành viên cũ goes full width).
Not acted on: Lưu outlined while the form is empty (the app-wide disabled style; it fills once a name is typed); terracotta border on the first field (focus ring, house style); page H1 above the group name (page-head pattern of every page); header at the window edges at 3840 (DF layout, open follow-up); column positions differ between empty and full tables (auto table layout); Rời gia đình column without a header (logic/markup scope).
Measured: check-fam OK at all five widths (r14). npm run check exit 0; npm run build + npm run e2e 57/57 incl. @fullscreen (run on r12 code, re-run after r14 before commit).
Before: cook/stills/r10/. After: cook/stills/r14/. Side by side: cook/compare/r14/fam.jpg.

# Plan 5 pass: Ban ngành and Ban Chấp sự (requested by the starting session)
Screens: Ban ngành list, Thêm ban form; Ban Chấp sự page, Thêm Chấp sự form, Nhiệm kỳ mới form; empty states. Same house look as 4de605d and 6888926.
Harness: mock.js gains fake Ban ngành and Ban Chấp sự notes (?noban, ?nobcs for empty); shoot-p5.mjs, check-p5.mjs (also flags cut placeholders).

## Round 20 (r20, before)
check-p5 FAIL at every width: Thêm ban captions beside their boxes, Lưu/Huỷ on the next line against the table heading. Section heads plain serif text; ministry names as sand pills; empty tables replaced by a bare "Chưa có ban nào."; term title, dates, notes and term list as loose lines with bullets; two terracotta fills (Nhiệm kỳ mới and Thêm Chấp sự).

## Round 21-23 (r21-r23)
Changes: Thêm ban is a form card on the four-column grid with a serif title (Tên ban and Loại ban two columns each, ages one); the Ban Chấp sự forms get serif titles and Vị trí two columns. Tables always render, empty sentence in a tfoot row (left-aligned). Section labels (tracked caps, terracotta rule) over each table and card. Names serif links. Term: 40px title, dates, warnings as terracotta-tint pills; Ghi chú and Các nhiệm kỳ as two cards; Nhiệm kỳ mới a sand pill (fill only when no term exists); no-term empty card.
Measured: check-p5 OK at 1280, 1920, 2560, 3072, 3840 (r23).
Critic D (fresh Opus, images only, r23): form alignment 7, hierarchy 6, tables/empty 5, polish 6.
Acted on (r24): two fills while Nhiệm kỳ mới is open (Thêm Chấp sự turns sand); term title 32px, room under the form; column widths fixed so empty and full tables match; last header over the numbers; datalist arrow hidden; checkbox in the accent, aligned to the boxes.
Not acted on: header at the window edges at 3840 (DF layout, open follow-up); bcs-empty card vs table pattern (a term is not a table row; test pins the text); "Các đời Chấp sự" darker in bcs-new (hover from the harness click); ISO months and repeated end date (logic/text, tests pin them); wide gaps in tables at 3840 (shared table fills the column, CONSTITUTION 14).
Measured: check-p5 OK at all five widths (r24). Before: cook/stills/r20/. After: cook/stills/r24/. Side by side: cook/compare/r24/.

# Header on the page column (DF leftover, approved by the user via the starting session)
## Round 25 (r25, before): shoot-head.mjs: header OFF the page column at 2560, 3072, 3840 on every page (title at x=148, column at 458/714/1098; Đổi Hội Thánh at the window edge).
## Round 26 (r26): one shared rule: `.frame` gets `--gutter` (the page column's gutter: window minus rail and column gap, less --page-max, halved, at least --inset); on pages the titles and Đổi Hội Thánh use it. Dashboard header unchanged (its tiles fill the window). shoot-head: OK at 1280, 1920, 2560, 3072, 3840 on 7 pages.
