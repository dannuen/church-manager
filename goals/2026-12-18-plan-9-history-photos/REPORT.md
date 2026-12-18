# REPORT

1. **Verdict:** Goal reached (plan 9: Church History page and photo Album, 2026-12-18). All 18 Done checks pass with evidence. The full check (part1 to part21) ran green on the final commit `694c4ed`. Your "yes" on the pictures passed check 18.

2. **How to open the app:** in the project folder run `npm run build`, then `npm start` (or your usual start file). Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Plan 9 adds two items to the left bar. `Lịch sử Hội Thánh` shows the newest history of the church as a well-set article, with its video at the top: a video file from the `Ảnh & Video` folder plays right in the page, and a web link shows a `Xem video` button that opens your own browser. Each version is its own file in the `Lịch sử` folder, for example `Lịch sử - đến 2025.md`. `Sửa` gives you a writing box with the finished look beside it, updated as you type. `Viết bản mới` asks for a year and copies the newest version and its video into a new file; a year that already has a version is refused and nothing is written over. `Các bản cũ` lists every version, newest first, to read only; there is no way to delete a version. Any code hidden in the text, like `<script>`, only shows as text and never runs. `Ảnh & Video` shows your photos and videos by year, then as albums: each folder inside `Ảnh & Video` is one album with its name, and photos lying loose in the folder are grouped by day. The date is the day the photo was taken, or the file's date when the photo has none. Click an album for its photos, click a photo to see it large, with `◀ ▶`, the arrow keys and `Esc`; videos play there. The first time, the app counts the photos while you can keep working; after that the album opens in under a second, even with 20,000 photos. iPhone photos (.heic) show like any other photo; the app never changes them and never makes new photo files: the small pictures it needs are kept in its own cache in your Hub folder. You can delete one photo while viewing it, or press `Chọn`, tick several (or `Chọn tất cả`) and delete them with one question: they go to the Windows Recycle Bin, where you can get them back, and each one gets a line in the change log. A file that cannot be deleted is named and the others still go; on a drive without a Recycle Bin, or when Windows does not say what kind of drive it is, the app deletes nothing and asks you to try again in a moment. With `Xếp vào album` you move the photos you ticked into an album you have, or a new one you name: the app asks first, makes the new folder inside `Ảnh & Video`, never writes over a file with the same name (it tells you which ones it left), and writes a line per photo with the old and new place. Nothing else ever changes your photos. Nothing leaves your computer. You approved the three new packages it needs on 13/12/2026.

3. **Done checks**
   - 1. Newest article, full markdown: pass. Evidence: `handbacks/T-362.md`
   - 2. Video (file, web link, refused): pass. Evidence: `handbacks/T-362.md`
   - 3. Hostile code shows as text: pass. Evidence: `handbacks/T-362.md`, `T-364.md`, `T-403.md` (33 of 33 hostile inputs safe)
   - 4. No article yet: pass. Evidence: `handbacks/T-362.md`, `T-366.md`
   - 5. Edit with live preview: pass. Evidence: `handbacks/T-366.md`
   - 6. New version never overwrites: pass. Evidence: `handbacks/T-366.md`
   - 7. Old versions read only, no delete: pass. Evidence: `handbacks/T-366.md`
   - 8. Years, covers, grid, viewer, video: pass. Evidence: `handbacks/T-372.md`, `T-376.md`
   - 9. Album grouping: pass. Evidence: `handbacks/T-368.md`
   - 10. 20,000 photos, progress, under 1 s second time: pass. Evidence: `handbacks/T-372.md`, `T-368.md`, `T-374.md`
   - 11. Empty folder, broken photo: pass. Evidence: `handbacks/T-372.md`, `T-368.md`
   - 12. Viewing changes no file: pass. Evidence: `handbacks/T-372.md`, `T-368.md`
   - 13. Delete one photo in the viewer: pass. Evidence: `handbacks/T-383.md`, `T-386.md` (real Recycle Bin, test files)
   - 14. Choose many and delete: pass. Evidence: `handbacks/T-383.md`, `T-386.md`, `T-397.md`
   - 15. .heic like other photos: pass. Evidence: `handbacks/T-391.md`, `T-395.md`, `T-397.md`, `T-400.md`
   - 16. Move photos into an album: pass. Evidence: `handbacks/T-400.md`, `T-399.md`
   - 17. New pages fit 1280 to 3840: pass. Evidence: `handbacks/T-401.md`; full check part1 to part21 green on `694c4ed`
   - 18. Look of the History article and Album: pass. Your "yes" on 2026-12-18 to the 9 pictures (`evidence/T-360/shots`); measurable part `handbacks/T-401.md`, `T-403.md`

