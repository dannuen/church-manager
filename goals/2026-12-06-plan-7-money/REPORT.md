# REPORT

Plan 7 of 11: Money / Tài chính. Written 2026-12-06.

1. **Verdict:** Goal reached. All 6 Done checks pass and the final review passed and converged.

2. **How to open the app:** in `F:\Church Manager App`, run `npm start` (a desktop window, no web address). Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, which you can also open in Obsidian. Plans 3 to 6 gave you People, Lists, Families, Chi phái, Ban ngành, Ban Chấp sự, Thăm viếng and Cài đặt. In this step you get Tài chính (the church's money). Each year is one file in the `Tài chính` folder, for example `Tài chính/2026.md`. It holds each month's total Thu (money in) and Chi (money out) in whole đồng, and a note for each month. On the Tài chính page you pick a year (or `Năm mới` for a new one), type a month's Thu, Chi and note in its row, and press `Lưu`. Only that month changes; anything you wrote under the other months in Obsidian stays exactly as it was. A number written `52.400.000` or `52 400 000` is understood; letters, decimals and negative numbers are refused with a message that shows how to type it. The page shows Tổng thu, Tổng chi and Còn lại (Thu minus Chi), and a graph with a Thu bar and a Chi bar for each month and a line for each monthly average. Four switches show or hide each of these, and the app remembers your choice in your Hub folder. A month you have not filled in is left out of the averages. The dashboard tile shows this month's Thu, Chi, Còn lại and a small graph, or "Chưa nhập tháng N" with a `Nhập ngay` button. `Báo cáo năm` shows the year's report: the totals, the month table, the graph, every month's note and, when last year has numbers, a comparison with last year. `Lưu báo cáo` saves it in the church folder as `Tài chính/Báo cáo <năm>.md`. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

3. **Done checks**
   - 1. Money rules: pass. Evidence: `handbacks/T-211.md`
   - 2. Money page: pass. Evidence: `handbacks/T-213.md`
   - 3. Graph and 4 switches: pass. Evidence: `handbacks/T-213.md`, `evidence/T-213/`
   - 4. Money tile: pass. Evidence: `handbacks/T-219.md`
   - 5. Year-end report: pass. Evidence: `handbacks/T-221.md`, `evidence/T-221/report-1920.png`
   - 6. All tests, full-screen, fake church, church folder unchanged: pass. Evidence: `handbacks/T-221.md` (519 unit and 129 screen tests; the full run was done in parts, not as one command)

4. **Needs your look:** none.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: each year's monthly Thu, Chi and month notes in `Tài chính/<năm>.md` inside the church folder, the year report in `Tài chính/Báo cáo <năm>.md` when you press `Lưu báo cáo`, one line per change in the church folder's `_log`, and your four graph switches in your Hub folder.
   - Deletes: no files. Emptying a Thu or Chi box and pressing `Lưu` removes that one number (you agreed to this), and a saved report is replaced only after the app asks you.
   - Sends out of the computer: nothing. The money code opens no connection and no port.
   - Safe with real data: yes, for the money part. It changes one month at a time, refuses to write over a change made in Obsidian, and leaves the rest of the file exactly as typed. Keep the usual backup or git copy of the church folder, as for any real data.

6. **Not checked or skipped**
   - The app was not started with your real settings or your real church; all tests used a fake church.
   - The Windows folder picker was not driven.
   - No test with a real Obsidian save, a screen reader or 200 % zoom.
   - Secrets were scanned with a simpler fallback (the usual scanner tool is not installed).
   - A report saved while Obsidian edits at the same instant was not tested.
   - Tile sizes other than 1x1 and 1x2 were not re-tested after the last tile fix.

7. **Problems and blocks that happened**
   - Fixed during the work: `500.000` typed by hand counted as 500; two ways a save could lose money data without asking; large amounts cut off on the tile.
   - A plain `500.000` typed in the year file now counts as 500.000 đ.
   - **Open small faults (not fixed):**
     - The year report does not say when a month's amount was left out because it was typed wrong (for example `52400000.5`). The money page does warn. This is the one most worth fixing.
     - On the tile, a broken year file looks like "not entered", and a wrong amount shows no warning.
     - One warning for a hand-edited month has wrong wording.
     - Amounts of 11 digits or more are cut off inside the typing box on the money page.
     - A report file with Windows line endings counts as different, so the app asks to replace it. A broken report file asks first, then refuses.
     - Keyboard focus is sometimes lost after saving or after the replace question; Tab can leave the question box.
     - Light red graph bars and small grey labels are hard to see (left for the design step).
     - The year picker goes blank if the year file is deleted while open.
     - Rare hand edits: YAML shortcuts (`*x`) can still count a wrong amount; a `# comment` can be dropped on a rewritten number.
     - Older screens, not money: church name accent clipped, red line over the People number, `Xem tất cả` squashed on one tile at 1280 wide.
     - Twice the app opened on the church list instead of your last church; not reproduced in about 17 later tries.

8. **Counts:** Tasks 20 (1 cancelled) | fix Tasks 3 | blocks 1 (waiting on your three answers). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App`, `GOAL.md`, `BOARD.md`, `handbacks/`, `evidence/`
