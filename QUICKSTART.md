# QUICKSTART

<!-- Idea adapted from github/spec-kit's quickstart (MIT, copyright GitHub, Inc.). Written by the Coder with PLAN.md, kept current by every Coder Task. The Tester follows it step by step; the user can use it as "how to use this app". -->

You need Node 26 on the PC. Open PowerShell in `F:\Church Manager App\`.

## Start the app

1. The first time only: `npm install` (it also downloads the Electron window program, about 100 MB)
2. `npm start`
3. A window titled Church Manager opens. There is no web address: it is a desktop window.

Developers can use `npm run dev` instead (it reloads the window when the code changes).

## Stop the app

- Close the window, or press `Ctrl+C` in PowerShell.

## Make a fake church (for trying and testing)

Never try the app on your real church folders. Use a fake church in a temp folder outside OneDrive:

1. `npx tsx scripts/fake-church.ts "$env:TEMP\cm-fake"`
   (add `--people 100` for a smaller church; the default is 1,000 people)
2. This makes `$env:TEMP\cm-fake\Hội Thánh <tên>\` with a notes folder and `Ảnh & Video\` inside (with fake photos in albums), and lists it in `$env:TEMP\cm-fake\_app\churches.json`, so `$env:TEMP\cm-fake` works as the Hub folder.
3. A folder path with `OneDrive` in it is refused with a message.

## Try each feature

The steps below are from plan 1 (the foundation), plan 3 (People, a page for each person, private notes, Lists), plan 4 (Families, Chi phái, the families on a person's page, `Chọn ảnh…`) and plan 5 (Ban ngành; Ban Chấp sự with its tile, `Nhiệm kỳ mới`, `Các đời Chấp sự`, term editing, and the mark on current deacons); all of these are built.

Plan 6 (Thăm viếng, `Cài đặt`, the "Thăm tuần này" tile, and three small fixes) is built too.

Plan 7 (Tài chính) is built: US1 (the money page and its graph, T-205), US2 (the money tile, T-206) and US3 (the year-end report, T-207). Their steps say what `tests/e2e/money.spec.ts`, `tests/e2e/money-tile.spec.ts` and `tests/e2e/money-report.spec.ts` check on screen. Commit `5ebfdbd` then added Đầu kỳ / Cuối kỳ and other funds; the current Goal checks that work (steps in "Đầu kỳ, Cuối kỳ and funds" below), and the plan 7 steps below are updated to what the screens show now.

Plan 10a (`Lịch phục vụ`: make a roster from a blank page, type into cells, lists, changes from a date, import markdown tables, the `Tuần này` tile; `docs/plans/plan-10a.md`) is being built. Each of its build Tasks adds its own section "Plan 10a, US<n>" here, saying only what it saw on screen or what its tests check. It needs no new package. T-409 built the roster page, read only ("Plan 10a, US2" below); T-410 built the setup steps behind `Thêm buổi nhóm` ("Plan 10a, US1" below); T-411 made the cells editable ("Plan 10a, US3" below); T-412 added step `Danh sách` ("Plan 10a, US4" below). T-413 added changes from a day and the deletes ("Plan 10a, US5 and check 14" below). T-415 added `Nhập lịch có sẵn` ("Plan 10a, US6" below).

### Plan 10a, US1: making a roster from a blank page (T-410)

`tests/e2e/roster-setup.spec.ts`, `tests/renderer/roster-setup.test.ts` and the screens "Đặt lịch …" in `tests/e2e/fullscreen.spec.ts` check these steps. The later steps of plan 10b are not shown.

1. On the blank `Lịch phục vụ` page press `Thêm buổi nhóm`. The page `Đặt lịch phục vụ` opens on step 1 `Các buổi nhóm`, blank, with no church template. The left list shows four steps: `Các buổi nhóm`, `Tiết mục`, `Danh sách`, `Xem trước`, and `Huỷ`. The rail still marks `Lịch phục vụ`.
2. `Thêm buổi nhóm` adds a service and puts the cursor in `Tên buổi`. `Ngày nhóm` is a weekday, `Hàng ngày` (then press the weekdays it does not meet to take them out) or `Ngày riêng lẻ` (pick a date, `Thêm ngày`). For a weekday, `Bao lâu một lần` is every week, every 2 to 4 weeks, or `Một lần mỗi tháng` with `Tuần nào` (week 1 to 5 or the last). `Số lễ` goes from 1 to 12 with − and +; with two or more sittings each has a name and a time, with one only `Giờ`. `Xoá buổi` takes a service out of the draft.
3. `Tiếp: Tiết mục`: per service, press the suggested items (`Hướng dẫn chương trình`, `Dâng hiến`, `Tiệc thánh`, …) or type another name and press `Thêm` or Enter. Each chosen item has a count of people (− and +; `Dâng hiến` starts at 2, `Tiệc thánh` at 5, others 1) and `Có vào khi nào?` (`Mọi lần nhóm`, `Đầu tháng`, `Tuần thứ 2`, `3`, `4`, `Cuối tháng`, `Đầu quý`, `Trừ đầu tháng`, `Tự chọn ngày`). `Tiệc thánh` starts on `Đầu tháng`. A service with two or more sittings asks `Giống nhau cho mọi lễ` or `Riêng từng lễ`; with `Riêng từng lễ` each sitting has its own row of items.
4. `Tự nhập hết` on a service: the app says it only draws the table and the dates; no count is asked.
5. `Tiếp: Danh sách` (step `Danh sách`, "Plan 10a, US4" below; when every service is `Tự nhập hết` the button is `Tiếp: Xem trước` and the step is skipped), then `Tiếp: Xem trước` shows the real roster of this year, a quarter at a time (`Quý 1` to `Quý 4`). Nothing is written yet: `Huỷ` (it asks first when a service was added: `Bạn chưa bấm Dùng lịch này. Nếu rời trang này, các buổi nhóm vừa đặt sẽ mất.`; T-417) leaves no file. A name field at its limit (120 letters, 60 for a sitting or group) says `Tối đa 120 chữ; phần dài hơn không được giữ.` under it.
6. `Dùng lịch này` writes `Roster/Lịch phục vụ/Cách đặt lịch.md` and `<this year>.md` with empty cells, one log line `Tạo lịch phục vụ`, and opens `Lịch phục vụ`. After closing and opening the app the roster is still there.
7. Files already on disk (T-431; the last four tests of `tests/e2e/roster-setup.spec.ts`): a `<this year>.md` whose columns stay keeps its days off with their reasons, its `-` cells and its names, and nothing is asked. When a column goes, `Dùng lịch này` first asks `Ghi lịch mới?` with `Sẽ mất 1 ô đã có tên trong tệp 2027.md. Tiếp tục?` (days off that go are counted as `ngày nghỉ đã ghi`); `Không ghi` leaves the file byte for byte, `Vẫn ghi` writes. A `Cách đặt lịch.md` with no service keeps its lists, its own keys, its older versions and its text. A year file not made by the app shows `… không do ứng dụng tạo …` and `Dùng lịch này` stays off; a broken `Cách đặt lịch.md` shows `… bị lỗi …` on the roster page with no `Thêm buổi nhóm`.
8. Every step works by keyboard alone (Tab, Enter, Space) with a visible focus (a 2 px ring or shadow at each stop), and fits from 1280 to 3840 wide. The same keyboard test then goes on to the roster page: a cell (Enter, type, Enter; the focus comes back to the cell), a date (Enter, Escape), `Theo tuần`, `Xoá lịch năm` (Enter, Escape; T-417).

### Plan 10a, US4: lists, Nam và nữ, groups, Nghỉ (T-412, T-441)

`tests/e2e/roster-lists.spec.ts`, `tests/renderer/roster-lists.test.ts`, the last test of `tests/renderer/roster-edit.test.ts` and the screen "Đặt lịch danh sách" in `tests/e2e/fullscreen.spec.ts` check these steps, with made-up people and a made-up Ban Chấp sự term.

1. Step `Danh sách` shows, per service (not `Tự nhập hết`), each item with `Một danh sách`, `Nam và nữ` and `Nhóm tự đặt`. Under each list: a name field (it suggests `Người`) with `Thêm`, and `Thêm cả nhóm…` with the current Ban Chấp sự (`Ban Chấp sự (<nhiệm kỳ>)`) and each Ban ngành. A whole group says `Đã thêm 5 người từ …`. A typed name that is a person note is linked to that note (two people whose note name, nickname or full name it is, for example files `Tô Văn Trùng` and `Tô Văn Trùng 2`: `Có 2 người tên “…” trong Người. Đây là ai?` with each and the birth year, never picked; a gender answer then goes on the one chosen); any other text is a free name. Each person shows where they came from (`từ Nhiệm kỳ …`).
2. `Nam và nữ`: the people go to `Nam` or `Nữ` by the `Giới tính` of their note, each side with its own count (it starts at the item's count). Someone with no gender is in no list and the app asks `<tên> chưa ghi giới tính trong hồ sơ. Nam hay nữ?`; the answer is saved on the person note at once, log `Sửa giới tính [[<tên>]]: nữ`. While someone waits, the step says `Còn 2 người chưa biết nam hay nữ. Hãy trả lời ở trên trước khi lưu.` (`… trước khi sang bước khác.` in a new roster) and `Lưu thay đổi`, `Quay lại`, `Tiếp: Xem trước` and the other steps stay off, so nobody leaves the file; the step counts them in `3 người trong danh sách`. The same free name twice is asked about twice. The preview and the roster have the columns `Dâng hiến · Nam` and `Dâng hiến · Nữ`, each cell with 2 places, and the `Nữ` cell suggests the `Nữ` list first.
3. `Nhóm tự đặt`: groups `Nhóm 1`, `Nhóm 2` with a name field and a count each, `Thêm nhóm`, `Xoá nhóm` (its people move to another group). Each group is a column `<item> · <group>`. Two groups of one item with the same name (case aside) are marked `Tên này trùng với một nhóm ở trên. Hãy đổi tên.` and `Lưu` stays off with `Hai nhóm cùng tên "…". Hãy đổi tên một nhóm.` (T-417).
4. `Nghỉ` on a person opens `Nghỉ từ ngày` (today by default, the focus in it) and `Cho nghỉ`; Escape or `Huỷ` closes it and the focus goes back to `Nghỉ` (T-417). After answering `Nam hay nữ?` the focus goes to the next question of that item, else its name field. After `Cho nghỉ` the person shows `Nghỉ từ 01/07/2027` and `Cho phục vụ lại` (a later day; an earlier one says `Ngày phục vụ lại phải sau ngày bắt đầu nghỉ.`). In the file these are dated entries `nghi: [{ tu, den }]`, never deleted. From that day the cell box of that item no longer suggests the person (not from `Người` either); a day before still does; names already in the lịch stay.
5. On a roster already made, `Đặt lịch` (top bar of `Lịch phục vụ`) opens this step, with steps 1 and 2 beside it ("Plan 10a, US5" below). `Lưu thay đổi` writes `Cách đặt lịch.md` (log `Sửa cách đặt lịch`); a change of lists only asks no day and leaves the year files byte for byte; a copy of `Cách đặt lịch.md` goes to the Recycle Bin first (log `Lưu bản cũ vào Thùng rác: Cách đặt lịch.md`; T-446). A split is asked from a day like any change (US5). Leaving with changes not saved (`Về lịch phục vụ`, `Huỷ`, the left rail), or with someone still waiting for `Nam hay nữ?`, first asks `Bỏ chữ chưa lưu?` (`Ở lại` keeps everything; T-443).

6. (T-462) On a person who is in the lịch (here `Hồ Văn Mẫu`, in a list and in cells of 2026 and 2027), `Sửa`, change `Họ tên` (or `Tên gọi`, the name the lịch uses when there is one), `Lưu`. Before anything is written the app asks `Đổi tên trong lịch phục vụ?`: `"Hồ Văn Mẫu" sẽ thành "Hồ Văn Mẫu Mới" trong danh sách người phục vụ và 4 ô lịch (năm 2026: 1 ô, năm 2027: 3 ô), cả ngày đã qua và sắp tới.` `Chưa lưu` (or Escape) writes nothing and the typed name stays in the form. `Lưu và đổi tên` changes the person, the list and those cells (a longer text such as `Hồ Văn Mẫu nhỏ` stays; locks stay), after a copy of each changed lịch file goes to the Recycle Bin (one log line `Sửa người Hồ Văn Mẫu, đổi tên trong lịch phục vụ`); the roster page, the suggestions, step `Danh sách` and the `Tuần này` tile show the new name without a restart. A person the lịch does not use is saved with no question. A person whose old name was only a dash (`-`, `—`, `–`) is also saved without touching the empty marks of any year (T-465, `tests/renderer/roster-rename.test.ts`).
7. (T-462) When someone else has the old name too, their cells cannot be told apart: the question says `4 ô lịch (năm 2026: 1 ô, năm 2027: 3 ô) ghi "Hồ Văn Mẫu" được giữ nguyên, vì Lý Văn Trùng cũng mang tên này. Nếu cần, hãy tự sửa các ô đó.`; only the person's own list entry and links change. A new name someone else already has is said in the same question, and so is a lịch file the app cannot read (unit tests). If a file is held by another program part way, the page says `Đã lưu một phần. Một chương trình khác đang mở 2027, nên còn 3 ghi chú chưa được lưu. … hồ sơ vẫn mang tên cũ.`; close that program and press `Thử lại`, also after leaving the page and coming back. After closing the app, rename the person again to finish. (`tests/e2e/roster-rename.spec.ts`, `tests/renderer/roster-rename.test.ts`.)

### Plan 10a, US5 and check 14: changes from a day, Xoá buổi, Xoá lịch năm (T-413)

`tests/e2e/roster-change.spec.ts`, `tests/renderer/roster-change.test.ts` and `tests/main/roster-trash.test.ts` check these steps, with made-up names. In the tests a folder stands in for the Windows Recycle Bin.

1. On a roster already made, `Đặt lịch` shows the steps `Các buổi nhóm`, `Tiết mục`, `Danh sách` (no `Xem trước`). In `Tiết mục` each item's name is a field, so it can be renamed; two items of one service with one name are refused before saving: `<buổi>: Hai tiết mục cùng tên "<tên>". Hãy đổi tên một tiết mục.` (T-446, `tests/renderer/roster-setup.test.ts`); the later field gets a red edge and, right under it, `Tên này trùng với một tiết mục ở trên. Hãy đổi tên.` (T-448); services, sittings, items, counts and days change as in a new roster.
2. `Lưu thay đổi` asks `Đổi từ ngày nào?` (`Những ngày trước ngày này giữ nguyên các cột và tên như cũ.`), with `Đổi từ ngày` set to the next meeting day (not before the last change). `Đổi từ ngày này` writes the setup with a new version from that day; days before keep their columns and names. Test: from 01/04 `Organ` renamed `Keyboard` and `Chụp hình` 2 to 1: `Quý 1` still shows `Organ` with its names, `Quý 2` shows a table `Từ 01/04` with `Keyboard`. Log `Sửa cách đặt lịch từ 01/04/2027`.
3. Before the write a copy of each changed file goes to the Recycle Bin, named `<tệp> (trước khi đổi <ngày giờ>).md` (log `Lưu bản cũ vào Thùng rác: Cách đặt lịch.md, 2027.md`); the files themselves are then written.
4. When names would go, it asks `Lưu thay đổi?` `Sẽ mất 1 ô đã có tên (Chúa nhật · Hướng dẫn chương trình từ 11/04) trong tệp 2027.md. Tiếp tục?`. `Không ghi` leaves both files byte for byte; `Vẫn ghi` writes. This question and `Xoá buổi`'s end with `Bản cũ của mỗi tệp được chép vào Thùng rác của Windows trước khi ghi; nếu cần lấy lại, hãy mở Thùng rác và khôi phục tệp đó.`; Escape closes it and puts the focus back on `Lưu thay đổi` (T-449).
4b. (T-449) A write that stops half way (here `2028.md` read-only, standing for a program holding it): the setup and `2027.md` are written, `2028.md` is not, and the page says `Đã lưu một phần. Một chương trình khác đang mở 2028, nên còn 1 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Lưu thay đổi để làm nốt.`; the button still reads `Lưu thay đổi`, and `Về lịch phục vụ` asks `Rời trang khi chưa ghi xong?` `Một phần chưa được ghi: 2028.md. Nếu rời trang, lịch năm đó giữ kiểu cũ và tên trong cột cũ sẽ chưa hiện trên trang. Mở lại Đặt lịch rồi Lưu để làm nốt.` (T-452). Once the file is free, `Lưu thay đổi` asks no day, asks again only for what `2028.md` loses (`Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md.`), and `Vẫn ghi` writes `2028.md` alone: the button reads `Đã lưu`, the setup and `2027.md` stay byte for byte, no second Recycle Bin copy and no second log line (`tests/e2e/roster-change.spec.ts`, the T-449 test).
4c. (T-452) After that stop, `Vẫn rời đi`: `Lịch phục vụ` 2028 says above the sheet `Năm 2028 còn kiểu cũ: 1 ô đã có tên trong tệp 2028.md chưa hiện trên trang. Mở Đặt lịch rồi bấm Lưu thay đổi để làm nốt.` (no alert). `Đặt lịch` shows `Năm 2028 còn kiểu cũ: …` and the button `Lưu thay đổi`; it asks `Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md. Tiếp tục?`, and `Vẫn ghi` writes `2028.md` only (log `Ghi nốt lịch năm theo cách đặt lịch`), the setup byte for byte; the sentence goes. A `Xoá buổi` made while 2028 is still left counts and writes it too (`Sẽ mất 1 ô đã có tên (Chúa nhật · Organ từ 02/01) trong tệp 2028.md`), and only then says `Đã lưu`. If `2028.md` changes from outside while `Lưu thay đổi?` is open, `Vẫn ghi` writes nothing and the question shows the new count (`Sẽ mất 3 ô đã có tên…`); the next `Vẫn ghi` writes (`tests/e2e/roster-change.spec.ts`, the three T-452 tests).
5. `Xoá buổi` (step 1) on a service already in the file asks `Xoá buổi <tên>?` with `Từ ngày` (the next meeting day) and `Xoá cả những ngày đã qua`, and says what goes: `Buổi Chúa nhật sẽ không còn trong lịch từ 21/03/2027; những ngày trước giữ nguyên. Sẽ mất 2 ô đã có tên (…) trong tệp 2027.md. Tiếp tục?`. `Không xoá` changes nothing. `Xoá buổi` sends copies to the Recycle Bin, then writes; log `Xoá buổi <tên>`.
6. Under the roster, `Xoá lịch năm 2027` asks `Tệp 2027.md sẽ vào Thùng rác của Windows: 4 ô đã có tên của năm 2027 sẽ không còn trong lịch. Cách đặt lịch và các năm khác giữ nguyên.`. `Không xoá` keeps the file; `Xoá lịch năm 2027` moves it to the Recycle Bin (log `Xoá lịch phục vụ năm 2027`) and the button goes. A year file with a damaged table is counted from what was read and the question adds `Tệp này đọc không hết, có thể còn chữ trong đó.` (never `chưa có ô nào có tên`); so does a file whose table holds a row the app does not read, such as a row typed by hand without a date (`| dặn | Người Lạ Giả |`) (T-448, `tests/core/roster-file.test.ts`); cells with only `-` are counted as `ô có dấu -` (T-446, `tests/renderer/roster-change.test.ts`).
6b. (T-454) If the year file changes from outside while `Xoá lịch năm` or `Xoá buổi` is open, or just before its button is pressed, nothing goes to the Recycle Bin and nothing is written: the question is drawn again, starting `Tệp vừa được sửa bên ngoài ứng dụng, nên câu hỏi đã đổi. Xin đọc lại trước khi trả lời.`, with the new count (`2 ô đã có tên của năm 2028`), and the focus is back on `Không xoá`. Pressing the button on that new question deletes. Changing `Từ ngày` yourself changes the count without that sentence (`tests/e2e/roster-change.spec.ts`, the two T-454 tests; `tests/main/roster-trash.test.ts`).
6. A person renamed in `Người` (`Sửa`, `Họ tên`, `Lưu`) stays linked: the list's `[[…]]` follows the new name and the list shows `Hồ sơ: <tên mới>`.

### Plan 10a, US3: typing into cells, Để trống, days off, undo, edits outside the app (T-411)

`tests/e2e/roster-edit.spec.ts`, `tests/renderer/roster-edit.test.ts` and the screen "Lịch phục vụ ô đang sửa" in `tests/e2e/fullscreen.spec.ts` check these steps. The specs write a roster with `tests/roster-fake.ts` and made-up people.

1. On `Lịch phục vụ` (`Theo buổi`) every cell of a table is a button. Click it, or press Enter on it, or start typing on it: a box opens beside the cell with the column's name, the service and the date, one field per seat (`Người 1`, `Người 2`, …), and `Huỷ`, `Để trống`, `Lưu`. Typing a letter puts that letter in the first field.
2. The field suggests the people of the column's list (not those on leave that day) and everyone in `Người`; nothing is forced, any text is kept as typed. Enter or `Lưu` saves: the cell shows the text exactly (`<b>x</b>` shows as those letters), with the lock `Ô khoá`; the year file gets the name in bold and the log gets `Sửa lịch phục vụ 03/01/2027: Chúa nhật · Hướng dẫn chương trình`. After closing and opening the app the text is still there.
3. When two people in `Người` share the typed name, the box asks `Có 2 người tên “…” trong Người. Đây là ai?` with each of them (and their birth year) and `Người khác, chỉ ghi chữ này`; `Lưu` stays off until one is chosen. The app never picks.
4. `Để trống` (or typing `-`) shows `–` and writes `-` in the file.
5. The date of a row is a button too: `Nghỉ ngày này` with `Lý do nghỉ` shows `Nghỉ: <lý do>` across the row and writes `dd/mm (nghỉ: <lý do>)`; the names stay in the file. On a day off the same button offers `Nhóm lại`, and the names come back. Log lines `Nghỉ 03/01/2027: Chúa nhật`, `Nhóm lại 03/01/2027: Chúa nhật`.
6. `Hoàn tác` (top bar) and Ctrl+Z take back the last change of the year on the screen, one at a time (up to 100 while the page is open); each undo is saved and logged like the change. `Lưu` with nothing changed adds no undo step (T-437).
7. A name changed in Obsidian or a text editor shows on the page within 2 seconds, bold or not, app open or closed, and shows the lock. When the same cell was changed outside while its box was open, `Lưu` asks `Ô này vừa được sửa bên ngoài ứng dụng thành "<chữ mới>". Giữ chữ bạn vừa gõ hay giữ chữ mới?`; `Giữ chữ mới` (the button in focus, and Escape) writes nothing, `Giữ chữ vừa gõ` writes the typed text. Other cells changed outside are kept.
8. A year file with a broken front part, or one the app did not make, is named at the top, its cells are not buttons, there is no `Hoàn tác`, and nothing is written to it. A `Cách đặt lịch.md` whose ids were damaged by hand (the same id twice, no id) shows only its note, no roster.
9. A link typed in a cell in Obsidian (`[[Quách Thị Diệu\|Diệu]]`) stays that link when the app writes the row: editing another cell of the row writes only that cell, the other cells keep what was typed (T-437, last test of `tests/e2e/roster-edit.spec.ts`).
10. If `Cách đặt lịch.md` breaks while a cell box is open, the box stays with the typed name and says `Chưa lưu được: tệp Cách đặt lịch.md đang lỗi hoặc không còn. …`, with `Lưu` off; once the file is good again `Lưu` saves the name (T-437).

### Plan 10a, US6: importing a markdown roster (T-415)

`tests/e2e/roster-import.spec.ts`, `tests/renderer/roster-import.test.ts`, `tests/core/roster-import.test.ts` and the screens "Nhập lịch …" in `tests/e2e/fullscreen.spec.ts` check these steps, with the four made-up files of `tests/fixtures/roster/` copied into `Roster/` of the fake church.

1. `Nhập lịch có sẵn` (on the blank `Lịch phục vụ` page, or in the top bar of a roster) opens `Nhập lịch phục vụ`; the rail still marks `Lịch phục vụ`. `Chọn tệp lịch` lists every markdown file in `Roster/` and the folders below it (with its folder), never the app's own `Roster/Lịch phục vụ/`.
2. Picking a file shows a preview: one block per service (two days in one row give two: `Thứ Năm` and `Chúa nhật`), each with its name in a field (it can be changed), when it meets, how many days and from which day to which (`Mỗi Chúa nhật · 6 ngày, từ 06/12/2026 đến 10/01/2027`), its columns (a band calendar whose columns change by quarter shows `từ 03/01/2027: Organ, Guitar` and `từ 04/04/2027: Keyboard, Guitar`), and `Chỗ ứng dụng chưa hiểu`, one row each: the day and column, the file's own text, and what the app will do (`Giữ nguyên cả hai tên và mũi tên.`, `Giữ nguyên chữ gạch ngang.`, `Cả hàng ghi OFF: ngày này thành ngày nghỉ.`, `Hàng không có ngày: không nhập hàng này.`, and for a name typed in a cell past the table's last column `Ô nằm ngoài các cột của bảng: không nhập chữ này.` (T-457, unit tests), …), with a tick where it may be left out (`Chỉ giữ tên mới: Hồ Gia`, `Bỏ tên bị gạch`). `Xem bảng sẽ nhập` opens the table as the roster page will show it, every name with the lock.
3. The old tool's export: its separate `Hát Dẫn` table asks `Bảng này có ngày trùng với "Chúa nhật". Gộp vào đâu?` (`Để riêng thành một buổi`, `Gộp vào Chúa nhật · Lễ 1`, `Gộp vào Chúa nhật · thêm một lễ mới`); `Nhập` stays off and says `Còn 1 câu hỏi chưa trả lời ở trên.` until one is picked. A file with no year in its headings or name asks `Lịch này của năm nào?` first.
4. A file with no date column says `Không thấy bảng có cột ngày trong tệp này. Hãy chọn tệp khác.` and `Nhập` stays off.
5. `Nhập` writes `Cách đặt lịch.md` and each year's file (`2026.md`, `2027.md`: 03/01 after 27/12 is in 2027) in one log line `Nhập lịch: [[<tệp>]]`, keeping every service and name already there, and opens `Lịch phục vụ` on the first imported quarter. Every imported name is a locked cell, bold or not in the file. The source file keeps every byte.
6. A second file right after the first imports too, also when the church's folder is spelled `Roster/lịch phục vụ/` (another letter case; Windows names ignore case, so it is the app's folder; T-417, unit tests in `tests/main/vault.test.ts`). A file there that the app did not make is named on the roster page (`Tệp 2030.md trong thư mục Lịch phục vụ không do ứng dụng tạo …`).
7. The same file again says `Tệp này đã được nhập ngày 10/02/2027. Nhập lại sẽ thêm một lần nữa.`; `Nhập` asks it again, and `Không nhập` writes nothing.

### Plan 10a, US2: viewing the roster (T-409, read only)

`tests/e2e/roster-view.spec.ts`, `tests/renderer/roster-view.test.ts` and the screens "Lịch phục vụ …" in `tests/e2e/fullscreen.spec.ts` check these steps. The fake church has no roster; the specs write one with `tests/roster-fake.ts` (made-up names). Typing into cells: "Plan 10a, US3" above.

1. Open `Lịch phục vụ` in the left bar (right after `Thăm viếng`). With no roster the page says `Chưa có lịch phục vụ` and has two buttons, `Nhập lịch có sẵn` ("Plan 10a, US6" below) and `Thêm buổi nhóm` (it opens the setup steps, "Plan 10a, US1" below). There is no table.
2. With a roster, the top bar has the year between two arrows (`Năm trước`, `Năm sau`), the track `Quý 1` to `Quý 4` (this quarter pressed) and the switch `Theo buổi` / `Theo tuần`.
3. `Theo buổi`: every service is a card on this one page, its name and when it meets (`Mỗi Chúa nhật · 08:00`, `Thứ Tư tuần thứ 2 mỗi tháng`, `Hàng ngày, trừ Chúa nhật`, `Ngày 24/12`). Its table has `Ngày`, then one column per item; a service with two or more sittings groups the columns under each sitting's name and time. A roster with two items has exactly two columns and no word about sittings.
4. Rows are the meeting days of the quarter, under `Tháng N` lines. An item that is not every week (Tiệc thánh `đầu tháng`) has its own list under the service's table, and its name stands under the date of that day in the main table. An item with 5 people shows 5 seats; empty seats are quiet lines, a seat left empty on purpose shows `–`, a name shows with a small lock (`Ô khoá`).
5. A day with no meeting shows `Nghỉ: <lý do>` across the row; the names of that day stay in the file.
6. A daily service shows as month grids (one column per weekday it meets), not as a long table.
7. `Theo tuần`: one card per week (Monday to Sunday), the services by day, a daily service as one block at the end of the card. The choice is kept for this church (Hub settings key `roster`).
8. A broken roster file or a file in `Roster/Lịch phục vụ/` that the app did not make is named in a note at the top; the app writes nothing to it.
9. From 1280 to 3840 wide nothing scrolls sideways; a wide table scrolls inside its own card.

### Plan 10a, US7: the `Tuần này` tile on Trang chủ (T-416)

`tests/e2e/roster-week-tile.spec.ts` and `tests/core/roster-week.test.ts` check these steps, with a made-up roster written by `tests/roster-fake.ts`.

1. On Trang chủ the `Tuần này` tile shows the week's days (`04/01 – 10/01` at the top right). Each day that has people: the weekday (`T3`, `CN`) over the date, then each service's name and its lines, the column then the names (`Cầu nguyện Đỗ Mai`, `Dâng hiến Lý Hồng, Mai Trúc`). A daily service shows on each of its days. Today's date is terracotta.
2. A service day off shows `Nghỉ: <lý do>`. A seat left empty on purpose (`-`) and an empty seat show no one; a day with no names is left out.
3. On Sunday 03/01/2027 the week is 28/12 – 03/01: days of 2026 and 2027 both show, and the first Sunday's `Tiệc thánh` names are with that Sunday.
4. A week with no names (or no roster) says `Tuần này chưa có lịch phân công`.
5. A click anywhere on the tile, or its `Xem tất cả`, opens `Lịch phục vụ`. `Tuần này` is no longer in the left bar.
6. At 1×1 and 1×2 the days are a list (what does not fit fades out at the bottom); on a tile wider than about 760 px (2×1, 3×2) the days stand side by side as a week.

Plan 9 (`Lịch sử Hội Thánh`, and `Ảnh & Video`: the album, delete, iPhone .heic photos and `Xếp vào album`; `docs/plans/plan-9.md`) is built: its build Tasks added their sections here. It needs three new packages, which the pastor approved on 2026-12-13 (`PLAN.md`, Packages); run `npm install` once more before `npm start`.

Góp ý đợt 1 (the Chi phái filter on Tín hữu, `Thêm gia đình` and `Bỏ khỏi Chi phái` on a Chi phái page, and the list of people to suggest on a ministry page; `docs/plans/gop-y-1.md`) is built; each of its build Tasks added its own steps here, saying only what its tests check on screen. T-331 built the Chi phái filter ("Góp ý đợt 1, US1" below). T-332 built `Bỏ khỏi Chi phái` ("Góp ý đợt 1, US2: Bỏ khỏi Chi phái" below). T-333 built `Thêm gia đình` ("Góp ý đợt 1, US2: Thêm gia đình" below). T-334 built the suggestions on a ministry page ("Góp ý đợt 1, US3: gợi ý trên trang ban" below).

### Góp ý đợt 1, US1: the Chi phái filter on Người (T-331)

`tests/e2e/people.spec.ts` (the three tests named "Chi phái"), `tests/core/chiphai.test.ts` (`peopleChiPhai`) and the screen "Người, lọc Chi phái" in `tests/e2e/fullscreen.spec.ts` check these steps.

1. Open `Người`. Under the status track (`Trong`, `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`) there is a second track with the same look: `Mọi Chi phái` (pressed), one button per Chi phái (`Chi phái 1` to `Chi phái 8` on the fake church), then `Chưa có Chi phái`.
2. Press `Tất cả`, then `Chi phái 1`. The count line above the table shows the same number of people as the count line (`… gia đình · N người`) on the `Chi phái 1` page.
3. A person who is a current member of a family in `Chi phái 1` and of a family in `Chi phái 2` shows under both buttons. `Chưa có Chi phái` shows the people in no current family and the people whose only families have no Chi phái.
4. The status track, the Chi phái track and the search box work together. When nobody matches and a Chi phái is chosen, the page says `Không có ai khớp các lựa chọn lọc. Hãy …` and names only the filters that are on (for example `Hãy bấm Tất cả, bấm Mọi Chi phái hoặc xoá chữ trong ô tìm.`).
5. Open a person from the list and press `Quay lại`: the same Chi phái is still pressed. Going to another page with the rail and back keeps it too.
6. Rename the chosen Chi phái on its page (`Đổi tên`), then open `Người`: the new name is a button, `Mọi Chi phái` is pressed and the table shows the people of the status filter.
7. `Đổi Hội Thánh`, then open the church again: `Mọi Chi phái` is pressed.
8. A church with no Chi phái at all (no Chi phái note and no family link to one) shows no Chi phái track.
9. Tab moves along the track button by button with a visible focus ring; Enter or Space presses. With many Chi phái the track wraps onto more lines; from 1280 to 3840 wide nothing scrolls sideways.

### Góp ý đợt 1, US2: Bỏ khỏi Chi phái (T-332)

The test "Bỏ khỏi Chi phái" in `tests/e2e/chiphai.spec.ts` and the `leaveChiPhai` cases in `tests/core/families.test.ts` check these steps (on a small Chi phái the test adds to the fake church).

1. Open a Chi phái that has a note. In `Theo gia đình`, each family card has a `Bỏ khỏi Chi phái` button at its foot.
2. Press it: a small form opens in that card with `Đến ngày` (focused), `Lưu` and `Huỷ`. `Escape` or `Huỷ` closes it, nothing is written, and the focus is back on that card's `Bỏ khỏi Chi phái`.
3. A date that is not a date shows `Ngày chưa đúng. …`; a date before the family came into this Chi phái shows `Ngày này sớm hơn ngày bắt đầu (từ <ngày>). …`. Nothing is written.
4. Leave `Đến ngày` empty (this month) and press `Lưu` (or Enter): the card leaves the list, the count line goes down by one family, and the focus moves to the next family's `Bỏ khỏi Chi phái`. In the family file only `den` (this month) is added to its Chi phái entry; every other line stays. The log has one line `[[<gia đình>]] rời [[<chi phái>]]`.
4b. (T-345) The family's file edited in Obsidian and `Lưu` pressed at once, before the screen read the edit: the form says `… Hãy xem lại rồi thử lại.` and nothing is written. The next `Lưu` saves: `den` is added, the Obsidian edit is kept, and the log has the `rời` line (`tests/e2e/chiphai.spec.ts`, test "T-345").
5. The family's page says `Chưa có Chi phái`. Its `Sửa` saves the address without asking for a Chi phái (the Chi phái box shows `Chưa có Chi phái`). `Đổi Chi phái` puts it back in a Chi phái by adding a new entry; the old stay keeps both its dates.
6. (T-333) `Đổi Chi phái` with a date before the end just written is refused with `Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của <gia đình> (<ngày>). Hãy gõ một ngày từ <ngày> trở về sau.`; nothing is written. (T-342) `Sửa` adding a Chi phái this month to a family whose last stay ends later is refused with `Lịch sử Chi phái của <gia đình> có ngày <ngày>, sau tháng này, nên ở đây không chọn được Chi phái. Hãy để ô Chi phái là "Chưa có Chi phái", rồi bấm Đổi Chi phái trên trang gia đình và gõ một ngày từ <ngày> trở về sau.`; nothing is written (`tests/e2e/chiphai.spec.ts`). An outside edit while this form is open is refused with `Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.`

### Góp ý đợt 1, US2: Thêm gia đình (T-333)

The three tests named "Thêm gia đình" in `tests/e2e/chiphai.spec.ts`, the screen "Chọn gia đình" in `tests/e2e/fullscreen.spec.ts`, the first-pass case in `tests/main/bridge.test.ts` and the `plainManyError` and `EARLY_MOVE` cases in `tests/shared/errors.test.ts` check these steps (on a small Chi phái the tests add to the fake church).

1. Open a Chi phái that has a note. Beside `Đổi Trưởng Chi phái` there is `Thêm gia đình`. Press it (Enter works): a card `Thêm gia đình vào <chi phái>` opens with the focus in `Tìm gia đình`.
2. The list shows every family with a current member that is not in this Chi phái yet, each with a tick box, its name and its Chi phái now (`Chi phái 3`) or `Chưa có Chi phái`. Families already here and families with no current member are not in it. With hundreds of families the list scrolls inside its own box.
3. Type `khong van hung` (no accents): only the matching families stay. A word that matches nothing shows `Không có gia đình nào khớp “<chữ>”.` A ticked family stays ticked while the search hides it.
4. Tab reaches each box; Space ticks it. The line above the buttons says `Hãy chọn ít nhất một gia đình.` (and `Lưu` is off) until one is ticked, then `Sẽ thêm <n> gia đình vào <chi phái>.`, with `, trong đó <k> gia đình chuyển từ Chi phái khác` when some are in another Chi phái.
5. `Từ ngày` empty means this month. A date before the latest date in a ticked family's Chi phái history is refused before anything is written: `Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của <gia đình> (<ngày>). Hãy gõ một ngày từ <ngày> trở về sau, hoặc bỏ chọn gia đình đó.`
6. `Lưu`: the card closes, the focus is back on `Thêm gia đình`, the families show in `Theo gia đình` and the count line grows. A family that came from another Chi phái is gone from that Chi phái's page; in its file the old stay keeps its dates and gets `den` (this month), and a new entry is added. The log has ONE line `Thêm <n> gia đình vào [[<chi phái>]]: [[<gia đình>]], …` for the whole `Lưu`.
7. `Escape` or `Huỷ` closes the card without a question and writes nothing; the focus goes back to `Thêm gia đình`.
8. A family left with `Bỏ khỏi Chi phái` shows here as `Chưa có Chi phái` and can be added back, from the end date on.
9. A ticked family's file edited in Obsidian while the card is open: `Lưu` writes nothing and says `Chưa có gì thay đổi. Ghi chú <gia đình> vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Lưu.`; the next `Lưu` saves and keeps the Obsidian edit.
10. A ticked family's file held by another program (the 2nd of 3): the first is saved and the page says `Đã lưu một phần. Một chương trình khác đang mở <gia đình>, nên còn 2 ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm Lưu để làm nốt.`; the saved family's row now says `Đã ở Chi phái này` and stays ticked. Close the program and press `Lưu`: the rest are saved, no family gets a second entry, and the log keeps one line for the whole change.
11. When a family note is broken, a line above the list says `<n> gia đình không đọc được (ghi chú có lỗi) nên không có trong danh sách. Hãy sửa trong Obsidian.` When every family is already here: `Không còn gia đình nào để thêm. Mọi gia đình đang có thành viên đều đã ở Chi phái này.` with only `Huỷ`. (Not checked by a test: steps 11's two sentences.)
12. The same part-way sentence (`…, nên còn <n> ghi chú chưa được lưu. …`) now also shows on Danh sách (renaming an item) and Thăm viếng (`Ghi lần thăm`) when a file is held part-way.
13. (T-340) Enter in `Tìm gia đình` does nothing: the card stays open, the ticks stay, nothing is written. Enter in `Từ ngày` still saves.
14. (T-340) A ticked family whose file is deleted, renamed or broken outside while the card is open leaves the count, and a line under it says `<n> gia đình đã chọn không còn đọc được (bị xoá, đổi tên hoặc ghi chú có lỗi) nên sẽ không được thêm.`; `Lưu` saves only the others. The two tests named "T-340" in `tests/e2e/chiphai.spec.ts` check steps 13 and 14.

### Góp ý đợt 1, US3: gợi ý trên trang ban (T-334)

The five tests named "Ministry suggestions" in `tests/e2e/ministries.spec.ts`, the screen "Ban có gợi ý" in `tests/e2e/fullscreen.spec.ts`, the `personSuggestions, suggestedFor, joinOnce` tests in `tests/core/ministries.test.ts` and the fake-church case in `tests/main/fake-ministries.test.ts` check these steps (on people the tests add to the fake church).

1. Open an age ministry (`Thiếu niên`). Between the buttons and the member table there is a section `Người hợp tuổi chưa vào ban (<n>)`: one row per person whose age fits and who is in no age ministry, sorted by name, with `Họ tên`, `Tuổi`, `Trạng thái` (Khách and Thân hữu people are listed too) and a `Thêm` button. Nobody is added by opening the page.
2. A gender ministry (`Ban Phụ nữ`) shows `Người hợp giới tính chưa vào ban (<n>)`: that gender, from its youngest age, also people already in an age ministry. A person with no gender written is not listed. A functional ministry (`Ban Âm nhạc`) has no such section.
3. Not listed: a person with no birth date, a broken person note, a status of the "Đã kết thúc" group (Nghỉ nhóm…), a member of the ministry. A person's own page suggests the same ministries (`Gợi ý: Ban Phụ nữ`).
4. `Thêm` on a row saves at once: the person moves to the member table as `Ban viên` from this month, the count in the heading drops, and the focus goes to the next row's `Thêm`. The log has `Thêm [[<người>]] vào [[<ban>]]`.
5. `Thêm tất cả (<n> người)` asks `Thêm tất cả vào <ban>?`, `<n> người trong danh sách gợi ý sẽ vào <ban> với vai trò Ban viên, từ tháng <M>/<YYYY>.`, with the focus on `Huỷ`. `Huỷ` or `Escape` closes it, writes nothing, and the focus is back on `Thêm tất cả`. `Thêm <n> người` adds everyone listed (also those hidden behind `Xem hết`), the section is gone, the focus is on `Thêm người`, and the log has ONE line `Thêm <n> người vào [[<ban>]]: [[<người>]], …`.
6. More than 10 people: the table shows the first 10 and a button `Xem hết (<n> người)`; pressing it (Enter works) shows them all, the button goes away and the focus goes to the 11th row's `Thêm`.
7. A listed person's file edited in Obsidian just before `Thêm <n> người`: nothing is written and the section says `Chưa có gì thay đổi. Ghi chú <người> vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm Thử lại.` with a `Thử lại` button that has the focus. `Thử lại` adds them all, keeps the Obsidian edit and writes one log line. (Not checked by a test: a stop part-way, when another program holds a file; `Thử lại` then resends the same people and nobody gets a second entry, as `joinOnce` checks.)
8. (T-345) A stop part-way: another program holds the 2nd person's file. The section says `Đã lưu một phần.` with `Thử lại`. Pressing one row's own `Thêm` saves that person; `Thử lại` and the alert go away and `Thêm tất cả (<n> người)` comes back for those still listed. It adds them with its own log line; the stopped batch keeps its one line (`tests/e2e/ministries.spec.ts`, test "T-345"). Behind it (`tests/main/left-changed-t345.test.ts`): after such a stop, `Thử lại` with nothing changed in between logs no second line; if one of the people left was changed by another save in between (for example `Thêm người` then `Rời ban`), `Thử lại` writes a new log line.

Plan 8 (Tài liệu + Biên bản) is built (`docs/plans/plan-8.md`). T-273 built the base: the person page shows the person's photo, and a church whose photo folder is outside the church folder gets a sentence on the dashboard (steps 2c and 2d under the person page below). T-290 built the Tài liệu page (steps in "Plan 8, US1/US2: Tài liệu" below); the fake church has 27 files in `Tài liệu`, and (T-291) 33 months of biên bản in `Tài liệu\Biên bản`. Each plan 8 build Task adds its own steps here, saying only what its tests check on screen. T-304 added the `Thêm tệp…` button (step 7b below). T-291 added the biên bản rules and the PDF from photos ("Plan 8, US3: Biên bản from photos" below); T-292 added the Biên bản page ("Plan 8, US3/US5: the Biên bản page" below); T-293 added Quyết định lớn ("Plan 8, US4: Quyết định lớn" below).

The money rules (T-204) in `src/core/money.ts`. `npm test` (`tests/core/money.test.ts`) checks that `52.400.000`, `52 400 000` and `52400000` read as 52400000 and `52,4tr`, `-5`, `1.5` are refused; a value `52400000.5` typed in the year file is warned and left out of the totals; the averages count only months with a number; saving one month changes only that month's entry and the lines under its `## Tháng N` heading (a CRLF file stays CRLF); and the report text has "So với năm <năm trước>" only when last year has numbers.

