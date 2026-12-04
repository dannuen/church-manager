# REPORT

1. **Verdict:** Goal reached (plan 6 of 11: Care / Thăm viếng). 7 of 7 Done checks pass with evidence, and the Reviewer's final pass passed and said "converged" (2026-12-04), including your later change: a visit now takes related family marks off (your choice A).

2. **How to open the app:** open PowerShell in `F:\Church Manager App\`, run `npm run build`, then `npm start` (first time only: `npm install`). A desktop window opens. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, one file per person, which you can also open in Obsidian. Plans 3 to 5 gave you People, Lists, Families, Chi phái, Ban ngành and Ban Chấp sự. In this step you get Thăm viếng (visits): each visit is one small note in the `Thăm viếng` folder (the date, who was visited, who went along, the kind of visit and a short note), and anything private about a visit stays in your own Hub folder, never in the church folder. You can mark a person or a family "Cần thăm" with a reason (sick, new, stopped coming, or your own words); logging a visit takes the mark off unless you keep it. A visit to one family member also takes the family's mark off, and when you count by family a visit to the family takes its members' marks off; the form lists them before you save. A new `Cài đặt` page lets you choose how many visits a week and whether to count people or families; these choices are kept in your Hub folder. The dashboard tile "Thăm tuần này" shows who to visit this week (marked ones first, then whoever has waited longest), how many you have done, a `Ghi lần thăm` button beside each name, and `Để tuần sau` to move someone to next week; it starts over every Monday by itself. Three small things from the last step are also fixed: the Ban Chấp sự tile says the same as its page when no term is running, `Quay lại` from a person keeps your People filter, and changing a term's dates twice never leaves its file with the wrong name. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

3. **Done checks** (evidence links are also in `GOAL.md`)
   - 1. Care rules: pass. Evidence: `handbacks/T-178.md`.
   - 2. `Cài đặt` page: pass. Evidence: `handbacks/T-188.md`, `T-189.md`.
   - 3. "Cần thăm" mark: pass. Evidence: `handbacks/T-180.md`.
   - 4. `Ghi lần thăm`: pass. Evidence: `handbacks/T-199.md`, `T-201.md`.
   - 5. "Thăm tuần này" tile: pass. Evidence: `handbacks/T-191.md`, `T-201.md`, screenshot `evidence/T-191/nguoi-3840x2080.png`.
   - 6. Three fixes: pass. Evidence: `handbacks/T-194.md`.
   - 7. All tests, type check, full screen, fake data, clean folder: pass. Evidence: `handbacks/T-201.md`.

4. **Needs your look:** none.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: each visit as one small text file in the church folder's `Thăm viếng` folder, the "Cần thăm" mark inside the person's or family's own file, one line per change in the church folder's `_log` file, your weekly number and counting choice in your Hub folder, and private visit notes in your Hub folder only.
   - Deletes: no file. When you log a visit it takes the "Cần thăm" mark out of the visited person's or family's file and out of the related family or members' files; it shows you the names first, and `Giữ đánh dấu` keeps them all. The reason stays written in the log line.
   - Sends out of the computer: nothing. The app opens no network port and makes no outside call.
   - Safe with real data: yes, for this part. One honest limit: if another program (for example Word) is holding one of the files while you save, the app may save part, tells you so, and finishes when you press `Lưu` again; in that case the log line can be less exact than the files.

6. **Not checked or skipped**
   - `npm start` was not run by a tester with your real settings; the same built app was run with a throwaway profile.
   - No screen reader test. A real Monday midnight was not waited for (the test moved the clock).
   - The open-and-close "folder unchanged" test did not include any edit.
   - The password and key scan used a simpler fallback (the dedicated tool is not installed).
   - No design pass on the new pages (it comes after plan 7).
   - The family-mark change was not tried on a physical 4K screen.

7. **Problems and blocks that happened**
   - No blocks. 6 fix Tasks: half-saved visit counted twice, lost private note, lost companion name, wrong error text, blank button on wide screens, menu item off screen in small windows, wrong numbers in the guide, and (after your change) a tile gap at 125% Windows scaling. All fixed and retested.
   - Small faults left (ask me to fix any):
     - If a save stops half-way because another program holds a file, the log line can name a mark that was kept, or a visit not yet written.
     - In a very small window the accent on the church name's first letter is cut.
     - Two or more visits on the same day list the first one on top.
     - Some grey text is a little faint (also on older pages).
     - In a very small window (1280x680) some dashboard tile buttons are squeezed or cut.
     - Pressing Tab can leave the "Bỏ chữ chưa lưu?" box.
     - Leaving `Cài đặt` drops an unsaved change without asking.
     - A locked or unreadable file shows only a general error sentence.
     - When every name is moved to next week, the tile says "Chưa có ai để thăm."
     - `Sửa lý do` drops anything you added by hand inside a mark.
     - A term file you named yourself is renamed if its name inside already matches the standard form.
     - The rest are listed in the Problems log of `BOARD.md` and in `handbacks/T-197.md`.

8. **Counts:** Tasks 31 | fix Tasks 7 | blocks 0. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App\`: `GOAL.md`, `BOARD.md`, `handbacks/`, `evidence/`.
