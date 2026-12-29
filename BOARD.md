# BOARD

Goal: plan 10a, the roster inside the app (GOAL.md, approved 2026-12-18)
Team version: 0.2.7

Counts: Tasks created 62 of cap 60 | fix Tasks 16 | blocked 0 | teammates spawned 63

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

### T-406 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task for Goal 10a. Read CONSTITUTION.md, GOAL.md (the whole file; Constraints and 'Hình dạng tệp cũ' matter most), docs/specs/2026-12-18-roster-engine-strategy.md (section 0 is a hard requirement and wins over everything else), design/mockups/roster/index.html (look only, never copy its code), design/STYLE.md, and the current PLAN.md and QUICKSTART.md. Then update PLAN.md and QUICKSTART.md from ~/.claude/agent-team/templates/ for this Goal; add docs/plans/plan-10a.md if the plan has parts. Write NO app code. PLAN.md must decide: (1) the roster file shapes in the vault under Roster/ (one rules file per roster and one file per year, markdown, readable in Obsidian: bold = locked cell, '-' = empty on purpose), and show where each of these later things will live so 10b to 10d never change the shape: lists per service item, per part (male, female, named groups) and per sitting when sittings have their own list; person on leave from a date, and person who serves only on the first Sunday; how items are divided (rotation, change person each week or month, one per weekday, repeating pattern every N, manual); the order items are placed; first-Sunday own rotation yes or no; people between sittings (same people, different people, own roster; set for the whole meeting or per item; a name used by every sitting stored once); rules, each with a start date; which cells the machine placed vs the pastor typed, and 'do not place this person this day'. (2) The pure code in src/core/ (read, write, dates, no screen dependency, CONSTITUTION 11) and how the app sees changes made outside it (reuse the existing file-watch). (3) A cell the pastor typed is locked: any cell whose text differs from what the machine recorded is the pastor's, including edits made in Obsidian while the app was closed. (4) Import of markdown tables only; there is NO .roster import (the pastor decided 2026-12-18). Hát Dẫn is an ordinary service item, not its own table; a table imported separately is asked about in the preview: which sitting to merge into. (5) Which Church Manager pages and the home tile 'Tuần này' change; sidebar entry 'Lịch phục vụ' after 'Thăm viếng'. (6) The Rules check lines for every rule in CONSTITUTION.md, Packages (expected: none), Open questions (expected: none), and the 'In plain words' paragraph. Rule for every later Task: nothing about a particular church is assumed in code (no named sitting, role or rule except the list of suggested words). No real names in the repo (CONSTITUTION 13): test data uses made-up names. Done when PLAN.md and QUICKSTART.md are updated, one local commit with the Task ID is made, and a Handback is written. Checks to prove: all (support Task).
- Handback: handbacks/T-406.md (commit 350a5de; Plan Task, no risky check)

### T-407 Core: setup, dates and suggestions
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Write src/core/roster.ts and src/core/roster-dates.ts with tests/core/roster.test.ts and roster-dates.test.ts exactly as plan-10a.md 'Core' and 'Files in the vault' describe: RosterSetup types, readSetup/setupData with problems (ROSTER_* checks), versionOn/changeFrom, columnsOf/columnTitle, SUGGESTED_ITEMS, and the day maths (meetingDays, itemDays, isSparse, weekOfDay) for every 'ngay' kind (weekly every N weeks, nth weekday of month incl. 'cuoi', daily except weekdays, single days) and every 'khi' (moi_tuan, dau_thang, tuan_n, cuoi_thang, dau_quy, tru_dau_thang, ngay). Pure code, imports only core files, add to tests/core-purity.test.ts. Tests must cover 53 Sundays, 29/02, five-Sunday months (tuan 4 vs cuoi), a service every 2 weeks, two services on one day, a December-to-January year change. No screen work. Done when the checks that exist pass and the commit is made.
- Handback: handbacks/T-407.md (commit 13f5c6f; risky.py: NOT RISKY)