### Plan 9, US1: Lịch sử Hội Thánh, reading (built, T-353)

What `tests/e2e/history.spec.ts` checks on screen, on a fake church (the fake church has `Lịch sử\Lịch sử - đến 2020.md` and `Lịch sử - đến 2025.md`, and `Ảnh & Video\Lịch sử\phim.webm` and `nhà thờ 1995.jpg`):

1. Click `Lịch sử Hội Thánh` in the left bar (after `Tài liệu`). The page shows the newest version: the film on top (it plays in the page and can jump ahead), then the title `Lịch sử Hội Thánh đến 2025`, then the article with its headings, a table, a list of things to do with ticks that cannot be clicked, a quote and the photo `nhà thờ 1995.jpg`. Nothing from the 2020 version shows. A name in the article that has a note (a person) is a link; Enter or a click opens that person's page. A name with no note shows dotted and grey and does nothing.
2. A `video:` line that is a web link (`https://…`) shows the button `Xem video` and the address; the button opens your own browser (the test replaces the browser and checks the address). A path out of `Ảnh & Video` (`../../x.mp4`), a `javascript:` line, or a file that is not there shows one line saying why in place of the film; the article still shows and nothing runs.
3. `<script>…</script>` or `<img src=x onerror=…>` typed in the note shows as plain text, word for word; no box opens and nothing runs.
4. With no version at all (no `Lịch sử` folder), the page says `Chưa có bài lịch sử.` with the button `Viết bản đầu tiên` (what it does: see US2 below).
5. `Các bản cũ` opens the list `Đến 2025 (mới nhất)`, `Đến 2020`. Clicking `Đến 2020` shows that version with the line `Bản cũ, chỉ đọc.` and `Về bản mới nhất`, and no `Sửa`, `Viết bản mới` or any delete button. There is no delete anywhere on this page.

