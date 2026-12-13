# BOARD

Goal: see GOAL.md (plan 9: Lịch sử Hội Thánh và Album ảnh, xoá ảnh, ảnh .heic, xếp ảnh vào album)
Team version: 0.2.7

Counts: Tasks created 10 of cap 60 | fix Tasks 0 | blocked 0 | teammates spawned 3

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
- Status: in progress
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task A (US1, P1): install marked 18.4.1; src/renderer/markdown.ts and tests; src/core/history.ts and tests; video types, Range, media-src, openWeb; HistoryPage read view, video, empty state ('Chưa có bài lịch sử.' with the Viết bản đầu tiên button shown but wired in Task B), Các bản cũ list and read-only versions; rail item and icon; fake History in scripts/fake-church.ts; tests/e2e/history.spec.ts; nav.spec.ts; fullscreen screen 'Lịch sử Hội Thánh'. Checks 1, 2, 3, the first half of 4, and the Lịch sử part of 17.
- Handback: -

### T-354 B: Lịch sử, sửa, viết bản mới
- Role: coder
- Status: todo
- Blocked by: T-353
- Done checks served: 4, 5, 6, 7, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task B (US2, P1): MarkdownEditor with live preview and the Video box (decision 3; the pastor approved it), Sửa, Viết bản mới (asks the year, refuses an existing year, never overwrites), Viết bản đầu tiên, Các bản cũ read only with no Xoá; history-edit.spec.ts; fullscreen screen 'Sửa lịch sử'. Checks 4 (second half), 5, 6, 7 and the Sửa part of 17. Log lines word for word as decision 20.
- Handback: -

### T-355 C: Quét ảnh và nhóm album (chưa có trang)
- Role: coder
- Status: todo
- Blocked by: T-354
- Done checks served: 9, 10, 12
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task C (US3, P2): install exifr 7.1.3; src/core/albums.ts, src/main/photos.ts (scan in batches with progress, cache photos.json in the Hub cache folder, photoThumb and photoView for images and videos), the bridge calls photos, rescanPhotos, onPhotos, photoThumb, photoView; cache names in files.ts; fake photos in scripts/fake-church.ts; tests photos.test.ts, photos-speed.test.ts (20,000 files: second open under 1 s), albums.test.ts. No page yet. Checks 9, the main part of 10 and the main part of 12 (nothing in Ảnh & Video changes; previews and photos.json only in the Hub cache).
- Handback: -

### T-356 D: Trang Album, lưới ảnh, màn hình xem lớn
- Role: coder
- Status: todo
- Blocked by: T-355
- Done checks served: 8, 10, 11, 12, 17
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task D (US3, P2): PhotosPage (years, covers), AlbumPage (grid), PhotoViewer (arrows, keys, Esc, video; no Xoá yet), rail item and icon, empty folder and unreadable photo states, Quét lại; photos.spec.ts, photos-big.spec.ts, nav.spec.ts, fullscreen screens 'Ảnh & Video', 'Một album', 'Xem ảnh'. Checks 8, 10 (e2e), 11, 12 (list and SHA-256 of every file in Ảnh & Video before and after open, Quét lại and viewing) and the album part of 17.
- Handback: -

### T-357 E: Xoá ảnh, từng ảnh và chọn nhiều
- Role: coder
- Status: todo
- Blocked by: T-356
- Done checks served: 13, 14, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task E (US4, P2): trashPhotos, the Recycle Bin drive guard, the write chain and gen counter (decision 17), viewer Xoá, choose mode (Chọn, Chọn tất cả, Xoá N ảnh, one question, one log line per file, failures named, rest still deleted); photos-trash.test.ts, photos-delete.spec.ts; fullscreen screens 'Chọn ảnh' and 'Câu hỏi xoá ảnh'. Checks 13, 14 and the delete part of 17. This is a data-loss Task: the Orchestrator will run risky.py on your commit and may send it to the Reviewer.
- Handback: -

### T-358 F: Ảnh .heic
- Role: coder
- Status: todo
- Blocked by: T-357
- Done checks served: 10, 11, 15
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task F (US5, P3): FIRST build a probe that proves libheif-js 1.23.7 and its worker work in a real electron-vite build; if it fails, write a blocked Handback. Then heic-worker.ts, the worker pool, .heic previews on demand and viewer files, fixtures, photos-heic.spec.ts (preview and viewer show; the .heic files byte for byte unchanged and no new file in Ảnh & Video; right year by EXIF date; a bad .heic shows 'Không mở được'; delete of a .heic as in Task E), photos-speed.test.ts with its 100 .heic. Install libheif-js 1.23.7. Checks 15 (view and delete parts), 10 again with .heic, 11 (bad .heic).
- Handback: -

### T-359 G: Xếp ảnh vào album
- Role: coder
- Status: todo
- Blocked by: T-358
- Done checks served: 15, 16, 17
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task G (US6, P3): albumName, movePhotos (link then unlink, never over an existing file, same-name skipped and named, one log line per file with old and new path, bad folder-name characters refused), AlbumPicker, the question; photos-move.test.ts, photos-move.spec.ts (including one .heic); fullscreen screen 'Xếp vào album'. Checks 16, the move part of 15 and the move part of 17. This moves the pastor's files: the Orchestrator will run risky.py on your commit and may send it to the Reviewer.
- Handback: -

### T-360 H: Rà cuối hình thức và vừa màn hình
- Role: coder
- Status: todo
- Blocked by: T-359
- Done checks served: 17, 18
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-9.md in full (24 decisions; it wins over the old build plan docs/plans/2026-11-28-vault-app-9-history-photos.md; decision 23 lists each Task by letter) and GOAL.md (your Done checks and the text 'You will see'). The pastor approved the three packages on 2026-12-13 (GOAL.md Clarifications); install only the package your Task names, at the exact version in plan-9 Packages. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder, never the pastor's real folders. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. You are Task H (final look pass): the article (.article: type scale, tables, task lists, quotes, embedded images), album covers, grid, viewer and choose mode, all within theme.css variables; then run tests/e2e/fullscreen.spec.ts in full and produce the screenshots for the pastor (check 18: the article, the covers, the grid, the viewer; the pastor's yes is the pass). Run the whole check (check:part1 to check:part9) on your commit. Checks 17 and 18.
- Handback: -

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- Goal plan 9 duyệt 2026-12-13. T-351 nghiên cứu .heic, T-352 Plan chặn bởi T-351.
- T-351 done: libheif-js + exifr trong worker; quét đầu 20.000 ảnh .heic ước 40-75 phút nếu giải mã hết, nên Plan phải làm xem trước theo yêu cầu.
- T-352 done. Mục sư duyệt 3 gói (marked, exifr, libheif-js) và ô Video ngày 2026-12-13 (GOAL Clarifications).
