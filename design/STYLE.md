# STYLE: the theme contract

Every colour, font, size, radius and shadow in the app is a variable in `src/renderer/theme.css` (`:root`). Parts use only these variables, so a theme that sets them restyles everything. This list is the contract: a theme may set any of them, and a new part adds its variable here.

The look (design steps D1 and D2): cream paper, navy ink, a terracotta accent, a serif for titles and names, a sans for everything else, soft rounded cards, pill buttons, small tracked caps for labels with a short terracotta rule, and code-drawn painted art.

## Variables

### Ground and ink

| Variable | Default | Use |
|---|---|---|
| `--ground` | `#f6f0e7` | Window background. |
| `--paper` | `#fbf8f3` | Rail, raised surfaces. |
| `--card` | `var(--paper)` | Every card (tiles, page cards, forms, list groups). |
| `--field` | `#fffdf9` | Inputs, selects, textareas. |
| `--ink` | `#172b3b` | Headings, names, values. |
| `--ink-soft` | `#3d4f5e` | Body text, labels, secondary buttons. |
| `--muted` | `#6b665f` | Captions, dates, column heads. At least 4.5:1 on `--ground`, `--paper` and `--sand` (T-326). |
| `--quiet-ink` | `#7d756c` | Disabled button text. |
| `--placeholder` | `#6f6a64` | Placeholder text (a step lighter than `--muted`, at least 4.5:1 on `--ground` and `--field`, T-326). |
| `--line` | `#e7ddd0` | Dividers, field borders. |
| `--quiet-line` | `#d9cfc0` | Disabled outlines, empty-cell dash. |
| `--sand` | `#ece4d9` | Secondary pills, filter track, tags. |
| `--sand-deep` | `#e0d5c6` | Secondary pill hover. |
| `--row-hover` | `#f6efe5` | List row hover. |

### Accent and states

| Variable | Default | Use |
|---|---|---|
| `--accent` | `#b55433` | Primary action, rules, active rail item, timeline dots. |
| `--accent-deep` | `#9c4527` | Primary hover, status word, initials text, active rail label (T-326). |
| `--accent-soft` | `#f1ddd2` | Initials background, focus ring. |
| `--on-accent` | `#fff8f1` | Text on the accent. |
| `--focus` | `var(--accent)` | Focus outline. |
| `--sea` / `--sea-soft` | `#2a4256` / `#e2e7eb` | Navy art; the Trong group dot. |
| `--warn` / `--warn-soft` | `var(--accent-deep)` / `#f5e4da` | Warning note (broken file, refused save), kept in the terracotta family. |
| `--error` / `--error-soft` | `#9b3324` / `#f6e0da` | Errors that stop work (reserved). |
| `--success` / `--success-soft` | `#4d6b4f` / `#e4eadf` | Done states (reserved). |
| `--viewer` / `--on-viewer` | `#0f1a24` / `#f3ece2` | The photo viewer's night-navy room and its text (plan 9). |
| `--viewer-soft` / `--viewer-line` / `--viewer-hover` | paper at 70 % / 18 % / 12 % | Viewer date, hairlines and button rings, button hover. |
| `--viewer-warn` | `#f2c4b3` | A note in the viewer that a delete did not go (`.viewer-note.bad`): light terracotta on the navy room (T-380). |
| `--g-trong`, `--g-ngoai`, `--g-dang-den`, `--g-ket-thuc` | sea, `#c77151`, accent, `#a59d92` | Status group dot. |

### Type

| Variable | Default | Use |
|---|---|---|
| `--serif` | Newsreader | Titles, names, note text. |
| `--sans` | Be Vietnam Pro | Everything else. |
| `--fs-xs` | 11px | Tracked caps labels, column heads. |
| `--fs-sm` | 13px | Field labels, captions, small buttons. |
| `--fs-base` | 15px | Body. |
| `--fs-md` | 17px | Names in lists, note text. |
| `--fs-lg` | 22px | Card titles. |
| `--fs-xl` | 32px | Page titles. |
| `--fs-2xl` | 40px | Person name, church name. |
| `--caps` | 0.2em | Letter spacing of tracked caps. |