### T-408 Core: the year file (read, write, escapes, lock)
- Role: coder
- Status: done
- Blocked by: T-407
- Done checks served: 5, 13
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Write src/core/roster-file.ts with tests/core/roster-file.test.ts exactly as plan-10a.md 'Files in the vault' (<year>.md body and frontmatter), 'Whose cell is it (the lock)' and 'Core' say: readYear, writeYear (rewrite ONLY changed rows, keep the pastor's own text between tables byte for byte, keep CRLF), slotToMd/mdToSlot (exact round trip for text with | * _ ~ = [ ] ` # , , leading - or + or digit-dot, line breaks, <b>x</b>, Vietnamese accents), isLocked (bold, or differs from may_xep, or no may_xep entry), lostCells, header-cell-count mismatch giving ROSTER_TABLE. This is the riskiest core piece (CONSTITUTION 12): test it hard, including a sparse item table, an off-day date cell, and edits made outside while the app was closed becoming locked cells. Pure code, add to tests/core-purity.test.ts. No screen work.
- Handback: handbacks/T-408.md (commit c96de9d; risky.py: RISKY, regex exec only)

### T-409 Roster page: view every service, quarter and week
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2, 3, 4
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Build the roster page (pages/RosterPage.svelte, registerPage 'roster' right after care, rail entry 'Lịch phục vụ', new 'roster' icon) as READ-ONLY view first: the year and quarter track, view switch 'Theo buổi'/'Theo tuần' (kept per church in the Hub settings), one table per service on ONE page, sparse items' own lists right under their service with the item name written in that day's main row, daily service as month grids (list on narrow screens), nothing shown for what the church does not have (no empty column, no empty 'Lễ 2', no word for unused roles; sitting prefix only when 2 or more sittings), wide tables scroll inside their own frame. Also the blank state: 'Thêm buổi nhóm' and 'Nhập lịch có sẵn' (the latter opens nothing yet: do NOT draw it until T-415; show only what works). Add a fake church with a made-up roster to tests/fake-church-setup.ts (several shapes from GOAL 'Kiểu phải thử') and e2e specs for check 2, 3, 4 viewing. Step 7 of setup (T-410) will reuse this page: make the table part a component. Add the page to tests/e2e/fullscreen.spec.ts.
- Handback: handbacks/T-409.md (commit 2ac3949; risky.py: RISKY, one regex exec on a page argument; full check green per Coder)
- Note: From T-418 and T-420: (a) check note.error BEFORE readSetup/readYear (broken frontmatter must say ROSTER_BROKEN, not ROSTER_NOT_OURS); (b) columnsOf is columnsOf(service); (c) readYear(note, setup, year) needs the year of the FILE NAME you opened, never note.data.nam, or the wrong-year check does nothing; (d) ids are unique across services in a version (readSetup refuses repeats); (e) changeFrom writes moc on weekly services.

### T-410 Setup steps 1, 2, 4-skipping, 7 and create
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Build pages/RosterSetupPage.svelte (rail marks 'Lịch phục vụ'; left step list shows only steps 1 'Các buổi nhóm', 2 'Tiết mục', 7 'Xem trước' now; step 4 'Danh sách' is T-412; steps 3, 5, 6 are 10b and are NOT drawn, no greyed buttons) exactly as plan-10a.md 'Pages, rail and tile' says. Step 1: name, day (one weekday, every day with weekdays excluded, nth weekday of month, single days), how often, any number of sittings 1 to 12 with times. Step 2: items from SUGGESTED_ITEMS or typed, people per time (Tiệc thánh 5, Dâng hiến 2, others 1, editable), 'Có vào khi nào?' (Tiệc thánh suggests 'đầu tháng'), same items for all sittings or per sitting only when a service has 2+ sittings, and 'Tự nhập hết' (no list or count asked). Step 7: preview with the real roster table component from T-409 and 'Dùng lịch này' which writes Cách đặt lịch.md and the year file(s) for this year with empty cells (nothing is written before it; 'Huỷ' loses nothing). No template page. Specs for checks 1, 2, 3, 4, 7 (all fourteen shapes of GOAL 'Kiểu phải thử' built on screen), keyboard only reachable, add every step to fullscreen.spec.ts.
- Handback: handbacks/T-410.md (commit 624229a; risky.py: RISKY, page writes to the vault; full check green per Coder)
- Note: From T-408 and T-421: before EVERY save compare lostCells AND droppedRows (see handbacks/T-422.md, T-424.md). Reuse src/renderer/components/RosterView.svelte for step 7 (props setup, year, from, to, cells?, offDays?, view?); Thêm buổi nhóm already calls go('roster-setup','1'). From T-426: one wording fix only, the broken-file alert says 'phần đầu bị hỏng' (a pastor may not know it); use: 'Đầu tệp 2027.md (phần giữa hai dòng ---) bị lỗi nên ứng dụng chỉ đọc, không ghi. Hãy mở trong Obsidian và sửa.' The other T-426 findings are taste questions for the user, not yours.

### T-411 Type into cells, Để trống, day off, undo, outside edits
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Cell editing on the roster page: cells are buttons; Enter or typing opens the cell box with suggestions from the item's list and Người (never forced; 2 people with the same name: ask who, never pick); 'Để trống' writes '-' shown '–'; date button opens 'Nghỉ ngày này' (reason; the names stay in the cells) or 'Nhóm lại'; 'Hoàn tác' and Ctrl+Z (stack of 100 per open page, each undo is a save); lock mark on locked cells (aria-label 'Ô khoá', no effect yet); log lines word for word from plan-10a.md. Outside edits: the page re-reads through useNotes and shows a name changed in Obsidian within 2 seconds; same cell edited in both places asks the plan-10a.md question with safe button 'Giữ chữ mới' and never writes over without the answer; a broken file front part says ROSTER_BROKEN and nothing is written; a file without the app marker is named and never written. Specs for checks 5, 6, 13 (including the four texts of check 5 and five undo steps).
- Handback: handbacks/T-411.md (commit 6763ebd, amended from e15e098; risky.py: RISKY, page writes the vault; full check green per Coder)
- Note: Same as T-410 (lostCells, droppedRows, trim, dash). ALSO from T-428 (optional findings, now yours): (1) a setup with hand-damaged ids (same id twice, no id, le not a list) still throws in RosterView (each_key_duplicate; item.le.includes); when readSetup reports ROSTER_BROKEN do not draw the setup, show only the named alert, and add e2e cases S1 to S5 from evidence/T-428/probe4 (red first); (2) roster.ts count() must return a safe number (1) when so_nguoi is outside 1..50, so slotsFor cannot make millions of slots. Also from T-423: the off-day difference check (T-413).

### T-412 Lists, Nam và nữ, groups, Nghỉ
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Step 4 'Danh sách' of setup and its data (US4): add people from Người, Ban Chấp sự, Ban ngành or typed free names; split 'Nam và nữ' by the gender field of the person note (ask for people without one, never guess from the name; save the answer with saveNote on the person note, log line 'Sửa giới tính [[...]]: nam|nữ'), each side its own count (Dâng hiến 2 nam 2 nữ shows columns 'Dâng hiến · Nam' and 'Dâng hiến · Nữ', 2 places each); 'Nhóm tự đặt' with any names and number of groups; 'Nghỉ' from a date (default today) and 'Cho phục vụ lại', stored as dated entries, never deleted; suggestions stop from that date, earlier days and filled cells keep their names; a person renamed in Người stays linked (renameNote rewrites links). Specs for checks 8 and 9, fullscreen entry for step 4. 10b will read these lists, so use exactly the keys named in plan-10a.md (phan, loc, danh_sach, nghi, chi_khi, danh_sach_le).
- Handback: handbacks/T-412.md (commit c0a4b9a; risky.py: RISKY, writes setup file, year files and person notes (gender); full check green per Coder)
- Note: From T-411 (seen, not fixed, old bug in src/renderer/roster-view.ts): an item whose NAME starts with 'từ ' is shown on the roster page as a table that starts mid-year (the name is mistaken for the 'from date' words). Find it, red test first, fix it by not reading words out of item names (item names are the pastor's text). Also keep the lists keys exactly as plan-10a.md names them.

### T-413 Change from a day, lost cells, deletes, trashRoster
- Role: coder
- Status: done
- Blocked by: T-440
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. US5 and check 14. Adding, removing or renaming an item, changing the people count, sittings or days after first use: ask 'Đổi từ ngày nào?' (default the next meeting day), add a version through changeFrom so earlier days keep their columns and names; when typed cells would go say 'Sẽ mất <n> ô đã có tên (<item> từ <ngày>). Tiếp tục?' and wait; before the write send a copy of each changed file to the Recycle Bin (trashRoster 'copy'). The one new bridge call trashRoster in src/main/roster.ts (wired in index.ts, preload, api.ts) exactly as plan-10a.md 'Main and bridge' says (only files with the app's loai key, else bad_path; move or copy; plan 9's drive check no_recycle; shell.trashItem looked up at call time so e2e can replace it). Deletes with Ask naming what goes: 'Xoá buổi' and 'Xoá lịch năm <năm>', one log line each; Cancel changes nothing. Add error-codes.md rows for the ROSTER_* sentences you use. Specs for checks 10 and 14 (Organ to Keyboard from 01/04, photographers 2 to 1, removing a column that has names, cancel then confirm).
- Handback: handbacks/T-413.md (commit f90b8f c; risky.py: RISKY, writes files and sends copies to the Recycle Bin; full check green per Coder)
- Note: From T-408, T-423, T-434 and T-430: before a save that changes the setup, build the note to be saved, read it back, and ask when lostCells, droppedRows, the off-day difference (keys of readYear(old).offDays missing in the new) or cells holding '-' that go is non-empty. Reuse savePlan and lossText in src/renderer/roster-setup.ts (T-431, T-433) rather than a second version. changeFrom(setup, D, edit) applies to D and every later version. ALSO (T-430 finding 5, if T-411 did not do it, check handbacks/T-411.md): in the year file a service name containing ** or <b> becomes a heading Obsidian draws as bold or HTML and two services with the same name get two identical headings; neutralise the heading text like cells are escaped, keep the round trip exact, match tables to services by id or order never by text alone.

### T-414 Import core: markdown tables and fixtures
- Role: coder
- Status: done
- Blocked by: T-455
- Done checks served: 11
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Write src/core/roster-import.ts with tests/core/roster-import.test.ts and tests/fixtures/roster/*.md (four made-up-name files, with a SOURCE.md saying they are made up) as plan-10a.md 'Core' and 'Fixtures' say. Shapes: a two-day-a-row table (Thursday and Sunday: two services), a band calendar with columns changing by quarter, a media calendar, the old tool's export with a separate 'Hát Dẫn' table; dates dd/mm with no year (year from heading or file name; December to January raises the year), some bold, '-' and '—' empty, OFF, ~~name~~, ~~name~~ → other name, ==name==, an event text in place of a name, a row without a date. Every name is the pastor's (locked) whatever the bold; imported columns get cach_chia tu_nhap; fnv1a hash for 'already imported'. List EVERY place not understood as a problem with what the app will do; never guess, never lose text silently. Pure code, add to core-purity test. NO .roster reading anywhere.
- Handback: handbacks/T-414.md (commit fa453ab; risky.py: RISKY, only RegExp.exec and object delete hits: pure parsing, no files/shell; Reviewer folded into T-415 review to save cap)

### T-415 Import page: preview and Nhập
- Role: coder
- Status: done
- Blocked by: T-414
- Done checks served: 11, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. pages/RosterImportPage.svelte (rail marks 'Lịch phục vụ') and the 'Nhập lịch có sẵn' buttons (blank state and roster page) exactly as plan-10a.md says: pick a markdown file of Roster/ (not Lịch phục vụ/) and show a preview of each table as a service with columns, days and year, every place not understood listed one by one with what the app will do; a separate table like Hát Dẫn asks which sitting of which service to merge into (no guess); two days in one row become two services; same file again says it is already in and asks; 'Nhập' writes and the source file is never changed (check bytes); ROSTER_NO_TABLE for a file without a date column. Spec for check 11 (four fixtures; byte-for-byte source untouched; year rolls over December to January; strike/arrow kept or asked, not lost). Check 12 is the pastor's own look at his real calendars: prepare nothing that reads his real files; just make sure the page copes (no real names anywhere).
- Handback: handbacks/T-415.md (commit 12105f8; risky.py: RISKY - Nhập writes setup + year files in one save)

### T-416 Tuần này tile on Trang chủ
- Role: coder
- Status: done
- Blocked by: T-415
- Done checks served: 15
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Make the 'roster-week' tile live (id kept because saved layouts use it): modules/RosterWeekTile.svelte, see 'roster', rail false, weekRoster in src/core/roster-week.ts with a test. Shows this week's services by day with their people (daily services included), the whole tile opens the roster page, an empty week says 'Tuần này chưa có lịch phân công'; works at 1x1 and 1x2 to 3x2. Preview.svelte's fake data is no longer used for it. Spec for check 15 (set dates 2027-01-05 then 2027-01-03, small and large size, an empty week).
- Handback: handbacks/T-416.md

### T-417 Fit every screen, keyboard, screenshots for the pastor
- Role: coder
- Status: done
- Blocked by: T-416
- Done checks served: 16, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (every Task of Goal 10a reads it; 'Global rules' there bind you: nothing about a particular church in code, only what the church has, blank page, fake names only, no .roster import) and GOAL.md (the Done checks you serve, their 'You will see' lines, Edge cases). The pastor's decisions of 2026-12-18 are in GOAL.md Clarifications. Strategy section 0 of docs/specs/2026-12-18-roster-engine-strategy.md wins over any other text. Keep QUICKSTART.md current. Fake names only in tests (CONSTITUTION 13). One local commit with the Task ID. Design Task. Load impeccable first. Read design/STYLE.md first. Check 16 and 17. Make sure tests/e2e/fullscreen.spec.ts covers the roster page (2 columns, 12 columns, a 200-letter name), Theo tuần, a daily service, every setup step, the import preview, the cell box and the delete question, from 1280 to 3840 wide with no sideways page scroll and a clearly visible focus; run the whole setup and the roster page by keyboard only. Then produce the screenshots for check 17 (the pastor's look) into evidence/T-417/: a minimal 2-column roster, a full two-sitting roster, a five-sitting roster, Tiệc thánh with its own list, a daily service, 'Theo tuần', and each setup step. Fix only layout faults you find; anything bigger goes back as a Handback note.
- Handback: handbacks/T-417.md
- Note: Findings to fix or settle here. From T-430: (a) the leave question on the setup page says 'Lưu' but the page has no such button, make the words match the buttons; (b) step 2 overflows its card at 600 px and below; (c) names over 120 letters are cut silently (also group names, T-440): say so or allow them; (d) touch targets under 44 px on the setup page. From T-436: (e) at 1280 the cell box of a right-hand column is a 152 px panel and typed text is clipped (evidence/T-436/wide-box-1280.png): open it to the left at full width or wide enough to read; (f) a 200-letter name in a 15-column table makes one cell 586 px tall; (g) the date button is 45x19 px. From T-440: (h) two groups with the same name are accepted and show identical column heads; (i) after a person is renamed in Người, step 4 and the cell suggestions still offer the old name too; (j) keyboard focus falls to the page top after answering 'Nam hay nữ?'; (k) Escape does not close the Nghỉ form. From T-442 optional: same free name twice merges to one when the split changes (roster-lists.ts:48). Read handbacks/T-430.md, T-436.md, T-440.md, T-442.md. Taste questions go to the user with screenshots, list them in your Handback: 24-hour time boxes, days taken out, repeated rows per sitting, column headers, wording 'ô để trống có chủ ý' and 'lần đổi lịch về sau', wide 2-column table, today mark, empty-year message, bold names after the app writes a row, whether undo covers only the shown year, a log line for a new year file. | FROM T-458 (do first, major): a second import right after the first sometimes fails with 'Ghi chú vừa được sửa bên ngoài ứng dụng' though nobody edited anything, and pressing Nhập again did not help; seen 4 of ~8 runs with a Roster/lịch phục vụ folder (same folder as the app's on Windows), 0 of 6 without; replay evidence/T-458/probe3.mts (VARIANT=K, NOLOW unset). Likely the app's lagging copy of notes after its own import write (note_changed check in src/main/roster.ts, refreshNotes in data.svelte.ts). Find the cause, fix it, red test or probe first; the message must never blame the user for the app's own write. Also from T-458 minor: tick boxes, merge radios and Xem bảng sẽ nhập summary under 24px target; band calendar says '5 ngày' while the table lists 13 Sunday rows (taste list).

### T-418 Test core: day maths for checks 3 and 4
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 3 and 4 and Edge cases) and handbacks/T-407.md. The Coder's commit 13f5c6f added only pure code (src/core/roster.ts, roster-dates.ts); there is no screen yet, so test it through its own functions. Do NOT run a build, an e2e spec or the full check (a heavy run by the Coder may be going); a vitest run of tests/core/roster*.test.ts only is allowed. Write your own independent probe script in evidence/T-418/ (not the Coder's tests): for years 2023 to 2030 compute with a different method (for example Python datetime) the Sundays of each year, the Sunday-only 'dau_thang' days (expect 12 a year), 'tuan_n' 2 3 4, 'cuoi_thang', 'dau_quy', 'tru_dau_thang', a service every 2 weeks, the Wednesday of week 2, a daily service except Sunday, single days 24/12, and 29/02 in 2028; compare with meetingDays and itemDays. Try bad input to readSetup (broken frontmatter, wrong marker, newer phien_ban, count 0 and 51, sitting 0 and 13, empty name, bad date) and say what it returns. Report every mismatch with the exact input. Tick nothing as pass for the screen checks: say what is proven at core level only.
- Handback: handbacks/T-418.md (pass at core level: 16,416 comparisons, 0 mismatches)

### T-419 Review core year file (T-408)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 5 and 13, Edge cases) and handbacks/T-408.md. Review commit c96de9d (src/core/roster-file.ts and tests/core/roster-file.test.ts) and, where it matters, 13f5c6f (src/core/roster.ts, roster-dates.ts). Check: data loss (rows or pastor text outside tables lost, changed or reordered when only one cell changes; bytes kept for untouched rows; CRLF), escapes (round trip of any text, including pipes, markdown marks, leading - + digit., line breaks, <b>x</b> never becoming a tag or running code), the lock rule (bold, differs from may_xep, no may_xep entry; edits made in Obsidian while closed), the broken-table path, hostile or odd input (huge text, unknown keys, duplicated rows, dates of another year, CR/LF mix, control characters), regex that could hang on long input, and match to the Goal and to the Global rules (nothing about a particular church in code, fake names only). Give every finding proof (input and result, run in a temp script under evidence/T-419/, never in src). Also judge the Coder's four risks in the Handback: (1) may_xep key has no service id, (2) a plain cell save can drop cells when the setup changed outside, (3) changeFrom does not write moc so every-N-weeks can shift a week, (4) no year check on hand-typed dates; say which are real bugs, which need a fix now and which can wait for 10b, with proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-419.md (changes needed: 5 must-fix)

### T-420 Fix year file core (T-419 findings 1 to 7)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: T-408
- Problem: year file core defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md and handbacks/T-419.md (the Reviewer's findings, each with the probe section in evidence/T-419/probe.ts and probe-output.txt) and handbacks/T-408.md. Fix, with one new test per probe case in tests/core/roster-file.test.ts and tests/core/roster.test.ts: (1) wrong nam: readYear returns ROSTER_BROKEN for nam when the file's nam differs from the year asked for (readYear gets the year) and writeYear refuses; (2) a row is read into cells only when its day is inside that table's own tu..den from bang; mergeRows keeps such a row as the pastor's text and drops only rows that were inside the old range and are outside the new one; never replace a name silently; (3) changeFrom, when it adds a version, writes moc = ngay.moc ?? the old version's tu on every tuan service that has no moc, so every-N-weeks days do not move; (4) readSetup returns ROSTER_BROKEN for a sitting, item or part id used twice anywhere in one version (ids unique across the whole file, as plan-10a 'Ids' says), and update the test setup of roster-file.test.ts that reuses l1 and t1 across services; also state in plan-10a.md under 'Ids' and in decision list that ids are unique across services (a plan text fix, no shape change); (5) remove the two slow regexes (roster-file.ts line 146 date cell and line 127 SEP) with plain string code, and add a test that a 5,000-space line reads in well under one second; (6) a cell wholly wrapped in ** is unwrapped first and every slot in it is the pastor's (bold); (7) a blank line in the middle of a table gives a problem for that table (read only, bytes kept) instead of silently dropping the rows under it. Do not touch anything else. Keep the T-407 and T-408 exports; say in the Handback if any behaviour changed. One local commit with T-420 in the message.
- Handback: handbacks/T-420.md (commit 914951b; risky.py: RISKY, regex exec only)

### T-421 Re-review year file core after fix (T-420)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, handbacks/T-419.md (the earlier findings), handbacks/T-420.md and evidence/T-419/probe.ts. Review commit 914951b only (src/core/roster-file.ts, roster.ts and the two test files). Re-run the T-419 probe adapted to the new readYear(note, setup, year) signature in evidence/T-421/ (copy it there, never edit src) and show, with output, that findings 1 to 7 are really fixed: wrong nam no longer wipes names, a row in the wrong period table is never replaced silently, every-N-weeks days do not move after changeFrom, shared ids are refused, the two slow lines are fast (also try new slow inputs: many spaces in other places, long runs of pipes or dashes, very long header lines), a whole-cell bold, a blank line in a table. Look for NEW defects the fix may have caused (the blank-line rule firing on the pastor's own dated table, mergeRows keeping rows it should drop or dropping ones it should keep, moc written for services with cach 1, ids repeated across versions still allowed, T-407 and T-408 tests still meaningful). Also look at the remaining gap the Coder named: when columns change and writeYear rewrites a table whole, the pastor's rows outside the old range go without a question. Every finding with proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-421.md (changes needed: 1 must-fix; T-419 findings 1 to 7 confirmed fixed)

### T-422 Fix year file core: never delete rows the app did not read (T-421)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: T-408
- Problem: year file core defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-421.md (findings, with evidence/T-421/probe2.ts section N6, N2, N4) and handbacks/T-420.md. Fix: (1, must) when writeYear rebuilds a table whole (a column added or removed) or leaves a table out because the setup no longer has it, the pastor's rows that readYear did not read (a row without a date, a dated row outside the table's own range, any row the app does not understand) must NOT vanish silently: keep them in place as the pastor's text when their cell count still fits the new header, and otherwise report them through a small exported helper next to lostCells (for example droppedRows(before, setup, year): the dropped rows as text, with the table name) so the page can ask before saving. lostCells or the helper must be non-empty whenever a write would drop any user text. Add tests for probe N6 cases 6a to 6d plus a dated row outside the range. (2) changeFrom writes moc only when ngay.cach > 1 (one condition, roster.ts line 220); a weekly service meeting every week keeps no moc; add a test that 'from 21/03 every 2 weeks' starts on 21/03 in both ways of writing the edit. (3) The blank-line rule (finding 3 of T-421) fires only when the row after the blank line has no more cells than the table and its day is inside the table's tu..den. (4) A blank line followed by an undated row inside a table: report ROSTER_TABLE for that table instead of reading nothing and re-adding days on save. Do not change anything else. One local commit with T-422 in the message. In the Handback list every behaviour that changed and the exact name and signature of the new helper so the page Tasks can call it.
- Handback: handbacks/T-422.md (commit 9c10c8a; risky.py: NOT RISKY)

### T-423 Re-review year file core after fix (T-422)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, handbacks/T-421.md (your predecessor's findings), handbacks/T-422.md. Review commit 9c10c8a only (src/core/roster-file.ts, roster.ts, the two test files). Use evidence/T-421/probe2.ts (copy to evidence/T-423/, never edit src) to show with output that: must-fix 1 is fixed (probe N6 6a to 6d, a dated row outside the range, a table with columns changed keeps the pastor's unread rows when they fit, and droppedRows(old, setup, year) lists exactly what a write drops; compare droppedRows with the real write result over many random cases, not just the few in the tests: add and remove columns and services, one or two periods, rows with and without dates, wider and narrower rows); finding 2 (moc only when cach > 1), finding 3 and 4 (blank-line rule) are fixed with no new damage. Look for NEW defects the fix may have caused (rows reordered or duplicated by the new merge, header or separator broken, last-line ending changed, CRLF files, a pastor row kept under changed column titles). The Coder named one gap: a day-off reason without names (a date cell like 03/01 (nghỉ: Tết)) can go without a question when its day leaves the range, its table goes or the columns change; lostCells compares names only. Decide, with proof, whether that is a must-fix now or can be handled by the page Task T-413 (which would ask using a count of off reasons lost), and say exactly what core helper or change is needed if it is a must-fix. A must-fix means: user text lost or changed with no way for the page to ask. Everything else is optional. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-423.md (changes needed: 1 new must-fix; off-reason gap goes to T-413)

### T-424 Fix year file core: unread rows must stay under the same columns (T-423)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 13
- Tags: -
- Fix of: T-422
- Problem: year file core defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-423.md (must-fix 1, with probeF F3 and F4, probe3b, and the proven one-line change in evidence/T-423/fix/roster-file.ts) and handbacks/T-422.md. Fix: in mergeRows (roster-file.ts around line 395) keep a hand-typed unread row in a table whose columns changed only when the columns under its cells are the same as before; otherwise drop it so droppedRows lists it and the page can ask. Reviewer's proven change: add && (!whole || t.cot.slice(0, n).join('|') === was.cot.slice(0, n).join('|')) with n = cellsOf(l).length - 1; check it yourself. Add tests for F3 (column added in front, same day typed twice: no name appears under the new column) and F4 (period change plus column in front), keep probe 6b (column added at the end keeps both rows). Change the T-422 line in docs/plans/plan-10a.md to say unread rows are kept when they fit the new header and still sit under the same columns. Optional, only if it is a few lines: Reviewer finding 3 (droppedRows listing a row whose name the save keeps). Touch nothing else. One local commit with T-424 in the message; Handback lists every behaviour that changed.
- Handback: handbacks/T-424.md (commit c5d5e95; risky.py: NOT RISKY; probe output identical to Reviewer's proven fix)

### T-425 Review roster page (T-409)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 2, 3, 4
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 2, 3, 4 and Edge cases), design/STYLE.md and handbacks/T-409.md. Design Task. Load impeccable first; use critique. Review commit 2ac3949 (RosterPage.svelte, RosterView.svelte, roster-view.ts, registry, Icon, theme.css, errors.ts, tests). Check: the risky.py hit (regex on the page argument in RosterPage.svelte:31: can it hang or accept bad input); nothing is ever written by this page; note.error read before readSetup and the year of the file name used in readYear; broken or foreign files named and untouched; text from files shown as text, never as HTML (no @html); nothing about a particular church in code (CONSTITUTION 11, no sitting or role names except the suggested list); no real names; match to the Goal 'You will see' lines for checks 2, 3, 4; layout at 1280 to 3840 (look at the screenshots in evidence/T-409/; you may take your own offscreen with CM_E2E_OFFSCREEN=1); Questions for the user from critique are yours to list, not to ask. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-425.md (changes needed: 2 must-fix, page goes blank on duplicate keys)

### T-426 Test roster page viewing (T-409)
- Role: tester
- Status: done
- Blocked by: T-428
- Done checks served: 2, 3, 4
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 2, 3, 4 and their 'You will see' lines), design/STYLE.md, handbacks/T-409.md and handbacks/T-425.md. Design Task. Load impeccable first; use audit plus screenshots. Use the real app (CM_E2E_OFFSCREEN=1, headless, never taking focus) with made-up church data like tests/roster-fake.ts and prove, as a person would, the VIEWING part of checks 2, 3 and 4: a minimal two-column roster, the full roster of check 3 by quarter, Theo tuần, a daily service, a sparse item (Tiệc thánh) with its own list under the service, the blank state, a broken file front part and a file without the app marker (named, nothing written, bytes unchanged), 200-letter name, 1280 to 3840 wide, keyboard focus visible. Run only the specs for these checks (heavy-run rules: mem.py first, one spec file per call). Do not build or change anything. Report what is proven and what is not for each check; mark nothing pass yourself. Screenshots to evidence/T-426/.
- Handback: handbacks/T-426.md (viewing of checks 2, 3, 4 as GOAL says; 4 minor/taste findings; no blocker)

### T-427 Fix roster page blank on duplicate keys (T-425)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2, 3, 4
- Tags: design
- Fix of: T-409
- Problem: roster page blank on duplicate keys
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-425.md (findings 1 to 4, replay with evidence/T-425/pw.config.ts probe2 and probe3) and handbacks/T-409.md. Design Task. Load impeccable first. Fix: (1) RosterPage.svelte:81 show each notice text once and do not key the notices by text (a foreign year file or two broken tables must be NAMED, never a blank page); (2) RosterView.svelte:68 drop the key on r.notes (two sparse items with the same name); (3) look once more at every keyed {#each} in RosterPage.svelte and RosterView.svelte and make sure no key can repeat for any setup readSetup accepts or any file readYear reads; (4) clamp the year read from the page argument on first read like show() does (1900..2100); (5) settingsStore.set('roster', ...) must merge with the existing roster key, not replace it. Add e2e or unit cases for Q1 (year file is the pastor's own note), Q3 (two broken tables of one service) and R1 (two sparse items with the same name) in tests/e2e/roster-view.spec.ts or tests/renderer/roster-view.test.ts, red first. Touch nothing else. Heavy runs: mem.py first, one at a time, CM_E2E_OFFSCREEN=1, run the roster specs and the Lịch phục vụ fullscreen test only, plus the commit hook. One local commit with T-427 in the message.
- Handback: handbacks/T-427.md (commit cb2e2c2; risky.py: NOT RISKY; Q1, Q3, R1 red then green)

### T-428 Re-review roster page after fix (T-427)
- Role: reviewer
- Status: done
- Blocked by: T-427
- Done checks served: 2, 3, 4
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-425.md and handbacks/T-427.md. Review commit of T-427 only. Replay evidence/T-425 probe2 (Q1, Q3) and probe3 (R1) on the new code (copy to evidence/T-428/, never edit src): each must now show the roster and a named note, no pageerror. Look for any other keyed each or error path that can still blank the page (foreign setup file, ROSTER_NEWER, ROSTER_BROKEN, same service names, same item names, same sitting names, a year file with two tables of one name), and for damage from the change. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-428.md (pass; 2 optional findings moved to T-411)

### T-429 Review setup steps 1, 2, 7 (T-410)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 1, 2, 3, 4, 7 and Edge cases), design/STYLE.md and handbacks/T-410.md. Design Task. Load impeccable first; use critique. Review commit 624229a (RosterSetupPage.svelte, roster-setup.ts, errors.ts, registry, Frame, theme.css, tests). The only write path is 'Dùng lịch này': check nothing is written before it (Huỷ, leaving, reload lose nothing and write nothing); the saveMany of Cách đặt lịch.md and the year file (frontmatter shape per plan-10a, app marker loai key, readSetup reads back clean, ids unique and never reused, no data written over a note that is not the app's or is broken, lostCells and droppedRows asked before overwriting a year file that exists); a year file or setup file already on disk is never overwritten silently; text typed (service, sitting, item names) shown as text never as HTML and kept through the file round trip (pipes, quotes, colons, leading dash, Vietnamese accents, very long names, empty name, name with only spaces); numbers out of range (sittings 0 and 13, people 0 and 51 and not a number) refused with a plain sentence; every keyed {#each} cannot repeat a key (T-425 lesson: remove a sitting, add again, same item name twice, same service name twice); the 14 shapes of GOAL 'Kiểu phải thử' are all reachable on screen and nothing about a particular church in code (CONSTITUTION 11); fake names only; layout 1280 to 3840 from the screenshots in evidence/T-410/. Replay probes where you claim a bug (copy under evidence/T-429/, never edit src). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-429.md (changes needed: 2 must-fix, Dùng lịch này writes over files on disk with no question)

### T-430 Test setup steps 1, 2, 7 on screen (T-410)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 1, 2, 3, 4, 7 with their 'You will see' lines and 'Kiểu phải thử'), design/STYLE.md, handbacks/T-410.md, handbacks/T-429.md. Design Task. Load impeccable first; audit plus screenshots. Use the real app (CM_E2E_OFFSCREEN=1, headless, no focus) with a made-up church that has no roster. As a person, prove with files read back from the vault: check 1 (blank start, Thêm buổi nhóm, nothing written until Dùng lịch này, Huỷ loses nothing, close and reopen the app keeps the roster), check 2 (a minimal 2-column roster: one service, one item), check 3 (the full two-sitting roster shape), check 4 (every 'Có vào khi nào?' option and Tiệc thánh on first Sundays; weekly, every 2 weeks, nth weekday of month, daily except weekdays, single days), check 7 (Tự nhập hết: no list or count asked). Build all fourteen shapes of 'Kiểu phải thử' through the screens where the step-1 and step-2 controls allow it, and say which cannot be reached. Also: keyboard-only through the three steps, 1280 to 3840, a 200-letter name, bad input (0 and 13 sittings, 0 and 51 people, empty name, a name with | and **), a roster that already exists, a year file already on disk. Open the produced files in Obsidian-style reading (read the markdown) and check they are readable by a person. Run only the needed specs (mem.py first, one heavy run at a time). Never edit code; mark nothing pass yourself; per Done check say what is proven and what is not; screenshots to evidence/T-430/.
- Handback: handbacks/T-430.md (pass: checks 1, 2, 3, 4, 7 work on screen, 14 shapes built; 4 minor findings)

### T-431 Fix setup save: never write over files on disk silently (T-429)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7
- Tags: design
- Fix of: T-410
- Problem: setup save overwrites existing files
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md and handbacks/T-429.md (findings 1 to 4; replay with evidence/T-429/pw.config.ts probe.spec.ts) and handbacks/T-410.md. Design Task. Load impeccable first. Fix, red first: (1) RosterSetupPage.svelte:118 the plan() must build the new year file from what was READ (writeYear(oldYear, setup, year, before?.cells ?? {}, before?.offDays ?? {})), so days off with reasons, '-' cells and names under columns that stay are kept; ask (existing question) for what really goes: lostCells, droppedRows and also the off-day difference (keys of readYear(old).offDays missing in the new one), with a plain count sentence like 'Sẽ mất <n> ngày nghỉ đã ghi'; (2) when Cách đặt lịch.md exists, is the app's, reads clean and has no service but holds anything besides empty phien (lists danh_sach, luat, nhap, older versions, any key the pastor added), the write must start from the old file: {...setupData(old.setup), phien: draft's} or the page must ask; never replace those with empty ones; the body is kept as now; (3) move evidence/T-429/probe.spec.ts into tests/e2e/roster-setup.spec.ts as real tests of a year file on disk and a setup file on disk (the question, Không ghi, ROSTER_NOT_OURS, ROSTER_BROKEN, F1 and F2 now keep everything); (4) nfc() the typed item name in addTyped so a decomposed 'Tiệc thánh' is the same chip. Note: tests/e2e/roster-setup.spec.ts may have 7 uncommitted lines in the working tree from T-410: look at git diff first; if they are T-410's own, include them. Optional finding 5 is not yours. Touch nothing else. Heavy runs: mem.py first, one at a time; run roster-setup.spec.ts, roster-view.spec.ts, tests/renderer, and the commit hook. One local commit with T-431 in the message.
- Handback: handbacks/T-431.md (commit dc6273f; risky.py: see log)

### T-432 Re-review setup save after fix (T-431)
- Role: reviewer
- Status: done
- Blocked by: T-431
- Done checks served: 1, 2, 3, 4, 7
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-429.md and handbacks/T-431.md. Review the commit of T-431 only. Replay evidence/T-429/probe.spec.ts (copy to evidence/T-432/, never edit src): F1 and F2 must now keep everything or ask. Try new cases: year file on disk with other service ids, with days off only, with names only, with CRLF, a setup file with lists only, with a newer phien, a foreign file, a broken file; and Huỷ. Nothing may be written before Dùng lịch này; nothing the pastor typed or marked may go without a question. Look for damage from the change (the question shown when nothing is lost, files changed by bytes when nothing changed). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-432.md (changes needed: 2 narrow must-fix; on-screen replay not run, memory LOW)

### T-433 Fix setup save: count '-' marks, keep keys inside versions (T-432)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7
- Tags: -
- Fix of: T-431
- Problem: setup save overwrites existing files
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-432.md (must-fix 1 and 2, replay with evidence/T-432/vitest.probe.config.ts, HOLE A, A2, B, B2) and handbacks/T-431.md. Fix, red first, in src/renderer/roster-setup.ts savePlan and lossText: (1) count cells of the old year file that hold '-' (empty on purpose) and have none in the new one, and say so in the question sentence (for example 'Sẽ mất <n> ô để trống có chủ ý ...'), together with names, days off and own rows; the question stays one sentence and does not show when nothing goes; (2) a version on disk with the same tu as the draft's start: start from it ({ ...oldSameTu, ...draftVersion }) so keys the pastor typed in it stay; a later version on disk (tu after the draft's start) that has any key besides tu and buoi must not be dropped silently: ask (same question box, one more part) or keep it; a plain later empty version with only tu and buoi may still be replaced. Add unit tests (HOLE A, A2, B, B2 turned into tests) and run the roster-setup e2e spec. Touch nothing else. Heavy runs: mem.py first (it said LOW recently: do light steps and run it again before each heavy run), one at a time. One local commit with T-433 in the message.
- Handback: handbacks/T-433.md (commit 06c1719; roster-setup e2e 12/12; hook 1225 tests)

### T-434 Re-review setup save after second fix (T-433) and replay on screen
- Role: reviewer
- Status: done
- Blocked by: T-433
- Done checks served: 1, 2, 3, 4, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-432.md and handbacks/T-433.md. Review the commit of T-433 only. Replay on the new code (copy to evidence/T-434/, never edit src) the unit probes HOLE A, A2, B, B2 and ALSO the on-screen probes written but not run in evidence/T-432/probe.spec.ts and evidence/T-429/probe.spec.ts (mem.py first; CM_E2E_OFFSCREEN=1; one heavy run at a time). Look for damage from the change (the question shown when nothing is lost, bytes changed when nothing changed, a later version with a key silently dropped, CRLF). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-434.md (pass; 0 must-fix, 2 optional; on-screen replay 9/9)

### T-435 Review cell editing on the roster page (T-411)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md ('Whose cell is it (the lock)', log lines, outside edits), GOAL.md (checks 5, 6, 13 and Edge cases), design/STYLE.md, handbacks/T-411.md. Design Task. Load impeccable first; use critique. Review commit e15e098 (RosterPage.svelte, RosterCellBox, RosterDayBox, RosterView, roster-edit.ts, roster-view.ts, roster.ts, tests). This page WRITES the pastor's year file, so the bar is: no typed or marked text lost or changed without a question. Check with proof (probes in evidence/T-435/, never edit src): the four texts of check 5 and odd texts (pipes, **, <b>, leading dash, only dash or en dash, spaces, 500 letters, line break, Vietnamese accents) round trip through the cell box and the file; typed text trimmed; the lock (typed cell locked, edit in Obsidian while the app was closed becomes locked); two people with the same name asked, never guessed; Để trống writes '-'; Nghỉ ngày này keeps the names; Nhóm lại; undo 100 steps (each undo is a save, exact bytes back, undo after an outside edit never overwrites it); outside edit seen within 2 seconds; same cell edited in both places asks with safe button 'Giữ chữ mới' and never writes over without the answer; broken front part says ROSTER_BROKEN and writes nothing; foreign file named and never written; before every save lostCells, droppedRows and the off-day difference are asked; hand-damaged ids no longer throw (T-428 finding 1) and huge so_nguoi is safe; editing while a save is running; very fast typing and double Enter; a year with no file yet; log lines word for word from plan-10a; keyboard only; nothing about a particular church in code; fake names only; every keyed {#each} cannot repeat. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-435.md (changes needed: 1 must-fix + links question; file work sound: no text lost, undo 100/100)

### T-436 Test typing into cells (T-411)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 5, 6, 13 with 'You will see' lines), design/STYLE.md, handbacks/T-411.md and handbacks/T-435.md. Design Task. Load impeccable first; audit plus screenshots. Use the real app (CM_E2E_OFFSCREEN=1, headless, no focus) with a made-up church and a made-up roster. As a person prove, reading the vault file after each step: check 5 (type a name into a cell with suggestions, the four texts of check 5, Để trống, a day off with a reason, locked mark, the log lines), check 6 (five undo steps by button and Ctrl+Z, exact file back), check 13 (change a name in the file from outside while the app is open: seen within 2 seconds; edit the same cell both places: the question and 'Giữ chữ mới'; broken front part: ROSTER_BROKEN and nothing written; a file without the app marker: named, never written; edit in the file while the app is closed then open it: that cell is locked). Also keyboard only, 1280 to 3840, a cell with 200 letters, two people with the same name. Run only needed specs (mem.py first, one heavy run at a time; the PC has run low on memory: three LOWs is a blocked Handback). Never edit code; mark nothing pass yourself; per Done check say what is proven and what is not; screenshots to evidence/T-436/.
- Handback: handbacks/T-436.md (pass: checks 5, 6, 13 and the link decision on the real app; 4 minor findings)

### T-437 Fix roster cell editing: setup breaks while box open, keep [[links]] and untouched cells (T-435)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 13
- Tags: design
- Fix of: T-411
- Problem: roster page editing defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, GOAL.md (Clarifications of 2026-12-19: [[links]] in cells stay links), handbacks/T-435.md (probes in evidence/T-435: page E1, E8, P1, P3, P5) and handbacks/T-411.md. Design Task. Load impeccable first. Red first. Fix: (1) MUST: RosterPage.svelte:100 and :117: when setup becomes null (setup file broken or gone) while a cell box is open, do not throw: close the box or keep it with a plain sentence, show the ROSTER_BROKEN alert, keep Lưu working or say why it cannot save; never drop the typed text silently; (2) MUST (the pastor's decision): a [[link]] (and [[a|b]] alias) typed in a cell in Obsidian stays a working link when the app rewrites the row: read it as text, write it back unchanged (escape only what must be escaped inside a table cell such as the pipe in an alias, the way Obsidian accepts it), and the round trip of ordinary text, bold = locked and the lock rule stay exactly as they are; (3) when only one cell of a row changes, the other cells of that row keep their typed marks (italics, #tags, spaces, links) byte for byte where the lock rule allows, see probe P5; if that cannot be done without a shape change, say so in the Handback with options and do (2) alone; (4) a day-off reason of only a dash or en dash must not be saved as '-' silently (P3): keep the typed reason or ask; (5) the same alert must not show twice (E6). Only if each is a few lines: finding 3 (Lưu with nothing changed makes no undo step), finding 4 (Ctrl+Z must not change a year that is not on screen: undo only the shown year, or say which year in the log line and the page), finding 5 (an undo step is not lost when a save fails). Do not touch anything else. Heavy runs: mem.py first (the PC has run low on memory: LOW means a light step and retry; three LOWs is a blocked Handback), one at a time, CM_E2E_OFFSCREEN=1. Run roster-edit.spec.ts, roster-view.spec.ts, tests/core/roster*.test.ts, tests/renderer and the commit hook. One local commit with T-437 in the message.
- Handback: handbacks/T-437.md (commit f562565; all 5 items + optional 3, 4, 5)

### T-438 Re-review roster cell editing after fix (T-437)
- Role: reviewer
- Status: done
- Blocked by: T-437
- Done checks served: 5, 6, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-435.md and handbacks/T-437.md. Review the commit of T-437 only. Replay evidence/T-435 probes E1, E8, P1, P3, P5 on the new code (copy to evidence/T-438/, never edit src): the setup breaking with a box open no longer throws; [[Name]] and [[a|b]] typed in a cell survive editing another cell of the row and a full read-write-read round trip, also with CRLF, in a table cell with a pipe; the rest of the row keeps its typed marks; no text lost anywhere; the lock rule unchanged (bold = locked, differs from may_xep = locked). Also judge typing with a Vietnamese IME (composition) by reading code and a Playwright probe if you can. Look for damage from the change (rows reordered, link text read as a second name, the lock mark on a link cell, undo exactness 100 steps). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-438.md (pass; 0 must-fix, 5 optional)

### T-439 Review step 4 lists, Nam và nữ, groups, Nghỉ (T-412)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md (keys phan, loc, danh_sach, nghi, chi_khi, danh_sach_le), GOAL.md (checks 8, 9 and Edge cases), design/STYLE.md, handbacks/T-412.md. Design Task. Load impeccable first; use critique. Review commit c0a4b9a (roster-lists.ts, RosterLists.svelte, RosterSetupPage.svelte, roster-setup.ts, roster-edit.ts, roster-view.ts, tests). This step WRITES three kinds of files: the setup file, year files (when a split changes columns) and a person's own note (gender via saveNote). The bar: no typed or marked text lost or changed without a question; a person note is changed only in the gender field, only after the pastor answered, never guessed from the name, and a note edited outside at that moment is not overwritten (note_changed). Prove with probes in evidence/T-439/ (never edit src): gender save keeps the rest of the person note byte for byte (frontmatter order, body, CRLF, other keys); a person note with a broken front part or without any front part; two people with the same name asked not guessed; renamed person stays linked; Nam và nữ counts per side (2 nam 2 nữ shows two columns of 2); Nhóm tự đặt with odd names (pipes, **, [[links]], accents, very long, empty, duplicate group names, duplicate ids); Nghỉ from a date: earlier cells and names keep, suggestions stop from that date, Cho phục vụ lại, entries never deleted, order and overlap of dates, bad dates; list data never lost when a service or item is removed (ask); every save goes through the loss question (lostCells, droppedRows, off days, '-' marks, later versions) also when step 4 is opened alone on a made roster; the page does not throw for a hand-damaged setup; every keyed {#each} cannot repeat a key; text shown as text; nothing about a particular church in code; fake names only; the 'từ ' item-name bug is fixed and does not hide other names. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-439.md (changes needed: 3 must-fix; gender save on the person note holds byte for byte)

### T-440 Test step 4 lists on screen (T-412)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 8, 9 with 'You will see' lines), design/STYLE.md, handbacks/T-412.md and handbacks/T-439.md. Design Task. Load impeccable first; audit plus screenshots. Use the real app (CM_E2E_OFFSCREEN=1, headless, no focus) with a made-up church that has made-up people (Người), a made-up Ban Chấp sự and Ban ngành, and a made roster. As a person prove, reading the vault files after each step: check 8 (add people from Người, Ban Chấp sự, Ban ngành and free names; Nam và nữ split with the gender question for people without one, the answer saved on the person note and nothing else in that note changed, Dâng hiến 2 nam 2 nữ shows 'Dâng hiến · Nam' and 'Dâng hiến · Nữ' with 2 places each; Nhóm tự đặt), check 9 (Nghỉ from a date and Cho phục vụ lại; earlier names keep; a person renamed in Người stays linked). Also keyboard-only through step 4, 1280 to 3840, a 200-letter name, odd names, step 4 opened alone on a made roster with typed names (the loss question). Run only needed specs (mem.py first; three LOWs is a blocked Handback). Never edit code; mark nothing pass yourself; per Done check say what is proven and what is not; screenshots to evidence/T-440/.
- Handback: handbacks/T-440.md (pass: checks 8, 9 on the real app; 5 minor findings)

### T-441 Fix step 4 lists: people lost on save, duplicate keys, same-name people (T-439)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: T-412
- Problem: step 4 lists defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, GOAL.md (check 8, 9, Edge cases: two people with one name are asked about, never picked), handbacks/T-439.md (findings 1 to 3, optional 4 to 8; probes in evidence/T-439: probe.spec.ts tests 1, 2, 3 and probe.test.ts HOLE tests) and handbacks/T-412.md. Design Task. Load impeccable first. Red first. Fix: (1) MUST: picking Nam và nữ then Lưu danh sách (or Tiếp: Xem trước) must never drop people whose gender is not yet answered from the setup file: keep them in the list marked as not yet placed, or stop Lưu and Tiếp with a plain sentence while someone waits; leave dates of such people stay too; (2) MUST: key the 'Nam hay nữ?' blocks (RosterLists.svelte:181) by index plus name so two waiting people with one key never throw; check every other keyed each in the new files; (3) MUST: roster-lists.ts matchPeople (:155-156): a typed name that matches more than one person (note name, nickname, full name) is ASKED ('Đây là ai?', like the cell box of T-411), never picked; a gender answer is only ever saved on the person the pastor chose; change the Coder's own test that asserts picking; (4) the Coder risk: a split of Nam và nữ on a made roster must not remove names of EARLIER days or earlier versions (GOAL US4: earlier days and filled cells keep their names); if today it removes past names in that column, make the change apply from a day (default: the next meeting day; use changeFrom) or ask clearly what goes; if that is T-413's whole job and cannot be done small, say so in the Handback with options and make sure the loss question names exactly what goes; (5) optional only if each is a few lines: findings 5 to 8 of T-439. Do not touch anything else. Heavy runs: mem.py first (the PC has run low on memory: LOW means a light step and retry; never start a hook run or commit while LOW), one at a time, CM_E2E_OFFSCREEN=1. Run roster-lists.spec.ts, roster-setup.spec.ts, tests/renderer, the commit hook. One local commit with T-441 in the message.
- Handback: handbacks/T-441.md (commit 487869c; 3 must-fix fixed red first; split question names column)

### T-442 Re-review step 4 lists after fix (T-441)
- Role: reviewer
- Status: done
- Blocked by: T-441
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-439.md and handbacks/T-441.md. Review the commit of T-441 only. Replay evidence/T-439 probes (copy to evidence/T-442/, never edit src): people with no known gender are never dropped from the setup file by Lưu or Tiếp; no each_key_duplicate; two people with one name are asked; the gender answer is saved only on the chosen person and only the gender field changes. Judge the T-441 answer to 'a split on a made roster applies to every version and removes past names': earlier days must keep names or the loss question must name exactly what goes. Look for damage from the change (the question shown when nothing is lost, setup bytes changed with no reason, a person note changed beyond gender). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-442.md (changes needed: 1 must-fix: Về lịch phục vụ leaves without asking; T-439's 3 must-fix proved fixed)

### T-443 Fix: Về lịch phục vụ must ask before dropping unsaved step 4 changes (T-442)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: T-412
- Problem: step 4 lists defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md and handbacks/T-442.md (finding 1, optional 2; probe evidence/T-442/probe442.spec.ts, replay npx playwright test -c evidence/T-442/pw442.config.ts). Design Task. Load impeccable first. Red first. MUST: RosterSetupPage.svelte:251 'Về lịch phục vụ' calls goInstead('roster') and skips the LeaveAsk question, so typed names, waiting people, Nghỉ days, groups and splits not yet saved are dropped without a word: make it ask like Huỷ and the left rail do (go('roster') or leave(() => goInstead('roster'))); check every other button and link on that page and RosterLists that leaves the page the same way. ALSO (one line): finding 2, LeaveAsk dirty={(dirty || !!waitCount) && !done} so a waiting person counts as unsaved (also for closing the window). Nothing else. Heavy runs: mem.py first (LOW means a light step and retry; no hook or commit while LOW), one at a time, CM_E2E_OFFSCREEN=1. Run roster-lists.spec.ts, roster-setup.spec.ts, the T-442 probe (now green), tests/renderer, the hook. One local commit with T-443 in the message.
- Handback: handbacks/T-443.md (commit da3c20d; red first; diff read by Orchestrator)

### T-444 Review change-from-a-day, lost cells, deletes, trashRoster (T-413)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md ('Main and bridge', trashRoster, 'Global rules'), GOAL.md (checks 10, 14, Edge cases), design/STYLE.md, handbacks/T-413.md and T-441.md, T-442.md, T-440.md. Design Task. Load impeccable first; use critique. Review commit f90b8fc (src/main/roster.ts trashRoster, index.ts, preload, api.ts, errors.ts, roster-change.ts, RosterSetupPage.svelte, RosterPage.svelte, roster-setup.ts, roster-lists.ts, roster-file.ts, tests). It DELETES and REWRITES the pastor's files and sends copies to the Recycle Bin. The bar: no typed or marked text lost or changed without a question that names what goes; the copy is made BEFORE the write and a failed copy stops the write; trashRoster accepts only files with the app's loai key (else bad_path), never a path outside the roster folder (try .., absolute, drive-relative, UNC, symlink, a folder named like a file, long and odd names), no_recycle drive check, shell.trashItem looked up at call time; earlier days keep columns and names after a change from a day D (versions through changeFrom, D and every later version, D before the last version refused with a sentence, D on a non-meeting day, D in a leap or year-end edge), adding, removing, renaming an item, people count, sittings, days; 'Xoá buổi' and 'Xoá lịch năm' ask and name what goes, Escape or the no-button writes nothing; the question's count equals the real loss (cells, days off, '-' marks, rows); a failure half way (the second file fails) leaves files usable and says so; undo and the log lines. Prove with probes in evidence/T-444/ (never edit src): bytes before and after every file, the Recycle Bin copy content equals the old file, page never throws on a hand-damaged setup or year file, every keyed each cannot repeat a key, nothing about a particular church in code, fake names only. Known: the loss sentence names columns only for named cells ('-' marks, days off and rows are counted the old way): judge whether it is acceptable. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-444.md (changes needed: 3 must-fix; trashRoster paths and copy-before-write held)

### T-445 Test change-from-a-day and deletes on screen (T-413)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (checks 10 and 14 with 'You will see' lines), design/STYLE.md, handbacks/T-413.md and T-444.md. Design Task. Load impeccable first; audit plus screenshots. Use the real app (CM_E2E_OFFSCREEN=1, headless, no focus) with a made-up church and a made roster with typed names in two or three years. As a person prove, reading the vault files and the recycle copy after each step: check 10 (add, remove and rename an item, change people count, sittings, days, split Nam và nữ after first use; 'Đổi từ ngày nào?' with the next meeting day by default; earlier days keep their columns and names; the loss question names what goes and its count is right; saying no writes nothing) and check 14 ('Xoá buổi' and 'Xoá lịch năm' ask and name what goes; a copy of every changed file lands in the Recycle Bin first; undo of the setup change if the page offers it). Also keyboard only, 1280 to 3840, closing the window with a change not saved, a year file open in Obsidian edited at the same moment, a failed copy. Run only needed specs (mem.py first; three LOWs is a blocked Handback). Never edit code; mark nothing pass yourself; per Done check say what is proven and what is not; screenshots to evidence/T-445/.
- Handback: handbacks/T-445.md (fail: 1 major: a write that stops half way says 'Chưa có gì thay đổi'; checks 10, 14 otherwise held, real Recycle Bin copies match; 6 minor)
- Note: From T-444 (not probed): the loss plan is built again at write time (writeMade). While the question is open, edit the year file in Obsidian so a named cell is added: does the write lose more than the question named? If yes report it as must-fix with proof. Also not tried yet: undo on screen, a write that fails half way (second file refused) on screen, real Windows date box format (03/21/2027 shown beside 21/03/2027).

### T-446 Fix change-from-a-day: duplicate item names, Xoá lịch năm count, lists-only save copy (T-444)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: T-413
- Problem: change from a day defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-444.md (must-fix 1 to 3, optional 5, 6, 8; probes in evidence/T-444, replay npx playwright test --config evidence/T-444/pw.config.ts -g P1 | P7 | P8) and handbacks/T-413.md. Design Task. Load impeccable first. Red first. (1) MUST: RosterSetupPage.svelte:471 keyed each over chipNames(s) throws each_key_duplicate when two own items of one service get one name; key by index plus name, check every other keyed each added by T-413; and draftProblems must refuse (with a plain sentence) two items of one service with the same name, or two columns get one title. (2) MUST: RosterPage.svelte canDelete (line 192) and the Xoá lịch năm question (roster-change.ts:53): when the year file has read problems (damaged bang, a table with one header cell more) the question must not say 'chưa có ô nào có tên' while named cells go: count named cells from the raw tables when the read is partial, or say plainly 'tệp này đọc không hết, có thể còn chữ trong đó' and keep the Recycle Bin copy; never state a false zero. Also count '-' marks and the pastor's rows in that question if cheap (optional 8). (3) MUST: a lists-only save (Bỏ on a person, Lưu thay đổi; RosterSetupPage.svelte:245, the bin flag) rewrites Cách đặt lịch.md: send a copy of that file to the Recycle Bin first like every other setup write (the pastor's call: yes, data safety first); update docs/plans/plan-10a.md one line and QUICKSTART.md. (4) optional, only if a few lines each: finding 5 (loai as a list must be refused in trashRoster, src/main/roster.ts:32), finding 6 (a refused copy must not stay in %TEMP%\church-manager), and the date box showing 03/21/2027 beside a sentence with 21/03/2027 (use the same day-first format in the box or show the format in the sentence). Do not touch anything else (finding 4, a changed meeting day hiding old names, is a question for the pastor later). Heavy runs: mem.py first (LOW means a light step and retry; no hook or commit while LOW; the hook has timed out on timing tests when the PC is busy: run alone and retry once), one at a time, CM_E2E_OFFSCREEN=1. Run roster-change.spec.ts, roster-lists.spec.ts, roster-setup.spec.ts, tests/main, tests/renderer, the hook. One local commit with T-446 in the message.
- Handback: handbacks/T-446.md (commit 6e21a13; P1, P7, P8 green; hook passed)

### T-447 Re-review change-from-a-day after fix (T-446)
- Role: reviewer
- Status: done
- Blocked by: T-446
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-444.md and handbacks/T-446.md. Review the commit of T-446 only. Replay evidence/T-444 probes P1, P7, P8 and the trash tests (copy to evidence/T-447/, never edit src): no each_key_duplicate; two items of one service cannot share a name; Xoá lịch năm never says no cell has a name when named cells go (damaged bang, extra header cell, a file with only '-' marks); a lists-only save sends a copy of Cách đặt lịch.md to the Recycle Bin before the write and a failed copy stops the write; nothing else changed in what is written (bytes). Look for damage from the change (a question shown when nothing is lost, the Recycle Bin filling with copies on every save, a key repeated, a name refused wrongly such as the same name in two different services). Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-447.md (changes needed: 1 old must-fix: Xoá lịch năm says no names while an undated row goes; T-444's 3 must-fix hold; no bin flood)

### T-448 Fix: Xoá lịch năm must not say no names when rows the app did not read go (T-447)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 14
- Tags: design
- Fix of: T-413
- Problem: change from a day defects
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-447.md (must-fix 1; probe replay: CM_E2E_OFFSCREEN=1 npx playwright test --config evidence/T-447/pw.config.ts -g Q5) and handbacks/T-446.md. Design Task. Load impeccable first. Red first. src/renderer/roster-change.ts yearDeleteText (lines 53-62): a year table with a row the pastor added by hand and with no date (| dặn | Người Lạ Giả |) is skipped by the reader (roster-file.ts:284) with no problem recorded, so the question says 'Năm 2027 chưa có ô nào có tên' while a name goes to the Recycle Bin. Smallest fix, the Reviewer's choice: when the year table holds rows the app did not read (undated rows or any row the reader skipped) treat the read as partial and add the sentence 'Tệp này đọc không hết, có thể còn chữ trong đó.'; also never print the 'chưa có ô nào có tên' sentence unless the raw tables hold no text at all in the data cells. Also optional, a few lines: the repeated-name sentence must show next to the field (aria-invalid and the sentence under the field), not only in the list at the foot (T-447 optional 3). Nothing else. Heavy runs: mem.py first (LOW means a light step and retry; no hook or commit while LOW), one at a time, CM_E2E_OFFSCREEN=1. Run the Q5 probe (green now), roster-change.spec.ts, tests/renderer, tests/main, the hook. One local commit with T-448 in the message.
- Handback: handbacks/T-448.md (commit a9f521c; diff read by Orchestrator)

### T-449 Fix: a write that stops half way must say so and finish later (T-445)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: T-413
- Problem: half-way write reported as nothing changed
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-445.md (finding 1; probe in evidence/T-445, the half-way test with 2028.md read-only via attrib +R) and handbacks/T-413.md. Design Task. Load impeccable first. Red first. MUST: when a setup change writes several files and one is refused (a year file held by another program), RosterSetupPage.svelte:247 and :274 use plainError and say 'Chưa có gì thay đổi' although the setup and 2027 were already written, and the next Lưu says 'Đã lưu' without finishing the held year. Use the many-files wording (plainManyError, src/shared/errors.ts:264: 'Đã lưu một phần. ... còn n ghi chú chưa được lưu...') in both places and make the state honest after a partial write: the page must not claim saved or unchanged; the next Lưu must retry exactly the files still not written (build the loss plan again against what is on disk now, ask again if more would go), the Recycle Bin copy of a file is made before each of its writes and a retry does not make a second copy of an unchanged file for nothing; closing the page with a part not written asks first. Then, only if each is a few lines: the delete and loss questions say in one plain sentence that a copy is in the Recycle Bin and where to restore it from (there is no undo for a setup change, T-445 finding 7); Escape from the loss question returns focus to the button that opened it (finding 2); aria-modal on the shared Ask dialog (finding 4; check every page that uses Ask still passes its specs). Do not touch anything else. Heavy runs: mem.py first (LOW means a light step and retry; no hook or commit while LOW), one at a time, CM_E2E_OFFSCREEN=1. Run roster-change.spec.ts, roster-setup.spec.ts, roster-lists.spec.ts, the half-way probe (green now), tests/renderer, tests/main, tests/shared, the hook. One local commit with T-449 in the message.
- Handback: handbacks/T-449.md (commit 50a8e14; Coder: full check green, part 11 failed once and passed on rerun)

### T-450 Retest half-way write and delete questions on screen (T-449)
- Role: tester
- Status: done
- Blocked by: T-449
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-445.md and handbacks/T-449.md. Design Task. Load impeccable first. Replay your own T-445 half-way test (a year file read-only with attrib +R, remove an item that has names in three years, Vẫn ghi) on the new HEAD in the real app, headless, CM_E2E_OFFSCREEN=1, mem.py first: the alert must say the save was partial and name what is not saved; nothing says 'Chưa có gì thay đổi' or 'Đã lưu' wrongly; after you free the file, the next Lưu finishes exactly the held file, with no wrong loss count and no extra bin copy for files already written; closing the page with a part not written asks. Read the bytes of every file after each step. Also: the Recycle Bin sentence in the questions, Escape focus, and that the other pages using the shared Ask dialog still work (open one question on two other pages). Never edit code; mark nothing pass yourself; screenshots to evidence/T-450/. Remove only your own fake-church temp folders by exact name (and restore read-only attributes) or list them.
- Handback: handbacks/T-450.md (pass, no findings: half-way write, retry, leave question, bin sentence, Escape focus, shared Ask on 2 other pages)
- Note: From T-449: after a partial write the retry now ASKS again (the loss plan is rebuilt against disk): your old F1 probe stops at its line 203 for that reason, adapt it. Also: part 11 of the full check failed once on its first run and passed on rerun (test not captured): if you see a flaky roster spec, name it. Add aria-modal check: open a question on two other pages that use the shared Ask and confirm they still work.

### T-451 Review half-way write retry (T-449)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-449.md and handbacks/T-450.md. Narrow review of commit 50a8e14 (RosterSetupPage.svelte partial-write state, errors.ts manyLeft, Ask.svelte aria-modal). The retry plans the left files again from disk: prove (probes in evidence/T-451/, never edit src) that a retry never writes a file the pastor did not agree to (an outside edit made between the first try and the retry), never copies an unchanged file to the Recycle Bin twice yet always copies a file before its write, never loses cells beyond what its question named, survives the setup file itself being the held one, the partial state is cleared when the pastor discards or leaves, a second partial state (retry stops again). Check Ask.svelte change cannot trap focus or break keyboard on other pages. Findings need proof; never edit code; must-fix means data lost or written without a question or a false statement.
- Handback: handbacks/T-451.md (changes needed: 3 must-fix: name hidden after Bỏ và rời đi plus false leave sentence; Xoá buổi forgets the unfinished file; outside edit while retry question open is written over)
- Note: From the Coder's own list (T-449), please prove: (1) after a partial write the pastor picks 'Bỏ và rời đi': the setup file is new and 2028.md still has the old table; the roster page and a later cell save must not lose or hide typed names, and the page must say the year is out of step or fix it on open; (2) pressing Xoá buổi / Xoá lịch năm while an earlier save is unfinished (nothing guards it); (3) closing the window during an unfinished save asks; (4) an outside edit that stops a save part way. Rank (1) must-fix if names get lost or hidden with no word.

### T-452 Fix half-way write leftovers: hidden names, forgotten file, plan changed under the question (T-451)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: T-413
- Problem: half-way write reported as nothing changed
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-451.md (M1, M2, M3, optional; probes in evidence/T-451, replay npx playwright test --config evidence/T-451/pw.config.ts -g P1 | P2a | P3) and handbacks/T-449.md. Design Task. Load impeccable first. Red first. M1 MUST: after 'Bỏ và rời đi' with a partial write, the year file keeps the old table while the setup is new, so a typed name is hidden on the roster page with no word: (a) the leave question must tell the truth for a partial write ('Một phần chưa được ghi: <tệp>. Nếu rời trang, lịch năm đó giữ kiểu cũ và tên trong cột cũ sẽ chưa hiện trên trang. Mở lại Đặt lịch rồi Lưu để làm nốt.') not 'chữ vừa gõ sẽ mất'; (b) the roster page must say it when a year file's own tables do not match the setup's columns and an unread table cell holds text (reuse the T-448 unreadText idea / droppedRows; a plain notice 'Năm 2028 còn kiểu cũ, ... chưa hiện trên trang.' with no alert flood), and the setup page must offer to finish: a second Lưu thay đổi from the page (setup unchanged) must find the year files that do not match and write them (asking if names go); keep it small, and if (b) needs a plan change say so in the Handback instead of guessing. M2 MUST: partial = null after a successful save or Xoá buổi forgets files still left: keep the union of files not yet written; a Xoá buổi that stops part way adds to it, never replaces it; the 'Đã lưu' state only when nothing is left. M3 MUST: finishLeft (RosterSetupPage.svelte:241-248) and writeMade (:279-287) plan again at 'Vẫn ghi' without comparing with the plan the question was made from: if the new plan loses anything the question did not name (more cells, other files), do not write: show the new question with the new count and wait. Add tests that failed first (P1, P2a, P3 shapes). Do not touch anything else (optional findings 4 to 8: only a line each if trivial). Heavy runs: mem.py first (LOW means a light step and retry; no hook or commit while LOW; the hook has timed out on timing tests: run alone and retry once), one at a time, CM_E2E_OFFSCREEN=1. Run roster-change.spec.ts, roster-setup.spec.ts, roster-lists.spec.ts, roster-view.spec.ts, tests/renderer, tests/main, tests/shared, the hook. One local commit with T-452 in the message.
- Handback: handbacks/T-452.md

### T-453 Re-review half-way write leftovers after fix (T-452)
- Role: reviewer
- Status: done
- Blocked by: T-452
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read handbacks/T-451.md and T-452.md. Review the commit of T-452 only. Replay evidence/T-451 probes P1, P2a, P2b, P3, P6 (copy to evidence/T-453/, never edit src): no typed name stays hidden with no word after leaving a partial write (the roster page says it, the leave question is true, the setup page can finish it); Xoá buổi never forgets an unfinished file; an outside edit while any loss question is open (retry, first save, change from a day, Xoá buổi, Xoá lịch năm) leads to a new question, never to a write that loses more than named. Look for damage from the change (a question shown when nothing is lost, a notice on a normal roster page, a loop of questions, bytes written that no question named, the Recycle Bin filling with copies). Never put anything in the real Windows Recycle Bin. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-453.md (changes needed: 1 narrow must-fix + 1 optional, same gap)

### T-454 Fix delete questions whose count changes after they were read (T-453)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 14
- Tags: design
- Fix of: T-433
- Problem: delete question count changes after read
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, handbacks/T-453.md (must-fix 1 and optional 2; probes evidence/T-453, replay: npx playwright test --config evidence/T-453/pw.config.ts probe2 -g Q6 and Q4/Q5) and handbacks/T-452.md. Design Task. Load impeccable first. Read design/STYLE.md. Red first. MUST: Xoá lịch năm (RosterPage.svelte:198-205) compares the file as it is on disk with what its question counted when the button is pressed (and while the question is open): if it now holds more names/cells than the question said, do not send it to the bin or write; show a new question with the new count and wait (same idea as T-452 M3). SAME FIX for Xoá buổi (RosterSetupPage.svelte:314-339): the open question must not change its count in place; when the count changes, show it as a new question the pastor must answer again (no write until then). Do not touch anything else (optional 3 and others: one line each in the Handback). Heavy runs: mem.py first (LOW: light step and retry; no hook/commit while LOW), one at a time, CM_E2E_OFFSCREEN=1. Run roster-change.spec.ts, roster-setup.spec.ts, roster-view.spec.ts, tests/renderer, tests/main, tests/shared, the hook. Add tests that failed first (Q6, Q5 shapes). Fake names only; never the real Recycle Bin. One local commit with T-454 in the message; never push; leave out docs/gop-y-dung-thu.md and goals/.
- Handback: handbacks/T-454.md (commit 2b9c5cf; risky.py: RISKY)

### T-455 Re-review delete questions after fix (T-454)
- Role: reviewer
- Status: done
- Blocked by: T-454
- Done checks served: 10, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md and design/STYLE.md first. Read handbacks/T-453.md and T-454.md. Review the commit of T-454 only. Replay evidence/T-453 probes Q4, Q5, Q6, Q7 (copy to evidence/T-455/, never edit src): an outside edit while Xoá lịch năm or Xoá buổi question is open or just pressed leads to a new question, never to a write or bin copy that loses more than named. Look for damage (question shown when nothing changed, loop of questions). Short review. Never use the real Recycle Bin. Findings need proof. Never edit code. Outcome pass or changes needed.
- Handback: handbacks/T-455.md (pass, 0 must-fix, 3 optional)

### T-456 Review import page and import core (T-414, T-415)
- Role: reviewer
- Status: done
- Blocked by: T-415
- Done checks served: 11, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md and design/STYLE.md first. Review commits fa453ab (src/core/roster-import.ts, its tests and fixtures; never separately reviewed) and 12105f8 (import page). Focus: Nhập must never change the source file (bytes), never lose names/days off/rows already in the roster without asking, re-import asks, Nhập stays off until every question is answered, merge question has no default, nothing about a church in code, no .roster reading, no real church files, fake names only. Probe on a fake church in a temp folder (never the real Recycle Bin or real vault); mem.py before each heavy run, CM_E2E_OFFSCREEN=1, one run at a time. Keep it short. Handback with proof per finding and a Not checked line.
- Handback: handbacks/T-456.md (changes needed: 1 must-fix, name in extra cell dropped silently; 2 optional)

### T-457 Fix: import drops a name in an extra cell silently
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 11
- Tags: design
- Fix of: T-415
- Problem: import silent drop
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md and handbacks/T-456.md. In src/core/roster-import.ts readImport: when a table row has a non-empty cell past the header's last column, add a problem with that cell's text (does: 'left_out', same style as date_text) so the preview lists it with what the app will do and nothing is dropped silently; check problemLine in src/renderer/roster-import.ts has a sentence for it. Red test first (probe in evidence/T-456/probe.test.ts test A shows it: '| 03/01 | Mai Thử | Lê Thừa |' under a two-column header). Also fix T-456 optional 3: the picker in RosterImportPage.svelte line ~32 hides the app's folder Roster/Lịch phục vụ/ by exact-case prefix; compare case-insensitively. Do NOT change anything else (finding 2, text under a table, is left for the user). Update QUICKSTART only if a visible sentence changes. Heavy-run rules: mem.py first, CM_E2E_OFFSCREEN=1, one run at a time, under 3 min; run unit tests plus roster-import e2e spec. One local commit with T-457, never push, leave out docs/gop-y-dung-thu.md and goals/. Handback with evidence and a Not checked line.
- Handback: handbacks/T-457.md (commit 45f40d2; risky.py: NOT RISKY)

### T-458 Test import page through the real screen (check 11)
- Role: tester
- Status: done
- Blocked by: T-457
- Done checks served: 11
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md, PLAN.md, GOAL.md, docs/plans/plan-10a.md, design/STYLE.md, handbacks/T-414.md, T-415.md, T-456.md, T-457.md first. Use the app like a person on a fake church (temp folder, never the real vault or real Recycle Bin) against Done check 11: copy tests/fixtures/roster/*.md into Roster/ (one in a subfolder); Lịch phục vụ > Nhập lịch có sẵn; for each fixture check preview (days, columns, names, odd places listed with what the app will do, years, Dec to Jan), the Hát Dẫn merge question (no default, Nhập off until answered), a no-year file, a no-date file, a table row with an extra cell ('| 03/01 | Mai Thử | Lê Thừa |' must list Lê Thừa, not drop it), Nhập then the roster page shows imported names locked, source files byte-for-byte unchanged, same file again asks. Also use audit and screenshots at 1280 and a wide width (design audit; list problems, taste items marked needs your look). Heavy-run rules: mem.py first, CM_E2E_OFFSCREEN=1 for scripted runs, one run at a time, under 3 min. Handback with evidence files, pass/fail per point and a Not checked line.
- Handback: handbacks/T-458.md (FAIL 1 major: intermittent 'Ghi chú vừa được sửa bên ngoài' on 2nd import; all else pass)

### T-459 Test Tuần này tile on Trang chủ
- Role: tester
- Status: done
- Blocked by: 
- Done checks served: 15
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (audit). Read CONSTITUTION.md, PLAN.md, design/STYLE.md first. Test commit c39eaac (handbacks/T-416.md). Use the real screen on a fake church in %TEMP%: Trang chủ tile 'Tuần này' at 1x1, 2x1, 1x2, 3x2: shows this week's services by day with people; daily services each day; day off 'Nghỉ: lý do'; week across New Year reads two year files (05/01/2027 and 03/01/2027 via __setToday); empty week says 'Tuần này chưa có lịch phân công'; click tile and 'Xem tất cả' open Lịch phục vụ; broken file shows warn line; no sideways scroll, no overflow, text readable at 1280 and 2560; no console errors. Edit a year file outside the app and see if the tile updates. Screenshots into evidence/T-459/. No real Recycle Bin, clean temp folders with cleanup.py. Handback with pass/fail per check and a Not checked line.
- Handback: handbacks/T-459.md

### T-460 Test fit, keyboard and second-import fix (checks 16, 17)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 16, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (audit). Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 16, 17), design/STYLE.md, QUICKSTART.md, handbacks/T-417.md, handbacks/T-458.md first. Test commit d5ee27e through the real screen on a fake church in %TEMP% (fake names only). 1) T-458 major: with a church folder Roster/lịch phục vụ/ (other letter case) run the import twice and more (hai-ngay-mot-hang with 'Chỉ giữ tên mới: Hồ Gia' then xuat-cong-cu-cu merged; repeat at least 8 runs): the message 'Ghi chú vừa được sửa bên ngoài ứng dụng' must never show for the app's own write; replay evidence/T-458/probe3.mts. 2) Check 16: every roster screen (Lịch phục vụ, Đặt lịch, Nhập, lists, tile) fits at 1280, 1920, 2560, 3072, 3840 without sideways scroll or cut text, and works by keyboard alone (Tab order, Enter, Escape closes forms, focus after a question, leave question wording). 3) Check 17: take screenshots of each roster screen into evidence/T-460/ for the pastor's look (do not pass taste items, mark needs your look). Also re-check T-458 small targets under 24px. Handback pass/fail per item, evidence links and a Not checked line. No real Recycle Bin; clean temp folders with cleanup.py; no Electron left. Heavy-run rules: mem.py first, CM_E2E_OFFSCREEN=1, one heavy run at a time.
- Handback: handbacks/T-460.md

### T-461 Final pass: review the whole Goal
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass,design
- Fix of: -
- Problem: -
- What to do: Final pass. Read TEAM-RULES.md, CONSTITUTION.md, PLAN.md, GOAL.md, design/STYLE.md, QUICKSTART.md, plan 10a docs first. Review the whole Goal (plan 10a, roster Lịch phục vụ) on HEAD d5ee27e against every Done check 1-17 and every user story: does the code match the Goal (converge: report each check as met / missing / partial / contradicts / unrequested). Check secrets, data loss (ask before loss), network exposure, untrusted input (markdown tables, import), tests, nothing about a particular church in src, fake names only, no .roster import, bin copies before deletes. Read all handbacks/T-4xx.md and the open items lists: do not repeat resolved items. Use critique for design. Findings need proof. Read-only; do not edit code. NO heavy runs unless python ~/.claude/agent-team/scripts/mem.py says OK (memory is often LOW); prefer reading code and the existing evidence. Never touch the real Recycle Bin. Handback handbacks/T-461.md with verdict pass or changes needed, a converge table, questions for the user, and a Not checked line.
- Handback: handbacks/T-461.md (final pass: pass, 0 must-fix, 4 optional)

### T-462 Renaming a person follows into the roster
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (Global rules, the two file shapes, the lock, the writer), design/STYLE.md, GOAL.md (US4, check 9, Clarifications of 2026-12-20) and handbacks/T-440.md finding 3. Today a rename in Người moves the link in a roster list but leaves the list's ten and every roster cell with the old name, and both names are suggested. Pastor's decision 2026-12-20: the new name must follow into the lists, the suggestions AND the names already in roster cells, past and future. WHAT TO BUILD: (1) When saving a person changes the name the roster uses for that person (ten_goi, else ho_ten; so a ten_goi change counts too, and so does a ho_ten change that moves the note file), count the roster cells in every year file that hold the old name. If lists or cells would change, ask BEFORE anything is written: say the old and new name and how many cells in which years. Yes: the person and the roster follow. Cancel: nothing at all is written and the typed form stays. No roster, or no use of the name: no question, the save works exactly as today. (2) Update ten of the list entries linked to this person only when ten is the old name; a ten the pastor typed differently stays. Free names (no link) in lists are not this person: leave them. (3) Change a cell slot only when its whole text is exactly the old name (NFC compare), never a part of a longer text; also fix the shown words of a [[link]] to this person where they are the old name, and keep it a link. Keep the lock (bold), every other slot, column, off day, escape and the pastor's own text byte for byte; also keep may_xep and khong_xep consistent so a lock state never changes. (4) Two people share the old name (another person note with the same roster name, or a free list entry with the same text): leave plain-text cells of that name unchanged and say so plainly, with the count; links to this person and this person's own list entry still follow. If the NEW name is already another person's roster name, warn in the same question. (5) Safety: use the existing writer and its guards; a file changed outside, locked or broken must never be overwritten; a half-way write must be said truthfully and be finishable with Thử lại, like links_not_fixed; check all files before the first write; put a Recycle Bin copy first if the plan's rules ask for it for such a change. One log line per the existing style, without private text. (6) After the rename the roster page, step Danh sách, suggestions and the Tuần này tile show the new name without a restart, and the old one is no longer suggested. The saved file shapes must NOT change; if they must, or if PLAN.md forbids something here, hand back blocked. Do not edit PLAN.md or docs/plans. Reuse the existing confirm box and wording style. Tests: unit tests for matching, shared names, links, locks, escapes, several years and part-way failure; one e2e for yes, cancel and shared name. Fake names only. Keep QUICKSTART.md current. Full check on your commit, one part per call, per TEAM-RULES. One local commit with T-462; docs/gop-y-dung-thu.md, goals/, GOAL.md, BOARD.md and .vitest/ hold changes that are not yours: do not commit or undo them. Finished = the above works, tests green, screenshots of the question (normal and shared name) in evidence/T-462/, Handback written.
- Handback: handbacks/T-462.md (commit cc4e491; risky.py: RISKY)

### T-463 Review: rename into the roster
- Role: reviewer
- Status: done
- Blocked by: T-462
- Done checks served: 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (critique, short: the question box only, from evidence/T-462 screenshots). Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (file shapes, the lock, links in cells), GOAL.md (US4, check 9, Clarifications 2026-12-20), the T-462 entry in BOARD.md and handbacks/T-462.md. Review commit cc4e491 (git show cc4e491). It rewrites roster cells in bulk across year files, so data loss is the main question. Try to break, with your own throwaway probes on a temp vault: renameInYear (only whole slots equal to the old name change; NFC/NFD; escaped names; names with comma, pipe, bold or a date shape; daily and sparse tables; off rows; locks, may_xep, khong_xep; pastor's own text kept byte for byte; CRLF); writeBoth in PersonPage (cancel writes nothing; file changed outside between the count and the write; locked or broken year file; stop half way, Thử lại, and renaming again after a restart); shared old name and a new name already in use; a NEW name that could read as several slots, empty, or '-'; the link change in src/core/links.ts, which the whole app uses: does it alter or miss links in other notes? Also Ask.svelte (line breaks now start paragraphs): do other questions still read right? The Coder added its own rule: a list entry linked to ANOTHER person with the old name also counts as shared; judge it. Run only light tests (unit tests of these files); no build or full check. Findings need proof; say must-fix or optional for each. Delete your temp files. Put probes in evidence/T-463/. Write handbacks/T-463.md with verdict pass or changes needed.
- Handback: handbacks/T-463.md (verdict: changes needed, 1 must-fix)

### T-464 Test check 9: rename on screen
- Role: tester
- Status: done
- Blocked by: T-466
- Done checks served: 9
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first; audit plus screenshots of the rename question. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md, GOAL.md (check 9 with its 'You will see' line, Clarifications 2026-12-20), design/STYLE.md, handbacks/T-440.md, T-462.md and T-463.md. Use the real app (CM_E2E_OFFSCREEN=1) on a fake church in %TEMP%/agent-team/T-464/. Prove check 9 on screen: rename a person in Người who has names on past and future days in two year files: the count in the question equals a hand count; Chưa lưu and Escape change no byte in any file; Lưu và đổi tên changes list, suggestions, all the person's cells and the Tuần này tile without a restart, and the old name is no longer suggested; the profile link still works; all other bytes of the year files are the same. Then a name two people share: plain cells stay, the app says so. Then the paths the Coder did not try on screen: a change of Tên gọi only; a person without Tên gọi; a new name already in use; a name over 120 letters or '-'; a broken year file; a read-only year file, then Thử lại. Also undo on the roster page after a rename: does it bring back an old name silently? Recheck quickly that Nghỉ still keeps existing names. Keyboard: focus on the question and after it, at 1280 and 3072. Heavy-run rules in TEAM-RULES. Evidence in evidence/T-464/. Write handbacks/T-464.md.
- Handback: handbacks/T-464.md (verdict: pass, 4 minor)
- Note: T-465 (56cbcb5) fixed T-463 finding 1; read handbacks/T-465.md too. Also prove on screen: a person with Ten goi '-' and a year with empty marks; clear Ten goi and save: no question, every mark still there.

### T-465 Fix: an old name '-' must not match empty marks
- Role: coder
- Status: done
- Blocked by: T-463
- Done checks served: 9
- Tags: -
- Fix of: T-462
- Problem: rename touches cells that are not the person
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (the lock, the cell) and handbacks/T-463.md finding 1. Fault: a person whose roster name is '-' (Tên gọi or Họ tên '-') and is then renamed turns every empty-on-purpose mark (-, —, –) in every year file into the new name. Fix it at its cause in src/renderer/roster-rename.ts (renamePlan): when the OLD name is one a roster cell cannot hold as a name (badRosterName), no plain cell may change and no count may include it. Check that links to this person and this person's own list entry are still handled sensibly, and that a rename from such a name still saves the person as today. Also guard renameInYear in src/core/roster-file.ts if any other caller could reach it with such a name. Test first: unit tests red, then green, for '-', '—' and '–' as Tên gọi and as Họ tên, over two years with the real writer; all year files stay byte for byte the same. Then run the Reviewer's probes: npx vitest run -c evidence/T-463/vitest.probe.config.ts (its two red tests must turn green; if a probe expects something else now, say which and why). Nothing else from T-463: findings 2 to 6 and the wording notes stay as they are. Light checks only: the unit tests and tests/e2e/roster-rename.spec.ts after a build; the Orchestrator runs the full check. One local commit with T-465; do not commit or undo docs/gop-y-dung-thu.md, goals/, GOAL.md, BOARD.md, handbacks/ or .vitest/. Write handbacks/T-465.md.
- Handback: handbacks/T-465.md (commit 56cbcb5; risky.py: NOT RISKY)

### T-466 Re-review: the dash fix
- Role: reviewer
- Status: done
- Blocked by: T-465
- Done checks served: 9
- Tags: -
- Fix of: -
- Problem: -
- What to do: Short re-review of commit 56cbcb5 only. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-10a.md (the cell, the lock), handbacks/T-463.md finding 1 and handbacks/T-465.md. Is finding 1 closed at its cause, for '-', the long dash and the short dash, in plain cells, bold cells, off rows, may_xep, khong_xep, a broken year file and a broken setup file? Run your probes again (npx vitest run -c evidence/T-463/vitest.probe.config.ts) and try the near cases: an old name with spaces around a dash, '--', a name over 120 letters (the Coder says such a name in a plain cell now stays old without a word: judge whether that is must-fix or optional), and a dash name shared by two people. Is the move of badRosterName into src/core clean? Light tests only, no build. Do not reopen findings 2 to 6. Findings need proof; must-fix or optional for each. Probes in evidence/T-466/. Delete temp files. Write handbacks/T-466.md with verdict pass or changes needed.
- Handback: handbacks/T-466.md (verdict: pass, 2 optional)

### T-467 Final pass 2: the rename change
- Role: reviewer
- Status: done
- Blocked by: T-464
- Done checks served: all
- Tags: final-pass,design
- Fix of: -
- Problem: -
- What to do: Final pass. Design Task. Load impeccable first (critique from existing screenshots only). Read CONSTITUTION.md, PLAN.md, docs/plans/plan-10a.md, GOAL.md (with the Changes and Clarifications of 2026-12-20), design/STYLE.md and QUICKSTART.md. The first final pass (handbacks/T-461.md) passed on d5ee27e; since then only cc4e491 (T-462) and 56cbcb5 (T-465) changed code. Review HEAD 56cbcb5: (1) git diff d5ee27e..56cbcb5 as a whole against GOAL US4, check 9 and the constitution; (2) converge table: every Done check 1-17 and every user story as met / missing / partial / contradicts / unrequested; for those the two commits cannot touch, confirm that from the diff and lean on T-461 instead of repeating it; (3) the shared parts these commits changed (src/core/links.ts, Ask.svelte, roster-file.ts, data.svelte.ts): could any other check have broken? (4) secrets, data loss, network exposure, untrusted input, fake names only, nothing about a particular church in src. Already judged, do not repeat: T-463 findings 2-6, T-466 findings 1-2, T-464 minors 1-4 (all optional, go to REPORT), unless you can prove one is must-fix. Checks 12 and 17 wait for the pastor: report them as waiting, not as missing. No build, no e2e: the Orchestrator runs the full check. Include a safety note for the report (what it stores, deletes, sends; safe with real data or not). Write handbacks/T-467.md with verdict pass or changes needed, the word converged or the open items, and Not checked or skipped.
- Handback: handbacks/T-467.md (final pass 2: pass, converged, 1 optional)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-406 done; T-407 to T-417 on the Board (build Tasks for US1 to US7), trace_check PASS; T-407 started.
- T-407 done (core setup and dates, 55 tests); T-418 tester for it; T-408 started.
- T-418 done: core day maths pass (0 mismatches in 16,416). Check 3 and 4 not ticked: screens not built.
- T-408 done (year file core, 61 tests). RISKY: Reviewer T-419 next, then a fix Task for Coder risks 1 and 3, then Tester.
- T-419 done: changes needed (5 must-fix: wrong nam wipes names, silent overwrite across period tables, every-N-weeks shifts after a change, ids not file-unique, two slow regexes). Fix Task T-420, then a new Reviewer, then the Tester.
- T-421 re-review: T-419 findings 1 to 7 fixed; 1 must-fix left (rows the app did not read could be deleted on a table rewrite). Fix T-422 started (2nd fix Task of this Problem; limit 3).
- T-422 done (droppedRows helper, moc only for cach>1, blank-line rule narrowed). NOT RISKY; narrow re-review T-423 started.
- Resumed 2026-12-19: T-423 reviewer was lost with the old session (probe files in evidence/T-423, no Handback); reset to todo, new Reviewer started.
- T-423 done: 1 new must-fix (kept hand-typed row lands under shifted columns). Fix T-424 added = 3rd fix Task of this Problem, limit reached: asked the user before starting it. Off-day reasons: T-413 will ask (no core change).
- User approved the 3rd fix Task T-424 (2026-12-19); T-424 started.
- T-424 done (3 tests, 144 core tests pass). Year file core accepted at core level; T-409 started. Off-day difference check goes to T-413.
- T-409 done but RISKY (regex on page argument): Reviewer T-425, then Tester T-426, then T-410 (blocked by T-426).
- T-425 done: changes needed (page blank on duplicate keys, 2 must-fix). Fix T-427 (new Problem), re-review T-428, then Tester T-426, then T-410. Taste questions from critique (today mark, empty-year message, long names, view switch look) kept for the screenshots round at the end.
- T-427 done; narrow re-review T-428 started.
- T-428 done: pass. Two optional findings (hand-damaged ids still throw; huge so_nguoi) moved to T-411 where broken files are handled. Tester T-426 started.
- T-426 done: viewing side of checks 2, 3, 4 shows as GOAL says; 4 minor findings given to T-410. T-410 started.
- T-410 done but RISKY (page writes the vault): Reviewer T-429, Tester T-430, then T-411 (blocked by T-430).
- T-429 done: changes needed (2 must-fix: save writes over year file and setup file on disk with no question). Fix T-431 (new Problem), re-review T-432, then Tester T-430, then T-411. Taste questions from T-429 critique (24-hour time boxes, chips for days taken out, repeated rows per sitting, column headers) kept for the final screenshots round.
- T-431 done; re-review T-432 started.
- T-432 done: changes needed (2 narrow must-fix: '-' marks and a hand-typed key inside a version go with no question). 2nd fix Task T-433 of this Problem (limit 3); re-review T-434 will also replay the on-screen probes.
- T-433 done after the user freed memory; re-review T-434 (with on-screen replay) started.
- T-434 done: pass. Tester T-430 started.
- T-430 done: checks 1, 2, 3, 4, 7 work on screen (pass at Tester level). 4 minor findings to T-417. T-411 started.
- T-411 done but RISKY (page writes the vault): Reviewer T-435, Tester T-436, then T-412 (blocked by T-436). Heading-escape item (T-430 finding 5) carried to T-413 note.
- T-411 commit amended to 6763ebd (headings escaped). Same-name services still get identical headings: cosmetic only, tables match by id; left as is.
- T-435 done: changes needed (1 must-fix: setup breaking with a cell box open throws; plus pastor's decision 2026-12-19: [[links]] in cells stay links, logged in GOAL Clarifications). Fix T-437, re-review T-438, then Tester T-436, then T-412.
- T-435 additions: heading escape (6763ebd) is safe (36 odd names round trip; old headings read; optional: name '1. x' becomes '## \1. x'). IME: no silent loss in the probe; a real Unikey/Telex check needs the pastor: goes into REPORT needs-your-look.
- T-437 done; re-review T-438 started.
- T-438 done: pass. Tester T-436 started.
- T-436 done: checks 5, 6, 13 work on screen. T-412 started.
- T-412 done but RISKY (writes setup, year files and a person note): Reviewer T-439, Tester T-440, then T-413 (blocked by T-440).
- T-439 done: changes needed (3 must-fix: people with unanswered gender dropped by Lưu; each_key_duplicate; same-name people picked not asked). Fix T-441 (new Problem), re-review T-442, then Tester T-440, then T-413.
- T-439 follow-up: Coder's 3 risks judged, no new must-fix. Nam/Nữ/Nhóm n names accepted. Split on a made roster asks and empties the column on past days: not against check 9, belongs to T-413. T-441 item 4 reduced to wording only.
- T-440 done: checks 8, 9 work on screen. Minor: 120-letter names cut silently, same group name twice allowed, old name still suggested after a rename, focus lost after gender answer, Escape does not close Nghỉ form. To T-417.
- T-444 done: changes needed (3 must-fix: duplicate item names throw; Xoá lịch năm says no names while named cells go; lists-only save has no Recycle Bin copy). Fix T-446, re-review T-447, then Tester T-445, then T-414. Pastor question for the end: a changed meeting day hides names already typed on later old days.
- T-445 done: fail, 1 major (half-way write reported as nothing changed). Checks 10, 14 otherwise hold on screen, real Recycle Bin copies match. Fix T-449 (new Problem), retest T-450, then T-414.
- T-451 done: changes needed (3 must-fix). Fix T-452, re-review T-453, then T-414.
- Task cap: 48 of 60 reached (warn). Pastor chose: keep going with shorter reviews; if the cap runs out, stop and report passed/failed checks. Cap never raised by Orchestrator.
- T-452 done (433a41c, NOT RISKY by risky.py). Whole check not yet run by Coder; I run it at the end. T-453 re-review stands in for a Tester (cap).
- T-453 changes needed (Q6: Xoá lịch năm loses more than its question; Xoá buổi count changes in place). Fix T-454, re-review T-455, then T-414.
- T-454 done 2b9c5cf RISKY -> T-455. Note: trashRoster can throw note_changed (plan 10a lists only trash_failed, no_recycle); log lines 'Ghi nốt lịch năm...' not in plan list: text-only, list in REPORT.
- T-455 pass. T-414 started.
- T-414 done fa453ab. risky.py flagged only RegExp.exec / delete-property in a pure core file (checked by me). Separate Reviewer skipped for cap; T-415 Reviewer also reviews roster-import.ts.
- 2026-12-20: pastor decided a rename in Người follows into lists, suggestions and existing cells (past and future) after a count and a question; shared names left alone and said. GOAL US4 and check 9 changed, check 9 back to not checked. T-462 created. 3 Tasks remain for Reviewer, Tester, final pass; a fix Task would pass the cap: ask the user then.
- T-462 done cc4e491, RISKY: Reviewer T-463, then Tester T-464. Coder ran full check on 31adb85, part 18 again on cc4e491; I run the full check on the final commit.
- T-463 done: changes needed (1 must-fix: an old roster name '-' turns every empty-on-purpose mark into the new name). Needs a fix Task plus the final pass: 61 Tasks, over the cap of 60. Asked the user to raise the cap to 64. Optional findings 2-6 and the three wording notes go to REPORT.
- 2026-12-20: the user raised the Task cap for this Goal from 60 to 64 (GOAL.md; config.json unchanged, so the Counts line still says 60).
- T-465 done 56cbcb5, NOT RISKY. Re-review T-466 (rule after changes needed), then Tester T-464.
- T-466 done: pass, 2 optional (to REPORT). Tester T-464 started.
- T-464 done: pass, 4 minor wording (to REPORT). Check 9 pass. Final pass T-467 started on 56cbcb5; full check by me after it.
- T-467 done: final pass 2 pass, converged. Full check by me on 56cbcb5: parts 1-21 green, 1355 unit tests. REPORT updated. Waiting for the pastor: check 17 (pictures sent) and check 12 (his own import).
- 2026-12-20: the pastor said yes to the pictures: check 17 pass. Only check 12 (his own import) is left before the Goal closes.
- 2026-12-20: check 12 fail. The pastor says the old tool does not export the format the import needs. The fixture xuat-cong-cu-cu.md was our guess of that export, so check 11 never proved the real shape. No new Task yet: asked him whether the team may read the export part of the old tool.