(T-363) Unit tests only, not seen on screen: a tag left open after `<pre>`, `<code>`, `<kbd>` or `<script>` in a line (for example `a <kbd> <img src=x onerror=alert(1) b`) is also plain text; `&` shows once, not as `&amp;`; a web link with a user name or password (`https://u:p@example.org/`) is plain text in the article, and as a `video:` line it shows the "not a file or a https:// link" line instead of `Xem video`.

The markdown rules are in `src/renderer/markdown.ts` (`tests/renderer/markdown.test.ts`), the version and video rules in `src/core/history.ts` (`tests/core/history.test.ts`), the film serving with jumps (`Range`) in `src/main/files.ts` (`tests/main/files.test.ts`).

### Plan 9, US2: Lịch sử Hội Thánh, writing (built, T-354)

What `tests/e2e/history-edit.spec.ts` checks on screen, on the same fake church:

1. Click `Sửa` on the newest version. The page shows `Sửa Lịch sử Hội Thánh đến 2025` with `Lưu` and `Huỷ`, a `Video` box (holding `Lịch sử/phim.webm`), and two columns side by side: `Bài viết` (the note's text, the cursor already in it) and `Xem trước` (the article as it will read). Type a line `## Năm mới thêm`: the heading shows in `Xem trước` at once; the file is not changed yet.
2. Click `Lưu`. The editor closes, the article shows the new heading, the focus is back on `Sửa`. The file `Lịch sử - đến 2025.md` holds the new text, its `video:` line stays where it was, and the log (`Vault\_log`) has one line `Sửa lịch sử [[Lịch sử - đến 2025]]`.
3. `Sửa` again, type something, click `Huỷ` (or press Escape): the question `Bỏ chữ chưa lưu?` comes. `Ở lại` keeps the text; `Bỏ chữ đã gõ` closes the editor and the file is as it was. `Huỷ` with nothing typed closes at once. `Lưu` with nothing changed writes no log line. `Alt+←` with typed text asks the same question.
4. A `Video` value `../../x.mp4`, `javascript:alert(1)` or `Lịch sử/a.txt` is refused with its sentence and nothing is saved. A web link `https://youtu.be/abc` is saved and the page then shows `Xem video`.
5. If the note was changed outside the app (for example in Obsidian) after `Sửa` was opened, `Lưu` says `Ghi chú vừa được sửa bên ngoài ứng dụng…`, the typed text stays, and nothing is written; the next `Lưu` saves the typed text.
6. Click `Viết bản mới`. A small form shows `Đến năm` with this year filled in. `Tạo bản mới` makes `Lịch sử - đến <năm>.md` with the same text and video as the newest version, the page shows `Lịch sử Hội Thánh đến <năm>`, and the log has one line `Viết bản lịch sử mới [[Lịch sử - đến <năm>]]`. The same year again, or `2025`, says `Đã có bản lịch sử đến năm <năm>. Hãy chọn năm khác. Không có gì bị ghi đè.` and no file changes. `26` says `Năm chưa đúng. Hãy gõ năm có 4 chữ số, ví dụ 2027.` An older year (`2022`) makes its file and opens it as `Bản cũ, chỉ đọc.`
7. With no `Lịch sử` folder: `Viết bản đầu tiên` shows the same year form; `Tạo bản mới` opens the editor (empty). `Huỷ` there leaves no file. Type a video and a text, `Lưu`: the page shows the first version with its film, and the file has `up_to: <năm>` and `video:`.

The year rule is `pickYear` in `src/core/history.ts` (`tests/core/history.test.ts`); the editor is `src/renderer/components/MarkdownEditor.svelte`.

### Plan 9, US3: the Ảnh & Video pages (built, T-356)

What `tests/e2e/photos.spec.ts`, `photos-big.spec.ts` and `nav.spec.ts` assert on screen (fake church):

1. Press `Ảnh & Video` in the rail (after `Lịch sử Hội Thánh`). The years show as a row of buttons, newest first, the newest pressed. Press `2025`: the cover `Giáng Sinh 2025` shows its first photo, its name and `2 ảnh`.
2. Press the cover: the album page shows the title, `2 ảnh` and the two photos as a grid, oldest first; the rail still marks `Ảnh & Video`. `Các album` goes back to that year.
3. Press a photo (or Enter on it): it opens over the whole window with its file name and `24/12/2025 19:30`. `◀ ▶` and the arrow keys go to the photo before and after (off at the ends); `Esc` or `Đóng` closes it and the focus is back on the tile of the photo shown last. The video `Sinh hoạt thiếu nhi.webm` (in today's day album) plays in the viewer.
4. `ảnh hỏng.jpg` shows `Không mở được` in its box (and in the viewer, where `◀ ▶` still work); the other photos show.
5. An empty `Ảnh & Video` says `Chưa có ảnh nào. Bỏ ảnh vào thư mục Ảnh & Video, rồi bấm Quét lại.` with `Quét lại`; after adding a photo, `Quét lại` shows its album.
6. Opening, `Quét lại` and viewing change no file in `Ảnh & Video` (SHA-256 of every file the same); only `photos.json` and `thumbs\` appear in `<Hub>\cache\<church id>\`.
7. 20,000 photos: the first open shows `Đang quét ảnh… <n> tệp` and the rail still works; after a restart the years show in under 1 second from the rail click (539 ms measured, T-356).
8. An album of photo, video, photo, photo (fix T-373): `←` and `→` both ways show every photo and play the video, never `Không mở được`. A check scan that ends while a video is shown does not start the video again.
9. The `Ảnh & Video` folder gone, then `Quét lại`: `Không quét được thư mục Ảnh & Video lúc này. Danh sách ảnh đang hiện là lần quét trước. Hãy xem thư mục còn đó không, rồi bấm Quét lại.` above the last list; the sentence is still there after leaving the page and coming back. With no list ever made, only `Không quét được thư mục Ảnh & Video lúc này. Hãy xem thư mục còn đó không, rồi bấm Quét lại.` and `Quét lại`, no `Đang quét ảnh…` line (fix T-373).
10. A `media` line in `church.json` that points inside `Vault`: the page shows only the `media_outside` sentence, no years and no `Quét lại` (fix T-373).
11. In the viewer at 1280x800 and 1920x1080, a landscape, portrait, square, very wide, very tall photo and a video each sit whole inside the window under the name bar, nothing scrolls, and `Đóng`, `◀ ▶`, the name (two lines when long) and `1 / 8` stay inside the window; a 60x40 photo stays 60x40 in the middle, not blown up. `fullscreen.spec.ts` checks the same for a 4000x2667 photo with a two-line name at 1280, 1920, 2560, 3072 and 3840 wide (fix T-375).
12. The viewer opens with the focus on `Đóng`; `Tab` goes `Ảnh trước`, `Ảnh sau`, `Xoá`, `Đóng` and round again, never onto the viewer box itself (fix T-375; `Xoá` added by T-357).
13. The `Ảnh & Video` folder gone while the app runs, the page left and opened again: the covers say `Không mở được`. With the folder back, `Quét lại` brings the covers' photos back without leaving the page (fix T-375).

### Plan 9, US4: delete photos (built, T-357)

What `tests/e2e/photos-delete.spec.ts` checks on screen, on a fake church (the Recycle Bin is replaced by a move into the test's temp folder):

1. In the viewer, `Xoá` asks `Xoá ảnh?` with `Tệp <tên> sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần.`; `Huỷ` (or Escape) keeps the photo. `Xoá` moves the file out, the change log gets `Xoá ảnh: <album>/<tên>`, the viewer says `Đã xoá 1 ảnh.` and shows the next item (a video after a photo plays; the one before when it was the last). Deleting the last photo of an album closes the viewer and shows the album list.
2. A photo added earlier in the album while the viewer is open does not change the photo shown, and `Xoá` asks about and deletes that photo.
3. `Chọn` on an album: each tile gets a checkbox, the bar shows `Đã chọn <n> ảnh`, `Chọn tất cả` / `Bỏ chọn tất cả`, `Xoá <n> ảnh` (off at 0) and `Xong` (Escape too). One question `Xoá <n> ảnh?` for all. A file held by another program is named (`Không chuyển được 1 tệp vào Thùng rác…`), stays and stays ticked; the others go, each with its own log line. Two chosen files with the same name are named with their folder. There is no button to delete an album or a folder.
3d. (T-396, test asserts) In a 10,000-photo album, one `Chọn tất cả` shows `Đã chọn 10000 ảnh` and `Bỏ chọn tất cả` at once (longest frame gap 67-84 ms in the spec), `Xoá 10000 ảnh` asks `Xoá 10000 ảnh?`, `Bỏ chọn tất cả` goes back to `Đã chọn 0 ảnh`. Tab through the tiles in `Chọn` scrolls each whole tile into the window.
3a. (T-380) `Chọn tất cả` + `Xoá 3 ảnh` in an album where two files share one name (NFC and NFD forms of `Ảnh.jpg`) plus `b.jpg`: `b.jpg` goes (`Đã xoá 1 ảnh.`, one log line); both twins stay, and the alert says `Ứng dụng không xoá Đôi 2019/Ảnh.jpg vì trong thư mục có hai tệp cùng tên này, … Hãy đổi tên một trong hai tệp trong File Explorer, rồi bấm Quét lại. Các ảnh khác đã được xoá.`
3b. (T-382) After `Xoá` in the viewer the question closes at once, the viewer says `Đang chuyển <file name> vào Thùng rác…` and `Xoá` is greyed out until the file is moved; the focus is on `Đóng`, so `←` `→` still move and `Tab` still goes `Ảnh trước`, `Ảnh sau`, `Xoá`, `Đóng`. (T-385) Until the file is moved, `Đóng`, Enter on `Đóng` and Escape do nothing: the viewer stays open, so a file held open by another program is named in the viewer's red line, and the focus stays in the viewer; after that `Đóng` and Escape close again. Holding Enter on the question's `Xoá` deletes once and nothing else: the viewer does not close and reopen, and in `Chọn` the ticks do not change. A ticked photo deleted outside the app and then put back under the same name comes back unticked (`Đã chọn 0 ảnh`). `Huỷ` puts the focus back on `Xoá`. In `Chọn` the same sign shows under the bar, `Xoá <n> ảnh` and `Xong` are greyed out meanwhile, and the focus goes to the first button of the bar. A ticked photo deleted outside the app first (File Explorer) is not deleted again, is named in the alert, and drops out of `Đã chọn <n> ảnh`; a file held open stays ticked. (`tests/e2e/photos-delete.spec.ts`, the three T-379 tests and the T-384 and T-383 tests; the stubbed Recycle Bin waits 0.8 to 1.5 s.)
3c. (T-388) While the file is being moved, `Alt+←` (`Quay lại`) does nothing in the viewer, and in `Chọn` the rail buttons, `Các album` and `Alt+←` do nothing either: the page stays, and a file held open is named there as `Không chuyển được 1 tệp vào Thùng rác nên tệp đó vẫn còn nguyên: <tên>. Hãy đóng chương trình đang mở tệp đó rồi thử lại.` (one file: `tệp đó`; two or more: `các tệp đó`). Once main has answered, they work again. Closing the window during a delete asks nothing and the window closes. If Windows has not answered after 60 seconds, the sign goes away, `Xoá`, `Đóng`, `Xong` and `Quay lại` work again, and the page says `Windows chưa trả lời sau 60 giây, nên chưa biết ảnh đã vào Thùng rác chưa. Việc xoá có thể vẫn xong sau đó. Bạn có thể rời trang này; lát nữa hãy bấm Quét lại ở trang Ảnh & Video rồi xem lại.` The late answer still shows (`Đã xoá 1 ảnh.` or the held-file line), the file goes once with one log line, and in `Chọn` only the photos that delete settled are unticked; ticks set meanwhile stay. (`tests/e2e/photos-delete.spec.ts`, the five T-388 tests; the 60 s limit is shortened to 1.5 s there through `window.cmTrashWait`, and the stub waits 6 s.)
4. Deleting one photo in an album of 10,000 keeps the window moving (longest pause under 0.3 s; about 0.1 s measured).

What `tests/main/photos-trash.test.ts` checks: one file at a time, a log line after each, a failure never stops the rest; a missing file, a `../` path, a changed file and a file not in the list are refused; two files whose names differ only by NFC/NFD form, or a listed name whose real file differs by letter case, are refused (nothing deleted); a network or removable drive, or a `\\` path, deletes nothing (`no_recycle`; tested with a stubbed drive type only); since T-380 only a drive Windows calls local (type 3) deletes: a drive type that cannot be read (or a check that throws) refuses the whole call with `no_recycle`, and Windows is asked again on the next delete; a scan running during a delete never brings the file back, and in 160 deletes raced against a rescan no list sent after a delete holds the deleted photo.

### Plan 9, US5: iPhone .heic photos (built, T-358)

The fake church now also has two real iPhone photos, `iPhone XS Max.heic` (taken 21/8/2019) and `iPhone 7.heic` (taken 20/10/2019), as loose photos, and a broken `ảnh hỏng.heic` (dated by its file, so it is in today's album). What `tests/e2e/photos-heic.spec.ts` checks on screen:

1. `Ảnh & Video`, year `2019`: two albums `21/8/2019, 1 ảnh` and `20/10/2019, 1 ảnh` (the year of the date taken), each with its picture on the cover. In the album the tile shows the picture; a click opens the viewer with the large picture (2560 pixels on its longer side). Afterwards every file in `Ảnh & Video` has the same SHA-256 as before and no file was added there; the pictures are `.jpg` and `.view.jpg` files in `<Hub>\cache\<church id>\thumbs\`.
2. In today's album the tile of `ảnh hỏng.heic` says `Không mở được`, and so does the viewer; the iPhone photos in 2019 still show.
3. `Xoá` on `iPhone 7.heic` in the viewer asks `Tệp iPhone 7.heic sẽ được chuyển vào Thùng rác của Windows.…`; `Xoá` moves it out (the test's stand-in Recycle Bin), the log gets `Xoá ảnh: iPhone 7.heic`, and its album, now empty, is gone from the list.

What the main-process tests check: a .heic is decoded only in a worker thread, never in the app's main process; a broken file or a worker that crashes gives `Không mở được` and the next photo still works (`tests/main/heic.test.ts`); 20,000 photos with 100 .heic among them still scan with progress and reopen in under 1 second, and the .heic dates come from their EXIF without decoding any picture (`tests/main/photos-speed.test.ts`). Opening a large .heic takes about 1 to 2 seconds the first time (`Đang mở ảnh…` shows meanwhile) and is instant after that.

### Plan 9, US6: Xếp vào album (built, T-359)

What `tests/e2e/photos-move.spec.ts` checks on screen (fake church, `Lễ Phục Sinh 2026`):

1. `Chọn`: the bar has `Xếp vào album`, off while nothing is ticked. Tick three photos, press it: a box `Xếp 3 ảnh vào album` lists the other folder albums as radios (`Giáng Sinh 2025`, `Lịch sử`, `Trại hè 2024`; the album shown is left out), then `Album mới` with a box `Tên album mới`, and `Huỷ`, `Chuyển`. Escape closes it and the focus is back on `Xếp vào album`; the ticks stay.
2. `Giáng Sinh 2025`, `Chuyển`: the question `Chuyển 3 ảnh vào album 'Giáng Sinh 2025'?` with `Các tệp sẽ được chuyển vào thư mục Giáng Sinh 2025 trong Ảnh & Video. Tệp nào trùng tên với tệp đã có trong album sẽ được giữ nguyên chỗ cũ và bỏ qua.`; `Huỷ` (focused) or Escape moves nothing. `Chuyển`: `Đã chuyển 3 ảnh vào album 'Giáng Sinh 2025'.`, the three tiles leave this album, the files are in `Ảnh & Video\Giáng Sinh 2025\` with the same bytes and modified time, and the log has one line each, `Chuyển ảnh: Lễ Phục Sinh 2026/<tên> → Giáng Sinh 2025/<tên>`. `Giáng Sinh 2025` then shows `5 ảnh`, still in 2025, running `24/12/2025 – 5/4/2026`.
3. A new name: `Cảm tạ / 2026` or `CON` says `Tên album chưa dùng được. …` and makes nothing. `  Lễ   Cảm Tạ 2026 ` asks with `Nếu chưa có thư mục Lễ Cảm Tạ 2026, thư mục này sẽ được tạo mới.` added (the page cannot see an empty folder of that name, so it says "if"; T-360); then the folder `Lễ Cảm Tạ 2026` holds the two photos and its cover `Lễ Cảm Tạ 2026, 2 ảnh` shows in 2026.
4. An album that already has `Phục Sinh 1.jpg`: moving `Phục Sinh 1.jpg` and `Phục Sinh 2.jpg` there moves only the second (`Đã chuyển 1 ảnh …`) and says `Album 'Giáng Sinh 2025' đã có tệp trùng tên nên 1 tệp này được giữ nguyên chỗ cũ, không ghi đè: Phục Sinh 1.jpg.`; both same-name files are unchanged.
5. `iPhone 7.heic` (album `20/10/2019`) into a new album `Ảnh iPhone`: the file is byte for byte the same, the emptied day album sends the page to the album list, and `Ảnh iPhone, 1 ảnh` is in 2019.
6. An empty folder `Album trống` already there: typing `album TRỐNG` does not say `Thư mục album TRỐNG sẽ được tạo mới.`; `Chuyển` puts the photo into `Album trống` and says `Đã chuyển 1 ảnh vào album 'Album trống'.` (T-360).
7. Typing the name of the album shown (`lễ phục sinh 2026` in `Lễ Phục Sinh 2026`) asks nothing, moves nothing and says `Các ảnh đã chọn đã ở trong album 'Lễ Phục Sinh 2026'.`; the ticks stay (T-360).
8. Each album row in the box is at least 44 px tall (T-360).

`tests/e2e/photos-delete.spec.ts` (T-360): `Chọn tất cả` and `Xoá 3 ảnh` in a 3-photo album send the page to the album list, which says `Đã xoá 3 ảnh.` until the page is left. The same goes for a `Chuyển` that empties its album (`Đã chuyển N ảnh vào album '…'.` on the album list).

What `tests/main/photos-move.test.ts` checks: a hard link then the old name removed (never over a file; a file that appears meanwhile is skipped); a same-name file (letter case and NFC/NFD ignored) skipped; two same-name files from two folders: the first moves, the second is skipped; an existing folder found whatever its letter case keeps its own name; a photo already in that folder is left alone; bad names (`a/b`, `CON`, `x.`, empty) make nothing; a `../` path, a missing, changed or unlisted file, and two files that fold to one name are refused untouched; a folder that is a junction elsewhere moves nothing; an old name that cannot be removed takes the new one back (`move_failed`); a scan running meanwhile never shows a moved photo twice; a move and a delete run one after the other.

### Plan 9, US3: the photo scan and albums (T-355)

What the main-process tests check:

1. The fake church now has photos in `Ảnh & Video`: the albums `Giáng Sinh 2025` (exactly two photos, taken 24/12/2025), `Lễ Phục Sinh 2026`, `Trại hè 2024` (with a folder `Ngày 2` inside) and `Lịch sử`; loose photos on 16/11/2025, 1/1/2026 and 22/2/2026; `ảnh không có ngày chụp.jpg` (no date taken: it goes to 8/3/2026, its file date); a broken `ảnh hỏng.jpg` and a video `Sinh hoạt thiếu nhi.webm` (`tests/main/fake-photos.test.ts`).
2. In the real app (`tests/e2e/photos-bridge.spec.ts`), the first scan finds those albums with their dates taken, a second open gives the list at once from `<Hub>\cache\<church id>\photos.json`, previews go to `<Hub>\cache\<church id>\thumbs\`, and every file in `Ảnh & Video` has the same SHA-256 before and after.
3. 20,000 photos (`tests/main/photos-speed.test.ts`): the first scan reports its count every 100 files and the app stays free; the second open has the list in under 1 second.
4. Photos and albums whose Vietnamese names were written in the other Unicode form (NFD: a zip made on a Mac, some phones and cloud drives) are listed and can be opened and previewed like any other; when two different files differ only in that form, the app opens the one whose name matches exactly and never guesses (`tests/main/nfd.test.ts`, T-369).
5. A folder inside `Ảnh & Video` that cannot be read is skipped and the rest is listed; a hand-changed `photos.json` with a bad date or path is thrown away and the album is scanned again; a photo reached through a link or junction inside `Ảnh & Video` is refused (`tests/main/photos.test.ts`, T-369).

### Plan 8, US1/US2: Tài liệu (built, T-290)

What `tests/e2e/documents.spec.ts` checks on screen, on a fake church:

1. Click `Tài liệu` in the left bar (after `Tài chính`). The page shows the files as cards: a small picture of the file (pictures, and on this PC the first page of a PDF), its name, and the date changed. `Đơn xin Báp-têm.docx` shows `DOCX` instead of a picture. The pictures are kept in the Hub folder (`<Hub>\cache\<id>\thumbs`), never in the church folder.
2. Click `Dạng bảng`. The table has `Tên`, `Loại`, `Nhóm`, `Dung lượng`, `Ngày sửa`. Click a heading to sort; click it again to reverse. Sizes read like `1,2 KB`. A file directly in `Tài liệu` shows `—` under `Nhóm`.
3. Type `bien ban` in the search box: only the biên bản files stay (the spec keeps one, `2025-03 Biên bản họp BCS.pdf`; the fake church has 64) (no accents needed). A word that matches nothing shows `Không có tệp nào khớp.`
4. Click a group chip (`Thư gửi`): only its 8 files show. `Tất cả` shows all again.
5. Close the app and open it again: the page opens in the view you left (`Dạng bảng`).
6. Double-click a card or a row, or press Enter on `Mở`: Windows opens the file in its usual program (the test replaces the real opening and checks the exact path). A `.exe` is not opened: the page says `Ứng dụng không mở loại tệp này để giữ an toàn cho máy tính. Nếu bạn tin tệp này, hãy mở nó trong File Explorer.`
7. Drag a file from File Explorer onto the page: it is copied into the group that is chosen (with `Tất cả`, into `Tài liệu` itself). Dropping `a.pdf` again makes `a (2).pdf`; the first file is not changed. Each copy writes one line `Thêm tài liệu: <tên>` in `_log`. A folder is refused and nothing is copied.
7b. `Thêm tệp…` (top right of the page; reach it with Tab, then Enter or Space): the Windows file window opens; pick one or more files and they are copied into the chosen group exactly as a drag does (`(2)` for a taken name, one `Thêm tài liệu:` line each), and the focus comes back to the button. Cancel copies nothing. `tests/e2e/documents.spec.ts` checks this with the file window replaced by a test stand-in; the real Windows file window is yours to try.
8. Click `Xoá` on a card (it sits apart from `Mở`, at the right end, as an outline with no fill; `Mở` is the solid terracotta pill with light text, in cards and in the table, `tests/e2e/documents.spec.ts` check 5): the question `Xoá tài liệu?` says the file goes to the Windows Recycle Bin. `Huỷ` (or Esc) keeps it. `Xoá` moves it to the Recycle Bin (the test replaces the real bin with a temp folder), the card leaves the page, and `_log` gets one line `Xoá tài liệu: <nhóm>/<tên>`. Biên bản files (`Tài liệu\Biên bản\YYYY-MM Biên bản họp BCS.pdf`) have no `Xoá` button; in its place they say `Xoá ở trang Biên bản`. Main refuses them too when named in another letter case or through a folder link (`tests/main/copy-in.test.ts`).
9. An empty `Tài liệu` folder shows `Chưa có tài liệu nào. Hãy kéo tệp vào đây.`
10. (T-291) Copying a file named like a biên bản (`2031-01 Biên bản họp BCS.pdf`) into the `Biên bản` group by drag or `Thêm tệp…` gives `2031-01 Biên bản họp BCS (2).pdf`, an ordinary file with `Xoá`; a biên bản is made only from photos. A file named `.git` or ending in `.tmp` is refused and nothing is copied (`tests/main/copy-in.test.ts`).

### Plan 8, US3: Biên bản from photos (rules and PDF, T-291)

On screen this is `Thêm biên bản` on the Biên bản page (next section). What the tests check:

1. The fake church ("Make a fake church" above) has biên bản for 2024-01 to 2026-11 except 2024-08 and 2025-02 (33 months) in `Tài liệu\Biên bản`: 2025-06 has only the PDF, 2025-09 only the note, and each note has a summary, 1 to 3 decisions and 1 to 3 things to do (`tests/main/fake-bienban.test.ts`).
2. Choosing photos opens the Windows photo window (JPG, PNG, WEBP, GIF, BMP; several at once). Three photos, one of them taken sideways with a phone, become one PDF `Tài liệu\Biên bản\<YYYY-MM> Biên bản họp BCS.pdf` with 3 A4 pages, one photo each, and the sideways photo stands upright; a note of the same name is made with three empty sections `Tóm tắt`, `Quyết định`, `Việc cần làm`; `_log` gets one line `Thêm biên bản <YYYY-MM>` (`tests/e2e/bienban-pdf.spec.ts`, the photo window replaced by a test stand-in).
3. The same month again is refused with `Tháng này đã có biên bản. Hãy mở biên bản đó, hoặc gõ tháng khác. Không có gì bị ghi đè.`, and the first PDF stays byte for byte. A photo that cannot be read gives `Ứng dụng không đọc được ảnh <tên>. …` and nothing is written. A month that already has a note but no PDF gets only the PDF.

### Plan 8, US3/US5: the Biên bản page (T-292)

What `tests/e2e/bienban.spec.ts` checks on screen (fake church, the photo window and the Recycle Bin replaced by test stand-ins):
1. Click `Tài liệu`, then `Biên bản` at the top. You should see `Tháng 11/2026` (the newest month) between `◀` and `▶` (`▶` greyed out), the year buttons `2024 2025 2026` (oldest first, as plan-8 decision 14 says; 2026 filled), the PDF on the left and the note's three boxes `Tóm tắt`, `Quyết định`, `Việc cần làm` on the right.
2. `◀` shows `Tháng 10/2026`; with the focus outside a text box, the `←` and `→` keys move the same way; in a note box they move the caret only. `2024` jumps to `Tháng 12/2024`. `Alt+←` comes back.
3. Type in `Tóm tắt`, click `Lưu ghi chú`: `Đã lưu.` shows; in the `.md` file only the Tóm tắt lines changed, the rest byte for byte; `_log` gets one line `Sửa ghi chú biên bản 2026-11`. Leaving with unsaved text asks first.
4. Tháng 6/2025 (PDF only) shows `Chưa có ghi chú` and `Thêm ghi chú`: it makes the note with three empty sections and one line `Thêm ghi chú biên bản 2025-06`. Tháng 9/2025 (note only) shows `Chưa có bản PDF` and `Thêm bản PDF`, which opens the form with the month filled in and locked.
5. `Thêm biên bản` opens the form: `Tháng` (this month), `Chọn ảnh…`, the chosen photos by name in order with `▲`, `▼`, `Bỏ`; Cancel in the photo window adds nothing. No photo, a month that already has a biên bản, or a bad month (`2026-13`) show their sentence and keep the form. `Tạo biên bản` makes the PDF (one page per photo, in the list order), shows that month, and `_log` gets one line `Thêm biên bản <YYYY-MM>`.
6. There is no `Xoá` on the page. `Khác` opens a small menu with `Xoá biên bản` (Esc closes it, the focus goes back to `Khác`). The question `Xoá biên bản tháng 11/2026?` asks to type `2026-11` in the box `Gõ tháng để xác nhận`; `Xoá biên bản` stays greyed out until the box holds exactly the month; `Huỷ` (focused first) or Esc changes nothing. Then both files go to the Recycle Bin, `Đã chuyển biên bản tháng 11/2026 vào Thùng rác.` shows with `Tháng 10/2026`, and `_log` gets one line `Xoá biên bản 2026-11`.
6a. (T-310) Text typed in `Tóm tắt` of 11/2026 and not saved, then 11/2026 deleted: `Tháng 10/2026` shows its own Tóm tắt, `Lưu ghi chú` is greyed out, and October's file stays byte for byte. If the PDF goes to the bin but the note cannot (held by another program), the page says `Bản PDF đã được chuyển vào Thùng rác của Windows, nhưng ghi chú của tháng này chưa chuyển được nên vẫn còn nguyên. …` (unit test in `tests/main/copy-in.test.ts` and `tests/shared/errors.test.ts`, not on screen).
6b. (T-310) Keyboard: Esc closes the `Khác` menu with the focus on `Khác` too, and Tab out of the menu closes it. Enter on `◀` or `▶` keeps the focus on that button (on `◀` when `▶` greys out). `Huỷ` in the delete question puts the focus back on `Khác`. `Thêm biên bản` puts the focus in `Tháng`; Esc closes the form wherever the focus is, and the focus goes back to `Thêm biên bản`.
6c. (T-313) Open Biên bản from `Tài liệu` (it shows `Tháng 11/2026`), type in `Tóm tắt` and do not save. `Thêm biên bản` for `2026-12` with a photo: the question `Bỏ chữ chưa lưu?` comes up; `Ở lại` keeps `Tháng 11/2026` and the typed text, and `▶` now leads to the new month (asking again). A `2026-12` note written from outside (Obsidian) does not move the page either: the typed text stays in November and `Lưu ghi chú` saves it there only (`tests/e2e/bienban.spec.ts`). If the PDF went to the bin and the note did not, `_log` gets `Xoá bản PDF biên bản <YYYY-MM>`; the retry that moves the note writes the one `Xoá biên bản <YYYY-MM>` (`tests/main/copy-in.test.ts`).
6d. (T-315) The page always shows the month it says it shows. After `Xoá biên bản` the page shows the nearest month left; type in it and do not save. `Thêm biên bản` for the month just deleted asks `Bỏ chữ chưa lưu?`, and `Ở lại` keeps the month and the typed text; the deleted files put back from outside (as from the Recycle Bin) do not move the page or drop the text. If the month shown is removed outside the app while you type, the page stays and says `Ghi chú biên bản tháng M/YYYY không còn trong thư mục …`, with the typed text in read-only boxes to copy and `Bỏ chữ này`; if the files come back, the month and the text show again. The year button of the month shown and `Thêm bản PDF` ask nothing; `◀`, `←`, another year and the rail ask (`tests/e2e/bienban.spec.ts`).
6e. (T-317) `Đang đọc…` shows only while the page first opens. Type in `Tóm tắt` and, while typing, have another month's note written from outside (as a sync tool does): the year strip gains that year, the cursor stays in the box and the next keys land in it. `Lưu ghi chú` by keyboard (Tab to it, Enter) shows `Đã lưu.` and puts the cursor back in the box last edited. If the note of the month shown is made unreadable from outside while you type, the note column shows the plain error and, under it, `Chữ bạn gõ chưa lưu vẫn còn dưới đây để chép lại.` with the typed text in read-only boxes and `Bỏ chữ này`; when the note is readable again the typed text is back in its box (`tests/e2e/bienban.spec.ts`).
7. A file copied into `Tài liệu\Biên bản` with a biên bản name gets ` (2)` (step 10 of Tài liệu) and is an ordinary document: it shows on the Tài liệu page, not on the Biên bản page.
- You check (not in tests): the real Windows photo window (title `Chọn ảnh các trang biên bản`, pictures only, several at once, Cancel adds nothing) and that `Xoá biên bản` really puts both files in the Windows Recycle Bin, from where they can be restored.

### Plan 8, US4: Quyết định lớn (T-293)

1. Click `Tài liệu`, then `Quyết định lớn` at the top (after `Biên bản`; Tab from `Biên bản` reaches it, Enter opens it). On the Biên bản page the same button sits between `Thêm biên bản` and `Khác`. The rail still marks `Tài liệu`.
2. You should see every decision of every biên bản note in one card per year, oldest first: the first row is `Tháng 1/2024`, and within a month the decisions keep the order they are written in. Every row names its month (the first row of a month in dark bold). Above the list: `67 quyết định · 32 tháng` on the fake church (`tests/e2e/decisions.spec.ts` checks every row against the notes).
3. Click a row, or Tab to it and press Enter: the Biên bản page opens at that month. `Alt+←` (or `Quay lại`) comes back to the list.
4. Type in the search box: `2025-03` or `thang 3/2025` keeps only the decisions of March 2025; a word without accents finds the decisions that contain it. A word that matches nothing shows `Không có quyết định nào khớp.`; clearing the box brings every row back.
5. No decision in any note shows `Chưa có quyết định nào.` A note the app cannot read is named in a warning note above the list (`Không đọc được ghi chú biên bản Tháng 3/2025, …`); its decisions are not listed until it is fixed in Obsidian.

### Đầu kỳ, Cuối kỳ and funds (commit `5ebfdbd`, checked in this Goal)
The fake church has a typed Đầu kỳ `120.000.000` in tháng 1/2025, the fund `Giáng Sinh 2025` (Thu 8.500.000, Chi 6.200.000, merged into Quỹ Tự trị on 2025-12-28) and the open fund `Lễ Cảm Tạ 2026` (Thu 4.000.000, Chi 1.500.000). Steps marked "(from the code)" are not yet seen on screen or asserted by a test; the Tester checks them.

US1, balance carries from month to month:
1. Click `Tài chính` (year 2026).
- You should see: the Đầu kỳ box of Tháng 1 shows in grey the cuối kỳ of tháng 12/2025, and no "chỗ lệch" line (the fake church has none). Each month's Cuối kỳ box shows in grey Đầu kỳ + Thu − Chi + Gộp quỹ. (Seen in `tests/e2e/money.spec.ts` for tháng 1, 3 and 11; the expected numbers come from `tests/e2e/money-ledger.ts`.)
2. In Tháng 3 type an Đầu kỳ 200.000 above the grey number and click `Lưu`.
- You should see: "Đã lưu."; under the row `Đầu kỳ tháng 3 là … nhưng cuối kỳ tháng 2 là …, lệch +200.000 đ.`; above the table `Có 1 chỗ lệch trong năm 2026.` with `Xem chỗ đầu tiên`; the file gets `dau_ky` in month 03; Tháng 3's Cuối kỳ is worked out from the typed number. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/money-balance/mismatch.png`.)
3. Click `Dùng số tính` under Tháng 3.
- You should see: the sentence and the count go away and `dau_ky` is gone from the file. (Seen in `tests/e2e/money.spec.ts`.)
4. Type an Đầu kỳ `-1.200.000`, then `1,5` or `abc`, and click `Lưu`. (From the code.)
- You should see: `-1.200.000` is saved (a balance may be below 0); `1,5` and `abc` give "Hãy nhập số tiền bằng đồng, ví dụ 52400000" and nothing is saved.
5. Open a year with no year before it (e.g. `Năm mới` 2030 and save one month). (From the code.)
- You should see: Tháng 1 starts at `0` and says "Chưa có tiền đầu kỳ tháng 1/2030 (không có số liệu năm 2029) nên đang tính từ 0 đ. Hãy gõ số đầu kỳ."
6. In Obsidian write `dau_ky: 1,200,000` and `cuoi_ky: 5000.5` in month 03 of `2026.md`; on the page type a note in Tháng 3 and click `Lưu` (T-228).
- You should see: the Đầu kỳ box shows `1,200,000` and the Cuối kỳ box `5000.5` as written, with "Số 1,200,000, 5000.5 trong tệp không phải số đồng nguyên…" under the row; `Lưu` gives "Hãy nhập số tiền bằng đồng, ví dụ 52400000" and the file stays byte for byte the same. Typing `1.200.000` and `5000` then saves. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-228/typed-balance-kept.png`.)
7. Merge a fund into Quỹ Tự trị dated 2027-02-01 (no `2027.md`), with `2028.md` holding Thu 5 in tháng 1, and open 2028 (T-228).
- You should see: Tháng 1/2028's Đầu kỳ is the cuối kỳ of tháng 12/2026 plus the merge, with no "Chưa có tiền đầu kỳ" sentence; `Báo cáo năm` 2028 shows the same Đầu kỳ; no `2027.md` is made. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-228/merge-year-without-file-page.png`.)
8. Make `2027.md` broken (`thang: hỏng rồi`) and open 2028 (T-228).
- You should see: on the page and in `Báo cáo năm` alike, Đầu kỳ 2028 is `0 đ` and Tháng 1 says "Chưa có tiền đầu kỳ tháng 1/2028 (không có số liệu năm 2027) nên đang tính từ 0 đ. Hãy gõ số đầu kỳ." (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-228/broken-year-page.png`.)
6b. In Obsidian write a mismatching `dau_ky` (200.000 above the worked-out number) and `cuoi_ky: 1,200,000` in month 03 of `2026.md`, then click `Dùng số tính` under Tháng 3 (T-239).
- You should see: the Đầu kỳ box empties, the Cuối kỳ box keeps `1,200,000`, "Hãy nhập số tiền bằng đồng, ví dụ 52400000" shows under the row and the file stays byte for byte the same. Typing `1200000` in Cuối kỳ and clicking `Lưu` saves it, with `dau_ky` gone. (Seen in `tests/e2e/money.spec.ts`.)
6c. In Obsidian write `dau_ky: 812.347` (a decimal the app cannot read) and a mismatching `cuoi_ky` (200.000 above the worked-out number) in month 03 of `2026.md`, then click `Dùng số tính` under Tháng 3, then `Lưu tháng 3` (T-243).
- You should see: the Đầu kỳ box keeps `812.347` with "Số 812.347 trong tệp không phải số đồng nguyên…" under the row, the Cuối kỳ box empties, both clicks give "Hãy nhập số tiền bằng đồng, ví dụ 52400000" and the file stays byte for byte the same. Typing `812.347.000` in Đầu kỳ and clicking `Lưu` saves 812347000 with `cuoi_ky` gone. (Seen in `tests/e2e/money.spec.ts`.)
6d. In Obsidian write `dau_ky: 120.000` in month 03 of `2026.md` and a fund file with a line `thu: 500.000` merged into Quỹ Tự trị on `2026-04-10` (T-246).
- You should see: the Đầu kỳ box of Tháng 3 shows `120.000` with no notice and the row's sentence names `120.000 đ`; Tháng 4's Gộp column shows `500.000 đ`. Typing a note in Tháng 3 and clicking `Lưu` saves it and the file keeps `dau_ky: 120.000` as written. (Seen in `tests/e2e/money.spec.ts`.)
6e. In Obsidian write `thu: 812.347` in month 03. In the app type only a note in Tháng 3, then in Obsidian change that line to `thu: 900000`, then click `Lưu tháng 3` twice (T-246).
- You should see: the Thu box changes to `900.000` as soon as the file changes; the first `Lưu` says "Ghi chú vừa được sửa bên ngoài ứng dụng…", the second says "Đã lưu.", and the file has `thu: 900000` and the new note (never 812347). (Seen in `tests/e2e/money.spec.ts`.)
9. In Obsidian give a fund `chuyen_vao: tu-tri` and `dong: "01-02-2027"` (a day the app cannot read), then on Tài chính click `Năm mới` and open 2027 (T-234).
- You should see: Tháng 1/2027's Đầu kỳ equals the Cuối kỳ of tháng 12/2026 (no `0 đ`, no "NaN" anywhere); that fund's money is not added to any Quỹ Tự trị month, and the fund (under `Quỹ đã gộp`) says "Ngày gộp trong tệp không đúng dạng năm-tháng-ngày (ví dụ 2026-11-25) nên số tiền này chưa được tính vào Quỹ Tự trị. Hãy sửa dòng dong của quỹ này trong Obsidian." (Seen by the Tester on screen in T-232, screenshots `evidence/T-232/E-nam-moi-2027-bad-merge-day.png` and `E-fund-warning.png`; the chain part is asserted in `tests/core/money.test.ts` and `tests/core/funds.test.ts`.)

US2, separate funds and Gộp quỹ:
1. On the Tài chính page look at the row of fund buttons.
- You should see: `Quỹ Tự trị` (pressed), `Lễ Cảm Tạ 2026`, `Thêm quỹ`, and no `Giáng Sinh 2025` (merged funds hide until `Quỹ đã gộp`). (Seen in `tests/e2e/money.spec.ts`.)
2. Click `Thêm quỹ`, type `lễ cảm tạ 2026`, click `Tạo quỹ`; then type `Giáng Sinh 2026` and click `Tạo quỹ`.
- You should see: first "Đã có một quỹ tên này. Hãy đặt tên khác, ví dụ thêm năm. Không có gì bị ghi đè."; then the new fund opens and `Tài chính/Quỹ/Giáng Sinh 2026.md` holds `ten: Giáng Sinh 2026`, `mo: <today>`, `khoan: []`. (Seen in `tests/e2e/money.spec.ts`.) `Quỹ Tự trị` as a name gives "Quỹ Tự trị là quỹ chung luôn có sẵn. Hãy đặt tên khác cho quỹ mới." (from the code).
3. Add a line Ngày `2026-11-16`, Thu `3.000.000`, and a line Ngày `2026-11-20`, Chi `1000000`, each with `Thêm khoản`.
- You should see: two lines and `Còn lại` `2.000.000 đ`. (Seen in `tests/e2e/money.spec.ts`.) A line with both Thu and Chi, or neither, gives "Hãy nhập số tiền Thu hoặc Chi (chỉ một trong hai)." (from the code).
4. Click `Gộp quỹ`, keep `Quỹ Tự trị`, pick the day `2026-11-25`, click `Gộp quỹ`.
- You should see: the list `Gộp vào` offers `Quỹ Tự trị` and `Lễ Cảm Tạ 2026`; after the merge "Đã gộp vào Quỹ Tự trị ngày 2026-11-25." and no add form; the fund file gets `dong: 2026-11-25` and `chuyen_vao: tu-tri`; one log line `Gộp quỹ Giáng Sinh 2026 vào Quỹ Tự trị`. On `Quỹ Tự trị`, Tháng 11's `Gộp quỹ` shows `2.000.000 đ`, the line "Gộp từ quỹ Giáng Sinh 2026: +2.000.000 đ (ngày 2026-11-25)" is under it, and Tháng 11's Cuối kỳ includes it. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/money-balance/fund-merged.png`.)
5. Click `Quỹ đã gộp`, open the merged fund. (From the code.)
- You should see: `(đã gộp)` after its name, `Số đã gộp`, no `Thêm khoản`, no `Xoá`, no `Gộp quỹ`, and a read-only `Ghi chú quỹ`.
- Full screen (T-230): an open fund (`Lễ Cảm Tạ 2026`), the merged fund (`Giáng Sinh 2025`) and the `Gộp quỹ` question each fill or sit centred in the window from 1280 to 3840 wide, nothing scrolls sideways, no text or button grows past 1.5 times its Full HD size, and a 200-letter word wraps inside its box. Each row's day, amounts and note sit on one line height, and a merged fund's empty `Xoá` column shows no dash. (Seen in `tests/e2e/fullscreen.spec.ts`; screenshots `test-results/fullscreen/Một quỹ-*.png`, `Quỹ đã gộp-*.png`, `Câu hỏi gộp quỹ-*.png`.)
6. In an open fund click `Xoá` on a line. (From the code.)
- You should see: `Xoá dòng này` and `Huỷ`; only `Xoá dòng này` removes the line (log `Xoá khoản quỹ <tên>`).
7. In `Lễ Cảm Tạ 2026` (last line 2026-11-02) click `Gộp quỹ`, pick the day `2026-11-01`, click `Gộp quỹ` (T-229).
- You should see: in the question "Ngày gộp sớm hơn ngày mở quỹ hoặc ngày của một khoản trong quỹ. Hãy chọn ngày từ khoản cuối cùng trở đi. Chưa có gì được ghi."; after `Huỷ` the fund file is unchanged and there is no `Gộp quỹ` log line. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-229/merge-too-early.png`.)
8. Click `Thêm quỹ`, then `Tạo quỹ` with the name empty; then type `Quỹ: mới` and click `Tạo quỹ` (T-229).
- You should see: first "Hãy gõ tên quỹ rồi bấm Tạo quỹ."; then the name-characters sentence ending "Hãy sửa rồi bấm Tạo quỹ lại." (Seen in `tests/e2e/money.spec.ts`.)
9. In Obsidian make two fund files that merge into each other (`Vòng A`: Thu 100, `chuyen_vao: Vòng B`; `Vòng B`: Thu 10, `chuyen_vao: Vòng A`, both with a `dong`), then open each under `Quỹ đã gộp` (T-229).
- You should see: `Vòng A` shows `Số đã gộp` `100 đ`, `Vòng B` shows `10 đ` (each only its own money), each with "Quỹ này và một quỹ khác đang gộp vào nhau (do sửa tay) nên số tiền gộp chưa được tính vào quỹ nào. Hãy sửa dòng chuyen_vao của quỹ này trong Obsidian."; the report's "Các quỹ khác" shows 100 đ and 10 đ; no file is written. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-229/fund-loop.png`.)
10. In Obsidian merge three funds by hand on 2026-04-10: one with `chuyen_vao: Quỹ Tự trị` (Thu 700), one with `chuyen_vao: Không Có Quỹ Này` (Thu 900), one with `chuyen_vao: tu-tri` and `dong: "10-04-2026"` (Thu 300) (T-229).
- You should see: on `Quỹ Tự trị` Tháng 4's `Gộp quỹ` shows `700 đ` with "Gộp từ quỹ Tay Một: +700 đ (ngày 2026-04-10)", and that fund says "Đã gộp vào Quỹ Tự trị ngày 2026-04-10." with no warning; the fund with the unknown name warns that its money "chưa được tính vào quỹ nào" and to fix `chuyen_vao`; the fund with the unreadable day warns that its money "chưa được tính vào Quỹ Tự trị" and to fix `dong`. (Seen in `tests/e2e/money.spec.ts`; screenshot `test-results/evidence/T-229/fund-bad-merge-day.png`.)
11. In Obsidian give an open fund a line `thu: 1.5`, then click `Gộp quỹ` and `Gộp quỹ` in the question (T-229). (From the code and `tests/core/funds.test.ts`, not seen on screen.)
- You should see: "Quỹ có một khoản ứng dụng không đọc được nên chưa gộp được (số tiền sẽ bị thiếu). Hãy sửa khoản đó trong Obsidian rồi gộp lại. Chưa có gì được ghi."; the file is unchanged.