### Shape, space, depth

| Variable | Default | Use |
|---|---|---|
| `--r-sm` / `--r-md` / `--r-lg` / `--r-xl` / `--r-pill` | 10 / 14 / 20 / 28 / 999px | Radius: small marks, fields, cards, dialogs, pills. |
| `--sp-1` … `--sp-7` | 4, 8, 12, 16, 24, 32, 48px | Spacing scale. |
| `--gap` | 20px | Gap between cards and tiles. |
| `--inset` | 32px | Page edge. |
| `--page-max` | 1760px | Widest page column (DF). Pages fill it at Full HD and sit centred in it on wider windows. |
| `--big-max` | 120px | Largest the dashboard's big number grows (DF; 1.5 times its Full HD size, CONSTITUTION 14). |
| `--rail` / `--band` | 92px / 112px | Rail width, title band height. |
| `--cols` | 3 | Dashboard columns. |
| `--shadow` | soft two-layer navy | Cards. |
| `--lift` | small navy | The active pill in a filter track. |

### Painted art (`Art.svelte`)

`--art-sky-high`, `--art-sky-mid`, `--art-sky-low`, `--art-deep`, `--art-night-low`, `--art-warm-high`, `--art-warm-low`, `--art-sun`, `--art-light`, `--art-wave`, `--art-moon`, `--art-sea`, `--art-sea-deep`, `--art-cliff`, `--art-foam`, `--art-rock`, `--art-shore-rock`, `--art-leaf-ground`, `--art-leaf-sun`, `--art-stem`, `--art-hill-far`, `--art-hill-warm`, `--art-hill-near`, `--art-dune-high`, `--art-dune-deep`. A theme sets these to repaint every scene.

Not yet moved (D5 sweep): about 60 raw colours inside D1's dashboard and start-screen rules in `theme.css` (shadows, tile tints, chart bars). They are listed by `grep -oE "#[0-9a-fA-F]{3,8}|rgba\(" src/renderer/theme.css`.

## Shared parts

