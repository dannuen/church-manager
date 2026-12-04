# REPORT

1. **Verdict:** Goal reached (plan 5 of 11: Ministries + Ban Chấp sự). 11 of 11 Done checks pass with evidence, and the Reviewer's final pass passed (2026-12-03).

2. **How to open the app:** open PowerShell in `F:\Church Manager App\` and run `npm start` (first time only: `npm install`). A desktop window titled Church Manager opens. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, one file per person, which you can also open in Obsidian. Plans 3 and 4 gave you People, Lists, Families and Chi phái. In this step you get the Ban ngành: one small note per ministry (its name, whether it goes by age, and the age range), while each person's own file says which ministries they are in, in what role and since when. The app suggests an age ministry for a person, and on a ministry's page lists the people who have grown out of its age range, with a `Chuyển` button. You also get the Ban Chấp sự: one note per term (nhiệm kỳ) with its dates and its deacons and their positions, a page to start the first term, change dates, add, move and remove deacons (it asks first), a `Nhiệm kỳ mới` button, a dashboard tile that warns a month before a term ends, the list of every deacon ever, and a mark on current deacons' names everywhere. Nothing in the past is thrown away: leaving a ministry, a new role or a move keeps the old entry with its dates, and past terms stay as they are. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.
   - **One thing to do once:** a church whose dashboard layout you saved before does not get the `Ban Chấp sự` tile by itself. Add it with `Sửa bố cục`.

3. **Done checks** (full evidence links are in `GOAL.md`)
   - 1. Ministry rules: pass. Evidence: `handbacks/T-143.md`, `T-148.md`.
   - 2. Ministries page and ministry page: pass. Evidence: `handbacks/T-144.md`, `T-150.md`.
   - 3. Out-of-age alert and `Chuyển`: pass. Evidence: `handbacks/T-151.md`, `T-152.md`, `T-153.md`.
   - 4. Person page `Ban ngành` and suggestion: pass. Evidence: `handbacks/T-151.md`, `T-153.md`.
   - 5. Ban Chấp sự rules: pass. Evidence: `handbacks/T-145.md`, `T-155.md`.
   - 6. Ban Chấp sự page and tile: pass. Evidence: `handbacks/T-155.md`, `T-159.md`.
   - 7. `Các đời Chấp sự`: pass. Evidence: `handbacks/T-155.md`, `T-157.md`.
   - 8. Deacon mark: pass. Filtering 1,000 people took about 12 ms (limit 200 ms). Evidence: `handbacks/T-163.md`, `T-165.md`, `T-166.md`, `T-170.md`.
   - 9. Safe saves: pass. Evidence: `handbacks/T-150.md`, `T-159.md`.
   - 10. Fake church contents: pass. Evidence: `handbacks/T-150.md`, `T-155.md`.
   - 11. Tests and clean open/close: pass. Type check clean, 453 of 453 tests, 78 of 78 screen tests, no church file changed by opening and closing (checked byte for byte). Evidence: `handbacks/T-171.md`, `evidence/T-171/`.

4. **Needs your look:** no Done check waits for you. Three choices, none urgent:
   - **Dashboard tile wording:** when all terms have ended the tile says "Chưa có nhiệm kỳ", while the page says no term is running now. I recommend making the tile say the same as the page.
   - **`Quay lại` from a person:** the People filter goes back to `Trong`, so after `Tất cả` you may lose your row. I recommend keeping the filter.
   - **Stuck rename:** pressing `Sửa ngày` a second time while a file rename is stuck leaves a term file with the wrong name; no data is lost. I recommend fixing it with the two above in one small follow-up.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: "everything stays in plain text files on this computer. People, families, Chi phái, ministries and deacon terms are notes in the church folder; each change also adds one line to the church's log (`_log`). The dashboard layout, the list of churches and the private notes are in the Hub folder. The app remembers which Hub and church were last open."
   - Deletes: "it deletes none of your notes. `Bỏ khỏi nhiệm kỳ` takes one person out of one term and asks first. Leaving a ministry or changing a role keeps the old line with its dates. If a note was changed in Obsidian while a form was open, the app refuses to save over it and tells you."
   - Sends out of the computer: "nothing. The app has no internet code, opens no network port and opens no web page."
   - Safe with real data: "yes, as far as I checked. Opening and closing the app changed no file in a test church (checked byte for byte). Two honest limits: these screens are still in the plain look, and a few small known problems are listed in the report. For the first use on a real church, keep a copy of the church folder (or use git), as with any new program."

6. **Not checked or skipped:**
   - Your real church data: only made-up churches were used.
   - The network traffic of the running app was not watched with a tool.
   - Real Obsidian or a sync tool (outside edits were made as file writes); screen reader; phone widths.
   - A month changing while the app is open; closing one church and opening another with the deacon mark (read in code only).
   - Screen files (`.svelte`) have no type check; the screen tests cover them by use.
   - The secrets scan used a simpler search because the scanning tool (gitleaks) is not installed.
   - The look of the new screens (design step D3).

7. **Problems and blocks that happened:**
   - **Fixed during the run:** `Chuyển` could write an end date before the start date, and suggested a ministry from a broken note; a hand-typed double entry crashed the Ban Chấp sự tile and history; an outside edit while a term form was open could demote the Thư ký or write one term's dates into another; the families list showed deacons unmarked; a person page opened from far down a list started scrolled down; the written steps for `Quay lại` were wrong twice.
   - **Known and not fixed (all small):**
     - A birth year in the future counts as out of age range.
     - A hand-edited file with two open entries of one ministry can still get an end date before its start.
     - A deacon typed in Obsidian as a plain name, not a link, is not shown in the term table (saves keep it).
     - A deacon's name typed in another letter case is not marked.
     - A term whose end date is before its start date is accepted.
     - A term file broken or deleted while its form is open behaves oddly; a read-only term file gives only a general error.
     - The deacon mark is colour only; some buttons and grey text are small or faint; long names wrap badly; after some actions the keyboard focus is lost. Most belong to design step D3.
   - **Interruptions:** one Coder stopped when the login expired and continued after you logged in; two agents sat waiting on finished tests until nudged; one test run was stopped for low memory and run again.
   - **Left in your Temp folder (made-up data only):** the fake churches in `%TEMP%\agent-team\T-155\`. You can delete them.

8. **Counts:** Tasks 30 of cap 60 | fix Tasks 6 | blocks 0. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App\` with `GOAL.md`, `BOARD.md`, `PLAN.md`, `QUICKSTART.md`, `handbacks/`, `evidence/`. Everything is saved on this computer only; nothing was pushed anywhere.

**Next:** options: (a) a small follow-up Goal for the three choices in section 4, then plan 6 (Care) (recommended); (b) go straight to plan 6.