US3, report and dashboard show the balances:
1. Click `Báo cáo năm` (2026).
- You should see: Đầu kỳ and Cuối kỳ equal to the page's; Từng tháng with Đầu kỳ, Thu, Chi, Gộp quỹ, Cuối kỳ; "Các quỹ khác" with one row `Lễ Cảm Tạ 2026` … `Đang mở`. `Lưu báo cáo` saves the same text the core gives. (Seen in `tests/e2e/money-report.spec.ts`.)
2. Open the dashboard with `window.__setToday('2026-11-15')`.
- You should see: the money tile shows `Thu tháng 11`, `Chi tháng 11`, `Còn lại` (Thu − Chi) and `Cuối kỳ`, the last equal to the page's cuối kỳ of tháng 11/2026 (T-228 brought `Còn lại` back). (Seen in `tests/e2e/money-tile.spec.ts`.)
3. With the merge of step US1 7 (and later the broken `2027.md` of step US1 8), open the dashboard with `window.__setToday('2028-01-15')`.
- You should see: the tile's `Cuối kỳ` counts the 2027 merge; with `2027.md` broken it is `5 đ` (the chain starts again at 0), the same rule as the page and the report. (Seen in `tests/e2e/money-tile.spec.ts`.)

Open questions 4 to 12 in `docs/plans/money.md` list what the code does in the GOAL edge cases. Settled: 4 (an early merge day, US2 step 7), 8 (a hand-made loop, US2 step 9) and 11 (an unknown `chuyen_vao` or merge day, US2 step 10 and US1 step 9) by T-229 and T-234; 7 (a merge in a year with no file, US1 step 7) and 9 (a broken year file, US1 step 8) by T-228. Still open: 5 and 6 (a negative or 0 remainder), 10 (the tháng 1 sentence) and 12 (small gaps; 12(a) fixed by T-239, T-243 and T-246: `Dùng số tính` clears only a balance that reads, a value in the file the app cannot read is never cleared or saved as a number, a hand-typed `120.000` reads as 120.000 đ in every money field, and a box the pastor did not type follows the file, US1 steps 6b to 6e).