| Part | Class hooks | Notes |
|---|---|---|
| Button | `button`, `button.primary` | Sand pill; primary is terracotta. Disabled is an outline. |
| Toggle pill | `button[aria-pressed]` | Inside a filter track the pressed pill is filled terracotta, as in the reference board; the page's own action (Thêm người) is a navy outline pill so terracotta stays the only fill. |
| Filter pills | `.people-filters`, `.people-cp` | Sand track holding pills. The People Chi phái track (`.people-cp`) sits under the status track and wraps onto more lines, so its corners are `--r-lg`. |
| Search field | `input[type=search]` | Pill-shaped field with a `--line` edge; 240 to 380px wide so the toolbar keeps one row down to 1024px (filter pills tighten below 1100px). |
| Field | `input`, `select`, `textarea` | `--field` on `--line`, radius `--r-md`; select has a drawn chevron. |
| Form layout | `.person-form`, `.person-fields`, `.form-section`, `.form-group`, `.span-2`, `.wide`, `.form-actions` | Labels above fields. The person form (`.person-fields`) is a stack of `fieldset.form-section`s, each a four-column grid of the same width (two columns below 760px), so every column edge lines up down the whole form; the `legend.form-group` heads each section. Fields are one column, `.span-2` two, `.wide` all four. Captions stay on one line and every box in a row starts at one top (list and note boxes grow with their text). Sections, most used first: Cơ bản (with Ảnh), Hội Thánh (Trạng thái first, Cách gặp full width), Liên hệ, Công việc, Ngày đáng nhớ và ghi chú. The display order is `SECTIONS` in `PersonForm.svelte`; `FIELDS` keeps the file's key order. Short forms (Đổi trạng thái, Thêm mốc, Tin Chúa) keep the plain `.person-form` grid. |
| Group forms | `.family-fields`, `.family-form`, `.chiphai-form`, `.chiphai-add` | Lập gia đình mới and the family Sửa form use the person form's sections (`fieldset.form-section`): Gia đình (Tên and Chi phái two columns each, Địa chỉ full), Thành viên đầu tiên (member two columns, Vai trò, Từ ngày), Ghi chú (full). The short forms on the family and Chi phái pages (Thêm thành viên, Đổi Chi phái, Đổi tên, Đổi Trưởng, Sửa ghi chú, new Chi phái) are one four-column grid with captions above; names span two columns, notes all four. Each sits in a form card. |
| Form card | `.people-add` | Card with a serif title; section heads (`.form-group`) are smaller serif titles over a hairline; field labels are tracked caps; fields are ground fill with a `--quiet-line` border, and list boxes grow with their text (`field-sizing: content`) so a row shares one height. While it is open the search and filters step aside. |
| Card | `.data-table`, `.person-sections > section`, `.list-section` | `--card`, `--r-lg`, `--shadow`. |
| Section label | `h4` in cards, `.private-note label` | `--fs-xs` tracked caps, 24px terracotta rule under it. |
| Scroll shade | `.page::before` | Sticky ground-colour band at the top of a scrolling page that fades in its last 12px; spans every grid column. |
| Page head | `.page-head` | Outlined back pill with chevron on its own line above the serif title; on the person page the pill and a small breadcrumb share one row. |
| List rows | `.data-table` (People, Gia đình, Chi phái, family members, Theo người), `tr[data-group]`, `.row-initials` | 56px rows, warm initials avatar (accent-soft for Trong, sand otherwise), serif name, status dot by group, tabular numbers, `—` for empty, chevron in `--muted` at rest, terracotta on hover. |
| Group names | `.family-name`, `.chiphai-name` | Serif links like `.person-name`, terracotta on hover. |
| Group cards | `.chiphai-families`, `.chiphai-family` | One card per family, flowing across the page column (auto-fit, 260px minimum). |
| Edit rows | `.list-row`, `.list-actions`, `.list-tag`, `.list-add` | 52px rows; actions show on hover or focus (disabled ones hidden); add field is a pill with an outlined button. On wide windows Trạng thái fills the left column and the other lists stack right. |
| Person head | `.person-head`, `.person-initials`, `.person-sub`, `.person-status` | 84px initials, 40px serif name. |
| Facts | `.person-facts`, `.person-sections`, `section.half`, `section.wide` | Label in tracked caps above the value, people links included (Người phụ trách, Người chăm sóc). Cards in reading order, as the form: Cơ bản, Hội Thánh, Liên hệ, Gia đình, then Công việc, Gia đình trước đây, Dòng thời gian (`.half`), then Ghi chú and Ghi chú riêng (`.half` each), then Liên kết đến đây (`.wide`). From 1280px four equal columns, two below; cards in a row share a height. While Sửa is open every card except the timeline (`.person-timeline`) and the links steps aside, so the page shows one Lưu. |
| Timeline | `.timeline`, `.timeline-date`, `.timeline-text` | Thin line, terracotta dots (newest filled), date in small caps above. |
| Note card | `.private-note`, `.person-body` | Sand textarea in the serif. |
| Link chips | `.person-links` | Sand pills. |
| Warning note | `.alert` | Terracotta-tint note with a round "!" and a left rule. Used for broken files and refused saves. A broken person is laid out like a person page: 84px round mark with a serif "!", 40px name, the note full width, the private note in its own card. |
| Empty state | `.people-none`, `.muted`, `tfoot .data-empty` | Centred sentence on a card. In a data table (Gia đình) the sentence sits in a `tfoot` row under the header, so the table never shows a bare header. |
| More lists | `.families-more`, `.families-alone`, `.family-past`, `.chiphai-past` | Under the families table: Chưa có gia đình and Gia đình cũ as two cards with section labels; rows split by hairlines, the Lập gia đình một người button at the row end. Group pages: title, facts, actions in a row, then the table and cards; past-member lists are plain lines. |
| Plan 5 pages | `.ministries-add`, `.ministries-group`, `.bcs-form > h3`, `.bcs-term-view`, `.bcs-soon`, `.bcs-missing`, `.bcs-more`, `.bcs-empty` | Ban ngành and Ban Chấp sự read like Gia đình. Every form (Thêm ban, Nhiệm kỳ mới, Thêm Chấp sự, Sửa ngày, Đổi vị trí) is a form card on the four-column grid with a serif title; names and choices two columns each, months one. Each table has a section label above it and its empty sentence in a `tfoot` row (left-aligned). Ministry and term names are serif links. Columns keep fixed shares so an empty table matches a full one. A term: 32px serif title (a step under the page title), quiet dates, warnings (sắp hết, Chưa có Thư ký) as small terracotta-tint pills, the action pills, the members table, then Ghi chú and Các nhiệm kỳ as two cards (one column below 1100px). Nhiệm kỳ mới is a sand pill so Thêm Chấp sự is the one fill; with no term yet it is the fill, over a centred empty card. |
| Tài liệu | `.docs`, `.docs-bar`, `.docs-groups`, `.docs-status`, `.docs-cards`, `.doc-card`, `.doc-thumb`, `.doc-type`, `.docs-table` | People bar and filter tracks (the view switch beside the search, group chips below). Cards flow across the page column (auto-fill, 208px minimum): a 4:3 sand frame with the picture (or the type in tracked caps on paper), serif name (two lines at most), date and group in muted small text, then Mở as the terracotta `button.primary` pill (Dan, 2026-12-12, T-328; cards and table) and Xoá as a quiet outline pill at the row end. The table is a `.data-table` with sortable header buttons (a small triangle for the order) and no row chevron, since rows open with Mở or a double click. While a file is dragged over, the page shows a dashed terracotta outline. |
| Tài liệu actions | `.doc-trash`, `.doc-bb-hint`, `.docs-bar .primary` (Thêm tệp…) | Thêm tệp… is the one terracotta fill in the top bar (`.primary`, the keyboard way to add beside the drag), after the search and view switch. Xoá (`.doc-trash`) is a transparent outline pill (ink-soft text, a hairline `--line` ring, sand on hover), pushed to the row end so it never sits next to Mở. A biên bản file has no Xoá: `.doc-bb-hint` says "Xoá ở trang Biên bản" in small ink-soft text in its place; in the table it wraps in a 6.5em block so the action column stays narrow at 1280. |

