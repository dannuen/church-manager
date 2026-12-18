# BOARD

Goal: see GOAL.md (plan 9: Lịch sử Hội Thánh và Album ảnh, xoá ảnh, ảnh .heic, xếp ảnh vào album)
Team version: 0.2.7

Counts: Tasks created 53 of cap 60 | fix Tasks 11 | blocked 0 | teammates spawned 56

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Task ids continue from the earlier Goals (last was T-350).

### T-351 Nghiên cứu: đọc ảnh .heic trong app Electron trên Windows
- Role: researcher
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Research Task for the Goal plan 9 (Lịch sử + Album ảnh). Read GOAL.md (story US5 and Done check 15), CONSTITUTION.md and package.json (Electron version, build tool, how the app is packaged). Write research/heic-electron.md with cited sources (official docs, project READMEs, issue trackers; give each URL and the date you read it). Question: how can this offline Electron app on Windows 10/11 x64 read iPhone .heic photos (including HEVC-coded iPhone photos, Live Photo stills, and 4K ones) so it can (a) make a small preview picture for the album grid, (b) show the full photo in the viewer, (c) read the date taken (EXIF DateTimeOriginal) from the .heic, with NO new file written in the photo folder (previews go to the app cache folder), nothing fetched from the internet at run time, and the original .heic never touched? Compare at least: a WebAssembly decoder such as heic-decode / libheif-js; sharp with libheif; a Windows built-in route (WIC / HEIF Image Extensions; say if it cannot be relied on); any other well-maintained option you find. For each give: package name and exact latest version, licence (and any HEVC patent or licence caveat), whether it needs a native build or works as plain JavaScript/wasm in Electron main or a worker, install size, how it behaves when packaged by the app's build tool, and a rough decode time per 12-megapixel photo with the source of the number (say 'not measured' if you have none). The app must keep a 20,000-photo folder usable: say which option can run in a worker without freezing the window and how to cache previews. Finish with ONE recommendation, the runner-up, and the main risk of each; if no option works reliably say so plainly. Do not install any package into the project and do not edit app code; a throwaway test in your own temp folder is fine (create it under %TEMP%\agent-team\T-351\ and delete it with cleanup.py). Never touch docs/gop-y-dung-thu.md, goals/ or the user's real photo folders.
- Handback: handbacks/T-351.md (research/heic-electron.md; libheif-js 1.23.7 + exifr 7.1.3 in workers; own tests: 12 MP decode 0.5-0.7 s, sharp fails on HEVC)

