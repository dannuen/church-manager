# REPORT

1. **Verdict:** Goal reached (mục 13 and 14: question boxes, cursor, merged code). Final commit `0a7c4e4`.

2. **How to open the app:** in PowerShell in `F:\Church Manager App\`, run `npm start`. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, which you can also open in Obsidian. (The rest of that paragraph in PLAN.md describes the earlier money step.)

3. **Done checks**
   - 1. One shared question box: pass. `handbacks/T-272.md`
   - 2. Keyboard stays inside each question box: pass. `handbacks/T-272.md`, `handbacks/T-274.md`
   - 3. Cursor returns to the button that opened a form: pass. `handbacks/T-278.md`
   - 4. One date check with tests: pass. `handbacks/T-285.md`
   - 5. Unsaved-text, outside-edit and rename tests still pass: pass. `handbacks/T-286.md`, `handbacks/T-287.md`, `handbacks/T-271.md`
   - 6. Part B made the code shorter (42 lines added, 54 removed): pass. `handbacks/T-270.md`. Over the whole Goal the code is 22 lines longer.
   - 7. Full check, parts 1 to 9: pass. Run again by the Orchestrator on `0a7c4e4`.
   - 8. Final review, nothing that must be fixed: pass. `handbacks/T-271.md`
   - 9. Documents updated, items 13 and 14 marked (14 as partly done): pass. `handbacks/T-270.md`
   - 10. No more EPIPE error box: pass. `handbacks/T-276.md`

4. **Needs your look:** none required. Optional: on a person page, `Thêm mốc`, open the `Loại mốc` suggestions and press Escape once; the form should stay open (not checked).

5. **Safety note (from the Reviewer, word for word)**
   - Stores: nothing new. As before, the church's notes are plain text files in the church folder, and private notes, your layout and settings are in your Hub folder.
   - Deletes: nothing new. Text you typed but did not save is dropped only after the question "Bỏ chữ chưa lưu?" and your choice; Escape always keeps it. No file is deleted by this work.
   - Sends out of the computer: nothing. The program has no internet code and opens no port.
   - Safe with real data: yes, as far as reading the code and the green tests show. A file you changed in Obsidian while a form was open is still refused with a sentence, not written over.

6. **Not checked or skipped**
   - The app was not run side by side with the old version (once refused by the auto mode check).
   - No screen reader, contrast or phone-width check; no hand walk through all of QUICKSTART.md.
   - The secrets scan used a plain text search (gitleaks is not installed).
   - Left unmerged on purpose: the save-base code (would be 5 lines longer) and the family / Chi phái `done` and `retry` code (no shorter).

7. **Problems and blocks that happened**
   - Minor, still there: after a refused or stopped `Lưu` the cursor is often nowhere and Escape does nothing until Tab.
   - Minor: after a stopped rename of a family or Chi phái, `Thử lại` asks "Bỏ chữ chưa lưu?" although nothing new was typed.
   - Minor, older: on a person page the refused-rename sentence can be scrolled out of view.
   - Minor: after `Sửa bố cục` / `Xong`, the cursor is on nothing.
   - Reviewer's optional notes (not reproduced): a very slow save could show its "changed outside" sentence on a newer form; on a person page, choosing `Bỏ chữ đã gõ` before `Thử lại` drops the text even if the rename stops again.
   - Fixed during the work: late saves and renames could drop typed text (three fixes, the third approved by you).
   - Work stopped several times because free memory was under 2 GB.
   - Leftover test apps showed the EPIPE box; you closed them. Two fake-data folders (`%TEMP%\cm-t274-3goBM6`, `cm-t274-HkONn2`) may still be there.

8. **Counts:** Tasks 25 | fix Tasks 4 | blocks: memory (T-264, T-270). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App\`: `GOAL.md`, `BOARD.md`, `handbacks/`, `evidence/`.