| Biên bản | `.bb`, `.bb-bar`, `.bb-month`, `.bb-step`, `.bb-years`, `.bb-actions`, `.bb-more`, `.bb-menu`, `.bb-body`, `.bb-pdf`, `.bb-note`, `.bb-section`, `.bb-missing`, `.bb-none`, `.bb-form`, `.bb-photos`, `.bb-confirm` | Top bar: `◀` serif month `▶` (sand pills, the glyphs forced to text with `font-variant-emoji`), the years as a filter track, then at the row end `Thêm biên bản` (the one terracotta fill; while its form is open `Tạo biên bản` is) and `Khác`, a sand pill with `aria-expanded` that opens a small card menu (transparent items, sand on hover). Body: two cards side by side, 3 : 2 (PDF in an iframe, as tall as the window less the head; the note's three sections each a tracked-caps label with the terracotta rule and a serif textarea that grows with its text). A missing half is a centred serif sentence with a sand button inside its card. The add form is a form card (48em max) with the month box, `Chọn ảnh…` and a numbered photo list with `▲ ▼ Bỏ`. The strong delete is the question dialog with a labelled month box (`.bb-confirm`, no placeholder so it never looks filled). |
| Quyết định lớn | `.decisions`, `.dec-bar`, `.dec-count`, `.dec-year`, `.dec-list`, `.dec-first`, `.dec-row`, `.dec-month`, `.dec-text` | The People search bar with a muted count (`67 quyết định · 32 tháng`) beside it. One card per year, its year as a section label (tracked caps, terracotta rule). Rows are full-width buttons on a ledger grid: the month in a fixed 9.5em column (small, tabular, muted; the first row of a month in ink, semibold, with a hairline above), the decision in the serif at `--fs-md` (80ch at most), the row chevron at the end (muted, terracotta on hover or focus). Hover is `--row-hover`; the focus ring sits inside the row. No terracotta fill on this page. Entry: a sand pill `Quyết định lớn` after `Biên bản` on Tài liệu and between `Thêm biên bản` and `Khác` on Biên bản. |
| Ảnh & Video | `.photos`, `.photos-bar`, `.photos-years`, `.photos-status`, `.photos-rescan`, `.photos-empty`, `.photo-covers`, `.photo-cover`, `.photo-cover-pic`, `.photo-cover-title`, `.photo-cover-meta`, `.photo-none` | Top bar: the years as a filter track (the pressed year is the one terracotta fill), a muted tabular status (`Đang quét ảnh… n tệp` while a scan runs, else `n album · m ảnh trong năm y`), `Quét lại` as a sand pill at the row end. Covers flow across the page column (auto-fill, 240px minimum, at most five a row so a year of one or two albums shows them large, T-360): one button per album, a paper card with the cover photo cropped 4:3 on sand, the serif title (two lines at most), then `n ảnh` and the days of a folder album in muted small text. Hover lifts the card 2px, zooms the photo 3 % and turns the title terracotta. A cover or tile with no preview says `Không mở được` (or `Video`) in ink-soft small text on the sand. Empty folder: the serif sentence centred on a card with `Quét lại`. |
| Một album | `.album`, `.album-head`, `.album-back`, `.album-title`, `.album-meta`, `.photo-grid`, `.photo-tile`, `.photo-play` | Head: `Các album` as the outlined back pill with chevron, the 32px serif title with the short terracotta rule, the muted count and days, a hairline under. Grid: square tiles (auto-fill, 168px minimum, at most eight a row, 8px gap, `--r-sm`), photos cropped to fill, `content-visibility: auto` so thousands draw fast (it clips anything outside a tile, so the keyboard focus ring is drawn inside it: a 2px paper edge, then 3px `--focus`, set apart from a chosen tile's accent ring at the very edge, T-394); a broken tile's label adds `, Không mở được` for a screen reader; a video has a paper disc with a navy play triangle. |
| Xem ảnh | `.viewer`, `.viewer-bar`, `.viewer-name`, `.viewer-date`, `.viewer-close`, `.viewer-stage`, `.viewer-step`, `.viewer-prev`, `.viewer-next`, `.viewer-none` | A modal `<dialog>` over the whole window in `--viewer`: a top bar (serif file name, muted date and `i / n`, `Đóng` as an outline pill at the end, hairline under), the photo or video `object-fit: contain` in the rest (never enlarged past its own pixels), round outline `◀ ▶` (drawn chevrons) at the middle of each side, 30 % when disabled. `Đang mở ảnh…` and `Không mở được` are serif lines in `--viewer-soft` in place of the photo. |
| Album picker | `.picker`, `.picker-list`, `.picker-item`, `.picker-new` | The question card with the folder albums as radio rows, each at least 44px tall (T-360), a list that scrolls when long, then the new-name box. |
| Lịch phục vụ | `.roster`, `.roster-bar`, `.roster-year`, `.roster-step`, `.roster-quarters`, `.roster-switch`, `.roster-blank`, `.roster-sheet`, `.roster-part`, `.roster-scroll`, `.roster-table`, `.roster-group`, `.roster-month`, `.roster-date`, `.roster-note`, `.roster-slot`, `.roster-lock`, `.roster-off`, `.roster-cal`, `.roster-day`, `.roster-weeks`, `.roster-week`, `.roster-lines` (`components/RosterView.svelte`, T-409) | Top bar: the serif year between two round sand steps (drawn chevrons), the quarter track (the one terracotta fill), and at the row end `Theo buổi` / `Theo tuần` as a segmented control (sand track, the pressed one paper with `--lift`, so terracotta stays single). One card per service: serif name, muted "when" beside it, then its tables. A table: `Ngày` in a narrow first column (date semibold, a sparse item's name under it in `--accent-deep`), month lines in the serif, column heads in `--fs-sm` ink-soft; two or more sittings get a serif group head with the short terracotta rule over their columns. Seats: a name is a small `--ground` chip with a 12px terracotta lock (`Ô khoá`); an empty seat is a quiet underline; `–` muted. A day off is one italic muted `Nghỉ: lý do` across the row. A sparse item's own list sits under the table with a tracked-caps label and the terracotta rule. A wide table scrolls inside `.roster-scroll`, never the page. A daily service is month grids (weekday columns, hairline cells, 84px tall), one column with the weekday name when its card is under 640px. Theo tuần: week cards (auto-fill, 380px minimum), a section per day with a `dt`/`dd` grid of item and seats. No roster: one card, the serif sentence and its line on the left, `Thêm buổi nhóm` (the terracotta fill) at the right end. |
| Lịch phục vụ, sửa ô | `.roster-cell`, `.roster-daybtn`, `.roster-undo`, `.roster-box`, `.roster-box-when`, `.roster-box-fields`, `.roster-box-who`, `.roster-box-actions`, `.roster-box-quiet` (`components/RosterCellBox.svelte`, `RosterDayBox.svelte`, T-411) | A cell is a quiet full-width button: no fill, a `--quiet-line` hairline ring on hover, the focus ring drawn inside (the table frame scrolls and would clip it). A date is plain text with a dotted underline, terracotta on hover. The box opens beside its cell (CSS anchor, flips above or left when there is no room) as a small paper card (`--r-lg`, `--shadow`, 420px): the column as a serif title, the service and full date muted under it, one field per seat, then `Huỷ` (outline, at the left), `Để trống` (sand) and `Lưu` (the one terracotta fill). No scrim: the page stays visible behind. The "Đây là ai?" question sits inside the box on `--warn-soft`. `Hoàn tác` is a sand pill at the right of the top bar, before the view switch. |
| Đặt lịch phục vụ | `.roster-setup`, `.roster-steps`, `.roster-stage`, `.roster-card`, `.roster-lead`, `.roster-service`, `.roster-row`, `.roster-field`, `.roster-num`, `.roster-chip`, `.roster-tag`, `.roster-add`, `.roster-items`, `.roster-item`, `.roster-foot`, `.roster-check`, `.roster-quiet` (`pages/RosterSetupPage.svelte`, T-410) | The step list on the left (sticky; numbered by place, name and a muted one-line summary; the current step a paper card with a navy number, done steps a sage number; `Huỷ` an outline pill under it), the step's card on the right (32px serif title, a lead under 72ch). A service is a field block (`--field` on a `--line` edge, `--r-md`) with labels above fields; `Số lễ` and people counts are sand pill steppers (− n +). Items are outline chips that fill navy (`--sea`) when chosen, never terracotta; chosen items are rows (serif name, stepper, `Có vào khi nào?`). Picked days are sand tags with ×. The footer has `Quay lại` (sand) and the one terracotta fill (`Tiếp: …`, or `Thêm buổi nhóm` while blank, or `Dùng lịch này`). The preview's quarter switch is the paper segmented control, so `Dùng lịch này` stays the one fill. Below 1100px the step list goes on top as one row. |
| Đặt lịch phục vụ, Danh sách | `.roster-list-item`, `.roster-lists`, `.roster-list`, `.roster-people`, `.roster-person`, `.roster-away`, `.roster-person-acts`, `.roster-leave`, `.roster-ask`, `.roster-list-add`, `.roster-add-group` (`components/RosterLists.svelte`, T-412) | Inside a service block, each item is a row headed by its serif name with the split (`Một danh sách` / `Nam và nữ` / `Nhóm tự đặt`) as the sand segmented control at the right. Its lists sit side by side (auto-fit, 22em minimum), each under a 2px `--line` rule, not a card (the service block is already one): the part name in the serif with its sand − n + stepper (a group gets a name field and `Xoá nhóm`), then people as hairline rows (name, a muted line for the note or the source, an italic `--accent-deep` `Nghỉ từ …`, and outline `Nghỉ` / `Bỏ` at the row end). The add row is a pill field, sand `Thêm` and a `Thêm cả nhóm…` select. A gender question is a `--warn-soft` block with `Nam` / `Nữ`. The leave form opens under its person on `--sand`. |
| Nhập lịch có sẵn | `.roster-import`, `.import-files`, `.import-file`, `.import-title`, `.import-year`, `.import-name`, `.import-meta`, `.import-cols`, `.import-colset`, `.import-label`, `.import-problems`, `.import-where`, `.import-text`, `.import-does`, `.import-ask`, `.import-sheet`, `.roster-blank-acts` (`pages/RosterImportPage.svelte`, T-415) | One paper card. The file list: hairline rows in auto-fit columns (22em minimum), the name in the serif at the left, its folder muted at the right. The preview: the file name as the serif title with `Chọn tệp khác` (outline) at the right; one setup field block per service (`.roster-service`): the name field, a muted line of when and how many days, the columns as sand tags after a tracked-caps label, then `Chỗ ứng dụng chưa hiểu` as one hairline list on a subgrid (day and column muted, the file's text in the serif on a small sand mark, what the app does, the leave-out tick at the end) and the merge question on `--warn-soft`; `Xem bảng sẽ nhập` (terracotta text) opens the roster's own view. Footer: `Huỷ` (outline) left, the reason `Nhập` waits (muted), `Nhập` the one terracotta fill. On the blank roster page `Nhập lịch có sẵn` is an outline pill beside `Thêm buổi nhóm`. |
| Tuần này (tile) | `.roster-tile`, `.roster-tile-range`, `.roster-tile-days`, `.roster-tile-day`, `.roster-tile-what`, `.roster-tile-line`, `.roster-tile-off`, `.roster-tile-none`, `.roster-tile-warn`, `li.is-today` (`modules/RosterWeekTile.svelte`, T-416) | The week's range muted at the right of the title. One hairline row per day: the weekday in small tracked caps over the serif date (terracotta for today), then each service's serif name (a single sitting's time muted after it) and its lines in `--fs-sm` (column muted, names ink-soft); a day off is one italic muted line. What does not fit fades out at the bottom (a mask, no scroll: the tile is one click to the page). From 760px of tile width the days stand side by side as a week, hairline between. Empty week: one serif sentence. |
| Question dialog | `.ask`, `.ask-scrim`, `.ask-par` | Note card over a soft blur (D1). A question of several sentences is set one thought per paragraph, 10px apart (T-462). |
| Save stopped part way (person page) | `.half-done` | The alert with its `Thử lại` pill 14px under it; in `Sửa` it stands just above `Lưu` (T-462). |
| Tabs | none yet | No screen has tabs; the filter track is the pattern to reuse. |

## Rules

- Full screen (CONSTITUTION 14): a page never sets its own width; it lives in the `--page-max` column. The header (church name, Đổi Hội Thánh) on every page uses the same gutters (`--gutter` on `.frame`), so it sits on that column's edges at every width; the dashboard's header spans its full-width tiles. Wide content fills that column (tables at 100%, cards with auto-fit), long text columns get a width share so no line passes about 100 letters.

- No raw colour, font, size or shadow in a component: add a variable here first.
- Tracked caps only for short labels, never for sentences or buttons.
- One terracotta fill per view; other actions are sand pills or a navy outline.