### T-352 Plan
- Role: coder
- Status: done
- Blocked by: T-351
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task for the Goal plan 9. Read CONSTITUTION.md, GOAL.md (Start commit eb2b2a4), PLAN.md, the last line of docs/plans/plan-changes.md, docs/plans/plan-8.md (the shape to copy) and the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md (written before plans 3 to 8 were built; where it and the code disagree, the code and your new plan win), docs/specs/2026-11-27-markdown-vault-redesign-design.md sections 6.10 and 6.11, research/heic-electron.md (T-351), and the code you will touch or reuse: src/main/files.ts and src/shared/file-url.ts (the church-file:// links and the media root), src/main/index.ts, src/preload/index.ts, src/shared/api.ts, src/renderer/modules/registry.ts, src/renderer/nav.svelte.ts (kept, go), the Documents and Biên bản pages and whatever deletes with the existing Xoá button (confirm, Recycle Bin, log line) so album delete copies it, src/main/writer.ts (log lines; every file write must leave a log line), scripts/fake-church.ts, tests/e2e/fullscreen.spec.ts. Write docs/plans/plan-9.md in the same shape as plan-8.md: a Bridge and pages section plus numbered Decisions. Decide and write down: the safe markdown renderer (marked, raw HTML shown as text, [[links]] click through) in src/renderer; the History data (versions(), newVersion(), videoSource(): file inside Ảnh & Video, https web link, or refused) and the page ids; the photo scan in main (walk Ảnh & Video, cache file in the app cache folder, EXIF date with file-date fallback, batches so the window never freezes, progress events, 20,000 photos: first scan with progress, second open under 1 s); how .heic is read, following the T-351 recommendation (decoder, worker, preview cache; and if T-351 says no option works reliably, write it under Open questions and stop); album grouping (top subfolder = album, loose photos by day, newest first, by year); the viewer; delete of one or many files (confirm, Windows Recycle Bin via the same call the existing Xoá uses, one log line per file, a failure on one file does not stop the rest and is named in the result; a Recycle Bin that cannot be used keeps the file and says so); move into an album (existing album or new top-level folder, never leaves Ảnh & Video, never overwrites: a same-name file is skipped and reported, one log line per file with old and new path, bad folder-name characters refused); the exact Vietnamese sentences (add rows to docs/plans/error-codes.md); how a scan, a delete and a move do not race each other and how the album refreshes after them. Add Global rules: nothing in Ảnh & Video changes except by an explicit confirmed delete or move. Update PLAN.md and QUICKSTART.md as the templates say, with the Rules check, Open questions (none if you can) and Packages: the exact list of new packages (marked, and the HEIC decoder from T-351, each with its version, licence and why) for the user to approve once. End with the list of Tasks you recommend, one per story at least, each naming the Done checks it serves (P1 History first; P2 Album and delete; P3 heic and move into album; a final fullscreen and look pass). No app code, no risky or tester Task for the Plan Task. One local commit with the Task ID.
- Handback: handbacks/T-352.md (commit 8e513e0; Plan Task, no risky/tester; docs/plans/plan-9.md 24 decisions)
- Note: From T-351: a full decode of 20,000 .heic would take about 40 to 75 minutes (extrapolated), so the Plan MUST decide: the date taken is read cheaply with exifr for every .heic during the scan (never a decode); .heic previews are decoded lazily in worker threads for the photos on screen (and optionally in a background job with progress), cached by path + size + modified time in the app cache folder; Done check 10 (20,000 photos, first scan with progress, second open under 1 s) must hold with .heic files in the mix. Bad .heic: catch the error, restart the worker, show 'Không mở được'. exifr dates are tagged UTC: use them as local wall-clock time. Packages list for the user: libheif-js 1.23.7 (LGPL-3.0), exifr 7.1.3 (MIT, last published 2021), marked; state licence and the 89-advisories note plainly.

### T-353 A: Lịch sử, xem bài, video, bản cũ
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task A (US1, P1): install marked 18.4.1; src/renderer/markdown.ts and tests; src/core/history.ts and tests; video types, Range, media-src, openWeb; HistoryPage read view, video, empty state ('Chưa có bài lịch sử.' with the Viết bản đầu tiên button shown but wired in Task B), Các bản cũ list and read-only versions; rail item and icon; fake History in scripts/fake-church.ts; tests/e2e/history.spec.ts; nav.spec.ts; fullscreen screen 'Lịch sử Hội Thánh'. Checks 1, 2, 3, the first half of 4, and the Lịch sử part of 17.
- Handback: handbacks/T-353.md (commit 50576c2; risky.py: RISKY, flagged lines are regex exec/http strings; markdown render + Range file serving + openWeb)

### T-354 B: Lịch sử, sửa, viết bản mới
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 5, 6, 7, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task B (US2, P1): MarkdownEditor with live preview and the Video box (decision 3; the pastor approved it), Sửa, Viết bản mới (asks the year, refuses an existing year, never overwrites), Viết bản đầu tiên, Các bản cũ read only with no Xoá; history-edit.spec.ts; fullscreen screen 'Sửa lịch sử'. Checks 4 (second half), 5, 6, 7 and the Sửa part of 17. Log lines word for word as decision 20.
- Handback: handbacks/T-354.md (commit febb29c; risky.py: RISKY, only line flagged is the https:// hint text in the Video box; the page does write notes)

### T-355 C: Quét ảnh và nhóm album (chưa có trang)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 9, 10, 12
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task C (US3, P2): install exifr 7.1.3; src/core/albums.ts, src/main/photos.ts (scan in batches with progress, cache photos.json in the Hub cache folder, photoThumb and photoView for images and videos), the bridge calls photos, rescanPhotos, onPhotos, photoThumb, photoView; cache names in files.ts; fake photos in scripts/fake-church.ts; tests photos.test.ts, photos-speed.test.ts (20,000 files: second open under 1 s), albums.test.ts. No page yet. Checks 9, the main part of 10 and the main part of 12 (nothing in Ảnh & Video changes; previews and photos.json only in the Hub cache).
- Handback: handbacks/T-355.md (commit be6c1ec; exifr 7.1.3; risky.py RISKY: cache writes in Hub, exec is a regex)

### T-356 D: Trang Album, lưới ảnh, màn hình xem lớn
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 10, 11, 12, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task D (US3, P2): PhotosPage (years, covers), AlbumPage (grid), PhotoViewer (arrows, keys, Esc, video; no Xoá yet), rail item and icon, empty folder and unreadable photo states, Quét lại; photos.spec.ts, photos-big.spec.ts, nav.spec.ts, fullscreen screens 'Ảnh & Video', 'Một album', 'Xem ảnh'. Checks 8, 10 (e2e), 11, 12 (list and SHA-256 of every file in Ảnh & Video before and after open, Quét lại and viewing) and the album part of 17.
- Handback: handbacks/T-356.md (commit 247cbeb; 12 shards; risky.py RISKY but flagged lines are the word delete in a queue/comment and a regex)
- Note: Housekeeping from Task C: check:part5 (playwright --shard=4/8) took 3.6 min, over the 3-minute limit in TEAM-RULES, and the e2e suite keeps growing. As the first step of this Task, change package.json to more shards (for example 12: check:part2 .. check:part13, --shard=N/12), update QUICKSTART.md / README.md wherever the part list is written, and check that every part ends within 3 minutes on this machine. Keep it a separate small commit step inside your one Task commit message.
- Note2: From Reviewer T-370 (handbacks/T-370.md optional 1 and 3): (a) ask for previews only a few at a time (4 to 8 at once), never hundreds: with thousands of NFD-named files in one folder each preview open costs 16-30 ms and 200 at once block main for 1.4 s; probe in evidence/T-370/speed.probe.ts; (b) two files that fold to the same NFC name are listed as two items with the same rel: do not use rel alone as a list key (add the index), and say it in your Handback. Both Notes (this and the re-shard step) apply.

### T-357 E: Xoá ảnh, từng ảnh và chọn nhiều
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13, 14, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task E (US4, P2): trashPhotos, the Recycle Bin drive guard, the write chain and gen counter (decision 17), viewer Xoá, choose mode (Chọn, Chọn tất cả, Xoá N ảnh, one question, one log line per file, failures named, rest still deleted); photos-trash.test.ts, photos-delete.spec.ts; fullscreen screens 'Chọn ảnh' and 'Câu hỏi xoá ảnh'. Checks 13, 14 and the delete part of 17. This is a data-loss Task: the Orchestrator will run risky.py on your commit and may send it to the Reviewer.
- Handback: handbacks/T-357.md (commit 6b301db; RISKY: real deletes + execFile drive type; 16 shards)
- Note: From Reviewer T-370 (optional 2 and 3): an NFD name beside an NFC name that differs only by letter case opens the wrong file (evidence/T-370/lookup-run.log); two files that fold to one NFC name share one rel. Delete by rel must never delete a different file than the tile shows: refuse (plain sentence, nothing deleted) when the rel is ambiguous (more than one list item with the same rel, or the real file name differs from the listed name other than by NFC/NFD form). Add a test. Same rule for Task G (move).
- Note2: From Reviewer T-371: after a delete the viewer steps to the next photo; the stepping bug fixed in T-373 (photo after a video shown as Không mở được) lives on this path. Test: delete in a mixed album (photo, video, photo) and check the next item shows right, for photo and for video, and when the deleted item was last.
- Note3: IMPORTANT, from Reviewer T-374 optional 2: the viewer keeps a PLACE NUMBER in the list, not the photo. If a new list arrives (rescan, a photo added or removed earlier in the album) the photo on screen can change under the pastor's eyes. For delete that is dangerous: Xoá must act on the exact rel of the photo the pastor SEES, taken at the moment of the click and re-checked in main against the current list (refuse and show a plain sentence if that file is gone or changed). Make the viewer track the photo by rel (fall back to the neighbour when it is removed), and test: a photo added earlier in the album while the viewer is open must not change which photo is shown or deleted. Also optional 3: a missing photo put back says Không mở được until arrows are pressed: refresh it when a new list arrives.
- Note4: Housekeeping: check:part6 took 3.0 min after T-375, right at the 3-minute limit, and this Task adds more e2e tests. If any check:part runs over 3 minutes, change the shard count again (for example --shard=N/14) and update README.md; keep every part under 3 minutes.
- Note5: From Reviewer T-377 optional 1: with a 10,000-photo album open, every new list makes the window stall about 0.3 s. A delete gives a new list each time, so after a delete update the list in place (remove the one item) instead of re-rendering everything, and measure: deleting one photo in a 10,000-photo album must not freeze the window for more than about 0.3 s. Optional 4: main's 'no preview' memory is not cleared by Quét lère (check if cheap).

### T-358 F: Ảnh .heic
- Role: coder
- Status: done
- Blocked by: T-386
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task F (US5, P3): FIRST build a probe that proves libheif-js 1.23.7 and its worker work in a real electron-vite build; if it fails, write a blocked Handback. Then heic-worker.ts, the worker pool, .heic previews on demand and viewer files, fixtures, photos-heic.spec.ts (preview and viewer show; the .heic files byte for byte unchanged and no new file in Ảnh & Video; right year by EXIF date; a bad .heic shows 'Không mở được'; delete of a .heic as in Task E), photos-speed.test.ts with its 100 .heic. Install libheif-js 1.23.7. Checks 15 (view and delete parts), 10 again with .heic, 11 (bad .heic).
- Handback: handbacks/T-358.md (commit ba56ac1; risky.py: RISKY)

### T-359 G: Xếp ảnh vào album
- Role: coder
- Status: done
- Blocked by: T-397
- Done checks served: 15, 16, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task G (US6, P3): albumName, movePhotos (link then unlink, never over an existing file, same-name skipped and named, one log line per file with old and new path, bad folder-name characters refused), AlbumPicker, the question; photos-move.test.ts, photos-move.spec.ts (including one .heic); fullscreen screen 'Xếp vào album'. Checks 16, the move part of 15 and the move part of 17. This moves the pastor's files: the Orchestrator will run risky.py on your commit and may send it to the Reviewer.
- Handback: handbacks/T-359.md (commit 7695b1f; risky.py: RISKY)
- Note: Same as T-357 Note: refuse to move when the rel is ambiguous (two list items share it, or the file found differs from the tile's file); test it.

### T-360 H: Rà cuối hình thức và vừa màn hình
- Role: coder
- Status: done
- Blocked by: T-400
- Done checks served: 17, 18
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task H (final look pass): the article (.article: type scale, tables, task lists, quotes, embedded images), album covers, grid, viewer and choose mode, all within theme.css variables; then run tests/e2e/fullscreen.spec.ts in full and produce the screenshots for the pastor (check 18: the article, the covers, the grid, the viewer; the pastor's yes is the pass). Run the whole check (check:part1 to check:part9) on your commit. Checks 17 and 18.
- Handback: handbacks/T-360.md (commit 3707485; risky.py: NOT RISKY)
- Note: Also from Tester T-366 (minor, for the final look): at 390 px window width the editor columns are about 110 px (PC-only app, low); preview links are Tab stops that do nothing; a Video that cannot play saves without warning; year box turns -2040 into 2040. Plus T-362 notes on this Task.
- Note2: From Coder T-356: at 3840 wide an album with few photos leaves its grid on the left (taste, look at it); small photos are stretched to fill the viewer (check this does not look blurry or distorted: prefer not to upscale small photos past their size, or say why). The media-outside and scan-failed sentences have no on-screen test: add one if cheap.
- Note3: From Reviewer T-371: the Coder's and the Reviewer's screenshots at 1280 and 1920 in evidence/T-356 and evidence/T-371 show only the top-left corner enlarged (a zoomed window), so they cannot be used for check 18. The screenshots you send the pastor must show the WHOLE window at its real size: check each picture's pixel size and look at it before sending. Also a year with one album looks empty at 3840 (one small cover in a wide column): consider letting covers grow.
- Note4: Reviewer T-377 questions for the pastor (taste, ask with the check 18 pictures, one at a time): (1) small photo/video stays at its own size in the middle of the window: keep, or enlarge small ones up to 2x? (2) a long file name takes two lines at the top left: keep, or cut with the dots? Recommended: ask only if the pictures show it looks empty/odd; otherwise keep both.
- Note5: From the Orchestrator: (a) the full check is now check:part1 to check:part21, not part9. (b) Three small word fixes, with a test each: 'Thư mục … sẽ được tạo mới.' must not show when an empty album folder of that name already exists (T-400 finding 1); typing the current album's name must not ask and then say 'Đã chuyển 0 ảnh' but say the photos are already in this album (T-400 finding 2); after Chọn tất cả + Xoá empties an album, 'Đã xoá N ảnh.' must still show (T-397). (c) Picker radio rows 26 px tall: make 44 px.

### T-361 Reviewer: Task A (Lịch sử, markdown an toàn, video Range, openWeb)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 2, 3
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 50576c2 (Task A, T-353) of the Goal plan 9. Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 1, 2, 3, 4, 7, 17), docs/plans/plan-9.md decisions 1 to 7, and handbacks/T-353.md. risky.py flagged the commit RISKY (its matched lines are mostly regex exec calls and http strings: say whether any is a real problem). Review focus, each needs proof (file, line, what you ran): (1) untrusted input: renderMarkdown in src/renderer/markdown.ts must show raw HTML as text and drop javascript:/data: links and non-media image paths; try <script>, <img onerror>, [x](javascript:...), ![](file:///..), [[...]] odd names; (2) src/main/files.ts serves video with Range only from the media root: try path traversal (../, encoded %2e%2e, backslashes, absolute paths, another root) and bad Range headers (416, multiple ranges, huge numbers) through serveChurchFile; (3) openWeb in src/main/index.ts and isWebLink: http(s) only, no user:password, nothing else reaches shell.openExternal; (4) CSP media-src in src/renderer/index.html does not open anything else; (5) network exposure and anything fetched from the internet; (6) data loss: the page only reads; confirm no write path; (7) the new tests really prove these (name any test that cannot fail). Also check the change to tests/e2e/person.spec.ts and the .gitignore change are what the Handback says. Never edit code. Write handbacks/T-361.md with 'pass' or 'changes needed' and every finding with proof; ranked must-fix vs optional.
- Handback: handbacks/T-361.md (changes needed: 1 must-fix, 5 optional; proof in evidence/T-361/)

### T-362 Tester: Task A (Lịch sử, xem bài)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 7, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Test the running app like a person through the real screen (headless/off-screen, CM_E2E_OFFSCREEN=1; fake church in a temp folder from scripts/fake-church.ts, never the pastor's folders) on commit 50576c2 (Task A, T-353). Read GOAL.md Done checks 1, 2, 3, 4 (first half: the empty state and the Viết bản đầu tiên button shown), 7 (read part only: the old-versions list and read-only old version), 17 (the Lịch sử screen, 1280 to 3840 wide) and docs/plans/plan-9.md. Run tests/e2e/history.spec.ts and the Lịch sử Hội Thánh screen of tests/e2e/fullscreen.spec.ts, and also use the real app yourself with screenshots: open the page, check the article and video at the top, a file video really plays, a web link shows the Xem video button, ../../x.mp4 and javascript:alert(1) and a missing file each show one plain line and the article stays, <script> and <img onerror> show as text, an empty church shows 'Chưa có bài lịch sử.', Các bản cũ lists newest first and an old one is read only with no Sửa or Xoá. Task A built Sửa, Viết bản mới and Viết bản đầu tiên as buttons that do nothing yet (Task B wires them): that is NOT a failure. Look for errors in the console and anything out of place. Design Task: load impeccable first and run its audit layer. Check 18 (taste) is not yours. Report each check as pass or fail with evidence; never edit code; write handbacks/T-362.md.
- Handback: handbacks/T-362.md (pass with minor findings; checks 1,2,3 pass; 4,7,17 partial; commit 6a35b94)
- Note: Test the LATEST commit 6a35b94 (it includes the T-363 fix), not 50576c2. Reviewer T-364 passed it; optional note 1 there (an HTML entity inside a link address is not decoded: [x](https://example.org/p?a=1&amp;b=2)) is known and not yours to fail.

### T-363 Sửa: mã HTML dở dang sau thẻ <pre>/<code>/<kbd>/<script> thành phần tử thật
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3
- Tags: -
- Fix of: T-353
- Problem: raw HTML in notes not always shown as text
- What to do: Fix Task for the Reviewer's must-fix in handbacks/T-361.md (read it in full, and evidence/T-361/ for the probes). Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md decisions 1 to 7 and GOAL.md Done check 3. Must-fix: in src/renderer/markdown.ts an unclosed tag after an inline <pre>, <code>, <kbd> or <script> goes out as a real element (marked's inRawBlock text path is not escaped). Add a text rule to the renderer that always escapes a text token with no child tokens (the Reviewer's suggestion: 'tokens' in t && t.tokens ? this.parser.parseInline(t.tokens) : esc(t.text)), after checking that marked 18.4.1 never hands pre-escaped text for escape, url or autolink tokens (else & shows twice-escaped; test it). Move the five red probes from evidence/T-361/markdown-probe.test.ts into tests/renderer/markdown.test.ts (a copy, the evidence folder stays untouched) and keep every other markdown test green. Also fix the Reviewer's optional items 2, 3 and 6 (small): (2) a web link in the article that main refuses (for example https://u:p@example.org/) must show a plain sentence near the article, not fail silently; use the same rule as isWebLink in markdown.ts or show webError for article links too; add a test; (3) replace the traversal test in tests/main/files.test.ts that cannot fail with one that puts a real x.mp4 beside the media folder (in the vault, the cache, and behind it) and asks for it by the traversal addresses, expecting null/404 (see evidence/T-361/files-probe.test.ts); (6) videoSource in src/core/history.ts must refuse https://user:pw@host/ with the same VIDEO_SCHEME sentence, with a test. Skip optional items 4 and 5. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder. Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-363.md (commit 6a35b94; fix of T-353 must-fix + optional 2,3,6; own probes red->green, full check parts 1-9 green)

### T-364 Reviewer: sửa T-363 (HTML thô luôn hiện thành chữ)
- Role: reviewer
- Status: done
- Blocked by: T-363
- Done checks served: 3
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review the commit of T-363 (the fix for the Reviewer's must-fix in handbacks/T-361.md). Read CONSTITUTION.md, GOAL.md check 3, docs/plans/plan-9.md decision 1 and handbacks/T-361.md and handbacks/T-363.md. Re-run the probes in evidence/T-361/ (markdown-probe.test.ts via its vitest config, and rawblock-probe.spec.ts via its playwright config; they should now pass) and add new probes of your own for the same bug family: unclosed tags and attributes after every raw-block tag marked knows (pre, code, kbd, script, style, textarea, math), inside lists, quotes, tables, headings, link text, bold; plus twice-escaped text (& < > quotes in plain text, in links and in autolinks must show once-escaped). Check the optional fixes (web-link refusal message, the traversal test now able to fail, videoSource refusing user:pw) and that no other behaviour changed (all markdown, history and files tests green). Never edit code. Write handbacks/T-364.md with pass or changes needed, every finding with proof.
- Handback: handbacks/T-364.md (pass, 0 must-fix, 3 optional; commit 6a35b94 reviewed)
- Note: Coder deviated from the Reviewer's one-line suggestion on purpose: the text rule escapes only tokens marked escaped (marked's raw-block path), because escaping every text token would show &#38; as &amp;. Judge that choice with your own probes (entities, numeric entities, & < > in text, links, autolinks, bare URLs, and the other raw-block tags: style, textarea, math are not raw-block for marked's inline tokenizer per the Coder, verify).

### T-365 Reviewer: Task B (Sửa, Viết bản mới)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 5, 6
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit febb29c (Task B, T-354) of the Goal plan 9. Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 4, 5, 6, 7, 17), docs/plans/plan-9.md decisions 2 to 4 and 20, and handbacks/T-354.md. risky.py flagged it RISKY; the only matched line is the 'https://' hint text in src/renderer/components/MarkdownEditor.svelte (say if any other line is a real problem). Review focus, each needs proof (file, line, what you ran): (1) data loss: Sửa saves into the same note only; Viết bản mới never overwrites an existing year (try: this year twice, an existing up_to year, a year that exists only by file name 'Lịch sử - đến 2023.md' with a different up_to, 2 versions with the same year, case and Unicode forms of the file name NFC/NFD, a year like 02026 or 2026.5 or ' 2026 ' or 1899 or 2101), and a Lưu stopped by an outside edit (note_changed) keeps the typed text and writes nothing; every write leaves exactly one log line and nothing else; Huỷ and Escape leave no file and no log line; (2) the Video box value is validated with videoSource before saving (../x.mp4, javascript:, C:\, https://user:pw@host/, a file outside Ảnh & Video, a very long value, a value with newlines or YAML-special characters like ': ', '#', quotes, '---') and cannot break the note's frontmatter; (3) the preview renders with the same renderMarkdown (raw HTML as text) and a click in the preview does nothing; (4) a note with an error cannot be edited; (5) the new tests really prove these (name any test that cannot fail; mutate the code in memory to check, never edit files in src/ or tests/); (6) the changes to other tests (fullscreen.spec.ts, history.spec.ts, history.test.ts) are what the Handback says. Never edit code. Write handbacks/T-365.md with pass or changes needed and every finding with proof, must-fix separate from optional.
- Handback: handbacks/T-365.md (pass, no must-fix, 6 optional; febb29c)

### T-366 Tester: Task B (Sửa, Viết bản mới, Viết bản đầu tiên)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 5, 6, 7, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Test the running app like a person through the real screen (headless/off-screen, CM_E2E_OFFSCREEN=1; fake church in a temp folder, never the pastor's folders) on the latest commit (febb29c, or a later fix commit named in the Note). Read GOAL.md Done checks 4, 5, 6, 7 and 17 and docs/plans/plan-9.md. Check 4: with no Lịch sử folder, Viết bản đầu tiên asks the year then opens the editor; Lưu makes the file. Check 5: Sửa, change a line, the preview changes while typing, Lưu, the article shows the new line and the file changed; Huỷ and Escape leave the file as it was. Check 6: Viết bản mới with the default year (this year), then again with this year and with 2025 (an existing year): the second and third are refused and the files are byte for byte unchanged; the new file has the same text and video as the newest version. Check 7 (complete now): Các bản cũ lists versions newest first, opens one read-only with no Sửa and no Xoá, and nothing on the page can delete a version. Check 17: the Sửa lịch sử screen at 1280 to 3840. Also: the Video box refuses a bad value with a plain sentence and accepts a file in Ảnh & Video and an https link; an edit made outside the app while the editor is open is refused once and your typed text stays; Alt+Left and Escape with unsaved text ask 'Bỏ chữ chưa lưu?'; every Lưu leaves one log line. Look for errors in the console and anything out of place. Design Task: load impeccable first and run its audit layer. Check 18 (taste) is not yours. Report each check as pass or fail with evidence; never edit code; write handbacks/T-366.md.
- Handback: handbacks/T-366.md (pass; checks 4,5,6,7 pass, 17 for the two History screens; commit febb29c; 4 minor)
- Note: Reviewer T-365 optional notes you may confirm in the real app (not blockers): the year box is type=number so typing -2040 is accepted as 2040 (never overwrites); read handbacks/T-365.md optional list. Test commit febb29c.

### T-367 Reviewer: Task C (quét ảnh, nhóm album)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 9, 10, 12
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review commit be6c1ec (Task C, T-355) of the Goal plan 9. Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 9, 10, 11, 12), docs/plans/plan-9.md decisions 8 to 13, 17, 18 and 22, and handbacks/T-355.md. risky.py flagged it RISKY (cache writes in the Hub, a date regex, the package-lock URL for exifr). Review focus, each needs proof (file, line, what you ran): (1) the pastor's photos are never changed: the scan only reads under Ảnh & Video; every write (photos.json, previews) goes to the Hub cache only, with temp + rename; no path built from a photo name can write outside the cache (long names, names with .., NFD/NFC, reserved Windows names, trailing dots); symlinks and junctions are skipped and cannot lead the scan or a preview outside the media folder; (2) reading files: exifr is given bytes (the Coder found path mode leaks file handles): a huge or corrupt or zero-byte or unreadable file, a file that changes or disappears during the scan, a 'photo' that is a folder, cannot crash main or hang the scan, and bad files are marked, not dropped silently; 20,000 files: memory stays flat (batches of 100), main thread is not blocked (the 4 ms timer test: is it a real proof?); (3) the cache: a corrupt or tampered photos.json or a cache from another church or an older format is ignored safely; two churches do not share a cache; church switch and quit stop the scan; rescan while scanning does nothing; scan error keeps the old list; (4) bridge and preload: new calls take only what they need; photoThumb and photoView resolve only names from the current list or rel paths inside media (try ../, absolute paths, UNC, drive letters, encoded forms); the new cache-name rule in files.ts (40 hex + .png/.jpg/.view.jpg) cannot serve another file; church-file URLs for photos cannot read outside media or cache; (5) package: exifr 7.1.3 exact devDependency, license MIT, nothing else added to package.json or the lock; scan.py results; (6) do the tests prove these (name any that cannot fail; mutate code in memory to check, never edit src/ or tests/); (7) are the timing claims real (run npm run test:timing once if mem.py says OK, report the numbers). Never edit code. Write handbacks/T-367.md with pass or changes needed and every finding with proof, must-fix separate from optional.
- Handback: handbacks/T-367.md (changes needed: 1 must-fix NFD names, 5 optional; evidence/T-367/)

### T-368 Tester: Task C (quét ảnh qua cầu nối, chưa có trang)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 9, 10, 12
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test Task C on the latest commit (be6c1ec, or a later fix commit named in the Note). There is no photo page yet (Task D adds it), so test what exists: the bridge calls window.church photos, rescanPhotos, onPhotos, photoThumb, photoView through the built app, headless (CM_E2E_OFFSCREEN=1), on a fake church made with scripts/fake-church.ts in a temp folder (never the pastor's folders). Read GOAL.md checks 9, 10, 11, 12 and docs/plans/plan-9.md decisions 8 to 13. Check 9 (grouping), main part: the albums come out as the plan says (year, album folders, nested Ngày 2, loose photos, a photo with no EXIF date uses the file date, broken photo marked, the video listed) and the album with exactly 2 photos, the 100-letter name. Check 10 main part: first scan reports progress and finishes; a second app start returns the list from the cache in under 1 second (measure it); make a bigger fake set (a few thousand photos, and 20,000 if mem.py and disk allow, in your temp folder) and measure first scan time, progress events, and that the app window stays responsive. Check 12: SHA-256 of every file in Ảnh & Video is the same before and after scanning, rescanning and making previews; the only new files are in the Hub cache. Check 11 start: an empty Ảnh & Video folder and a folder with only a broken photo behave (no crash, no error box). Also: add, rename and delete photos outside the app then rescan: the list follows; kill the app mid-scan then restart: a good list still comes back; a corrupt photos.json is ignored. State clearly what you could not check because there is no page yet. Never edit code. Write handbacks/T-368.md with each check pass or fail and evidence (screens do not exist yet, so evidence is command output, files and the numbers).
- Handback: handbacks/T-368.md (pass at bridge level: 9, 10, 11 start, 12 main part; cd0246d; screen parts left to Task D tester)

### T-369 Sửa: ảnh có tên NFD hiện trong danh sách nhưng không mở được
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 9, 12
- Tags: -
- Fix of: T-355
- Problem: photo with NFD name cannot be opened
- What to do: Fix Task for the Reviewer's must-fix in handbacks/T-367.md (read it in full, and evidence/T-367/ for probes). Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md decisions 7 to 9. MUST-FIX: a photo whose name on disk is NFD (Mac zip, some phones and clouds) is listed (rel is NFC) but photoThumb, photoView and church-file://media/ give not_found, because mediaPath (src/main/files.ts ~110-112) and the media branch of resolveChurchFile (~43) build the disk path from the NFC text. Fix: when the NFC path does not exist, look in that folder for the entry whose NFC form equals the wanted part (per part of the path), in mediaPath and in resolveChurchFile; keep every present guard (real path inside the real media folder, ordinary file, no .. and so on). rel stays NFC. Move evidence/T-367/nfd.probe.ts into tests/main/ (copy; leave evidence untouched) and make it green; also cover an NFD folder name and an NFD file inside an NFD folder, and a name that exists in BOTH NFC and NFD forms (use the exact match first, never guess between two different files). ALSO fix these optional items: (2) in photos.ts a subfolder that cannot be read (opendir error) is skipped, not fatal (the media folder itself failing stays PHOTO_SCAN); add a test; (3) loadCache returns null when a date does not match /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/ or a rel part is empty, . or .. ; add a test; (4) add the missing tests that cannot fail today: a junction/link inside the media folder given to photoView and photoThumb is refused (the 'noreal' gap; Tasks E and G rely on this), and Quét lại while a scan runs starts nothing (assert the scan function ran once); (5) replace the weak 4 ms timer test with perf_hooks monitorEventLoopDelay around the whole scan like evidence/T-367/lag.probe.ts, with a sensible limit that fails if the setImmediate pause is removed. Skip optional item 6 (plan 8 code) but write it in your Handback as a question for later. No new package. Heavy runs one at a time (mem.py first), each ending within 3 minutes. Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts (TEAM-RULES). Never touch docs/gop-y-dung-thu.md or goals/.
- Handback: handbacks/T-369.md (commit cd0246d; NFD fix + optional 2-5; full check green)

### T-370 Reviewer: sửa T-369 (tên NFD, ảnh)
- Role: reviewer
- Status: done
- Blocked by: T-369
- Done checks served: 9, 12
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review the commit of T-369 (fix of the must-fix in handbacks/T-367.md). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 7 to 9, handbacks/T-367.md and handbacks/T-369.md. Re-run evidence/T-367/ probes (nfd.probe.ts and the rest via its vitest config; they should now pass) and probe the new lookup for harm: it must never open a file outside the media folder or the cache, never follow a junction or link, never pick between two different files that fold to the same NFC name (exact match first; ambiguous means refuse), never be slow with 20,000 files in one folder (the lookup should read the folder only when the plain path fails; measure), and must still refuse every bad address from T-367's 37 values. Mutate the new code in memory to check that the new tests can fail. Check the optional fixes (unreadable subfolder skipped, loadCache stricter, junction test, rescan test, event-loop-delay test) and that no other behaviour changed. Never edit code. Write handbacks/T-370.md with pass or changes needed and every finding with proof.
- Handback: handbacks/T-370.md (pass, 0 must-fix, 5 optional; cd0246d)
- Note: From Coder T-369: Vitest 5 shares a module cache in node_modules/.vitest-cache between configs and reused the first mutated module for later runs. Before every mutation run: npx vitest --clearCache and run with --fsModuleCache=false. T-367's mutation results may have been affected by the same cache, so recheck those you rely on. Also: the Coder could not make an event-loop-delay limit that fails without the setImmediate pause on a real disk (delay is 20-26 ms with, 27-31 ms without); it used a fake instant file system test (photos-pause.test.ts) instead: judge if that proof is honest. Measure the NFD lookup with 20,000 files in one folder.

### T-371 Reviewer: Task D (trang Ảnh & Video, album, xem ảnh)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 8, 10, 11, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 247cbeb (Task D, T-356) of the Goal plan 9. Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 8, 10, 11, 12, 17), docs/plans/plan-9.md decisions 13 to 16 and 19, handbacks/T-356.md, T-370.md. risky.py flagged RISKY, but the lines are the word delete in a preview queue and a regex: say if any other line is a real problem. This Task only reads and shows photos (no delete, no move yet), so focus on: (1) it never changes the pastor's photos or folders (grep src/renderer for any write; the viewer and pages call only photos, rescanPhotos, photoThumb, photoView, onPhotos, mediaDir, go); (2) untrusted input: photo names, album names, dates, video names are shown as text, never as HTML (grep for {@html}); a name like <img onerror=x> or with quotes, a 300-letter name, NFD names; the viewer builds image and video addresses only through the app's own church-file address helper, with proper encoding of %, #, ? and & in names (probe names with those characters); (3) the CSP and any new addresses; (4) memory and speed with 20,000 photos: previews asked 4 at a time and only near the screen, queue dropped on leave, IntersectionObserver disconnected, no listener leaks on page change or church switch (open and leave the page many times and watch); the viewer with a 12 MP photo and with a missing, broken or huge file; the key handling (arrows, Esc) does not leak to the page behind or stay bound after closing; (5) states: empty folder, media_outside, scan error, album key gone (goInstead without a history loop), scan running while changing page; (6) do the tests prove these (name any that cannot fail; mutate in memory with --fsModuleCache=false after npx vitest --clearCache, never edit src/ or tests/); (7) the package.json shard change: 12 shards, every e2e spec covered exactly once, README correct, and the changed lines in person.spec.ts / nav.spec.ts / fullscreen.spec.ts are what the Handback says; (8) look: use impeccable critique on screenshots in evidence/T-356/ (open them at real size; the Coder noted other agents saw cropped corners) and on a real run at 1280, 1920, 3840. Never edit code. Write handbacks/T-371.md with pass or changes needed and every finding with proof, must-fix separate from optional.
- Handback: handbacks/T-371.md (changes needed: 1 must-fix photo after video shows Không mở được; 5 optional; evidence/T-371/)

### T-372 Tester: Task D (trang Ảnh & Video, album, xem ảnh)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 8, 10, 11, 12, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Test the running app like a person through the real screen (headless/off-screen, CM_E2E_OFFSCREEN=1; fake church in a temp folder, never the pastor's folders) on the latest commit (247cbeb, or a later fix commit named in the Note). Read GOAL.md checks 8, 10, 11, 12, 17 and docs/plans/plan-9.md decisions 13 to 16. Check 8: the Ảnh & Video rail item; years newest first; album covers with the right count; album grid in date order; the big viewer with arrows, keys, Esc, Đóng, name and date, i / n, a video that plays. Check 10: with a big fake set (20,000 photos if mem.py and disk allow, else several thousand) the first open shows progress, the app stays usable, and the second open (after a restart) shows the years in under 1 second (measure from the click). Check 11: empty folder, broken photo (tile and viewer say Không mở được, arrows still work), a video tile. Check 12: SHA-256 and folder list of everything in Ảnh & Video are the same before and after opening, Quét lại and viewing. Check 17 (album screens): Ảnh & Video, Một album, Xem ảnh at 1280, 1920, 2560, 3072 and 3840 wide: no sideways scroll, nothing cut. Also: NFD-named photos show and open; names with odd characters (#, ?, %, &, quotes, long) show and open; fast key presses and fast page changes do not break the viewer or leave listeners; Tab order and focus rings; contrast; look in the console for errors. The deleting and moving features do not exist yet (Tasks E, G): their absence is right. Design Task: load impeccable first and run its audit layer; open every screenshot at real size and say what you saw. Check 18 (taste) is not yours. Report each check pass or fail with evidence; never edit code; write handbacks/T-372.md.
- Handback: handbacks/T-372.md (FAIL for viewer size only: checks 8,10,11,12 work; check 17 fails for Xem ảnh; 1 major, 5 minor; c12c2fa)
- Note: Test the LATEST commit c12c2fa (includes the T-373 fix). Also try a mixed album (photos and a video) stepping both ways, and a failed scan on first open (read handbacks/T-374.md optional items for ideas).

### T-373 Sửa: ảnh sau video báo Không mở được trong màn hình xem
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 11
- Tags: design
- Fix of: T-356
- Problem: viewer shows failed state for a good photo after a video
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Fix Task for the Reviewer's must-fix in handbacks/T-371.md (read it in full, and evidence/T-371/ for probes and screenshots). Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md decisions 13 to 16. MUST-FIX: in src/renderer/components/PhotoViewer.svelte (~19-27 and 59-61) stepping with arrows from a video to a photo draws an img with the video's old address; its onerror then sets failed for the new, good photo, which stays on 'Không mở được'. Fix: keep the address together with its photo (for example shown = { rel, url }) and draw the img/video only when shown.rel equals the current photo's rel, and have onerror ignore an element whose src is no longer the current url. Add the mixed-album steps (photo, video, photo, photo; arrows both ways) to tests/e2e/photos.spec.ts; the Reviewer's test 'mixed album' in evidence/T-371/ (copy; leave evidence untouched) must go green. ALSO fix these optional items: (2) PhotosPage: show the 'Đang quét ảnh… n tệp' line only while a scan is really running, and when the first scan fails with no list show only the PHOTO_SCAN sentence (not 'the list shown is from the last scan'); keep the scan error line when the page is left and re-entered if the last scan failed; add on-screen tests for media_outside and a failed scan (both were untested); (3) preview queue: really drop a tile's request when the tile leaves the screen (call drop when isIntersecting turns false), keep newest-first, 4 at a time; add a unit test (the 'dropkeepsasked' mutation must be caught: a dropped key can be asked again); fix any Handback sentence that said otherwise; (4) PhotoViewer must not re-make the shown photo or restart a playing video when a new list event arrives: depend on the rel through ; add a test with a rescan while a video plays (the video's currentTime must not reset); (5) replace the test line at tests/renderer/photos.test.ts:69-71 that only matches a constant with a real assertion. Do not add Chọn or Xoá (Task E). No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-3 GB, wait and re-check up to 5 minutes before reporting blocked), each ending within 3 minutes. Keep QUICKSTART.md current. One local commit with the Task ID after the full check (check:part1 to check:part13, one per call). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-373.md (commit c12c2fa; must-fix + optional 2-5; full check parts 1-13 green)

### T-374 Reviewer: sửa T-373 (xem ảnh sau video)
- Role: reviewer
- Status: done
- Blocked by: T-373
- Done checks served: 8, 11
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review the commit of T-373 (fix of the must-fix in handbacks/T-371.md). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 13 to 16, handbacks/T-371.md and handbacks/T-373.md. Re-run the Reviewer's probes in evidence/T-371/ (the 'mixed album' test and 'states', 'names', 'big album' via pw.config.ts; they should pass now) and write new probes for the same family: every order of photo, video, broken file, missing file and .heic placeholder with arrows both ways, fast key repeats, Esc during a load, closing and reopening, a rescan or list event while the viewer is open (video must not restart), an album change while a preview loads; leaks (listeners, observers, objects) after many opens. Mutate the new code in memory (npx vitest --clearCache first, then --fsModuleCache=false; never edit src/ or tests/) to check the new tests can fail. Check the optional fixes (scan line, first-scan failure, error line kept, really-dropped previews with the speed numbers of T-371 not worse, viewer not restarting, new tests) and that no other behaviour changed. Never edit code. Write handbacks/T-374.md with pass or changes needed and every finding with proof.
- Handback: handbacks/T-374.md (pass, 0 must-fix, 5 optional; c12c2fa)
- Note: Coder T-373 flags: (1) after a scan fails the app may report 'scanning' for a very short moment: a page opened in that moment may show no error sentence; try to reproduce; (2) tile dropping has no on-screen test: rerun the 'big album' scroll probe; (3) photos() now also reports a failed last scan and a new sentence PHOTO_SCAN_FIRST was added (error-codes.md row); plan-9 does not list them.

### T-375 Sửa: ảnh ngang trong màn hình xem bị cắt đáy cửa sổ
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 17
- Tags: design
- Fix of: T-356
- Problem: viewer photo larger than the window
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Fix Task for the Tester's major finding in handbacks/T-372.md (read it in full, with evidence/T-372/viewer-*.png and p2-output.log). Read CONSTITUTION.md (rule 14: every page built for a maximized window 1280 to 3840 wide) and PLAN.md, then docs/plans/plan-9.md decision 14. MAJOR: in the photo viewer a landscape photo runs past the bottom of the window (dialog scrollHeight 809 vs 800 at 1280x800; 1236 vs 1080 at 1920; 2516 vs 2160 at 3840) and the dialog scrolls; the likely cause is .viewer-stage img { width:100%; height:100% } in src/renderer/theme.css ~1601 inside an auto grid row (percent height does not resolve). Fix so the WHOLE photo (landscape, portrait, square, tiny, huge, very wide panorama, very tall) sits inside the window with object-fit: contain, never scrolls, never upscales a small photo beyond its own pixel size (a small photo stays small, centred, not blurred), with the name bar, a two-line long name, the counter and the arrows all inside the window and videos too. Fix with CSS layout (a grid/flex stage with min-height:0 and max-height/ max-width on the img), not with magic pixel numbers. Test: in tests/e2e/photos.spec.ts assert for landscape, portrait and tiny photos that the img bottom <= innerHeight, the dialog has no vertical scroll (scrollHeight <= clientHeight), the right edge <= innerWidth, at 1280x800 and 1920x1080 (and the fullscreen.spec Xem ảnh screen must check the same at all five widths, including a two-line name); and that a tiny photo is not larger than its natural size. ALSO fix the Tester's minor 2 and 3: (2) after a folder outage and then 'Quét lại' with the folder back, the covers that said 'Không mở được' must load their previews again (a rescan resets the preview failure memory); test it; (3) no Tab stop on the dialog itself: focus order must be Ảnh trước, Đóng, Ảnh sau (or similar) with no stop on the dialog box; test it. Skip minor 4, 5, 6. No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-3 GB, wait and re-check up to 5 minutes before reporting blocked), each ending within 3 minutes. Keep QUICKSTART.md current. One local commit with the Task ID after the full check (check:part1 to check:part13, one per call). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-375.md (commit acc4bc6)

### T-376 Tester: sửa T-375 (xem ảnh vừa cửa sổ)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 8, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Re-test on the latest commit (the commit of T-375 named in the Note or the Board): the photo viewer on the real screen at 1280x720, 1280x800, 1920x1080, 2560x1440, 3072x1728 and 3840x2160 with: a landscape photo, a portrait photo, a square one, a tiny one (must stay small, not blurred, not upscaled), a huge 12 MP photo, a very wide panorama, a very tall photo, a video, a long file name (2 lines), a broken photo. For each: whole photo inside the window, no scrollbar, name bar and arrows visible, nothing cut. Open every screenshot at real size and say its pixel size and what you saw. Also re-test: after a folder outage and Quét lại with the folder back the covers load again; Tab order has no stop on the dialog; the mixed album stepping still works; check 8 and the album part of check 17 again (fullscreen.spec.ts). Design Task: load impeccable first, run audit. Report each pass or fail with evidence. Never edit code. Write handbacks/T-376.md.
- Handback: handbacks/T-376.md (pass; acc4bc6; check 8 pass)
- Note: Test commit acc4bc6.

### T-377 Reviewer: sửa T-375 (xem ảnh vừa cửa sổ)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 8, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit acc4bc6 (fix T-375). Read CONSTITUTION.md, docs/plans/plan-9.md decision 14, handbacks/T-372.md and handbacks/T-375.md. risky.py flagged RISKY only on in-memory 'delete' of preview-cache keys (photo-list.svelte.ts:42,58; photos.ts:45): say if any is a real problem. Focus: (1) the CSS: the whole photo fits for landscape, portrait, square, tiny (not upscaled), huge, panorama, very tall, video, long two-line name, at 1280x720, 1280x800, 1920x1080, 3840x2160, no scrollbar, nothing cut; open the real screenshots at real size and say pixel size; (2) 'Quét lại' re-asks failed previews: no request storm (a folder gone with 20,000 photos then back: count requests, the 4-at-a-time limit still holds, no loop), no leak; (3) the Tab order change does not break keyboard use, Esc, focus return; (4) tests can fail (npx vitest --clearCache then --fsModuleCache=false; mutate in memory, never edit src/ or tests/); (5) nothing else changed (git show --stat). Never edit code. Write handbacks/T-377.md with pass or changes needed, proof for each finding.
- Handback: handbacks/T-377.md (pass, 0 must-fix, 4 optional; acc4bc6)
- Note: Coder T-375 went slightly beyond the brief: long name limited to 45em wide (wraps), small videos not upscaled (a 320x180 video stays 320x180), one old test check replaced (width > innerWidth/2). Judge each: is a small video staying tiny in a big window acceptable? say so as a look note for the pastor, not a must-fix unless it looks broken.

### T-378 Reviewer: Task E (xoá ảnh) - nguy cơ mất dữ liệu
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 6b301db (Task E, T-357) of the Goal plan 9: photo delete. This is the most dangerous Task of the Goal: it removes the pastor's files. Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 13, 14, 12, 17), docs/plans/plan-9.md decisions 15 to 17, 19 to 22, handbacks/T-357.md, T-367.md, T-370.md, T-374.md. risky.py flagged RISKY (execFile in src/main/photos.ts for the drive type; delete words). Review focus, each needs proof (file, line, what you ran): (1) WHAT can be deleted: only a file that is in main's own current photo list AND still the same (same rel once, size, mtime, real name equal to rel apart from NFC/NFD), inside the real media folder, an ordinary file; never a folder, never an album, never a file outside media, never via junction, link, .., absolute path, UNC, drive letter, encoded forms, NFD twin, letter-case twin, two list items with one rel, a name with odd characters; replay T-367's 37 bad values and T-370's 73 against trashPhotos; the renderer cannot make main delete anything else (read src/preload and index.ts handler: argument shape, count limits, what a huge list or a duplicated list does); (2) HOW: shell.trashItem only (Recycle Bin), never fs.rm/unlink; the Recycle Bin guard (decision 15): UNC, network (4), removable (2), unreadable answer refuse the whole call with no_recycle and touch nothing; check the PowerShell/execFile call for command injection from a drive letter or path (arguments passed as an array, no shell, letter validated), timeouts, and that a failed or slow PowerShell cannot hang the app or delete anyway; a trashItem failure on one file does not stop the rest and is named; (3) one question before, one log line per file after it succeeds, a failed file gets no 'deleted' line; 'Xoá' pressed twice fast or Enter held down, or two windows of Xoá, cannot delete twice or delete the next photo; the confirm default is not Xoá; Esc cancels; (4) the write chain and gen counter: a scan and a delete racing never bring a deleted file back in the list and never lose a cache write; two deletes at once; delete during a rescan; church switch or quit during a delete; photos.json after a delete matches reality; (5) viewer: follows the photo by rel; deleting the last photo, the only photo, a video, a photo in a mixed album; focus after; (6) choose mode: Chọn tất cả means this album only (never all albums), the count in the button matches what is deleted, a chosen file that vanished meanwhile, 10,000 chosen; failures named and still chosen; (7) tests: do they prove all of this (name any that cannot fail; mutate in memory with npx vitest --clearCache then --fsModuleCache=false; never edit src/ or tests/); only fake data in a temp folder; when you must test the real trashItem do it only on files you made in a temp folder; (8) the 16-shard change: every e2e spec exactly once, each part under 3 minutes, README right; (9) nothing else changed (git show --stat); scan.py. Never edit code. Write handbacks/T-378.md with pass or changes needed and every finding with proof, must-fix separate from optional.
- Handback: handbacks/T-378.md (pass, 0 must-fix, 6 optional; 6b301db)

### T-379 Tester: Task E (xoá ảnh)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 13, 14, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Test deleting photos through the real screen (headless/off-screen, CM_E2E_OFFSCREEN=1) on the latest commit (6b301db or a later fix commit named in the Note), on a fake church in a temp folder ONLY (never the pastor's folders). Read GOAL.md checks 13, 14, 12 and 17 and docs/plans/plan-9.md decisions 15 to 17. Real Windows Recycle Bin is used by the real app: use it on temp files you made and then look in the Recycle Bin for them and for nothing else (note the Recycle Bin item count before and after); do not empty the Recycle Bin. Check 13: open a photo, Xoá, one question with the file name, cancel (nothing happens), confirm (file goes to the Recycle Bin, viewer shows the next photo, one log line in the church log), a video, the last photo, the only photo. Check 14: Chọn, tick several, Chọn tất cả (this album only), Xoá N ảnh, one question, confirm: all go to the Recycle Bin, one log line per file; a failure case (lock one file open or make it read-only/in use so Windows refuses, or delete one file outside the app first) names the failed file and still deletes the rest; the album page and years and covers update; counts right. Check 12: SHA-256 of every file that was NOT chosen is unchanged; no other file or folder moved or removed. Try: pressing Enter fast, double clicks, deleting while a scan runs (Quét lại), NFD-named photo, odd names, a 10,000-photo album delete time. Check 17: screens Chọn ảnh and Câu hỏi xoá ảnh at 1280 to 3840 (fullscreen.spec.ts). Design Task: load impeccable first, run audit; open every screenshot at real size (say pixel size) and say what you saw; screenshots must show the whole window. Check 18 is not yours. Report each pass or fail with evidence; never edit code; write handbacks/T-379.md.
- Handback: handbacks/T-379.md (FAIL: 1 major focus lost after delete, 3 minor; checks 12, 13, 14, 17-delete screens pass on 4eed925; real Recycle Bin used on t379- temp files only)
- Note: Test the LATEST commit 4eed925 (guard fails closed; Chọn tất cả with a twin name now deletes the others and names the twin). Try the twin case on screen (an NFC and NFD name pair in one album) and look at the sentence. Reviewer T-381 checked that real Z: (network) is refused and C:/F: delete.

### T-380 Sửa: chốt Thùng rác khi không đọc được loại ổ; Chọn tất cả với tên trùng; danh sách gửi sớm
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13, 14
- Tags: design
- Fix of: T-357
- Problem: photo delete guard and race edge cases
- What to do: Fix Task for the optional findings of Reviewer T-378 (handbacks/T-378.md: read it in full; evidence/T-378/trash.probe.ts has the probes). Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md decisions 15 to 17. The Orchestrator DECIDED (safer for the pastor's files): (1) the Recycle Bin guard fails CLOSED: recycleOk returns true only when Windows says the drive type is 3 (local fixed disk); when the drive type cannot be read (PowerShell missing, error, timeout) the whole call is refused with no_recycle and nothing is touched; and a null (unreadable) answer is NOT remembered for the session (ask again next time); a good answer may still be cached per drive letter. Update the unit tests for the guard (unreadable answer refuses, driveType that throws refuses, then a later good answer deletes). (2) Chọn tất cả / Xoá n ảnh with a twin name (two list items share one rel): send each rel once (new Set) so main answers photo_ambiguous for the twin and still deletes the rest as board note T-370 says; the screen must show a sentence about the twin that is about deleting (name the file, say it was not deleted and why: two files with the same name; press Quét lại or rename one), never the bad_path 'saving' sentence; test it on screen (photos-delete.spec.ts) and in unit tests. (3) src/main/photos.ts:271-274: the scan at its end must send this.list (the latest list), not its local copy, so a deleted photo never comes back for one event; make the 40-round race test (copy the idea from evidence/T-378/trash.probe.ts, leave evidence untouched) green with 0 stale events in 160 rounds. (4) add the missing test for duplicate rels differing only in NFC/NFD (['Ảnh.jpg', 'Ảnh.jpg'.normalize('NFD')]). (6) replace the hard-coded colour #f2c4b3 in .viewer-note.bad with a variable in :root (and document it in design/STYLE.md). Skip 5. Plan-9 decision 15 says unreadable counts as local: your Handback must say clearly that this Task changes that behaviour on purpose (a later Plan change Task edits the plan). No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-3 GB, wait and re-check up to 5 minutes before reporting blocked), each command within 3 minutes; if any e2e part nears 3 minutes add shards. Keep QUICKSTART.md current. Test only on fake data in a temp folder, never the pastor's folders. One local commit with the Task ID after the full check (check:part1 to check:part17, one per call). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-380.md (commit 4eed925; guard fails closed on purpose)

### T-381 Reviewer: sửa T-380 (chốt Thùng rác, tên trùng, đua)
- Role: reviewer
- Status: done
- Blocked by: T-380
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review the commit of T-380 (fix of the optional findings of handbacks/T-378.md; the guard now fails closed on purpose). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 15 to 17, handbacks/T-378.md, handbacks/T-380.md. Re-run evidence/T-378 probes (vitest configs; npx vitest --clearCache first, --fsModuleCache=false): the guard tests must now REFUSE on an unreadable answer and not remember it; the 121 bad values still delete nothing; the race probe must show 0 stale events; Chọn tất cả with a twin deletes the others and names the twin with a deleting sentence (check the sentence is plain, about the pastor's action, and nothing says saving). Probe for harm from the stricter guard: a local fixed disk on this PC (F: and C: report 3) still deletes; PowerShell slow (> 3 s) does not freeze the window; a drive letter that is not a letter, a UNC path, a mapped network drive Z: refuses; the answer is not cached when null. Mutate the new code in memory to check the new tests can fail. Check nothing else changed (git show --stat). Never edit code. Write handbacks/T-381.md with pass or changes needed and every finding with proof.
- Handback: handbacks/T-381.md (pass, 0 must-fix, 4 optional; 4eed925)
- Note: Coder T-380: check:part2 to part6 ran BEFORE it reworded the no_recycle sentence and were not rerun after; check:part1 (unit tests) was. Find which e2e specs mention the no_recycle text (grep) and run those, or run check:part2..part6 one per call if memory allows, and report.

### T-382 Sửa: giữ focus trong màn xem sau khi xoá; dấu 'đang xoá'; bỏ chọn ảnh đã mất; câu QUICKSTART
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13, 14
- Tags: design
- Fix of: T-357
- Problem: viewer keyboard focus after delete
- What to do: Fix Task for the findings of Tester T-379 (handbacks/T-379.md: read it in full; evidence/T-379/probe.mts and probe-S.log reproduce finding 1). Design Task. Load impeccable first. Read design/STYLE.md, CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md first. (1) MAJOR: after the delete question closes (confirm OR cancel) in the photo viewer, keyboard focus must stay inside the viewer (put it on Đóng, the same safe button the viewer opens on; or on Xoá when the pastor cancelled), so Left/Right arrows still move between photos, Escape still closes and Tab order stays Ảnh trước, Ảnh sau, Xoá, Đóng. Same rule in the album Chọn mode: after the question closes focus returns to a button in the choose bar (not BODY). Add on-screen tests that fail on the old code (document.activeElement is not BODY; press ArrowRight after a delete and the next photo shows). (2) minor 3: while the real delete runs (about 2 seconds in the real Recycle Bin) show a plain sign 'Đang chuyển vào Thùng rác…' in the viewer / choose bar and keep the delete buttons disabled until main answers; test it by delaying the stubbed trashItem. (3) minor 2: a photo that is no longer in the album list (deleted outside the app, or a refresh) must also drop out of the ticked set and the count, so 'Đã chọn n ảnh' and the button never count a photo that is gone; a file that failed because it is locked stays ticked (board T-357 note). Test it. (4) minor 4: QUICKSTART.md plan-9 paragraph near line 17 says planned and not built yet: replace that sentence word for word with: "Plan 9 (`Lịch sử Hội Thánh`, and `Ảnh & Video`: the album, delete, iPhone .heic photos and `Xếp vào album`; `docs/plans/plan-9.md`) is being built: each of its build Tasks adds its own section here; what is on screen is what those sections describe." Keep every other QUICKSTART line current for what you change. Screenshots you take must show the WHOLE window at real size (say the pixel size). No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-4.7 GB, wait and re-check up to 5 minutes before reporting blocked), each command within 3 minutes. Fake data in a temp folder only; stub trashItem in tests; never the pastor's folders. One local commit with the Task ID after the full check (check:part1 to check:part17, one per call; run parts that touch what you changed again AFTER your last edit). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-382.md (commit 6cdfc3d; RISKY by delete words in delete UI; also fixed fake-church video date)

### T-383 Tester: sửa T-382 (focus, đang xoá, bỏ chọn ảnh mất)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 13, 14, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Retest on the commit of T-382 (state it in the Note when the Coder finishes). Same method as handbacks/T-379.md (fake church in a temp folder only; the REAL Recycle Bin only on your own t383- named temp files, count before/after, never empty it; export the commit and build in %TEMP%\agent-team\T-383\, CM_E2E_OFFSCREEN=1; whole-window screenshots at real size, say pixel size). Re-run only: finding 1 (focus after delete in the viewer and in Chọn mode, arrows, Escape, Tab order, cancel case); finding 2 (a photo deleted outside the app drops out of the ticked set and count; a locked file stays ticked); finding 3 (the 'Đang chuyển vào Thùng rác…' sign shows during the real delete and the buttons are disabled); finding 4 (QUICKSTART sentence is the exact text in the T-379 Handback, check the diff). Plus: checks 13 and 14 smoke (single and many delete into the real bin, one log line per file, SHA-256 of untouched files unchanged) and the fullscreen spec screens Chọn ảnh and Câu hỏi xoá ảnh at 1280 to 3840. Not covered by T-379 and wanted now if cheap: Quét lại pressed while a delete runs (no deleted photo comes back, no crash), a read-only file. Design Task: load impeccable first. Never edit code. Write handbacks/T-383.md.
- Handback: handbacks/T-383.md (pass, 3 minor; 6cdfc3d; checks 12,13,14,17 behave)
- Note: Test commit 6cdfc3d. Extra probes from Reviewer T-384 (handbacks/T-384.md): (a) close the viewer with Dong or Escape while the real delete runs (about 2 s), with a file held open so the delete FAILS: is any message shown anywhere? (b) press and hold Enter on the question's Xoa button with a real key hold: where does the focus go, what extra happens (viewer closes? all ticked?). (c) press the arrow key during the delete: what does the sign say under which photo. Report what you saw; do not fix.

### T-384 Reviewer: sửa T-382 (focus, đang xoá, bỏ chọn ảnh mất)
- Role: reviewer
- Status: done
- Blocked by: T-382
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 6cdfc3d (fix of T-379 findings; risky.py RISKY because of delete words in the delete screens). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 15 to 17, handbacks/T-379.md, T-380.md, T-381.md, T-382.md. Focus: (1) the delete is still only what the pastor asked: the busy state cannot be bypassed (Enter, double click, Escape, arrow keys, two windows) to send a second delete or delete the next photo; the rel is taken at the click; (2) closing the question at once on Xoá then focus moves: does any path leave the question closed and no delete sent, or a delete sent with no sign; Huỷ path; (3) ticked set: a photo that left the list leaves the ticks, but photo_ambiguous and trash_failed stay ticked; check a changed or gone file is never silently re-added, and that Xoá n ảnh count equals what is sent; (4) the fake-church date change is test-only and does not touch src/ behaviour; (5) the new tests can fail (mutate in memory: npx vitest --clearCache first, then --fsModuleCache=false; for Playwright specs read and reason, mutate only a temp copy); (6) git show --stat; scan.py. Never edit code. Write handbacks/T-384.md with pass or changes needed, findings with proof, must-fix separate from optional.
- Handback: handbacks/T-384.md (CHANGED to changes needed: 1 must-fix close viewer while busy; 5 optional; 2 flaky unit tests)

### T-385 Sửa: khoá đóng màn xem khi đang xoá; bài thử còn thiếu; 2 bài thử chập chờn
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13, 14
- Tags: design
- Fix of: T-357
- Problem: viewer closed during delete
- What to do: Fix Task for the CHANGED verdict of Reviewer T-384 (handbacks/T-384.md: read it in full; its probe evidence/T-384/close-busy.spec.ts fails 3 of 3 on 6cdfc3d: use it as the base of your test, leave evidence/ untouched). Design Task. Load impeccable first. Read design/STYLE.md, CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md first.
MUST-FIX: closing the photo viewer (Dong, Escape, backdrop, any way) while a delete runs must be blocked, like Xong and Escape are in Chon mode: add the guard (if busy, do nothing) so a failed delete is always told to the pastor on the screen that is still open, and the focus never falls to BODY. Test: stubbed trashItem with delay, held-open file shows the alert, Escape and Dong do nothing during the wait, focus stays in the viewer.
OPTIONAL, do them (small): (a) the sign names the file: 'Dang chuyen <file name> vao Thung rac...' (with the real Vietnamese letters as in the current sign) so it never reads as being about the photo shown after an arrow key; (b) add the missing test for the rule 'a photo that left the list leaves the ticks' (tick p2, delete it outside the app, rescan, put a file named p2.jpg back, rescan, expect not ticked and the count 0); (c) in the existing minor-3 test add the check that the Dong button is focused while the sign is visible.
FLAKY TESTS the Reviewer found (npx vitest run, 5 runs): tests/main/photos-speed.test.ts afterAll 'Hook timed out in 10000ms' in 3 of 5 runs (it deletes up to 20,000 fake photos and leaves its folder behind); fix it so the folder is always removed and the hook does not time out (a longer hook timeout and/or faster removal), and then delete the 6 leftover cm-photos-speed-* folders in %TEMP% (first check each holds only fake photos made by that test; they are our test folders; use only the exact names, never a wildcard that could touch another folder). tests/main/watch-fixes.test.ts 'P7 an outside change is seen within 2 s even when other files keep changing' failed once (4056 not < 4000): look; if the margin is clearly too tight on a busy PC widen it without making the test unable to fail, else report it as not fixed with the reason.
Screenshots whole window at real size (say pixel size). No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-4.7 GB, wait and re-check up to 5 minutes), each command within 3 minutes. Fake data in a temp folder only; stub trashItem in tests; never the pastor's folders. Keep QUICKSTART.md current. One local commit with the Task ID after the full check (check:part1 to check:part17, one per call; run again the parts touching what you changed after your last edit). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-385.md (commit 6b35692; RISKY by delete words; 6 leftover temp test folders removed by exact name)
- Note: Tester T-383 also found (handbacks/T-383.md M2): holding Enter on the question's Xoa makes the viewer close and reopen about every 60 ms until the key is released (one delete only, but a flicker): after the question closes, the key repeat reaches the button that got focus. Fix it: ignore the held key (e.g. keep the focus off a button that closes the viewer until the key is released, or ignore repeated keydown events: event.repeat) and test it with a real key hold.

### T-386 Tester: sửa T-385 (khoá đóng khi đang xoá)
- Role: tester
- Status: done
- Blocked by: T-389
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Retest on the T-385 commit, same method as handbacks/T-383.md (fake church in a temp folder only; the REAL Recycle Bin only on your own t386- temp files, never empty it; export the commit and build in %TEMP%\agent-team\T-386\, CM_E2E_OFFSCREEN=1). Re-run only: close the viewer during a real delete (Dong, Escape, backdrop) does nothing; a held-open file shows the alert; focus stays in the viewer; the sign names the file; checks 13 and 14 smoke into the real bin with one log line per file and SHA-256 of untouched files unchanged. Design Task: load impeccable first. Never edit code. Write handbacks/T-386.md.
- Handback: handbacks/T-386.md (pass, 1 minor; 5fcaa32; checks 13,14 smoke-pass in real bin)
- Note: Retest on the T-388 commit (it also holds T-385 and T-382 changes). Also try: Alt+Left, the rail and Cac album during a real delete with a held file (the sentence must show), and the 60 s limit if cheap (a silent stub).

### T-387 Reviewer: sửa T-385 (khoá đóng khi đang xoá, Enter giữ)
- Role: reviewer
- Status: done
- Blocked by: T-385
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 6b35692 (fix of T-384 changes needed and T-383 M2; risky.py RISKY because of delete words). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 15 to 17, handbacks/T-384.md, T-383.md, T-385.md. Focus: (1) the busy guard in close() really blocks every way to close during a delete (Dong, Enter on Dong, Escape, dialog cancel, backdrop) and ALWAYS releases when main answers or throws (no state where the viewer can never close, e.g. the call never returns, an exception, church switch, window blur); (2) event.repeat is ignored only for Enter on the page keys handler: does it block anything the pastor needs (Enter on other buttons, Enter in the Ask dialog on Huy by habit, the first press still works); (3) rerun your T-384 probe evidence/T-384/close-busy.spec.ts against a fresh build of 6b35692 (build in %TEMP%\agent-team\T-387\, not in out/): it must now pass; (4) the three timing test changes in tests/main (photos-speed afterAll 180 s, watch-fixes P7 7 s margin, watch.test polling): can they still fail, and is the folder always removed; run the unit suite 3 times and say if any test is flaky; (5) the 6 deleted temp folders: confirm no cm-photos-speed-* is left and nothing else under %TEMP% was removed that is not ours; (6) git show --stat; scan.py. Never edit code. Write handbacks/T-387.md with pass or changes needed, findings with proof, must-fix separate from optional.
- Handback: handbacks/T-387.md (changes needed: 1 must-fix Alt+Left leaves during delete; 4 optional incl. 60 s limit)

### T-388 Sửa: giữ không rời màn khi đang xoá (Alt+Trái, thanh bên, Các album); giới hạn 60 giây
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13, 14
- Tags: design
- Fix of: T-357
- Problem: viewer closed during delete
- What to do: Fix Task for the must-fix of Reviewer T-387 (handbacks/T-387.md: read it in full; probes evidence/T-387/close-busy.spec.ts cases D, F, G with pw.config.ts and probe-CDE.log, probe-F.log, probe-G.log; leave evidence/ untouched). Design Task. Load impeccable first. Read design/STYLE.md, CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md first.
MUST-FIX: while a delete runs, the pastor must not be able to leave the screen that will show the result. Today Alt+Left (Quay lai), the rail buttons and the 'Cac album' button still leave during a delete, so a failed delete (file held open) is told nowhere. Use the guard the app already has, holdLeave in src/renderer/nav.svelte.ts: hold the leave while busy, in BOTH the viewer (PhotoViewer.svelte) and Chon mode (AlbumPage.svelte), and release it when main answers or throws or the time limit below fires. back() and go() already pass through it. Check the side effect the Reviewer named: Frame.svelte uses the same guards for closing the window; closing the window during a delete may then ask first: test what the pastor sees, it must be a plain sentence, never a dead window. Tests: Playwright cases like D and F of the probe (held file, Alt+Left, rail button, Cac album during the delay: still on the screen, then the sentence about the file that was not deleted shows).
OPTIONAL BUT DO IT, in the same fix (the Reviewer says it must go with the must-fix, because the fix removes the last way out when the Recycle Bin never answers): a time limit of 60 seconds in the renderer while waiting for trashPhotos: after it, release the busy lock and the leave guard and show one plain sentence, for example that Windows has not answered yet, the delete may still finish, press Quet lai later; the later answer from main must still update the list and ticks correctly and must not delete anything twice (main keeps its chain; do not add a second delete call; do not cancel the first). Test it with the stubbed trashItem silent for longer than a shortened limit (make the limit a constant the test can shorten, for example through the existing test hooks or an env var used only in tests; no change to the real 60 s).
Also: error sentence wording 'cac tep do' for a single file (Coder T-385 noted it is older than T-385): make it right for one file if it is a small change in src/shared/errors.ts with its tests, else report it.
Screenshots whole window at real size (say pixel size). No new package. Heavy runs one at a time (mem.py first; free memory swings 1.7-5.7 GB, wait and re-check up to 5 minutes), each command within 3 minutes. Fake data in a temp folder only; stub trashItem in tests; never the pastor's folders. Keep QUICKSTART.md current. One local commit with the Task ID after the full check (check:part1 to check:part17, one per call; run again the parts touching what you changed after your last edit). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/.
- Handback: handbacks/T-388.md (commit 5fcaa32; risky.py: RISKY)
- Note: Resumed 2026-12-16: Coder gone, no handback. Working tree holds uncommitted partial edits (PhotoViewer.svelte, nav.svelte.ts, AlbumPage.svelte, photos.ts, errors.ts, photos-delete.spec.ts, errors.test.ts). New Coder: inspect git diff first, keep what is right, finish, run the checks, commit.

### T-389 Reviewer: sửa T-388 (giữ không rời màn khi đang xoá)
- Role: reviewer
- Status: done
- Blocked by: T-388
- Done checks served: 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review the commit of T-388 (fix of handbacks/T-387.md must-fix and the 60 s limit). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 15 to 17, handbacks/T-387.md, T-388.md. Rerun your T-387 probe on a fresh build of the commit (build in %TEMP%\agent-team\T-389\): cases D, F, G must pass now. Check: every way to leave during a delete is held (Alt+Left, rail, Cac album, back button, window close) and ALWAYS released (answer, throw, time limit; no state where the pastor is stuck for good); the time limit does not cause a second delete or a lost list update when main answers late; closing the window during a delete shows a plain sentence and still works; error wording for one file; new tests can fail (mutate in memory: npx vitest --clearCache first, then --fsModuleCache=false; Playwright specs by reading or a temp copy); unit suite 3 runs for flaky tests; git show --stat; scan.py. Never edit code. Write handbacks/T-389.md: pass or changes needed, findings with proof, must-fix separate from optional.
- Handback: handbacks/T-389.md (pass, 0 must-fix, 5 optional; 5fcaa32)

### T-390 Reviewer: ảnh .heic (T-358)
- Role: reviewer
- Status: done
- Blocked by: T-358
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review commit ba56ac1 (T-358, .heic photos). Read CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md, handbacks/T-358.md. Focus: untrusted .heic bytes (worker isolation, memory on huge or broken files, hang, crash), cache writes only inside the Hub cache, no new or changed file in Ảnh & Video, delete of .heic still behaves as before, pool closed on church change and quit, packaged-build risk of the worker chunk. Never edit code. Write handbacks/T-390.md: pass or changes needed, findings with proof.
- Handback: handbacks/T-390.md (changes needed: 1 must-fix, 3 optional; ba56ac1)

### T-391 Tester: ảnh .heic (T-358)
- Role: tester
- Status: done
- Blocked by: T-393
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit ba56ac1 on the real screen (fake church in a temp folder only, CM_E2E_OFFSCREEN=1; REAL Recycle Bin only on your own t391- temp files, never empty it). .heic preview in the grid and large in the viewer, right year by date taken, bad .heic says Không mở được, Ảnh & Video files unchanged by SHA-256, delete of a .heic with log line. Read CONSTITUTION.md, PLAN.md, GOAL.md checks 10, 11, 15, handbacks/T-358.md and T-390.md. Write handbacks/T-391.md.
- Handback: handbacks/T-391.md (FAIL: 1 major focus ring, 1 minor label; 307339a)
- Note: Test the T-392 commit (it holds T-358).

### T-392 Sửa: ảnh .heic bị huỷ giữa chừng không được ghi là hỏng
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: T-358
- Problem: heic cancelled decode remembered as broken
- What to do: Fix Task for Reviewer T-390 (read handbacks/T-390.md in full; base your test on evidence/T-390/vitest.config.ts 'cancel', leave evidence/ untouched). Read CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md first. MUST-FIX: a good .heic whose decode is cut off by HeicPool.close() (opening a church, also the same one again) must not be remembered as broken; it must be decoded again on the next request. Test in tests/. Also, only if small and tested: optional 2 (time limit for a stuck decode in the pool) and optional 3 (pixel cap on the size the file claims); else say why not. Full check (all check:part scripts, one per call), one local commit with the Task ID, handbacks/T-392.md.
- Handback: handbacks/T-392.md (commit 307339a)

### T-393 Reviewer: sửa T-392 (.heic huỷ giữa chừng)
- Role: reviewer
- Status: done
- Blocked by: T-392
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review the commit of T-392 (fix of handbacks/T-390.md). Read CONSTITUTION.md, PLAN.md, handbacks/T-390.md, T-392.md. Rerun your T-390 cancel probe; check the new tests can fail and that any time limit or pixel cap rejects no normal iPhone photo. Never edit code. Write handbacks/T-393.md.
- Handback: handbacks/T-393.md (pass, 2 optional; 307339a)

### T-394 Sửa: thấy được viền focus trên ô ảnh; ô hỏng đọc được 'Không mở được'
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 11, 15
- Tags: design
- Fix of: T-356
- Problem: photo tile focus and label
- What to do: Design Task. Load impeccable first. Read design/STYLE.md, CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md, handbacks/T-391.md (proof evidence/T-391/focus-tile.png). Fix: (1) keyboard focus on photo and album tiles is clipped by content-visibility on the li (src/renderer/theme.css near lines 1580-1584); the focus ring must be fully visible, and keep the speed benefit for big albums (tests/e2e/photos-big.spec.ts stays green). (2) a broken tile's aria-label must also say 'Không mở được'. Add tests. Full check parts one per call, one local commit with the Task ID, handbacks/T-394.md.
- Handback: handbacks/T-394.md (commit 7129bba; risky.py: NOT RISKY)

### T-395 Tester: sửa T-394 (focus ô ảnh)
- Role: tester
- Status: done
- Blocked by: T-394
- Done checks served: 11, 15
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Retest on the T-394 commit only: keyboard focus ring clearly visible on photo tiles and album tiles (1280x800 and narrow, screenshots), broken .heic tile label says Không mở được, 10,000-photo album still not frozen. Fake church in temp only. Write handbacks/T-395.md.
- Handback: handbacks/T-395.md (FAIL: 1 major Chon tat ca in big album, 2 minor; T-394 items pass)

### T-396 Sửa: 'Chọn tất cả' chọn đủ ảnh trong album lớn
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 14, 16
- Tags: design
- Fix of: T-357
- Problem: select all in big album
- What to do: Design Task. Load impeccable first. Read design/STYLE.md, CONSTITUTION.md, PLAN.md, docs/plans/plan-9.md, handbacks/T-395.md. MUST: finding 1: 'Chọn tất cả' on a 10,000-photo album must select all 10,000 in one click, no page error, window not frozen more than about 1 s (likely cause: per-item add on SvelteSet in pickAll, AlbumPage.svelte; set the selection at once). 'Bỏ chọn tất cả' and the delete question with all chosen must work too. Add a test with more than 8,500 photos that fails today. Also, if small and tested: finding 2 (Tab in Chọn leaves the tile partly below the window) and finding 3 (forced colours: outline 3px solid transparent instead of outline none). Full check parts one per call, one local commit with the Task ID, handbacks/T-396.md.
- Handback: handbacks/T-396.md (commit 2c11b6b; risky.py: RISKY)

### T-397 Tester: sửa T-396 (chọn tất cả album lớn)
- Role: tester
- Status: done
- Blocked by: T-398
- Done checks served: 14, 16
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Retest the T-396 commit only: 10,000-photo album, Chọn, Chọn tất cả, Bỏ chọn tất cả, count, no page error, freeze time measured; small album select and delete still right (fake church in temp; REAL Recycle Bin only on your own t397- temp files). Write handbacks/T-397.md.
- Handback: handbacks/T-397.md (pass; 2c11b6b)

### T-398 Reviewer: sửa T-396 (chọn tất cả album lớn)
- Role: reviewer
- Status: done
- Blocked by: T-396
- Done checks served: 14, 16
- Tags: design
- Fix of: -
- Problem: -
- What to do: Review commit 2c11b6b (fix of handbacks/T-395.md; risky.py RISKY: selection feeds photo delete). Read CONSTITUTION.md, docs/plans/plan-9.md decisions 15 to 17, handbacks/T-395.md, T-396.md. Check: only photos the pastor sees as chosen can be deleted (ticks after search of year/album change, rescan, late answer), count and question true, new tests can fail. Never edit code. Write handbacks/T-398.md.
- Handback: handbacks/T-398.md (pass, 3 optional; 2c11b6b)

### T-399 Review G: moving photos into albums (7695b1f)
- Role: reviewer
- Status: done
- Blocked by: T-359
- Done checks served: 15, 16, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md decisions 16, 17 and 23, GOAL.md checks 15-17 and handbacks/T-359.md. Review commit 7695b1f (git show). This moves the pastor's photo files: look hard at data loss (hard link then unlink, rollback, same-name, twin rel, junctions, nested folders, race with scan and delete, quit mid-move), untrusted input (album names, rel from renderer), one log line per file (CONSTITUTION 12), tests, match to the Goal. Findings need proof. Probe only on fake files in temp folders; never the pastor's folders. Never edit code. Heavy runs one at a time (mem.py first). Write handbacks/T-399.md.
- Handback: handbacks/T-399.md (verdict pass, 0 must-fix, 5 optional)

### T-400 Test G: moving photos into albums
- Role: tester
- Status: done
- Blocked by: T-399
- Done checks served: 15, 16, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (checks 15, 16, 17 and their You will see text), docs/plans/plan-9.md decisions 16 and 17, handbacks/T-359.md (Notes for the Tester) and handbacks/T-399.md. Commit 7695b1f. Use the running app like a person on a fake church in a temp folder, never the pastor's real folders: Ảnh & Video, open an album, Chọn, tick, Xếp vào album. Prove check 16, the move part of 15 (include a .heic) and the move part of 17; compare files on disk and the change log. Then look for errors and anything out of place. Never edit code. Write handbacks/T-400.md.
- Handback: handbacks/T-400.md (verdict pass, 3 minor)

### T-401 Test H: final look and word fixes (3707485)
- Role: tester
- Status: done
- Blocked by: T-360
- Done checks served: 17, 18
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, then GOAL.md (checks 17, 18, and 14 and 16 text), design/STYLE.md and handbacks/T-360.md (Notes for the Tester, Screenshots). Commit 3707485. Run impeccable audit. Use the running app like a person on a fake church in a temp folder: the Lich su article, album covers, grid, viewer, choose mode, picker, and the rail on every page, at widths 1280 to 3840; prove check 17 (run tests/e2e/fullscreen.spec.ts) and the measurable part of check 18 (readable, no overflow, fits). Test the word fixes of BOARD T-360 Note5: existing empty folder name, current album's name, Chon tat ca + Xoa emptying a small album (then 'Đã xoá N ảnh.'), 44 px picker rows. Real Recycle Bin only on your own fake files. Look at the screenshots in evidence/T-360/shots and say whether they are whole-window and fit to send to the pastor. The new sentence 'Nếu chưa có thư mục X, thư mục này sẽ được tạo mới.' is accepted. handbacks/T-360.md reports one unidentified first-run failure in check:part17: run that part once and name any failing test. Never edit code. Write handbacks/T-401.md.
- Handback: handbacks/T-401.md (verdict pass, 3 minor)

### T-402 Plan change: bring plan 9 in line with what was built
- Role: coder
- Status: done
- Blocked by: T-401
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Docs only, no app code, no test change. Read CONSTITUTION.md, PLAN.md, QUICKSTART.md, docs/plans/plan-9.md, and BOARD.md Problems log (lines 'Plan change list'), plus handbacks T-358, T-359, T-360, T-378 for wording. Update docs/plans/plan-9.md (dated change note, do not rewrite history): decision 15 (a drive whose type cannot be read refuses the delete; no_recycle wording); decision 16 (the folder sentence is now 'Nếu chưa có thư mục X, thư mục này sẽ được tạo mới.'; typing the current album's name says the photos are already there); decision 18 (the second .heic is a loose 2019 photo, not in Trại hè 2024); decision 23 and any other current text (e2e check parts are check:part1..part21); photos() failed-scan flag and PHOTO_SCAN_FIRST. docs/plans/error-codes.md twin sentence if it differs from src/shared/errors.ts. Check PLAN.md and QUICKSTART.md say the same things as the code and fix only what is wrong. Do not touch docs/gop-y-dung-thu.md, docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md or goals/. One local commit; no e2e needed (the commit hook runs npm run check). Write handbacks/T-402.md.
- Handback: handbacks/T-402.md (commit 694c4ed; docs only)

### T-403 Final review of Goal plan 9 (eb2b2a4..694c4ed)
- Role: reviewer
- Status: done
- Blocked by: T-402
- Done checks served: all
- Tags: design, final-pass
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Final pass. Read CONSTITUTION.md, PLAN.md, GOAL.md, docs/plans/plan-9.md (with its Plan changes section), BOARD.md (Problems log and Handback lines) and the plan 9 handbacks you need. Review the whole Goal: git diff eb2b2a4..694c4ed. Run impeccable critique on the new pages (Lich su, Anh va Video, album, viewer). Check secrets, data loss (delete and move of photos, History save and new version), network exposure, untrusted input, one log line per change, tests, and match to the Goal: say for each Done check 1 to 18 whether it is met with evidence, and report converge findings (missing, partial, contradicts, unrequested) or 'converged'. Do not repeat already-accepted optional findings listed in the Problems log unless one is in fact must-fix. Never edit code. Real Recycle Bin only on your own fake files; never the pastor's folders. Heavy runs one at a time (mem.py first). Write handbacks/T-403.md with 'pass' or 'changes needed' and proof.
- Handback: handbacks/T-403.md (verdict pass, converged, 5 optional)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- Goal plan 9 duyệt 2026-12-13. T-351 nghiên cứu .heic, T-352 Plan chặn bởi T-351.
- T-351 done: libheif-js + exifr trong worker; quét đầu 20.000 ảnh .heic ước 40-75 phút nếu giải mã hết, nên Plan phải làm xem trước theo yêu cầu.
- T-352 done. Mục sư duyệt 3 gói (marked, exifr, libheif-js) và ô Video ngày 2026-12-13 (GOAL Clarifications).
- T-353 done (50576c2), RISKY: Reviewer T-361 rồi Tester T-362; T-354 chờ T-362. Em đã commit phần chuyển hồ sơ Goal cũ (e65a398) để hook commit của Coder chạy được.
- T-361 changes needed (1 must-fix): fix T-363, review T-364, rồi Tester T-362.
- T-363 sửa xong, T-364 pass. Tester T-362 chạy trên 6a35b94. Ghi chú nhỏ còn lại: thực thể &amp; trong địa chỉ link chưa được giải mã (không chặn).
- T-354 done (febb29c) RISKY: Reviewer T-365 rồi Tester T-366; T-355 chờ T-366.
- T-355 done (be6c1ec) RISKY: Reviewer T-367 rồi Tester T-368; T-356 chờ T-368.
- T-355 Coder: check:part5 took 3.6 min (>3). Re-shard added to T-356 as first step.
- T-367 changes needed (NFD names): fix T-369, review T-370, then Tester T-368.
- T-356 done (247cbeb): Reviewer T-371 rồi Tester T-372; T-357 chờ T-372.
- Open for the end: a small Plan change Task to update plan-9 decision 23 and plan-8 (still say check:part1..part9; now part1..part13); create it before the final pass.
- T-371 changes needed: fix T-373, review T-374, then Tester T-372.
- Plan change list for the end: plan-9 to mention photos() failed-scan flag + PHOTO_SCAN_FIRST; part1..part13.
- T-372 FAIL viewer size: fix T-375, Tester T-376 (Reviewer if risky.py says RISKY).
- T-357 done (6b301db) RISKY data-loss: Reviewer T-378 then Tester T-379; T-358 waits.
- T-378 pass with 6 optional; decided: guard fails closed. Fix T-380, review T-381, then Tester T-379. End: Plan change for decision 15 (unreadable drive type refuses).
- End list for Plan change Task: plan-9 decision 15 (unreadable drive type refuses; no_recycle wording), error-codes.md twin sentence, photos() failed flag + PHOTO_SCAN_FIRST, part1..part17 (16 shards).
- T-379 FAIL (focus lost after delete + 3 minor). Checks 12,13,14 pass on 4eed925 pending retest. Fix T-382, Tester T-383.
- Resumed 2026-12-16 in auto mode (not Start Team.bat). T-388 reset to todo; partial uncommitted edits in tree.
- Resumed 2026-12-18 in auto mode. T-388 Coder gone again, no handback, no commit; partial edits and evidence/T-388 screenshots kept. Reset to todo.
- T-389 optional for REPORT: (1) after 60 s limit a second Xoa on the same photo says 'not touched' though it is in the Recycle Bin; (2) quit during delete can leave no log line; (4) flaky unit test P8 in watch-fixes.test.ts.
- Plan change list: decision 18, second .heic is a loose 2019 photo, not in Trai he 2024.
- 48/60 warning told to user; T-359 waits for keep going / narrow / stop.
- T-397 minor for REPORT: after Chon tat ca + Xoa empties an album no 'Da xoa N anh.' shows (older than T-396). Real Recycle Bin holds t386-, t391-, t397- test files.
- User answered the 48/60 warning: keep going. T-359 started on 2c11b6b.
- Plan change list: e2e shards are now check:part2..part21 (T-359).
- T-400: an album moves to the year tab of its oldest photo (plan 9 rule). Moving an old photo into Giang Sinh 2025 makes that album leave 2025: tell the user in REPORT.
- T-399/T-400 optional, for REPORT: quit mid-move leaves the photo under two names (nothing lost); network, removable and OneDrive folders not tested.
- Plan change list: decision 16 folder sentence is now 'Nếu chưa có thư mục X, thư mục này sẽ được tạo mới.' (T-360; accepted, tell the user in REPORT).
- T-401 minor for REPORT: keyboard focus is lost to the page after Chon tat ca + Xoa/Chuyen empties an album. Recycle Bin also holds t401- files. Check 18 shot 4 has a fake 'Khong mo duoc' cover: say so to the user.
- Full check part1..part21 green on 694c4ed (Orchestrator, 2026-12-18). Check 17 pass. Check 18 waits for the pastor's yes; pictures sent.