### Plan 7, US1: Monthly Thu and Chi (built, T-205)
The fake church has `Tài chính/2025.md` (all 12 months) and `Tài chính/2026.md` (January to November), with notes on 4 months of 2026.
1. Click `Tài chính` in the rail.
- You should see: `Năm` with 2026 chosen (the list holds 2026 and 2025) and `Năm mới`; Đầu kỳ, Tổng thu, Tổng chi, Còn lại (Thu − Chi, back since T-228) and Cuối kỳ of 2026; four switches `Thu`, `Chi`, `TB Thu`, `TB Chi`, all on; the graph with 11 Thu bars, 11 Chi bars and a dashed line for each average, with `T1` … `T12` under it; and a table of 12 months: Tháng, Đầu kỳ, Thu, Chi, Gộp quỹ, Cuối kỳ, Ghi chú, `Lưu` (since `5ebfdbd`; the Đầu kỳ and Cuối kỳ boxes are empty and show the worked-out number in grey). The boxes show numbers like `65.918.000`. Choosing 2025 shows 12 bars of each. Looking and leaving writes nothing.
2. In the row `Tháng 12` type Thu `52.400.000`, Chi `41 200 000` and a note, then click that row's `Lưu` (or press Enter in a Thu or Chi box).
- You should see: "Đã lưu." beside `Lưu` and Tổng thu grows by 52.400.000 đ. The file `Tài chính/2026.md` gets only the December entry and the note under `## Tháng 12`; every other month's lines stay exactly as they were; one log line `Sửa tài chính tháng 12/2026`. `Lưu` again with nothing changed writes nothing.
3. Type `52,4tr`, `-5`, `1.5` or `52.400.000 đ` in a Thu box and click `Lưu`.
- You should see: "Hãy nhập số tiền bằng đồng, ví dụ 52400000" under the row, and nothing saved. A note with a line starting `## ` is refused with its own sentence.
4. (Hand edit) In Obsidian write `thu: 52400000.5` for March, then open `Tài chính`.
- You should see: the Thu box of Tháng 3 shows `52400000.5` with "Số 52400000.5 trong tệp không phải số đồng nguyên nên chưa được tính. …" under the row, and it is left out of Tổng thu. Changing only that month's note and clicking `Lưu` is refused ("Hãy nhập số tiền bằng đồng…") until the Thu box holds a whole number, so the hand-typed value is never dropped quietly. The same holds for `thu: 812.347` (a decimal that looks like 812.347 đ): `Lưu` is refused and it is not rewritten as 812347 (T-243). A line like `thu: 52.339.000   # ghi tay` keeps its comment when only the note is saved.
5. Click `Thu` and `TB Chi`, then close and open the app.
- You should see: the Thu bars and the Chi average line hide at once and are still hidden after the restart (the switches show not pressed); the Hub file `_app\settings\<church id>.json` holds `"money": {"show": {"thu": false, "chi": true, "avgThu": true, "avgChi": false}}`. Nothing is written in the church folder. With all four off the graph says "Chưa có số liệu."
6. Click `Năm mới`.
- You should see: a box `Năm mới` holding 2027 and `Mở`. `27` is refused ("Năm chưa đúng. Hãy gõ năm có 4 chữ số, ví dụ 2027."). `2027` opens 12 empty rows, Tổng thu `0 đ`, "Chưa có số liệu."; no file is made until the first `Lưu`, which makes `Tài chính/2027.md`.
7. Type in a row, then click another rail item.
- You should see: "Bỏ chữ chưa lưu?" with `Ở lại` and `Bỏ và rời đi`. If the year file was changed in Obsidian after you started typing, `Lưu` is refused once with "Ghi chú vừa được sửa bên ngoài ứng dụng…"; your typed text stays, and `Lưu` again saves it.

