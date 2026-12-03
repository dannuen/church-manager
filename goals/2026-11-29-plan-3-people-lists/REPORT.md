# REPORT

1. **Verdict:** Goal reached (plan 3 of 11: People + Lists). All 8 Done checks pass with evidence.

2. **How to open the app:** open PowerShell in `F:\Church Manager App\` and run `npm start` (first time only: `npm install`). A desktop window titled Church Manager opens. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, one file per person, which you can also open in Obsidian. In this step you get a People page (find, add and edit people, see each person's history), a page for each person, and a page to edit the lists (statuses, chức vụ, family roles, visit kinds). Your private notes about a person are kept only in your own Hub folder, never in the church folder. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

3. **Done checks** (full evidence links are in `GOAL.md`)
   - 1. Rail navigation, Tab focus, `Người`, `Alt+←` and `Quay lại`: pass. Evidence: `handbacks/T-102.md`, `handbacks/T-72.md`.
   - 2. People page: search without accents, five filters, `Thêm người`, same-name rule: pass. Filter change to paint 22.9 to 47.6 ms. Evidence: `handbacks/T-102.md`, `handbacks/T-81.md`.
   - 3. Person page: fields, `Đổi trạng thái`, timeline, `Tin Chúa`, rename with links: pass. Evidence: `handbacks/T-99.md`, `handbacks/T-84.md`.
   - 4. Lists page: rename `Tín hữu` changes exactly the 751 files that use it, one `_log` line, people count unchanged: pass. Rename takes 2.3 to 3.0 s in the real window. Evidence: `handbacks/T-99.md`, `handbacks/T-76.md`.
   - 5. Private notes only in the Hub, nothing in the church folder, `../x` refused: pass. Evidence: `handbacks/T-99.md`, `handbacks/T-84.md`.
   - 6. Safe edits: unknown fields keep their place, broken file shows the warning with no `Lưu`, paths refused: pass. Evidence: `handbacks/T-99.md`, `handbacks/T-95.md` to `T-101.md`.
   - 7. People tile (Inside count, `Thân hữu: N`, birthdays this week): pass. Evidence: `handbacks/T-102.md`, `handbacks/T-81.md`.
   - 8. `npm test` 355 of 355, `npm run e2e` 32 of 32, type check clean (run again by the Orchestrator on 2026-11-29); `git status` empty after opening and closing the app: pass. Evidence: `handbacks/T-102.md`, `handbacks/T-101.md`.

4. **Needs your look:** none. This Goal keeps the screens plain on purpose; styling is design step D2.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: one text file per person and 4 list files in the church folder, one line per change in the church's log, and your private notes and screen layout in your own Hub folder.
   - Deletes: nothing of yours. No screen has a delete button; it only removes its own half-written temporary file when a save fails.
   - Sends out of the computer: nothing. The app has no internet code and opens no network port.
   - Safe with real data: yes, from the code side. It refuses to save rather than change a line you did not touch, and it never writes over an edit made in Obsidian. Keep the church folder in git or a backup, as planned.

6. **Not checked or skipped:**
   - Accessibility review (contrast, screen-reader names): not done.
   - Obsidian itself was never opened; hand-written file styles were tested with files made to look like Obsidian's.
   - Real church copies were never used, by rule.
   - Narrow screens: at about 406 to 420 px the Lists and person forms scroll sideways (PC-only app; plan 2).
   - No guard against putting the Hub inside a church folder (not built; not tested).

7. **Problems and blocks that happened:**
   - The person-page save code needed 7 fix rounds. You chose the path each time at rounds 4 to 7 ("fix all 3 properly", "one general safety check", "fix it properly", "fix it, then test"). The result is one write guard plus a save that copies every untouched line byte for byte.
   - Known limits, not fixed: after a part-way rename and an app restart nothing on the page can finish the rename (workaround: rename the person back, then rename again); a `[[link]]` typed in a different letter case does not follow a rename.
   - Smaller items not fixed (ask me to fix any): a rename that differs only by letter case from an existing item is accepted; no final newline when a body is added to a note that had none; a hand-written note whose top part the app cannot read safely is refused with a plain sentence (nothing is damaged); `src/main/vault.ts` can drop a just-created note from main's copy for about 300 ms, worst case one false "file changed" refusal; list items that are mappings or dates are dropped on a Lists save.
   - Timing tests from plan 1 fail only when several tests run at once; they pass alone and in the final full runs.
   - Banned-skill loads reported by teammates: none.

8. **Counts:** Tasks 42 (T-60 to T-102 in this Goal; cap 60) | fix Tasks 13 | blocks 0 open. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** project folder `F:\Church Manager App\`; `GOAL.md`, `BOARD.md`, `PLAN.md`, `QUICKSTART.md`, `handbacks/`, `evidence/`, earlier Goal in `goals/`.
