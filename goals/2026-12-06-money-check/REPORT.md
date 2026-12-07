# REPORT

Goal: check and fix the money carry-over and funds work (commit `5ebfdbd`). Written 2026-12-06.

1. **Verdict:** Goal reached. All 7 Done checks pass with evidence, the fourth final review passed and converged, and I re-ran the money tests, `check:part1`, `check:part2` and the full-screen check myself on the final code (commit `181ce90`).

2. **How to open the app:** in `F:\Church Manager App`, run `npm start` (a desktop window, no web address). Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, which you can also open in Obsidian. Plans 3 to 6 gave you People, Lists, Families, Chi phái, Ban ngành, Ban Chấp sự, Thăm viếng and Cài đặt. In this step you get Tài chính (the church's money). Each year is one file in the `Tài chính` folder, for example `Tài chính/2026.md`. It holds each month's total Thu (money in) and Chi (money out) in whole đồng, and a note for each month. On the Tài chính page you pick a year (or `Năm mới` for a new one), type a month's Thu, Chi and note in its row, and press `Lưu`. Only that month changes; anything you wrote under the other months in Obsidian stays exactly as it was. A number written `52.400.000` or `52 400 000` is understood; letters, decimals and negative numbers are refused with a message that shows how to type it. The page shows Tổng thu, Tổng chi and Còn lại (Thu minus Chi), and a graph with a Thu bar and a Chi bar for each month and a line for each monthly average. Four switches show or hide each of these, and the app remembers your choice in your Hub folder. A month you have not filled in is left out of the averages. The dashboard tile shows this month's Thu, Chi, Còn lại and a small graph, or "Chưa nhập tháng N" with a `Nhập ngay` button. `Báo cáo năm` shows the year's report: the totals, the month table, the graph, every month's note and, when last year has numbers, a comparison with last year. `Lưu báo cáo` saves it in the church folder as `Tài chính/Báo cáo <năm>.md`. Each month also has Đầu kỳ (the money at the start of the month) and Cuối kỳ (the money at the end). The app works them out: a month starts with what the month before ended with, January starts with last December, and the very first month starts at 0 unless you type a number. You may type your own Đầu kỳ or Cuối kỳ; your number is kept and carries on, and when it does not match the app's sum the page tells you which month and by how much, but never refuses it. Besides the main fund (Quỹ Tự trị) you can keep other funds, for example for a Christmas event: each is its own file in `Tài chính/Quỹ/`, with its own Thu and Chi lines. When its purpose is over, `Gộp quỹ` closes it and adds what is left to Quỹ Tự trị (or another open fund) in the month of the day you pick; a day earlier than the fund's last line is refused. If a fund file edited by hand cannot be counted (two funds merged into each other, a fund name that does not exist, a merge day the app cannot read), that money is counted nowhere and the fund says so in plain words, so no number is counted twice. The page totals show Đầu kỳ, Tổng thu, Tổng chi, Còn lại (Thu − Chi) and Cuối kỳ; the tile shows this month's Thu, Chi, Còn lại and Cuối kỳ. The year report and the dashboard tile show the same Đầu kỳ and Cuối kỳ as the page. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

3. **Done checks**
   - 1. Balance rules: pass. Evidence: `handbacks/T-232.md`, `T-247.md`, `T-248.md`; vitest money + funds 40 passed.
   - 2. Fund rules: pass. Evidence: `handbacks/T-229.md`, `T-237.md`, `T-248.md`.
   - 3. Money page balances: pass. Evidence: `handbacks/T-232.md`, `T-240.md`, `T-244.md`, `T-247.md`.
   - 4. Funds page: pass. Evidence: `handbacks/T-237.md`, `evidence/T-237/`.
   - 5. Year report: pass. Evidence: `handbacks/T-232.md`, `T-247.md`; `check:part1`.
   - 6. Dashboard tile: pass. Evidence: `handbacks/T-232.md`, `evidence/T-232/D-tile-*.png`.
   - 7. Nothing broke: pass. Evidence: `check:part1` 71 passed, `check:part2` 71 passed, full-screen check 1 passed (my runs), `handbacks/T-248.md`.

4. **Needs your look:** (none of these blocks the Goal; each only comes up when a file is edited by hand in Obsidian)
   - A plain `Lưu` of a month whose file holds a number the app refuses (for example `thu: 812.347`) is now refused with nothing written. Before, it quietly saved 812347. Safe direction; tell me if you want it the old way.
   - The year report says "Đã gộp vào …" for a fund whose money counts nowhere (unknown fund name, unreadable merge day), and shows 0 đ for a fund with an unreadable line, with no warning in the report (the fund's own page warns).
   - A fund closed by hand with money left and no `chuyen_vao` gets no warning.
   - Two rules were added that you were not asked about: a merge day not written `YYYY-MM-DD` (for example `2027/02/01`) counts nowhere and warns, and `Gộp quỹ` is refused while a fund has a line the app cannot read. Both are written in PLAN.md.
   - A number typed in the box as `812.347` saves as 812347 (the dot means thousands); only a decimal written in the file is refused.
   - Still open in PLAN.md and left as built: a negative remainder (5), a remainder of exactly 0 (6), the tháng 1 sentence (10), and the small gaps in question 12.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: each month's Thu, Chi, typed Đầu kỳ and Cuối kỳ and a note in `Tài chính/<năm>.md`; each fund's lines, note and merge in `Tài chính/Quỹ/<tên>.md`; the year report in `Tài chính/Báo cáo <năm>.md`; one line per change in `_log`. All inside the church folder on this PC.
   - Deletes: a fund line when you press `Xoá` and then `Xoá dòng này`; a number when you empty its box and press `Lưu`; the typed Đầu kỳ and Cuối kỳ of one month when you press `Dùng số tính` (only numbers the app can read). No file is ever deleted. A number the app cannot read is never deleted or changed; the app asks you to fix it.
   - Sends out of the computer: nothing. The money code has no internet code and opens no port.
   - Safe with real data: yes. Numbers typed in the app or in Obsidian (with or without dots, such as `120000` or `120.000`) count as typed. A number with a real decimal or letters is not counted and the page says so.

6. **Not checked or skipped:**
   - Phone width, keyboard-only use, screen-reader use and restart-after-save were not tested by any Tester.
   - Some Testers did not open every screenshot; the numbers were read from the screen by script.
   - The Obsidian program itself was not used; hand-edited files were written by script.
   - Report and tile with dotted values were checked by code reading plus the Tester's runs; `Xoá khoản quỹ` and `Sửa ghi chú quỹ` log lines are in the code but no test reads them.
   - One YAML alias case (`thu: *x`) counts as 120 đ with no notice; nobody types money that way (Reviewer optional finding).
   - The Tester for the first balance test used Playwright's Electron launcher, not the browser session.
   - The `impeccable` audit was not scored; the fund view was measured by the full-screen spec and looked at by eye.

7. **Problems and blocks that happened:**
   - The final review said "changes needed" three times, each time finding a narrower case of the same problem (a hand-typed money number the app refuses being dropped or rewritten). After the third I stopped and asked you; you chose one more fix (A), and the fourth review passed.
   - `tests/e2e/person.spec.ts:93` (a private note rename, not money code) failed once in two full runs; it passes alone and on re-run, so it looks flaky. Cause not found.
   - The Coder of T-229 died before its Handback; a new Coder finished from the partial work. The Reviewer Task T-236 was cancelled because the risk script said NOT RISKY.
   - T-241's Handback says "no tests ran"; that is wrong, the commit hook ran the project check (539 unit tests green).

8. **Counts:** Tasks 24 of 60 | fix Tasks 4 | blocks 0 (one stop-and-ask on the fix limit). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App`; `GOAL.md`, `BOARD.md`, `handbacks/` (T-225 to T-248), `evidence/`, `PLAN.md`, `QUICKSTART.md`. Local commits only, nothing pushed (last: `181ce90`).