### Plan 7, US2: Money on the dashboard (built, T-206)
1. Open the fake church. In DevTools run `window.__setToday('2026-11-15')` (or use a real month that has numbers).
- You should see: the `Tài chính` tile (1×1) shows `Thu tháng 11`, `Chi tháng 11`, `Còn lại` and `Cuối kỳ` (`Còn lại` back since T-228; the test checks it equals the page's cuối kỳ of tháng 11/2026) with their amounts, and below them a small graph of the year with the same switches as the page (a switch turned off on the page is off here too). The numbers, the graph and `Xem tất cả` fit inside the tile at 1280 and 3840 wide. `Xem tất cả` opens the Tài chính page. (Seen in `tests/e2e/money-tile.spec.ts`; screenshot `evidence/T-206/tile-nov-2026.png`.)
2. Run `window.__setToday('2026-12-15')` (December 2026 has no numbers in the fake church).
- You should see: "Chưa nhập tháng 12" and a `Nhập ngay` button; the year's graph still shows. A value typed in the file as `52400000.5` still counts as no value.
3. In Obsidian (or any editor) add December's `thu` and `chi` to `Tài chính\2026.md` and save.
- You should see: within 2 seconds, without a restart, the tile shows `Thu tháng 12`, `Chi tháng 12`, `Còn lại` and `Cuối kỳ` (the test writes 61.000.000 and 45.500.000 and sees the Chi, `Còn lại` 15.500.000 đ and the cuối kỳ of tháng 12 worked out from the files).
4. Back in a month with no numbers, click `Nhập ngay`.
- You should see: the Tài chính page on that year with the keyboard focus in that month's Thu box, scrolled into view. In a year with no file yet (e.g. January 2027) it opens that year with 12 empty rows and writes nothing until you press `Lưu`.
5. Save December with Thu `999.999.999.999` and Chi `0` (then Thu `0` and Chi `999.999.999.999`), on the 1×1 tile and on a 1×2 tile, at 1280 and 3840 wide.
- You should see: every amount whole on one line, never cut with "…"; when the four do not fit side by side, `Còn lại` and `Cuối kỳ` move to the next line and the graph gets smaller, staying above `Xem tất cả`. (Seen in `tests/e2e/money-tile.spec.ts`, which also checks 1366, 1920 and 2560; screenshots `evidence/T-218/`.)

### Plan 7, US3: Year-end report (built, T-207)
1. On the Tài chính page (year 2026) click `Báo cáo năm`.
- You should see: the page `Báo cáo năm` with the rail still marking `Tài chính`; the heading "Báo cáo tài chính 2026", `Lưu báo cáo`, Đầu kỳ, Tổng thu, Tổng chi, Còn lại and Cuối kỳ (Đầu kỳ and Cuối kỳ since `5ebfdbd`); the graph with all four marks (11 Thu bars, 11 Chi bars, both average lines) even if switches are off on the Tài chính page; "Từng tháng" with 12 rows and the columns Đầu kỳ, Thu, Chi, Gộp quỹ, Cuối kỳ (December empty); "Các quỹ khác" with `Lễ Cảm Tạ 2026` … `Đang mở`; "Ghi chú các tháng" with the 4 notes as written; and "So với năm 2025": Tổng thu, Tổng chi and Còn lại for 2025 and 2026 with the difference (`+` or `-`) and a whole percent, then "Năm 2026 có số liệu 11 tháng, năm 2025 có 12 tháng." Opening the report writes nothing. (Screenshot `evidence/T-207/report-2026.png`.) An amount in a file that the app cannot read (for example `thu: 812.347`) is named in a box above the numbers, and in the saved report under `## Số chưa được tính`.
2. Click `Lưu báo cáo`, then click it again.
- You should see: "Đã lưu."; the file `Tài chính/Báo cáo 2026.md` holds the report text ending with "Xem biểu đồ trong ứng dụng Church Manager." and there is one log line `Lưu báo cáo tài chính 2026`. The second click says "Báo cáo không có gì mới." and writes nothing (no new log line). `2026.md` and `2025.md` stay byte for byte the same.
3. Edit `Báo cáo 2026.md` in Obsidian, then click `Lưu báo cáo`.
- You should see: the question "Đã có Báo cáo 2026.md khác với báo cáo này. Thay bằng báo cáo mới?" with `Huỷ` (focused) and `Thay báo cáo`. `Huỷ` or Escape leaves the file as you edited it. `Thay báo cáo` replaces the text, keeps any frontmatter you added at the top, says "Đã lưu." and writes one log line. (Screenshot `evidence/T-207/report-replaced.png`.)
4. Open the report for 2025, and for a new year (`Năm mới` 2027, then `Báo cáo năm`).
- You should see: 2025 has no "So với năm 2024" part. 2027 says "Năm 2027 chưa có số liệu." with no `Lưu báo cáo`, and no file is made. A year file whose `thang` is not a map shows "Tệp Tài chính/2026.md có phần số liệu không đúng dạng…" and no `Lưu báo cáo`.
5. Fill every month with Thu `999.999.999.999` (and a year before with Chi at that amount), at 1280 and 3840 wide.
- You should see: Tổng thu `11.999.999.999.988 đ` and every amount in the tables whole on one line, nothing cut, nothing scrolling sideways. (Seen in `tests/e2e/money-report.spec.ts`, which also checks 1366, 1920 and 2560; screenshots `evidence/T-207/report-big-1280.png`, `report-big-3840.png`.)

### Plan 6, US1: Mark who needs a visit, and log visits
The fake church has 300 visits spread over the two years before today (about 6 in 10 to families) and 12 notes marked "Cần thăm" (8 people, 4 families; reasons `Bệnh`, `Mới đến`, `Ngưng nhóm` and one in the pastor's own words).
1. Click `Thăm viếng` in the rail.
- You should see: `Ghi lần thăm`, then `Cần thăm` (every marked person and family, oldest mark first: the name, "· Gia đình" after a family, the reason, `từ <ngày>`, and `Ghi lần thăm` on each row), then `Các lần thăm` (every visit, newest first: Ngày, Thăm, Loại, Đi cùng, Ghi chú). A visit file whose date is not a real day or is after today is listed apart under `Lần thăm có ngày chưa đúng` with "Ngày chưa đúng. Hãy sửa tệp Thăm viếng/<tên tệp>.md trong Obsidian." (or "Ngày ở tương lai. …", "Ghi chú có lỗi. …" for a file whose top part is broken), and is never counted; that part is hidden when there is none.
2. Open a person's page (or a family's page). In the `Cần thăm` box click `Đánh dấu cần thăm`, choose `Bệnh` (or `Mới đến`, `Ngưng nhóm`, or `Khác` and type your own reason), click `Lưu`.
- You should see: "Cần thăm: Bệnh (từ <hôm nay>)" with `Sửa lý do` and `Bỏ đánh dấu`; the file gets `can_tham` (`ly_do`, `tu`) as its last key, and every other key stays; the person is listed under `Cần thăm` on `Thăm viếng` with the reason; the log line `Đánh dấu cần thăm [[<tên>]]: Bệnh`. `Khác` with an empty reason says "Hãy gõ lý do cần thăm, tối đa 200 chữ cái." `Bỏ đánh dấu` takes the mark off at once (no question) and the log line keeps the old reason: `Bỏ đánh dấu cần thăm [[<tên>]] (<lý do>)`.
3. In the `Các lần thăm` box of that page click `Ghi lần thăm`.
- You should see: the `Thăm viếng` page with the form filled in: `Ngày` today, `Thăm ai` the person, `Loại` the first kind, and an unticked `Giữ đánh dấu` (shown whenever saving would take off a mark, with the line "Lưu sẽ bỏ đánh dấu cần thăm: <tên> (<lý do>), …." naming each one). Add a name in `Đi cùng` with `Thêm` (`Bỏ` takes it off), choose `Bệnh viện`, type `Cầu nguyện chung`, click `Lưu`: "Đã ghi lần thăm." and a `Ghi chú riêng` box for this visit (what you type there is saved in the Hub, `private\<church id>\Thăm viếng\…`, never in the church folder). Click `Xong`: you are back on the person's page, the mark is gone, and the visit is the first row of `Các lần thăm`. The notes folder has `Thăm viếng\<hôm nay> <tên>.md` with `ngay`, `tham`, `nguoi_di`, `loai` and the short note; the log line is `Ghi lần thăm [[<tên>]]; bỏ đánh dấu cần thăm [[<tên>]] (Bệnh)` (`Ghi lần thăm [[<tên>]]` alone when no mark came off; the short note and the private note are never in the log).
4. Mark the person again and log a second visit today with `Giữ đánh dấu` ticked.
- You should see: a new file `… <tên> (2).md`, and the mark still there.
5. On the `Thăm viếng` page click `Ghi lần thăm`, and try a date after today, `2026-13-01`, or a name that is not in the list.
- You should see: "Ngày này chưa tới…", "Ngày chưa đúng…" or "Hãy chọn một người hoặc một gia đình có trong danh sách.", and nothing saved. Escape or `Huỷ` on a form you typed in asks "Bỏ chữ chưa lưu?" first; `Bỏ chữ đã gõ` closes the form and the focus goes back to `Ghi lần thăm`. On a form you did not type in, they close it at once.
6. Open a family's page.
- You should see: its own `Cần thăm` box, and `Các lần thăm` with the visits to the family and to each current member, newest first (a member's name shows in the Thăm column). A person's page lists the visits to that person and to their current family.
7. Log a visit, type something in `Ghi chú riêng`, and click `Xong` (or click another rail item) before `Lưu ghi chú riêng`. Do the same on a family's page.
- You should see: "Bỏ chữ chưa lưu?" with `Ở lại` (or Escape), which keeps the text, and `Bỏ chữ đã gõ` (`Bỏ và rời đi` on the family page), which drops it. After `Lưu ghi chú riêng`, `Xong` closes with no question.
8. Have a marked person's file open in a program that stops others writing it (for example Word), then `Ghi lần thăm` for that person and `Lưu`.
- You should see: "Chưa có gì thay đổi. Một chương trình khác đang mở <tên>. Hãy đóng chương trình đó rồi thử lại." and no visit file. Close that program and click `Lưu` again: one visit file, one log line, the mark gone.
9. On the `Danh sách` page hide every `Loại thăm`, then try `Ghi lần thăm`.
- You should see: "Chưa có Loại thăm nào để chọn. Hãy hiện ít nhất một loại trong trang Danh sách rồi bấm Lưu." and nothing saved.
10. In `Ghi lần thăm` type a name in `Đi cùng` and click `Lưu` without `Thêm`.
- You should see: a name in the list is saved as a companion (`nguoi_di` in the file). A name not in the list stops the save with "Tên trong ô Đi cùng không có trong danh sách Người. Hãy chọn một người trong danh sách, hoặc xoá tên đó, rồi bấm Lưu." and nothing is saved.
11. Type something in the `Ghi lần thăm` form, then click another rail item.
- You should see: "Bỏ chữ chưa lưu?" with `Ở lại` (or Escape), which keeps the text, and `Bỏ và rời đi`, which drops it and leaves.
12. Give a note a `Cần thăm` reason of 200 letters with no spaces (by hand in Obsidian).
- You should see: on `Thăm viếng` and on the person's page the reason wraps inside its column; the names stay on one line and the page does not scroll sideways. In the `Cần thăm` table every other name, date and `Ghi lần thăm` button also stays on one line, from 1280 to 3840 wide.
13. Mark a family `Mới đến` and one of its current members `Bệnh`, then `Ghi lần thăm` for that member.
- You should see: "Lưu sẽ bỏ đánh dấu cần thăm: <member> (Bệnh), <gia đình> (Mới đến)." above `Giữ đánh dấu`; ticking it changes the line to "Đánh dấu cần thăm được giữ: …". After `Lưu` without the tick both marks are gone, a family the person has left keeps its mark, and the log line names both: `Ghi lần thăm [[<member>]]; bỏ đánh dấu cần thăm [[<member>]] (Bệnh), [[<gia đình>]] (Mới đến)`. A visit to a member who has no mark of their own still shows the line and the tick box for the family's mark.
14. On `Cài đặt` choose `Tính theo` `Gia đình`, mark a family and one current member, then `Ghi lần thăm` for the family.
- You should see: the line names the family and that member; after `Lưu` both marks are gone, a past member (`Thành viên cũ`) keeps theirs. Counting by `Người`, a visit to the family takes off only the family's own mark. If one of those files is held by another program, nothing is saved, or "Đã lưu một phần…" and `Lưu` again finishes it with one log line.

### Plan 6, US2: Choose the weekly number, and "Thăm tuần này"
1. Click `Cài đặt` (the last item in the rail). Under `Thăm viếng`, set `Số lần thăm mỗi tuần` to `3` and `Tính theo` to `Gia đình`, click `Lưu` (or press Enter in the number box). Close and open the app, then click `Cài đặt` again.
- You should see: "Đã lưu." beside `Lưu`; the first time the boxes show the defaults `2` and `Người`. After the restart the box shows `3` and `Gia đình` is chosen. The Hub file `_app\settings\<church id>.json` holds `care` with `perWeek: 3, mode: "gia_dinh"`; nothing is written in the church folder and no log line is added. Other keys in that file are kept. A number that is not a whole number from 1 to 20 (`0`, `21`, `2.5`, `1,5`, empty) says "Số lần thăm mỗi tuần chưa đúng. Hãy gõ một số nguyên từ 1 đến 20." and saves nothing.
- If that settings file was broken (not a JSON object), the app moves it aside to `<church id>.broken-<ngày-giờ>.json` in the same folder, unchanged byte for byte, uses the defaults, and the page says "Tệp cài đặt của Hội Thánh này bị lỗi nên ứng dụng đã cất nó sang <tên tệp> trong thư mục Hub (_app\settings) và dùng cài đặt mặc định. Không có gì bị xoá. Hãy chọn lại cài đặt rồi bấm Lưu." until the app is closed. The same happens when the file breaks while the app is open and you click `Lưu`: the broken file is moved aside, your new values are saved, and the page shows that sentence. A file saved with a BOM by a Windows editor is read normally. When the file cannot be read (for example a folder in its place), `Lưu` saves nothing and shows the general sentence; once it can be read again, `Lưu` keeps the week's `Để tuần sau` names in the file. The `Tính theo` radio buttons are small round buttons. (Seen in `tests/e2e/settings.spec.ts`.)
2. Go to the dashboard.
- You should see: the "Thăm tuần này" tile (painted band, the title on it) with progress such as `0/3 đã thăm` (`3` is the number you set in step 1), then this week's names, marked ones first with the reason under the name (a reason borrowed from a family or a member shows its source, e.g. "Bệnh (Trần Thị Bình)"), then whoever has not been visited the longest; beside each name `Ghi lần thăm` and `Để tuần sau`. In the default 1×1 tile the list scrolls inside the tile. The rail no longer has a "Thăm tuần này" item; the tile's `Xem tất cả` opens `Thăm viếng`.
3. Click `Ghi lần thăm` beside the first name, then `Lưu` and `Xong`.
- You should see: the visit form with `Thăm ai` filled in for that name; after `Xong` you are back on the dashboard, the progress goes up by one (for example from `0/3` to `1/3`) and that name has left the list.
4. Click `Để tuần sau` beside a name.
- You should see: the next name takes its place at once. The Hub file `_app\settings\<church id>.json` has `care.skipped` with that name and this week's key (e.g. `2026-W49`). Nothing is written in the church folder.
5. Leave the app open past Monday 00:00 (the test moves the screens' clock to next Monday with `window.__setToday`).
- You should see: the tile starts again at `0/3` (`3` is the number you set in step 1) without restarting (the real clock is checked every minute), and a name moved with `Để tuần sau` can come back. When the week's number is reached the tile says "Đã đủ số lần thăm tuần này."; with nobody to visit, "Chưa có ai để thăm.". With `Tính theo` `Gia đình`, a family is one row (its name opens the family page). (Seen in `tests/e2e/care-week.spec.ts`.)

### Plan 6, US3: Three small fixes
1. With only ended terms in `Ban Chấp sự`, look at the dashboard, then click `Ban Chấp sự` in the rail.
- You should see: the tile and the page both say "Chưa có nhiệm kỳ nào đang chạy". With no term at all, both say "Chưa có nhiệm kỳ nào.". (Seen in `tests/e2e/bcs.spec.ts`.)
2. Click `Người`, `Tất cả`, scroll down, open a person, click `Quay lại`.
- You should see: `Tất cả` still pressed and the same row in view. Going away by the rail and back to `Người` keeps the filter and the search text too, until you leave the church. (Seen in `tests/e2e/deacon-mark.spec.ts`.)
3. Take a term file whose rename stopped part-way (file `Nhiệm kỳ 2025-2027.md`, but `ten: Nhiệm kỳ 2026-2028`, months 2026-01 to 2028-01), open it, `Sửa ngày` to 2027-01 and 2029-01, `Lưu`.
- You should see: only `Nhiệm kỳ 2027-2029.md` in the folder, with `ten: Nhiệm kỳ 2027-2029`; no term file has a name that differs from its `ten`. (Seen in `tests/e2e/bcs.spec.ts` and `tests/core/bcs-edit.test.ts`.)

### Plan 5: The deacon mark
The fake church's current term is `Nhiệm kỳ 2025-2027` (counted from today).
1. Click `Người` in the rail, then `Tất cả`.
- You should see: the names of the current term's deacons drawn in the deacon colour, and "Chấp sự" when you rest the mouse on one. Resting the mouse on any name underlines it and keeps its colour. Former deacons look like everyone else here. The same mark shows wherever a name is listed: the `Thành viên` column of `Gia đình`, a family's member table and its `Chưa tin Chúa` line, a Chi phái's `Theo người`, the dashboard tile and the Ban Chấp sự pages. Its final look comes with design step D3.
2. Scroll down and click a current deacon's name.
- You should see: their page start at the top, even when the name was far down the list. Under the name: "Chấp sự (Nhiệm kỳ 2025-2027)". A former deacon's page shows a small "Từng là Chấp sự" instead; anyone else shows neither.
3. Click `Quay lại`.
- You should see: the People list again, `Tất cả` still pressed, at the same row.
4. In Obsidian, take a deacon out of the current term (or add one) and save.
- You should see: the mark follow at once, without restarting the app.


### Plan 5: Ban Chấp sự
The fake church has 3 terms, `Nhiệm kỳ 2021-2023`, `2023-2025` and `2025-2027` (counted from today: in 2027 they move on by two years), each with 9 to 11 deacons, a Thư ký and a Thủ quỹ; 2 to 4 people change between terms.
1. Look at the dashboard (a new church, or a church whose layout was never changed).
- You should see: a `Ban Chấp sự` tile with the current term's name, `Thư ký: <tên>`, `Thủ quỹ: <tên>` (or "Chưa có Thư ký" / "Chưa có Thủ quỹ"), "<n> Ủy viên", and "Nhiệm kỳ sắp hết" from the month before the term ends. With no term at all it says "Chưa có nhiệm kỳ nào."; with terms but none running, "Chưa có nhiệm kỳ nào đang chạy" (the page's own sentences). A church whose layout was saved before keeps it: click `Sửa bố cục`, make `Tài chính` 1×1, then `Thêm ô`, `Ban Chấp sự`.
2. Click `Xem tất cả` on the tile (or `Ban Chấp sự` in the rail).
- You should see: the current term's name, "Từ <tháng> đến <tháng>", the members by position (Thư ký, Phó thư ký, Phó thư ký 2, Thủ quỹ, Phó thủ quỹ, Phó thủ quỹ 2, then Ủy viên by name), "Nhiệm kỳ sắp hết (đến <tháng>)" when due, "Chưa có Thư ký" / "Chưa có Thủ quỹ" when a position is empty, the notes, and `Các nhiệm kỳ` (every term, newest first; click one to see it). With no running term it shows the latest one and "Chưa có nhiệm kỳ nào đang chạy"; with no term at all, "Chưa có nhiệm kỳ nào.". When two terms both run today it warns "Có nhiệm kỳ khác trùng ngày với nhiệm kỳ này…" and shows the one that started last. A term whose months are not `YYYY-MM` says "Ngày chưa đúng, hãy bấm Sửa ngày" (step 6); a broken term note says "Ghi chú có lỗi…".
3. Click `Nhiệm kỳ mới`.
- You should see: `Từ tháng` filled with the latest term's end, `Đến tháng` two years later, and a ticked box `Chép Chấp sự từ <nhiệm kỳ>`. Click `Lưu`: a new file `Ban Chấp sự\Nhiệm kỳ <YYYY>-<YYYY>.md` with the same deacons and positions, the page shows it (focus on its name), and the log has `Lập nhiệm kỳ: [[<nhiệm kỳ>]]`. Earlier terms are not changed. A month like `2027-13` says "Tháng chưa đúng…"; an end not after the start says "Tháng kết thúc phải sau tháng bắt đầu…"; a name already used says "Đã có một nhiệm kỳ (hoặc một ghi chú khác) cùng tên…"; nothing is saved. Escape or `Huỷ` closes the form and the focus goes back to `Nhiệm kỳ mới`.
4. Click `Ban Chấp sự` in the rail again.
- You should see: still the running term; the new one shows here by itself once its first month comes.
5. Click `Các đời Chấp sự`.
- You should see: every person who was ever in a term, once, with their terms newest first; the people of the newest term first. Click a name to open the person, or a term to open it.
6. Open a term and click `Sửa ngày`. Change only the months (for example `2025-03`), click `Lưu`.
- You should see: the new months, the same file name, and the log line `Sửa ngày [[<nhiệm kỳ>]]: <từ> → <đến>`. Change the years instead (for example `2026-01` and `2028-01`): a term named by the app (`Nhiệm kỳ 2025-2027`) gets the new name (`Nhiệm kỳ 2026-2028`), its file is renamed and every `[[link]]` to it follows, the log also has `Đổi tên <cũ> → <mới>`, and the focus goes to the term's name. A term you named yourself keeps its name. A name another note already has says "Đã có một nhiệm kỳ (hoặc một ghi chú khác) cùng tên…" and nothing is saved. If the term is changed in Obsidian while this form is open, `Lưu` says "Ghi chú vừa được sửa bên ngoài ứng dụng…" and writes nothing; a second `Lưu` saves on top of the new copy. Escape or `Huỷ` closes the form.
7. Click `Thêm Chấp sự`, pick a person, pick `Thư ký`, click `Lưu`.
- You should see: the person in the table as Thư ký, "Chưa có Thư ký" gone, and the log line `Thêm Chấp sự [[<người>]] vào [[<nhiệm kỳ>]]: Thư ký`. If someone else was Thư ký, they become Ủy viên and the log line ends `([[<người đó>]] thành Ủy viên)`. Someone already in the term says "<tên> đã có trong nhiệm kỳ này."; a name not in `Người` says "Hãy chọn một người có trong danh sách Người.".
8. Click `Đổi vị trí` on a row, pick another position, click `Lưu`.
- You should see: the new position (the old holder of that position becomes Ủy viên), the log line `Đổi vị trí [[<người>]] trong [[<nhiệm kỳ>]]: <vị trí>`, and the focus back on that person's `Đổi vị trí`.
9. Click `Bỏ khỏi nhiệm kỳ` on a row.
- You should see: "Bỏ <tên> khỏi <nhiệm kỳ>? Các nhiệm kỳ khác vẫn giữ người này." with `Bỏ` and `Huỷ`, the focus on `Huỷ`. `Huỷ` or Escape changes nothing. `Bỏ` removes the person from this term only, with the log line `Bỏ [[<người>]] khỏi [[<nhiệm kỳ>]]`.
- In every one of these saves, lines you wrote by hand in Obsidian stay as they were: other deacons (also ones written as a plain `- "[[Tên]]"`), comments and fields the app does not know. A broken term note has none of these buttons.

### Plan 5: Ministries (Ban ngành)
The fake church has 5 age ministries (`Thiếu nhi` 6–11, `Thiếu niên` 12–17, `Thanh niên` 18–35, `Trung niên` 36–59, `Cao niên` 60–120) 2 gender ministries (`Ban Nam giới`, `Ban Phụ nữ`, from 18; one person is in the wrong one) and 2 functional ones (`Ban Âm nhạc`, `Ban Tiếp tân`); 80 % of the church's people with a known age are in an age ministry, and 3 of them are in a ministry too young for them.
1. Click `Ban ngành` in the rail.
- You should see: `Ban theo tuổi` (each ministry with `<từ>–<đến> tuổi` and its number of current members, youngest first), `Ban theo giới tính` (`Nam` or `Nữ` and its number) and `Ban chức năng` (each with its number). A ministry note with broken YAML is under `Ghi chú có lỗi` and not counted.
2. Click `Thêm ban`. Type `Ban Sinh viên`, keep `Theo tuổi`, type `25` and `18`, click `Lưu`.
- You should see: "Độ tuổi chưa đúng…" and nothing saved. Type `18` and `25`, click `Lưu`: the ministry is listed with `18–25 tuổi` and 0 people, the file `Ban ngành\Ban Sinh viên.md` has `ten`, `loai: tuoi`, `tuoi_tu`, `tuoi_den`, and the log has `Thêm ban: [[Ban Sinh viên]]`. Choose `Chức năng` and the age boxes go away. Choose `Theo giới tính` and it asks `Giới tính` (required) and `Từ tuổi` (18 to start with). A name another note already uses (a person's name, `Thiếu niên`, also in other letter case) shows "Đã có một ban hoặc một ghi chú khác tên này…" and no file is made.
3. Click a ministry's name, for example `Thiếu niên`.
- You should see: `Ban ngành` marked in the rail, "Ban theo tuổi · 12–17 tuổi" (or "Ban chức năng"), the members table (Họ tên, Vai trò, Tuổi) with `Đổi vai trò` and `Rời ban` on each row, `Thêm người`, `Sửa độ tuổi` (age ministries only) and the notes.
4. Click `Thêm người`, pick a person, a role and leave `Từ ngày` empty, click `Lưu`.
- You should see: the person in the table; their file gets `ban_nganh` with `{ ten: "[[Thiếu niên]]", vai, tu: <this month> }` (no `vai` for `Ban viên`); log line `Thêm [[<người>]] vào [[Thiếu niên]]`. The same person again shows "<tên> đang ở trong ban này." The roles offered are `Ban viên`, `Trưởng ban`, `Phó ban`, `Thư ký`, `Thủ quỹ`, `Ủy viên` (a functional ministry: only `Ban viên` and `Trưởng ban`).
5. Click `Đổi vai trò` on a row, pick another role, click `Lưu`.
- You should see: the new role in the table; in the file the old entry keeps its dates and gets `den`, and a new entry is added; log line `Đổi vai trò [[<người>]] trong [[<ban>]]: <vai>`. A date before the entry's start shows "Ngày này sớm hơn ngày bắt đầu…".
6. Click `Rời ban` on a row, click `Lưu`.
- You should see: the row goes; the entry stays in the file with `den`; log line `[[<người>]] rời [[<ban>]]`.
7. Click `Sửa độ tuổi`, change the ages, click `Lưu`.
- You should see: the new range; log line `Sửa độ tuổi [[<ban>]]: <từ>–<đến>`. If the ministry note is changed in Obsidian while this form is open, `Lưu` says "Ghi chú vừa được sửa bên ngoài ứng dụng…" and writes nothing; a second `Lưu` saves on top of the new copy.
8. Open each age ministry of the fake church until one shows "<n> người không còn trong độ tuổi".
- You should see: the people whose age is outside the range (never someone with an unknown age), each with `Chuyển`. Click `Chuyển`: when one ministry fits their age they move at once (the old entry gets `den` this month, the new one starts this month as `Ban viên`), the alert goes, and the log has one line `Chuyển [[<người>]] từ [[<ban cũ>]] sang [[<ban mới>]]`. When two ministries fit, it asks with one `Chuyển sang <ban>` button each and `Huỷ` (Escape cancels too, and focus goes back to `Chuyển`). Someone whose entry starts after this month is refused with "Ngày này sớm hơn ngày bắt đầu …" and nothing is written. When none fits it says "Không có ban nào hợp tuổi". Someone who is already in the ministry they move to keeps that entry and its role; only the old one is closed.
9. Open `Ban Nam giới` and `Ban Phụ nữ`.
- You should see: "Ban theo giới tính · Nữ, từ 18 tuổi" (or Nam) and `Sửa giới tính`, which changes the gender and the age (log line `Sửa giới tính [[<ban>]]: <Nam|Nữ>, từ <tuổi> tuổi`). One of the two shows "1 người không hợp giới tính" with `Rời ban` for that person and no `Chuyển`. (Seen in `tests/e2e/ministries.spec.ts`.)
10. Break a ministry note in Obsidian (an open quote in `ten:`) and open it.
- You should see: "Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này." and no button that saves.

### Plan 5: Ban ngành on a person's page
1. Open a person who is in a ministry.
- You should see: a `Ban ngành` box with each current ministry, the role (`Ban viên` when none) and `từ <ngày>`; click the ministry's name to open its page. A ministry link with no note shows the name and "(chưa có ghi chú)".
2. Open a person with a known age who is in no age ministry (add one on the People page with a birth date, status `Tín hữu`).
- You should see: "Gợi ý: <ban>" and `Thêm vào ban`; click it and the person is in that ministry since this month, with the log line `Thêm [[<người>]] vào [[<ban>]]`. When two ministries fit, each has its own `Thêm vào <ban>` button. No suggestion for an unknown age or a person whose status has ended. A person with a known gender and age who is in no gender ministry gets a second "Gợi ý: <ban>" with `Thêm vào <ban>`.

### Plan 4: The Families list (Gia đình)
1. Open the fake church and click `Gia đình` in the rail.
- You should see: `<n> gia đình` (families with at least one current member), a search box and the list of families with their Chi phái, members and address.
2. Type `tran` (no accents) in the search box.
- You should see: only families whose name, address or a member's name has `Trần` (or `Trang`…); the list changes at once. A word that finds nothing says so.
3. Scroll down to `Gia đình cũ`.
- You should see: families where every member has left (on the fake church this is often empty; a family file whose members all have `den` shows here and is not counted).
4. Click `Lập gia đình mới`. Type a name, pick a `Chi phái`, then type a person's name in `Thành viên đầu tiên` (pick from the list) and choose a `Vai trò`. Leave `Từ ngày` empty.
- You should see: `Lưu` stays grey until the name, a Chi phái and the first member are filled in. After `Lưu`, a new file `Gia đình\<tên>.md` with the Chi phái and the member since this month, the count goes up by 1, and a log line `Lập gia đình: [[<tên>]]`.
5. Do step 4 again with the same name.
- You should see: "Đã có một gia đình hoặc Chi phái tên này…" and the first file is not changed. The same sentence shows for a name another note already uses, for example `Chi phái 1` or a person's name, also in other letter case (`chi phái 1`), and no file is made. A name with a `:` (for example `Gia đình A: B`) shows "Tên không được có các ký tự…" and no file is made.
6. Look at `Chưa có gia đình`. (On the fake church everyone in the church has a family; add a person with status `Tín hữu` on the People page to see one here.) Click `Lập gia đình một người` next to the person.
- You should see: the form filled in with `Gia đình <họ tên>`, the person's address and the person as `Chủ hộ`; `Lưu` stays grey until you pick a Chi phái. After `Lưu`, the person leaves the `Chưa có gia đình` list; the person's own file is not changed.
6b. Close the app. In Obsidian (or Notepad), open a family file in `Gia đình\` and change `dia_chi: …` to `dia_chi: "12 Lê Lợi` (an open quote). Start the app and open `Gia đình` again.
- You should see: the family under `Ghi chú có lỗi` with the words "Ghi chú có lỗi"; its name is a button that opens its page, which says "Ghi chú có lỗi, hãy sửa trong Obsidian…" and has no button to change or save anything. It is not counted, not in the list and not under `Gia đình cũ`. `Chưa có gia đình` says "Chưa biết ai chưa có gia đình, vì có ghi chú gia đình bị lỗi…" and offers no `Lập gia đình một người`. In `Lập gia đình mới`, a member of that broken family (with no other family) typed in `Thành viên đầu tiên` gets a sentence saying the note is broken, and `Lưu` stays grey.

### Plan 4: A family's page
1. On `Gia đình`, click a family's name.
- You should see: the family page with `Gia đình` marked in the rail: `Chi phái: <tên>` (with "(Chi phái chưa có ghi chú)" when that Chi phái has no note yet), the address, the members table (Họ tên, Vai trò, Tuổi, Lớp, Trạng thái), "Chưa tin Chúa: …" when a current member is not yet a believer, `Thành viên cũ`, the shared notes and `Ghi chú riêng`.
2. Click `Thêm thành viên`, type a person who is already in the table, click `Lưu`.
- You should see: "<tên> đang là thành viên của gia đình này…" and nothing saved. Pick another person and a role, leave `Từ ngày` empty, click `Lưu`: the person is in the table, the file gets the member since this month, and the log line `Thêm thành viên [[<người>]] vào [[<gia đình>]]`.
3. Click `Rời gia đình` on a row, leave `Đến ngày` empty, click `Lưu`. (A date before the member's `tu`, here or in `Đổi Chi phái` and `Đổi Trưởng Chi phái`, shows "Ngày này sớm hơn ngày bắt đầu (từ …)" and saves nothing.)
- You should see: the row moves to `Thành viên cũ` with "đến <this month>"; the old entry stays in the file with `den`; log line `[[<người>]] rời [[<gia đình>]]`.
4. Click `Đổi Chi phái`, pick another one, click `Lưu`.
- You should see: the new Chi phái at the top; in the file the old entry keeps its dates and gets `den`, and a new entry is added; log line `Đổi Chi phái [[<gia đình>]] → [[<chi phái>]]`.
5. Click `Sửa`, change the address and the shared notes, click `Lưu`.
- You should see: the new address and notes; log line `Sửa gia đình [[<gia đình>]]`.
6. Type something in `Ghi chú riêng` and click `Lưu ghi chú riêng`.
- You should see: "Đã lưu."; the text is only in `<Hub>\private\<id>\Gia đình\<tên>.md`, never in the church folder or its log.
7. Click `Đổi tên`. Type `Chi phái 1`, a person's name, or `Chức vụ` (a note in `Danh sách`), and click `Lưu`.
- You should see: "Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi." and nothing changed. An empty name shows "Tên không được có các ký tự…" and nothing changes. If the file's `ten` differs from its file name (edited by hand), typing the file name and clicking `Lưu` puts `ten` right. Type a free name and click `Lưu`: the page shows the new name, the file and every `[[link]]` to the family follow, the private note follows, and the log has `Đổi tên <cũ> → <mới>`.
8. On `Danh sách`, rename the `Vai trò gia đình` item `Con`.
- You should see: every family file with that role (old members too) uses the new name, with one log line `Đổi tên vai trò gia đình Con → <mới>`.

### Plan 4: Families on a person's page
1. On a family's page, click a member's name.
- You should see: on the person's page a `Gia đình` box with the family's name (click it to open the family page), and `Gia đình trước đây` with each family the person has left, the role and the dates (`từ … · đến …`), or "Chưa có.". The `Địa chỉ` line shows the family's address.
2. Click `Sửa`.
- You should see: no `Địa chỉ` box; instead "Địa chỉ của <gia đình>: <địa chỉ>. Hãy sửa địa chỉ ở trang của gia đình." Saving the form does not change the person's own `dia_chi` in the file. A person in no family still has the `Địa chỉ` box, and the `Gia đình` box says "Chưa có gia đình.".
3. Close the app. In Obsidian, add the same person as a current member (no `den`) in a second family file. Start the app and open the person.
- You should see: "Đang ở 2 gia đình: <gia đình 1>, <gia đình 2>" with a link to each; both family pages list the person. The form shows the address of the first family by name.
4. Break the family file of a person as in step 6b of the Families list, and open that person.
- You should see: "Gia đình: ghi chú có lỗi <gia đình>" with a link to its page, not "Chưa có gia đình.".

### Plan 4: Chi phái
1. Click `Chi phái` in the rail.
- You should see: one row per Chi phái (`Chi phái 1` to `Chi phái 8` in the fake church) with its Trưởng Chi phái, the number of families and the number of people. Only current families and current members count (a person in two families of one Chi phái counts once). A Chi phái that a family links to but that has no note of its own is listed too, with "Chưa có ghi chú".
2. Click `Thêm Chi phái`, type `Chi phái 9`, click `Lưu`.
- You should see: `Chi phái 9` in the list with "Chưa có Trưởng" and 0 families; the file `Chi phái/Chi phái 9.md` has `ten` and `truong: []`; the log has `Thêm Chi phái: [[Chi phái 9]]`. Typing `chi phái 1` (a name another note uses) shows "Đã có một gia đình hoặc Chi phái tên này…" and nothing is written.
3. Click a Chi phái's name.
- You should see: its page with `Chi phái` marked in the rail, the Trưởng and `Các Trưởng trước`, and `Theo gia đình` (each family with its current members). Click `Theo người`: a table Họ tên, Tuổi, Sinh nhật, Lớp, Trạng thái. Click a column heading to sort by it; click it again to sort the other way. People with no birth date stay at the bottom.
4. Click `Đổi Trưởng Chi phái`, type a person's name, leave the date empty, click `Lưu`.
- You should see: the new Trưởng at the top, and the old one under `Các Trưởng trước` with `từ … · đến <this month>`. In the file the old entry gets `den` and a new entry is added; the log has `Đổi Trưởng Chi phái [[<chi phái>]] → [[<người>]]`.
4b. Close the app. In Obsidian (or Notepad), set a Chi phái file's Trưởng to one link, not a list: `truong: "[[<người>]]"`. Start the app and open that Chi phái, then do step 4 again.
- You should see: that person as the current Trưởng (not "Chưa có Trưởng"). After `Lưu`, they move under `Các Trưởng trước` and the file holds both as a list. The same holds for a family file whose `chi_phai` or `thanh_vien` is one link or one entry: the family page shows them, and `Đổi Chi phái` or `Thêm thành viên` keeps them.
5. Click `Sửa ghi chú`, type a note, click `Lưu`.
- You should see: the note under `Ghi chú chung`; the log has `Sửa Chi phái [[<chi phái>]]`.
6. Click `Đổi tên`, type a new name, click `Lưu`.
- You should see: the page under the new name; every family that links to it (old `chi_phai` entries too) now uses the new name; the log has `Đổi tên <cũ> → <mới>`. A name another note uses shows "Đã có ghi chú tên này…" and nothing changes.
7. Close the app. In Obsidian, change one family's open `chi_phai` entry to `"[[Chi phái Mới Lạ]]"`. Start the app and open `Chi phái Mới Lạ` from the list.
- You should see: "Chi phái này chưa có ghi chú…", the family under `Theo gia đình`, and a `Tạo ghi chú` button (no `Đổi tên`). Click it: the note is made and `Đổi tên` and `Đổi Trưởng Chi phái` appear.
8. Close the app. In Obsidian, break a Chi phái file (for example, open a quote `ten: "Chi phái 2` and do not close it). Start the app.
- You should see: in the list, "Ghi chú có lỗi" in its Trưởng column (its families still count). On its page: "Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này." and no button that saves.

### Plan 3: Move between pages with the rail
1. Open a church. Click `Người` in the rail on the left.
- You should see: the dashboard goes away and the People page titled `Người` shows, with `Người` marked in the rail.
2. Press `Alt+←` (or click `Quay lại`).
- You should see: the dashboard again, as you left it (an unsaved `Sửa bố cục` edit is still there).
3. Click a rail item that has no page yet, for example `Tuần này`.
- You should see: `Chưa có trang này.` and a `Về trang chủ` button that takes you back to the dashboard.
4. Press Tab from the top of the window.
- You should see: each rail item gets a visible outline in turn; Enter opens it.

### Plan 3: Find and add people (People page and tile)
1. Open the fake church and look at the `Người` tile on the dashboard.
- You should see: the big number counts only the people in the `Trong` group (`Tân tín hữu`, `Tín hữu`). Under it, `Thân hữu: N`. If someone in the `Trong` group has a birthday (day and month known) this week, Monday to Sunday, their names show under `Sinh nhật tuần này`; click a name to open that person's page. A broken person file still shows the yellow warning line. Click `Xem tất cả` to open the People page.
2. On the People page, look at the buttons next to the search box: `Trong` (chosen at the start), `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`.
- You should see: a table with `Họ tên`, `Tuổi / Lớp` (the school grade for children under 18), `Trạng thái`, `Điện thoại` (the first number), and above it how many people are shown. Each filter button changes the table at once.
3. Click `Tất cả`, then type `nguyen van` (no accents) in the search box.
- You should see: only people whose name has both `Nguyễn` and `Văn` (or `Vân`) in it. Searching also looks in the nickname and phone number. Type `zzzz`: the table is empty and a sentence says `Không tìm thấy ai với “zzzz”. Hãy gõ chữ khác hoặc bấm Tất cả.`
4. Click `Thêm người`. Type `Lê Thị Mai` in `Họ tên`, choose `nữ` in `Giới tính`, type `1990` in `Ngày sinh`, and click `Lưu`. (`Trạng thái` starts at `Khách`; you can pick another status.)
- You should see: the form closes and a new file `Người\Lê Thị Mai.md` with status `Khách` since this month; click `Đang đến` to see her in the table. The change log has a line `Thêm người Lê Thị Mai`.
5. Add `Lê Thị Mai`, born `1990`, again.
- You should see: a second file `Người\Lê Thị Mai (1990).md`; the first one is not touched.
6. Add `Lê Thị Mai`, born `1990`, a third time.
- You should see: a yellow box `Đã có người tên “Lê Thị Mai”. Hãy thêm một chữ ngắn để phân biệt.` and a box `Chữ ngắn để phân biệt`. Nothing is saved yet. Type `Q7` and click `Lưu`: the file `Người\Lê Thị Mai (Q7).md` is made. `Huỷ` closes the form without saving (if you typed something, it first asks `Bỏ chữ chưa lưu?`, as Escape does).
   By keyboard: Tab to `Thêm người` and press Enter; the cursor is in `Họ tên` at once. Escape closes the form and the focus goes back to `Thêm người`; if you typed something, it first asks `Bỏ chữ chưa lưu?`: `Ở lại` (or Escape) keeps your text and puts the cursor back where it was (for example on `Huỷ`), `Bỏ chữ đã gõ` closes the form.
7. Add a person named `../Lê Thị Mai` (or with a `\` in the name).
- You should see: the box `Họ tên và chữ phân biệt không được có dấu / hoặc \. Hãy sửa rồi bấm Lưu lại.` and nothing is saved anywhere.
8. Add a person named `a:b`, `.`, `..`, `CON` (or `PRN`, `NUL`, `COM1`, `LPT1`), or `Lê Thị Mai.` (a dot at the end).
- You should see: the box `Họ tên và chữ phân biệt không được có các ký tự : * ? " < > | [ ] # ^, không được kết thúc bằng dấu chấm, …` and nothing is saved.
9. Add a person with a name longer than 120 letters.
- You should see: `Họ tên quá dài. … tối đa 120 chữ cái. …` and nothing is saved.

### Plan 3: A person's page
1. On the People page click `Tất cả`, then click a person's name (or a name on the `Người` tile).
- You should see: the person's name, age (or school grade), status and since when; sections `Liên hệ`, `Công việc`, `Hội Thánh`, `Ngày đáng nhớ`, `Dòng thời gian` (statuses and milestones, newest first), `Ghi chú`, `Ghi chú riêng` and `Liên kết đến đây` (the notes that link to this person). `Người` stays marked in the rail; the person page itself is not in the rail.
2. Click `Sửa`. The cursor is in `Họ tên` at once (Escape closes the form). Every field can be changed: Họ tên, Danh xưng, Tên gọi, Giới tính, Ngày sinh, Ảnh, Điện thoại (one per line, `Nhà: 0901 234 567`), Email (one per line), Địa chỉ, Zalo, Facebook, Công ty, Chức danh, Phòng ban, Ngày đáng nhớ khác (one per line, `Ngày cưới: 2010-05-20`), Chức vụ, Người phụ trách, Người chăm sóc, Cách gặp, Trạng thái, Ghi chú chung. Change one and click `Lưu`.
- You should see: the page shows the change. In the file only the changed fields change; fields the app does not know stay where they were. The change log gets `Sửa người <tên>`. Phones, emails and dates you did not touch keep their exact text (a number like `0901234567` keeps its 0). Items the box cannot show as one line (for example a phone written without a label in Obsidian) are listed under the box and always kept, in their place. Changing only the label of a phone (or only the name of a date) keeps its number (or date) as written and anything else stored with it; changing only the number keeps the label. This also holds for a phone with no label, a date with no name, and a label with a colon in it: a changed line stays the same item, so the other things stored with it stay, even when you add or delete another line in the same save. A line that shares neither the label nor the number (or the name nor the date) of an old line is a new item: it takes nothing hidden from a line you deleted. Deleting one line and changing another in the same save keeps the kept line's own text (its 0, its comment). A line with only a date (`2010-05-21`) in `Ngày đáng nhớ khác` is saved as a date, a line with only words as a name. A file that holds an odd value such as `.inf` or `.nan` saves the same way. If a value is shared in Obsidian (`&x` / `*x`) and you change it, the changed field is written out as its own copy, with its own text (a phone keeps its 0); the rest of the file keeps its text, `&x` included. A phone or email written as one value, not a list, stays as it is until you add a line; then it becomes the first line, as written. A person with no status gets none unless you pick one; this also holds for a note whose top part is empty (`---` then `---`). Lines you type in `Ghi chú chung` take the file's own line ending (a file saved with Windows line endings, CRLF, keeps CRLF; lines you did not change keep theirs).
2b. Photo picker. First copy any photo into the church's `Ảnh & Video\Người\` folder (in `$env:TEMP\cm-fake\Hội Thánh <tên>\`). Click `Sửa`, then `Chọn ảnh…` beside the `Ảnh` box.
- You should see: a file dialog that opens in the `Ảnh & Video` folder and lists only pictures (jpg, jpeg, png, gif, webp, bmp, heic). Pick the photo: the box shows `Người/<photo name>`; click `Lưu` to save it. Click `Chọn ảnh…` and close the dialog with `Cancel`: the box does not change. Pick a picture outside `Ảnh & Video` (for example on the Desktop): the box does not change and the form says `Ảnh này không nằm trong thư mục Ảnh & Video của Hội Thánh…`. You can still type a path in the box by hand. The photo file itself is never copied, moved or deleted.
2c. The photo on the page (plan 8). Save `Người/<photo name>` in `Ảnh` as in 2b (a png or jpg that is really in `Ảnh & Video\Người\`).
- You should see: the round box at the top left of the person page shows the photo instead of the two letters. If `Ảnh` names a file that is not there, the two letters show (the last two words of the name, for example `VB` for Phan Văn Bạn).
2d. A photo folder outside the church folder (plan 8). Close the app, open `Vault\_app\church.json` in the church folder in Notepad and change `media` to a folder outside `Hội Thánh <tên>`, for example `"../../Ảnh ngoài"`; start the app.
- You should see: on the dashboard, above the tiles, `Thư mục ảnh của Hội Thánh này (dòng media trong tệp Vault\_app\church.json) nằm ngoài thư mục Hội Thánh, nên ứng dụng không mở và không hiện tệp nào trong đó. …`. Person pages show the two letters, never a photo from there. `Sửa` then `Chọn ảnh…` opens no file dialog and the form shows the same sentence. `church.json` is not changed by the app. Put `media` back to `"../Ảnh & Video"` and restart to undo. A `media` of `"."` (the `Vault` folder itself) or of a folder inside `Vault` (for example `"_app"` or `"Tài liệu"`) counts as outside too: `tests/main/files-escape.test.ts` asserts the app treats it the same way (not tried on screen).
3. Click `Sửa`, type something, then press `Alt+←` (or `Quay lại`, or a rail item) without saving.
- You should see: `Bỏ chữ chưa lưu?`. `Ở lại` (or Escape) keeps your typed text; `Bỏ và rời đi` leaves and drops it. The same question comes for a private note typed but not saved, and for every other form in the app (for example `Thêm mốc`, `Thêm Chi phái`, `Thêm ban`, `Sửa ngày`, `Danh sách`, `Cài đặt`). `Huỷ` (or Escape) in `Sửa`, `Đổi trạng thái`, `Thêm mốc` and `Tin Chúa` asks the same when you typed something (`Bỏ chữ đã gõ` closes the form); with nothing typed it closes at once. When a form on the Families, Chi phái, family, Chi phái list or person page closes (`Huỷ`, Escape, `Bỏ chữ đã gõ` or `Lưu`), the cursor is back on the button that opened it; if `Lưu` took that button away (for example `Rời gia đình` or `Tin Chúa`), it is on the first button above the form. (Seen in `tests/e2e/form-focus.spec.ts`.) `Lưu` is greyed out while it saves, so a double click saves once. The line under the name reads like `36 tuổi · Tín hữu từ 1996`. Closing the window (X, Alt+F4) or Ctrl+R with typed text shows a Windows box "Bỏ thay đổi chưa lưu?": `Ở lại` keeps the window and the text. `Thêm người`, the family forms, the Chi phái forms and a fund line ask before you leave the page too. (Seen in `tests/e2e/unsaved.spec.ts`.)
4. Change the name (for example `Lê Thị Mai` to `Lê Thị Mai Anh`) and click `Lưu`.
- You should see: the file is renamed to `Người\Lê Thị Mai Anh.md`, every note that had `[[Lê Thị Mai]]` now has `[[Lê Thị Mai Anh]]` (also under a key written as a year, like `2023: ["[[Lê Thị Mai]]"]`, or as `~:` / `null:`, which is changed in place), and the private note moves with it. If the new name is taken, the app adds the birth year, or asks for a short tag; nothing is overwritten. A name with `: [ ] # | ^ < > " ? *`, a name like `CON` or `..`, a name ending with a dot, or one longer than 120 letters is refused before anything is saved, with the same sentences as in `Thêm người`. If a note that links here is open in another program, the page says `Đã lưu một phần…`: the name is saved but the file keeps its old name. Close that program and click `Thử lại` (or `Lưu` again) to finish. If a broken note still uses the old name, the page names it; repair it in Obsidian and click `Thử lại`. If that note is still open in another program, the sentence and `Thử lại` stay until the link is fixed. If the app cannot fix a link safely without changing other parts of a note, the page names that note and says to change the old name to the new one in Obsidian; there is no `Thử lại` for it. A note whose top part has no field (`---` then `---`) only has its link changed. A private note you typed but did not save stays in its box after the rename. While a rename runs (here, `Đổi tên` of a family or Chi phái, `Thử lại`, or `Sửa ngày` with new years), the buttons that open a form (`Sửa`, `Thêm mốc`, `Thêm thành viên`, `Thêm Chấp sự` and the like) wait, so a form cannot open and then vanish when the page is drawn again under the new name; once the rename ends they work, and a form opened then keeps its text. If a form holds text you typed, `Thử lại` first asks `Bỏ chữ chưa lưu?`: `Ở lại` keeps the text and moves nothing, `Bỏ chữ đã gõ` finishes the rename. While the `Cần thăm` box is open, `Đổi tên` of a family and `Sửa` of a person cannot be pressed; a `Cần thăm` reason typed but not saved stays in its box when the page is drawn again under the new name (`tests/e2e/retry-open-form.spec.ts`).
5. Click `Đổi trạng thái`, pick `Nghỉ nhóm`, type `2026-11` in `Từ ngày` (empty means this month), click `Lưu`.
- You should see: the status changes; `Dòng thời gian` shows the new status and the old one with its end date. Nothing is deleted from the file. A date that does not exist (`2026-13`, `2026-02-45`) is refused with `Ngày chưa đúng…`, here and in `Thêm mốc`.
6. Open a person whose status is `Thân hữu` (the fake church has many). Click `Tin Chúa`, keep or change the date, click `Lưu`.
- You should see: the status becomes `Tân tín hữu`, the top line of `Dòng thời gian` is `Tin Chúa` with that date, and the `Người phụ trách` becomes the `Người chăm sóc`. The `Tin Chúa` button shows only for a `Thân hữu` who has no `Tin Chúa` milestone yet, so it cannot be done twice.
7. Click `Thêm mốc`, choose `Báp-têm` (or type your own kind), a date, and click `Lưu`. For `Kỷ luật` the app asks only the start and end dates; write the reason in `Ghi chú riêng`.
8. Type in `Ghi chú riêng` and click `Lưu ghi chú riêng`.
- You should see: `Đã lưu.` The text is saved only in the Hub folder, `private\<church id>\Người\<tên>.md`, never in the church folder; the Hub's `_log` line names the note, not the text.
9. Edit a person's file in Notepad while the app shows it in `Sửa` (type something in `Ghi chú chung` first), wait a few seconds, then click `Lưu`.
- You should see: `Ghi chú vừa được sửa bên ngoài ứng dụng. … Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.` right under `Lưu`, in view without scrolling; your typed text stays in the form and the file keeps the Notepad edit. Click `Lưu` again: your typed fields are saved; fields you did not touch keep the Notepad edit. The same holds on a family's `Sửa` and a Chi phái's `Sửa ghi chú`, also when a first `Lưu` failed for another reason (for example the file was open in another program): the next `Lưu` still shows the warning first. A Chi phái note deleted outside while `Sửa ghi chú` is open: `Lưu` says `Không tìm thấy ghi chú này nữa…` and keeps your text.
10. Break the top of a person file in Notepad (for example `ho_ten: [...`) and open that person.
- You should see: `Ghi chú này có lỗi, hãy sửa trong Obsidian`, and no `Sửa` or `Lưu` button (the private note still works, it is not in that file).
11. The safety check before every save (T-94). In Notepad, give a person a phone that another field shares: `dien_thoai:` / `  - &p` / `    nhan: Nhà` / `    so: "0901 234 567"` / `chinh: *p`. In the app, click `Sửa`, change `Nhà` to `Quê` in `Điện thoại`, click `Lưu`.
- You should see: `Chưa lưu gì. Ứng dụng không lưu được ghi chú <name> một cách an toàn, vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa ghi chú này trong Obsidian.` (the note's name in place of <name>; in a list rename the sentence says how many notes and names the first). Your typed text stays in the form, the file is unchanged and the change log has no new line. The app checks every save (and every file of a list rename, before the first is written) this way: a field you did not change must keep its exact text, no field may be added, lost or moved, the saved values must read back exactly, and the notes text and line endings must stay. After a rename, a note that still holds the old name (for example in a `#` comment) is named as not fixed, never counted as fixed.
12. A hand-typed file saves and keeps its own layout (T-96). In Notepad, give a person a line that ends with two spaces (`dia_chi: 12 Lê Lợi  `), an empty slot `ngay_sinh: `, and a list not indented under its key (`tags:` / `- nguoi`). In the app, change `Tên gọi` and click `Lưu`.
- You should see: no warning; the save works. In Notepad only the `ten_goi` line changed: the two spaces, the empty slot, the list and every comment and blank line stay exactly as typed. Change one phone of several: only that phone's lines change.

### Plan 3: Edit the lists (Danh sách)
A new church (and the fake church) starts with 4 list files in its `Danh sách\` folder: `Trạng thái`, `Chức vụ`, `Vai trò gia đình`, `Loại thăm`. In the fake church every person has a status (most are `Tín hữu`).
1. Open a church. Click `Danh sách` in the rail.
- You should see: four sections, `Trạng thái` (in its 4 groups `Ngoài`, `Đang đến`, `Trong`, `Đã kết thúc`), `Chức vụ`, `Vai trò gia đình` and `Loại thăm`. Each name has `Đổi tên` and `Ẩn` buttons; statuses also have `Lên` and `Xuống` (they move only inside their group). `Đổi tên` is off for `Thân hữu` and `Tân tín hữu`; the text at the top says why.
2. Next to `Tín hữu` click `Đổi tên`, type `Tín hữu chính thức`, press Enter (or click `Lưu`). On a 1,000-person church (751 people with `Tín hữu`) this takes about 2 to 3 seconds on the test PC (`Đang lưu…`); a slower or busy PC takes longer.
- You should see: the new name in the list. Every person file that had `Tín hữu` now has `Tín hữu chính thức`; person files without it are not touched. The change log `_log\YYYY-MM.md` has exactly one new line `Đổi tên trạng thái Tín hữu → Tín hữu chính thức`. The `Người` tile number does not change.
3. Try to rename `Khách` to a name that is already in the list, for example `Thân hữu`.
- You should see: a yellow box `Đã có “Thân hữu” trong danh sách trạng thái. Hãy chọn tên khác.` Nothing is saved. Click `Huỷ` (or press Escape) to stop.
4. In `Chức vụ`, type `Chấp sự` in the box under the list and press Enter (or click `Thêm`). Then click `Ẩn` next to `Mục sư`.
- You should see: `Chấp sự` added; `Mục sư` marked `đang ẩn` with a `Hiện` button. A hidden name stays on old records but is not offered when you pick one. Each change is one line in the change log.
5. Look at `Khách` (the only status in `Đang đến`).
- You should see: its `Ẩn` button cannot be clicked, because a group always keeps at least one visible status.
6. Press Tab through the page.
- You should see: every button and box gets a visible outline in turn.

### Plan 1, US1: Open a church on the dashboard
1. Start the app.
2. Open `Tôi đã có sẵn thư mục Hội Thánh`, click `Chọn thư mục Hub` and pick `$env:TEMP\cm-fake`.
3. Click the fake church in the list.
- You should see: the church name in the band at the top, a grid of 3 × 2 cells, and the `Người` tile showing the number of people in the `Trong` status group (`Tân tín hữu` and `Tín hữu`; about 750 of the 1,000 fake people).

The next time you start the app, the last church opens straight away.

To go back to the start screen (to open another church or make a new one), click `Đổi Hội Thánh` at the top right of the dashboard (or Tab to it and press Enter).
- You should see: the start screen with the church list. Nothing is deleted or changed: the church folder and the Hub list stay as they are, and you can open the same church again. If you are in `Sửa bố cục` with a change not yet saved with `Xong`, the app first asks `Bỏ thay đổi bố cục?`: `Ở lại` (or Escape) keeps your edit, `Bỏ và rời đi` drops it and goes to the start screen. With no unsaved change it leaves at once. While the question is open the page behind it cannot be clicked, `Tab` stays inside the question, and after `Ở lại` the cursor is back on `Đổi Hội Thánh`.

On a first start with no Hub picked, only a name is needed: the church and its Hub go in `C:\Users\<you>\Church Manager` and no folder is asked for.

To make a new church in a Hub you picked yourself:
1. On the start screen (click `Đổi Hội Thánh` first if a church is open) pick a Hub folder first (`Chọn thư mục Hub`).
2. Type a name in `Tên Hội Thánh mới` (for example `Thử Nghiệm`), click `Tạo Hội Thánh mới`, and pick a folder outside OneDrive.
- You should see: a new folder `Hội Thánh Thử Nghiệm\` with a notes folder and `Ảnh & Video\` inside, and the new church opens with `Người` showing `0`. A double click still makes only one church.
- If something goes wrong (a folder in OneDrive, a name that is already there, a broken Hub list), a plain sentence in a yellow box says what to do; some offer `Thử lại`.

### Plan 1, US2: Arrange the dashboard
1. Open a church and click `Sửa bố cục`.
2. Move a tile with ◀ ▶ ▲ ▼, change its size with `1×1 2×1 3×1 1×2 2×2 3×2`, remove it with ✕, add one with `Thêm ô`.
3. Try `Hoàn tác` (undo) and `Mặc định` (back to the default), then click `Xong`.
4. Close the app and start it again.
- You should see: a size that would cover another tile cannot be clicked; after the restart the layout is the same as when you clicked `Xong`.

### Plan 1, US3: Files stay safe and git-friendly
1. With the fake church open, open `Hội Thánh <tên>\`, then its notes folder, then `Người\`; copy a file of someone whose status is `Tín hữu` and give the copy a new name.
- You should see: the number on the `Người` tile goes up by one within 2 seconds, and the change log `_log\YYYY-MM.md` in the same notes folder has a new line `Sửa ngoài ứng dụng: [[<tên>]]`.
2. Run `git init`, `git add -A`, `git commit -m start` inside the notes folder, then open and close the app and run `git status`.
- You should see: nothing changed.
3. In the `Người\` folder, make a copy of a person file and break the top of the copy in Notepad (for example change `ho_ten: ...` to `ho_ten: [...`), then save.
- You should see: under the number on the `Người` tile, a yellow line `1 ghi chú đang bị lỗi, ứng dụng không ghi vào chúng`. Click it (or Tab to it and press Enter) to see the note's name. The app does not change that file. Fix the file and the line goes away.

## Run the tests

- `npm run check`: typecheck plus all unit tests. Every `git commit` runs it first and stops on a failure (`.githooks/pre-commit`).
- `npm run e2e:temp`: the click-through test on a fresh build in `%TEMP%\agent-team\`, deleted after. Use it from an agent or while the app is open; it never touches `out/` or `node_modules`. Pass a spec to run one: `npm run e2e:temp -- tests/e2e/person.spec.ts`. (`npm run build; npm run e2e` does the same on `out/`.)
- `npm run test:timing`: the speed limits (1,000-person load, search, filter, rename). Plain `npm test` and e2e only log these times, since a busy PC makes them fail. Run it alone on a quiet PC.

## Where your data is kept

- The church folder `Hội Thánh <tên>\` (its notes folder and `Ảnh & Video\`). Back it up by copying the whole folder, or with git in the notes folder.
- The Hub folder you picked (`C:\Users\<you>\Church Manager` if you picked none): the church list and your own dashboard layouts (`_app\`), and private notes (`private\`). Back it up by copying it. From plan 6 it also keeps each church's settings (`Cài đặt`, built) and "Để tuần sau" choices (built) in `_app\settings\<church id>.json`, and visits' private notes under `private\<church id>\Thăm viếng\`. From plan 7 the same file keeps the Tài chính graph switches (`money`, built); the money numbers, notes and saved reports are in the church folder under `Tài chính\`.
- App settings (which Hub, last church): `%APPDATA%\<app name>\settings.json`. Nothing to back up; the app makes it again.