4. **Needs your look:** none open. Things you may not expect:
   - An album sits under the year of its **oldest** photo. Moving an old photo into `Giáng Sinh 2025` moves that whole album to the older year tab (the photo's own date does not change).
   - The new-folder question now reads "Nếu chưa có thư mục X, thư mục này sẽ được tạo mới." (changed from plan 9 decision 16, recorded in the plan). Say if you want the old words; it needs a small bridge change.
   - The final review asked four taste questions you can answer any time: smaller video on the History page; one back button on an album page; `Xoá` further from `Đóng` in the viewer; `Xoá N ảnh` as the filled button in choose mode. Say the word and the team makes a small look Task.
   - The test photos were colour gradients, so the look with your real photos was not judged.
   - Test files left in your real Windows Recycle Bin by the testers, names start `t383-`, `t386-`, `t391-`, `t397-`, `t401-`. The team did not empty it.
   - 15 old `cm-e2e-*` folders in `%TEMP%` were left; nothing was removed.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: the history articles as text files in the church folder; small preview pictures and the list of photos in the app's own cache in your Hub folder; one line in the change log for each save, delete and move.
   - Deletes: only photos and videos you choose, after it asks, and only into the Windows Recycle Bin, where you can get them back. It never deletes a history version, an album or a folder.
   - Sends out of the computer: nothing. A web video link only opens your own browser when you click it.
   - Safe with real data: yes, from what I read and ran. Keep in mind the photo folder was tested on a local disk only; on a network, removable or OneDrive folder the app refuses to delete, and that case was not tested.

6. **Not checked or skipped:**
   - Network, removable (FAT, exFAT) and OneDrive photo folders: not tested. Moving there may fail and then nothing moves.
   - Quitting the app in the middle of a move or a delete: reasoned from code, not run. A quit in the middle of a move can leave a photo under two names (nothing lost).
   - Screen reader and 200 % zoom; real photos (only gradient test photos).
   - Tester notes left undone (low): at 390 px window width the editor columns are about 110 px (PC-only app); preview links are Tab stops that do nothing; a Video that cannot play saves without a warning; the year box turns -2040 into 2040.
   - Final review optional notes: a failed log write after a delete or move is silent; a new album folder is made before any photo is checked, so an empty folder can stay with no log line; `Viết bản mới` stays on when the newest version file is broken; PLAN.md says no `electron-builder` but `package.json` has it (older commits, not this Goal).
   - A keyboard user loses focus to the page top after `Chọn tất cả` + delete or move empties an album (T-401, minor).
   - One test in part 17 failed once in the Coder's first run and was not identified; part 17 passed 15 of 15 in three later runs (Coder rerun, Tester T-401, my full check).

7. **Problems and blocks that happened:**
   - Auto mode was active, not Start Team.bat; you were told earlier.
   - The T-388 Coder vanished twice with no handback; a new Coder finished it (commit 5fcaa32).
   - Fixed after review or test: HTML after code tags (T-363), accented file names that would not open (T-369), a photo after a video (T-373), wide photo cut off (T-375), focus lost after delete (T-382), the delete guard now refuses when the drive type is unknown (T-380), delete wait sign and 60 s limit (T-388), a cancelled .heic wrongly remembered as broken (T-392), focus ring cut off and broken-tile label (T-394), `Chọn tất cả` stopping at 6710 of 10,000 (T-396).
   - Small known things: after the 60 s limit a second `Xoá` on the same photo says it was not touched though it is in the Recycle Bin (T-389); quitting during a delete can leave no log line (older code); the unit test P8 in `watch-fixes.test.ts` failed once in three runs earlier.
   - The task count passed 48 of 60 and you said keep going.

8. **Counts:** Tasks 53 | fix Tasks 11 | blocks 0 (open at the end). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** project folder `F:\Church Manager App`; this Goal: `goals/2026-12-18-plan-9-history-photos/` (GOAL.md, BOARD.md, REPORT.md); `handbacks/`; `evidence/` (screenshots in `evidence/T-360/shots`); plan in `docs/plans/plan-9.md`.
