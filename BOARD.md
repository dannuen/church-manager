# BOARD

Goal: see GOAL.md (plan 8: Tài liệu + Biên bản)
Team version: 0.2.7

Counts: Tasks created 42 of cap 60 | fix Tasks 9 | blocked 0 | teammates spawned 41

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Task ids continue from the earlier Goals (last was T-287; this Goal first used T-272 to T-279 by mistake and was renumbered to T-288 to T-295, see Problems log).

### T-288 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task for plan 8 (Tài liệu + Biên bản). Read CONSTITUTION.md, GOAL.md (start commit f0700dc), PLAN.md, the last line of docs/plans/plan-changes.md, docs/plans/plan-7.md (the shape to copy), the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md and spec docs/specs/2026-11-27-markdown-vault-redesign-design.md section 6.9. The build plan was written 2026-11-28, before plans 3 to 7 were built: check every file name, interface and test in it against the current code (src/main/index.ts, package.ts, photo.ts, writer.ts, src/preload/index.ts, src/shared/api.ts, src/renderer/modules/registry.ts, Frame.svelte, tests/e2e/fullscreen.spec.ts, scripts/fake-church.ts, PersonPage anh photo) and write docs/plans/plan-8.md (a Bridge and pages section plus numbered Decisions, same shape as plan-7.md, ending with the list of differences between the build plan and the code). Decisions already made by the pastor (GOAL.md Clarifications): (1) the media folder MUST be inside the church folder; church.json media pointing outside is refused with a plain Vietnamese sentence and no file there is opened or shown. (2) Every ordinary file in Tài liệu has a Xoá button: the app asks first, moves the file to the Windows Recycle Bin (shell.trashItem), writes one log line. (3) Biên bản keeps the strong delete (Khác menu, type the month, both files to the Recycle Bin). (4) No new package, no dashboard tile; Tài liệu gets its own rail item. Also decide and write down: how to loosen the content-security rule in src/renderer/index.html line 5 just enough for church-file:// images and PDFs (img-src, frame-src or object-src for that scheme only; nothing for the network); the exact error sentences (add rows to docs/plans/error-codes.md); where the Hub thumbnail cache lives; the Task order for the build Tasks. List any open question in PLAN.md Open questions (none if none). Update PLAN.md (status line, folders and files, data, Rules check line for plan 8, Plan parts) and QUICKSTART.md, add the dated line to docs/plans/plan-changes.md. Add Packages: none (say why). Do not write app code. One local commit with the Task ID in the message.
- Handback: handbacks/T-288.md (commit df6dcf6; plan task, no risky/tester needed)

### T-289 church-file protocol, media rule, safe CSP, person photo
- Role: coder
- Status: done
- Blocked by: T-288
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-8.md in full (decisions and 'Bridge and pages (plan 8)'; the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md only where plan-8.md points to it; plan-8.md wins). Pastor's answers (GOAL.md Clarifications): media folder must be inside the church folder; every ordinary file in Tài liệu has Xoá (asks first, Windows Recycle Bin via shell.trashItem, one log line); biên bản keep the strong delete (menu Khác, type the month, both files to the Recycle Bin). No new package, no dashboard tile. Plain markup and theme.css variables only. Add every new page to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close() (CONSTITUTION 15). Fake data only. Keep QUICKSTART.md current. One local commit with the Task ID; run the project's full check parts before the commit as TEAM-RULES says. This Task is decision 20 'Task 1'. FIRST run plan-8.md Open question 1 (does Electron's built-in PDF viewer show a church-file:// PDF in an iframe; does it need webPreferences.plugins): if it cannot be made to work without a package, STOP and hand back blocked (kind failed after trying) with what you tried; do not invent a fallback. Then build: the read-only church-file:// protocol and resolveChurchFile (path tricks, %2e%2e, junctions, NFC names), fileUrl in src/shared/file-url.ts, the CSP line in src/renderer/index.html, the network guard, mediaInside and mediaDir() null when church.json media points outside, the pickPhoto refusal, the plain dashboard sentence, and the person page showing the anh photo (initials when missing). Tests as plan-8.md lists them (unit plus e2e).
- Handback: handbacks/T-289.md (commit 88d8b2d; risky.py: RISKY, src/main/index.ts network guard)

### T-290 Tài liệu page: cards, table, search, open, drag in, Xoá
- Role: coder
- Status: done
- Blocked by: T-289, T-295, T-298
- Done checks served: 1, 2, 3, 4, 5, 13
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-8.md in full (decisions and 'Bridge and pages (plan 8)'; the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md only where plan-8.md points to it; plan-8.md wins). Pastor's answers (GOAL.md Clarifications): media folder must be inside the church folder; every ordinary file in Tài liệu has Xoá (asks first, Windows Recycle Bin via shell.trashItem, one log line); biên bản keep the strong delete (menu Khác, type the month, both files to the Recycle Bin). No new package, no dashboard tile. Plain markup and theme.css variables only. Add every new page to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close() (CONSTITUTION 15). Fake data only. Keep QUICKSTART.md current. One local commit with the Task ID; run the project's full check parts before the commit as TEAM-RULES says. This Task is decision 20 'Task 2': files, thumb (Hub cache), openFile (allowlist), copyIn (no overwrite, (2) names, folders refused), pathForFile, trashDocument (Xoá through the Ask question, Recycle Bin, log line), DocumentsPage (Card and Table view, search without accents, group chips, remembered view), the documents icon and rail item, fake documents in scripts/fake-church.ts, nav.spec.ts and fullscreen.spec.ts changes. A file the OS cannot thumbnail shows its type icon, no retry loop.
- Handback: handbacks/T-290.md (commit a8c9ed1; risky.py: RISKY, files.ts trash/write and thumbnails)
- Note: From T-299: the media_outside sentence (src/shared/errors.ts, docs/plans/error-codes.md) says 'outside the church folder' but now also covers a media folder inside the vault. First thing in this Task: reword it so it is true for both (the photo folder must be inside the church folder and not inside the Vault folder), keep it plain Vietnamese, update its test. Also from the T-300 review (optional, small): in mediaInside (src/main/package.ts) also refuse a media folder that is itself a hidden folder (.git, .obsidian, .trash) and a path like '../Vault./_app' or '../Vault /_app' (dot or space after the folder name), same sentence; see handbacks/T-300.md findings 1 and 2.

### T-291 Biên bản rules and PDF from photos
- Role: coder
- Status: done
- Blocked by: T-302
- Done checks served: 8
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-8.md in full (decisions and 'Bridge and pages (plan 8)'; the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md only where plan-8.md points to it; plan-8.md wins). Pastor's answers (GOAL.md Clarifications): media folder must be inside the church folder; every ordinary file in Tài liệu has Xoá (asks first, Windows Recycle Bin via shell.trashItem, one log line); biên bản keep the strong delete (menu Khác, type the month, both files to the Recycle Bin). No new package, no dashboard tile. Plain markup and theme.css variables only. Add every new page to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close() (CONSTITUTION 15). Fake data only. Keep QUICKSTART.md current. One local commit with the Task ID; run the project's full check parts before the commit as TEAM-RULES says. This Task is decision 20 'Task 3': src/core/bienban.ts (pure), src/main/pdf.ts photosToPdf, pickPhotos, makeBienBan (reads only photos pickPhotos returned; refuses an existing month), fake biên bản in scripts/fake-church.ts (2024-01 to 2026-11, a few months missing, notes with decisions), tests incl. bienban-pdf.spec.ts. Prove sideways phone photos come out upright with a check you can show works (plan-8.md decision 12).
- Handback: handbacks/T-291.md (commit 5f3aac2; risky.py: RISKY)
- Note: Carry over from T-305 review (handbacks/T-305.md): (1) files.ts:128 in trashDocument use isBienBanFile(r, true) so a junction 'Tài liệu/Biên bản' to another folder is also refused; (2) copyIn must refuse a source file named .git or *.tmp before any copy or log line; (3) decide and test: a file with a biên bản name added to Biên bản by plain copy (new month) must be handled by this Task's biên bản rules (no un-deletable file); (4) add the new pieces (.doc-trash, .doc-bb-hint, Thêm tệp…) to design/STYLE.md.

### T-292 Biên bản viewer, add form, strong delete
- Role: coder
- Status: done
- Blocked by: T-307
- Done checks served: 8, 9, 10, 12, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-8.md in full (decisions and 'Bridge and pages (plan 8)'; the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md only where plan-8.md points to it; plan-8.md wins). Pastor's answers (GOAL.md Clarifications): media folder must be inside the church folder; every ordinary file in Tài liệu has Xoá (asks first, Windows Recycle Bin via shell.trashItem, one log line); biên bản keep the strong delete (menu Khác, type the month, both files to the Recycle Bin). No new package, no dashboard tile. Plain markup and theme.css variables only. Add every new page to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close() (CONSTITUTION 15). Fake data only. Keep QUICKSTART.md current. One local commit with the Task ID; run the project's full check parts before the commit as TEAM-RULES says. This Task is decision 20 'Task 4': BienBanPage (PDF in iframe and note side by side, ◀ ▶ and arrow keys, year strip, in-place note edit saved with saveNote, missing-half states with add buttons), Thêm biên bản form (month, photos, ▲▼ order), trashBienBan in the Khác menu (type the month; button disabled until it matches; both files to the Recycle Bin; log line), bienban.spec.ts, fullscreen.spec.ts.
- Handback: handbacks/T-292.md (commit 44478d0; risky.py: RISKY)
- Note: Carry over from T-306 review (handbacks/T-306.md): makeBienBan needs the exact strings pickPhotos returned (page passes them back untouched); add a repo test for the Biên bản junction refusal in tests/main/copy-in.test.ts; the (2) copy of a biên bản name does not show on the Biên bản page (keep, mention in QUICKSTART). PDF size = size of the photos: do not change. From T-307 (handbacks/T-307.md): the Biên bản cards in Tài liệu sort oldest month first; on the Biên bản page show newest month first (check plan-8 first; if plan-8 says otherwise, follow plan-8 and say so). Fake .md notes show the date of today while the PDFs show their month: fix in scripts/fake-church.ts if cheap. Read design/STYLE.md first. Design Task. Load impeccable first.

### T-293 Quyết định lớn page and final checks
- Role: coder
- Status: done
- Blocked by: T-309
- Done checks served: 11, 13, 14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/plan-8.md in full (decisions and 'Bridge and pages (plan 8)'; the build plan docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md only where plan-8.md points to it; plan-8.md wins). Pastor's answers (GOAL.md Clarifications): media folder must be inside the church folder; every ordinary file in Tài liệu has Xoá (asks first, Windows Recycle Bin via shell.trashItem, one log line); biên bản keep the strong delete (menu Khác, type the month, both files to the Recycle Bin). No new package, no dashboard tile. Plain markup and theme.css variables only. Add every new page to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close() (CONSTITUTION 15). Fake data only. Keep QUICKSTART.md current. One local commit with the Task ID; run the project's full check parts before the commit as TEAM-RULES says. This Task is decision 20 'Task 5': DecisionsPage (every decision with its month, oldest first, each links to its biên bản, search box), fullscreen.spec.ts. Then run the full check (every check:part<N> in order) and a fake church committed in git: open and close the app, git status clean, no thumbnail inside the church folder; put the results in the Handback as evidence for check 14.
- Handback: handbacks/T-293.md (commit c157247)
- Note: UPDATE 2026-12-12: Design Task. Load impeccable first. Read design/STYLE.md first. Task numbers of this Goal were renumbered (read handbacks/T-290.md, T-292.md, T-309.md, T-312.md, T-315.md, T-317.md, T-319.md and docs/plans/plan-8.md as updated by T-312; not older handbacks of the closed Goal). Build on the current code (commit 928eb97). Also in this Task: add the Quyết định lớn entry buttons on BOTH the Tài liệu page and the Biên bản page (the Coder of T-292 found none yet; plan-8 names them), reachable by keyboard in a sensible order (CONSTITUTION 5); a decision links to the biên bản page of its month through go('bienban', month) (note: pages now rebuild on nav.n and the month shown always equals the page arg; asks 'Bỏ chữ chưa lưu?' when typed text would be lost; do not change that logic). Search box filters; empty and error states in plain Vietnamese; keyboard works. Add DecisionsPage to tests/e2e/fullscreen.spec.ts (1280-3840), documents.spec.ts/bienban.spec.ts only where needed. Update design/STYLE.md and QUICKSTART.md. Known test flake history: form-focus and bienban:216 were fixed in T-319; if any test flakes again, report it, do not skip it. About 80 turns: DecisionsPage and its tests first, commit-ready early, then the check-14 run; Handback handbacks/T-293.md with Not checked or skipped.

### T-294 Review T-289 (church-file, CSP, network guard)
- Role: reviewer
- Status: done
- Blocked by: T-289
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review commit 88d8b2d (T-289). Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decisions 1 to 8, and handbacks/T-289.md. Risky paths: src/main/index.ts (the webRequest cancel and will-frame-navigate guard), src/main/files.ts, src/renderer/index.html CSP. Check: path tricks (../, %2e%2e, junction, NFC/NFD, backslashes, drive letters, UNC, trailing dots/spaces) cannot leave the church folder; the media-inside rule (including media equal to the church folder, symlinks); the CSP loosens only img-src and frame-src for church-file:; the network guard blocks http, https, ws, wss and the extra allowance for Chromium's PDF viewer (chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/) is the narrowest that works and can not be used to reach the network or another extension; openFile and pickPhoto paths; that tests really prove the protections (the Coder says two were shown to fail when the protection is removed). Findings need proof. Never edit code. Handback pass or changes needed.
- Handback: handbacks/T-294.md (changes needed: 2 must-fix, see T-296)

### T-295 Test T-289 (church-file, media rule, person photo)
- Role: tester
- Status: done
- Blocked by: T-300
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test Done checks 6 and 7 of GOAL.md on the commit after T-289 review. Read CONSTITUTION.md and PLAN.md, GOAL.md checks 6 and 7, handbacks/T-289.md. Use the fake church in a temp folder (scripts/fake-church.ts), the app headless (CM_E2E_OFFSCREEN=1), end every app with app.close(). Check 6: church-file:// serves an image and a PDF inside the church (names with accents and spaces); church-file://vault/../x, .../%2e%2e/x and a junction inside Tài liệu pointing outside give 404; the person page shows the anh photo and initials when missing; no network connection is opened (an attempt to load an http image fails). Check 7: set church.json media outside the church folder, start the app; the plain Vietnamese sentence shows, nothing outside is opened or shown, no file of the pastor changed. Also look for anything out of place on screen. Screenshots into evidence/T-295/. Never edit code.
- Handback: handbacks/T-295.md (pass for checks 6 and 7, commit a3a9e5e)

### T-296 Fix T-289 review findings (case-sensitive skip list, Tài liệu junction)
- Role: coder
- Status: done
- Blocked by: T-294
- Done checks served: 6, 7
- Tags: -
- Fix of: T-289
- Problem: church-file path escapes
- What to do: Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decisions 1 to 8, handbacks/T-289.md (your earlier work) and handbacks/T-294.md (the Reviewer's findings with proof; replay files in evidence/T-294/: run npx vitest run --config evidence/T-294/vitest.config.ts, 7 fail, 33 pass before the fix). Fix in src/main/files.ts: (1) the skip list is case-sensitive: church-file://vault/Tài liệu/.GIT/x.pdf is served on Windows; compare lower-cased (SKIP.has(p.toLowerCase())) and make sure .obsidian, .git, .trash are all refused whatever the case. (2) When Vault/Tài liệu itself is a junction or symlink to a place outside the church folder, files outside are served because the real path is compared with the realpath of Tài liệu; compare with the realpath of the vault root (and of the media root for the media root) instead. (3) Also refuse a media folder that is the vault folder itself or contains it (media='.'), with the same plain sentence as a media folder outside the church folder, because the media root would serve vault files outside Tài liệu. (4) Add a unit or e2e test that the will-frame-navigate guard blocks a non-allowed frame address, and make the https image test prove the block by checking the cancelled request, not only a failed load. Turn the Reviewer's replay tests into real tests under tests/ (move them out of evidence/, which stays out of git). Show each new test fails when its protection is removed. Re-run the full check parts. One local commit with T-296 in the message.
- Handback: handbacks/T-296.md (commit abc86fa; risky.py: NOT RISKY; T-297 re-review kept because it fixes a risky commit)

### T-297 Re-review T-289 after fix T-296
- Role: reviewer
- Status: done
- Blocked by: T-296
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review the commit of T-296 (fix of T-289 review findings) together with 88d8b2d. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decisions 1 to 8, handbacks/T-294.md (earlier findings) and handbacks/T-296.md. Check the 2 must-fix items (case-insensitive skip list; Tài liệu junction compared with the vault's real path) and the media='.' refusal are fixed and no new path escape appears; run the replay tests; re-probe case variants (.GIT, .Obsidian, .TRASH), a Tài liệu junction, a subfolder junction, media equal to the vault. Findings need proof. Never edit code. Handback pass or changes needed.
- Handback: handbacks/T-297.md (changes needed: 2 must-fix, see T-299)

### T-298 Plan change: plan-8 decisions 1 and 3 after the review fixes
- Role: coder
- Status: done
- Blocked by: T-295
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan change Task. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-296.md and handbacks/T-294.md. Update docs/plans/plan-8.md only (and PLAN.md / docs/plans/plan-changes.md / docs/plans/error-codes.md if they say the same thing): decision 1 now compares the real path of a file under Tài liệu/ with the real path of the VAULT root (a Tài liệu junction to outside is refused) and the hidden-folder skip list (.git, .obsidian, .trash) is compared case-insensitively; decision 3 now also refuses a media folder that is the vault folder or holds it (not only outside the church folder), same plain sentence; PLAN.md mediaDir() can return null when the media folder is refused (see T-289 handback). Add the dated line to plan-changes.md. No app code. One local commit with T-298 in the message.
- Handback: handbacks/T-298.md (commit d3e5daf, 4 doc files, no app code)
- Note: Also record: decision 3 refuses a media folder that is inside the vault too (T-299); decision 1: the bound for files under Tài liệu/ is join(realpath(vault), 'Tài liệu'), and hidden-folder names (.git, .obsidian, .trash) are refused in any part of the real path. Read handbacks/T-299.md. The media_outside sentence is reworded in T-290 (record the new wording once T-290 is done, or write 'see T-290').

### T-299 Fix T-297 review findings (Tài liệu bound, hidden folders under another name)
- Role: coder
- Status: done
- Blocked by: T-297
- Done checks served: 6, 7
- Tags: -
- Fix of: T-296
- Problem: church-file path escapes
- What to do: Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decisions 1 to 8, handbacks/T-296.md (your earlier work) and handbacks/T-297.md (the Reviewer's findings with proof; replay: npx vitest run --config evidence/T-297/vitest.config.ts evidence/T-297/probe.test.ts, 10 fail and 21 pass before the fix; output in evidence/T-297/probe-output.txt). Fix in src/main/files.ts: (1) regression from T-296: the bound for files under Tài liệu/ is the vault root, so a junction Tài liệu/link -> Vault/_app, Vault/Người or Vault/.git is served; the real file must be inside join(realpath(roots.vault), 'Tài liệu') for the vault root. (2) Hidden folders served under another name: the Windows short name GIT~1 (vault and media) and a junction media/link -> media/.git; refuse when any part of relative(realRoot, real), lower-cased, is in the skip list (.git, .obsidian, .trash). (3) Also refuse a media folder that is INSIDE the vault (_app, Người, .git, any subfolder), not only outside the church folder, the vault itself or one holding it; same plain sentence (src/main/package.ts mediaInside). Turn the Reviewer's probe tests into real tests under tests/ (evidence/ stays out of git), show each new test fails without its fix, re-run the full check parts. This is the second fix round for the Problem church-file path escapes: if you cannot close all findings, hand back blocked with what you tried. One local commit with T-299 in the message.
- Handback: handbacks/T-299.md (commit a3a9e5e)

### T-300 Re-review T-289 after fix T-299
- Role: reviewer
- Status: done
- Blocked by: T-299
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review the commit of T-299 together with 88d8b2d and abc86fa. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decisions 1 to 8, handbacks/T-297.md (earlier findings) and handbacks/T-299.md. Check the two must-fix items and the media-inside-the-vault refusal are fixed, the three earlier fixes of T-296 still hold, and no new path escape appears; run the replay tests of evidence/T-297/ and probe again: junctions from Tài liệu to Vault/_app, Người, .git; GIT~1 short names; media/link to media/.git; media inside the vault. Findings need proof. Never edit code. Handback pass or changes needed. Put probes in evidence/T-300/.
- Handback: handbacks/T-300.md (pass; 2 optional findings)

### T-301 Review T-290 (Tài liệu page, open, copy in, Xoá)
- Role: reviewer
- Status: done
- Blocked by: T-290
- Done checks served: 1, 2, 3, 4, 5, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Review commit a8c9ed1 (T-290). Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, GOAL.md checks 1-5 and 13, handbacks/T-290.md. Focus on risk: openDoc allowlist (no executable or script types, no path escape, uses the church-file rules of T-289/T-296/T-299), copyIn (never overwrites, (2) names, folders refused, names from outside sanitised, no write outside Tài liệu), trashDocument (only inside Tài liệu, refuses biên bản, asks first, one log line, no data loss path), thumb cache (Hub cache only, no retry loop, no leak outside), fake data only, no network. Also use critique for the page look and judge observable design checks. Findings need proof; never edit code. Handback pass or changes needed; put probes in evidence/T-301/.
- Handback: handbacks/T-301.md (changes needed: 1 must-fix, optional 2-5, rule question 7)

### T-302 Test T-290 (Tài liệu page on screen)
- Role: tester
- Status: done
- Blocked by: T-305
- Done checks served: 1, 2, 3, 4, 5, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Test commit a8c9ed1 (plus any fix) through the real screen against GOAL.md checks 1, 2, 3, 4, 5 and 13 (follow QUICKSTART steps for Tài liệu; run audit for observable design checks and screenshots; fake data only; app headless with CM_E2E_OFFSCREEN=1, app.close() at the end). Checks 3 and 5 need the user's real program and real Recycle Bin: prove everything else (stubbed openPath/trashItem called with the right path, undo steps) and list the exact steps for the user in your Handback. Also check the fullscreen widths 1280-3840. Evidence in evidence/T-302/. Never edit code or mark a pass. Handback outcome per check.
- Handback: handbacks/T-302.md (pass; checks 3,4,5 need user look)

### T-303 Plan change: keyboard way to add a file (Thêm tệp…) in plan-8
- Role: coder
- Status: done
- Blocked by: T-301
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan change Task, documents only. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-301.md finding 7. CONSTITUTION rule 5 says every action works by keyboard, but plan-8 decision 8 makes adding a file mouse-drag only. Update docs/plans/plan-8.md (decision 8 and the Bridge and pages lines), PLAN.md, QUICKSTART.md, docs/plans/plan-changes.md (dated line) and error-codes.md if needed: the Tài liệu page also has a 'Thêm tệp…' button that opens the Windows file dialog (multi-select, a bridge call pickDocuments that returns only the paths the dialog returned; copyIn then takes only those paths, same rules as drag: no overwrite, (2) names, folders refused) and works by keyboard with a visible focus; the drag stays. State that the real Windows dialog is checked by the user (GOAL check 4 gets a 'you' step), the rest by tests with the dialog stubbed. Also record, for T-304: trashDocument decides from the real path with letter case ignored. No app code. One local commit with T-303 in the message.
- Handback: handbacks/T-303.md (commit 9c24d18, docs only)

### T-304 Fix T-301 review findings and add Thêm tệp… button
- Role: coder
- Status: done
- Blocked by: T-303
- Done checks served: 1, 4, 5, 13
- Tags: design
- Fix of: T-290
- Problem: trashDocument biên bản guard
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md (updated by T-303), design/STYLE.md, handbacks/T-290.md and handbacks/T-301.md (findings with proof; replay: npx vitest run --config evidence/T-301/vitest.config.ts, 5 fail before the fix). Do: (1) MUST-FIX trashDocument in src/main/files.ts: decide from the real path (relative to the real Tài liệu folder), letter case ignored, refuse any biên bản file with bb_protected, also through a junction to Biên bản; turn the 5 group-A probe names into real tests in tests/main/copy-in.test.ts (show they fail without the fix). (2) Finding 2: a missing document must not say 'ghi chú': use a neutral plain sentence with 'tệp' and a test. (3) Finding 3: copyIn refuses when basename(realDir) is not the group as given. (4) Finding 4: push the 'Thêm tài liệu' log line right after copyFile, before store.put. (5) Finding 5: do not ask twice for a thumbnail in flight. (6) Add the 'Thêm tệp…' button and pickDocuments bridge call per plan-8 (T-303); keyboard reachable, visible focus, QUICKSTART step; e2e test with the dialog stubbed (dialog result goes through copyIn), fullscreen spec still passes. (7) Make Xoá visually quieter than Mở and separated from it, and give the biên bản card a small hint that it is deleted on the Biên bản page (the page will exist later; word it 'Xoá ở trang Biên bản'). Re-run the full check parts, one local commit with T-304 in the message.
- Handback: handbacks/T-304.md (commit 7eff7ca; gap: parts 2-3 ran before the last one-line change; STYLE.md not updated)

### T-305 Re-review T-290 after fix T-304
- Role: reviewer
- Status: done
- Blocked by: T-304
- Done checks served: 1, 4, 5
- Tags: design
- Fix of: -
- Problem: -
- What to do: Narrow re-review of the commit of T-304 plus a8c9ed1 for trashDocument, copyIn and pickDocuments only. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-301.md and handbacks/T-304.md. Replay evidence/T-301 probes; check case variants of biên bản names, a junction to Biên bản, the dialog path goes only through copyIn, nothing outside Tài liệu is written. Findings need proof; never edit code. Probes in evidence/T-305/.
- Handback: handbacks/T-305.md (pass; 4 optional)

### T-306 Review T-291 (biên bản rules, PDF from photos, makeBienBan)
- Role: reviewer
- Status: done
- Blocked by: T-291
- Done checks served: 8
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review commit 5f3aac2 (T-291). Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md (decisions 11-16), GOAL.md check 8, handbacks/T-291.md. Focus on risk: makeBienBan reads only paths pickPhotos returned (no arbitrary path read; no way to pass other paths from the page), refuses an existing month (exists, nothing overwritten, no data loss), writes the PDF safely (temp file, link/rename into place, partial file never left, NTFS-only link behaviour and the sentence on failure), photosToPdf with large/corrupt/huge photos (limits, EXIF orientation, memory), month parsing/NFC rules, a plain copy of a biên bản name into Biên bản becomes '(2)' (decision of the Coder: judge it), copyIn refusing .git/.obsidian/.trash/*.tmp, trashDocument case-insensitive on text path, fake data only, no network. Replay the Coder's mutation proof (evidence/T-291/mutation.txt). Findings need proof; never edit code. Handback pass or changes needed; probes in evidence/T-306/.
- Handback: handbacks/T-306.md (pass; 5 optional)

### T-307 Test T-291 (biên bản PDF from photos, through the bridge)
- Role: tester
- Status: done
- Blocked by: T-306
- Done checks served: 8
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit 5f3aac2 (plus any fix) against GOAL.md check 8 as far as it can be checked before the Biên bản page exists (T-292): drive the bridge calls pickPhotos (dialog stubbed) and makeBienBan in the running app headless (CM_E2E_OFFSCREEN=1, app.close() at the end) with fake photos including a sideways phone photo (EXIF 6/8), a PNG, a month that already exists, Cancel in the dialog, a corrupt picture; open the made PDF and check page count, upright pages and the log line 'Thêm biên bản <YYYY-MM>'; look at the 33 fake biên bản months in the Tài liệu page (cards, order, the two half-missing months). Evidence in evidence/T-307/. State exactly what the user must see with the real Windows photo dialog (title 'Chọn ảnh các trang biên bản', pictures only, several selectable, Cancel adds nothing). Never edit code or mark a pass.
- Handback: handbacks/T-307.md (pass for the part before T-292; 2 minor)

### T-308 Review T-292 (Biên bản page, strong delete trashBienBan)
- Role: reviewer
- Status: done
- Blocked by: T-292
- Done checks served: 8, 9, 10, 12, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Review commit 44478d0 (T-292). Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md (decisions 14-16), GOAL.md checks 8, 9, 10, 12, 13, handbacks/T-292.md. Focus on risk: trashBienBan(month, confirm) (typed text must equal the month exactly; only that month's two files; real-path rule, junction/case/short-name variants; both files to Recycle Bin via shell.trashItem; one log line; no deletion when one half fails midway: judge it), the page's section saves (Obsidian edit guard, no lost typing, no overwrite of a note changed outside), refreshNotes after main changes, add form (photo order, exact pickPhotos strings), keyboard use of the carousel and Khác menu, fake data only. Use critique for the look; judge observable design checks. Findings need proof; never edit code. Handback pass or changes needed; probes in evidence/T-308/.
- Handback: handbacks/T-308.md (changes needed: 1 must-fix, 6 optional)

### T-309 Test T-292 (Biên bản page on screen)
- Role: tester
- Status: done
- Blocked by: T-319
- Done checks served: 8, 9, 10, 12, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Test commit 44478d0 (plus any fix) through the real screen against GOAL.md checks 8, 9, 10, 12 and 13 (follow QUICKSTART steps for Biên bản; audit layer; screenshots with webContents.capturePage(); fake data only; headless CM_E2E_OFFSCREEN=1, app.close()). Checks 8 and 12 need the user's real Windows photo dialog and real Recycle Bin: prove all else (stubbed dialog and trashItem called with exactly the two files, wrong month text refused, Cancel adds nothing) and list exact steps for the user. Check carousel arrows and keys, missing-half states (2025-06 PDF only, 2025-09 note only), the add form, the delete dialog at 1280-3840 widths. Evidence in evidence/T-309/. Never edit code or mark a pass.
- Handback: handbacks/T-309.md (pass with 6 minor findings; checks 9, 10 pass; 8, 12 team part pass; 13 partial)

### T-310 Fix T-308 review findings (stale typed text after delete, Escape, focus, sentence)
- Role: coder
- Status: done
- Blocked by: T-308
- Done checks served: 9, 12
- Tags: design
- Fix of: T-292
- Problem: Biên bản page stale text
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md (decisions 14-16), design/STYLE.md, handbacks/T-292.md and handbacks/T-308.md (findings with proof; replay: npx tsx evidence/T-308/probe-app.mts stale, output in evidence/T-308/probe-stale.txt). Do: (1) MUST-FIX in src/renderer/pages/BienBanPage.svelte: drop typed/base/saved whenever the month shown changes (also after Xoá biên bản, where the page arg stays the deleted month; or navigate to the nearest month), so text typed for one month can never be shown or saved into another; add an e2e/page test that fails before the fix (type text in month A, delete A, assert month B shows its own text, Lưu is off, nothing written to B). (2) Escape closes the Khác menu also while focus is on Khác and the menu closes when Tab leaves it (plan-8 decision 15). (3) Focus: after Enter on ◀/▶, after Huỷ in the delete question and when the add form opens, focus lands on a sensible control (not BODY); Escape closes the add form. (4) The sentence after a midway failure (PDF moved, note failed) must say what really happened (the PDF already went to the Recycle Bin, the note is still there); keep it plain Vietnamese, update the error-codes row and its test. Optional items 4, 6, 7 of the review: skip unless trivial. Re-run the full check parts, one local commit with T-310 in the message, never push. About 80 turns: do (1) first, commit-ready early; deliver the Handback (handbacks/T-310.md, with Not checked or skipped) before the limit.
- Handback: handbacks/T-310.md (commit 36ef17c; fix of must-fix; new error trash_half)

### T-311 Re-review T-292 after fix T-310
- Role: reviewer
- Status: done
- Blocked by: T-310
- Done checks served: 9, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Narrow re-review of the commit of T-310 plus 44478d0 for BienBanPage.svelte state handling and the focus/Escape changes. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-308.md and handbacks/T-310.md. Replay evidence/T-308/probe-app.mts stale and the keys probe; check text typed in one month never appears or saves in another (delete, arrow, year strip, add form, leave-ask), no lost typing. Do not leave unsaved text before app.close() (main opens a Windows box). Findings need proof; never edit code. Probes in evidence/T-311/.
- Handback: handbacks/T-311.md (changes needed: 1 must-fix, 3 optional)

### T-312 Plan change: plan-8 decision 15 half-done delete (trash_half)
- Role: coder
- Status: done
- Blocked by: T-318
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan change Task, documents only. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-310.md, handbacks/T-311.md. Decision 15 still says a half-done strong delete shows the trash_failed sentence; the code (T-310) reports the new error trash_half whose sentence says the PDF is in the Recycle Bin and the note is still there. Update docs/plans/plan-8.md decision 15, PLAN.md/QUICKSTART.md if they say it, error-codes.md if needed, and add a dated line in docs/plans/plan-changes.md. Also record the Escape/focus rules of T-310 for the Khác menu and the add form in plan-8 if it lists keyboard behaviour. No app code. One local commit with T-312 in the message.
- Handback: handbacks/T-312.md (commit 65e087b)
- Note: Also record from T-315, T-317: month shown always equals the page arg (showArg, no history entry); Page rebuilds on nav.n; Đang đọc… shows only before the first read; after Lưu focus returns to a text box; unreadable note keeps typed text visible with Bỏ chữ này. Read handbacks/T-313.md, T-315.md, T-317.md, T-318.md. Optional T-318 findings 1-3 are not fixed: list them in plan-8 as known small gaps.

### T-313 Fix T-311 review finding (unsaved text dropped silently when Thêm biên bản adds a later month)
- Role: coder
- Status: done
- Blocked by: T-311
- Done checks served: 9, 12
- Tags: design
- Fix of: T-310
- Problem: Biên bản page stale text
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decision 14 (unsaved text holds the way out with LeaveAsk), handbacks/T-310.md and handbacks/T-311.md (proof; replay: npx tsx evidence/T-311/probe-more.mts moves, output evidence/T-311/probe-moves.txt, part 3). Do: (1) MUST-FIX in src/renderer/pages/BienBanPage.svelte lines ~137-139, 41, 81: when Thêm biên bản adds a month on a page opened without a month in its arg, the typed text is dropped with no question; call go('bienban', m) before load() in make() or pin the month shown so the LeaveAsk question appears like in part 4; keep T-310's guarantee that text typed for one month never shows or saves into another. Add an e2e test that fails before the fix. (2) Optional 2: the same silent drop when a later month appears from outside the app: ask with LeaveAsk too, or keep the text with its month (never save it into another month), your choice, prove with a test. (3) Optional 3: after a half-done delete and retry, log only one Xoá biên bản line per month actually deleted. Re-run the full check parts, one local commit with T-313 in the message, never push. This is the second fix round of the Problem 'Biên bản page stale text': if you cannot close it, hand back blocked with what you tried. About 80 turns: (1) first, commit-ready early; Handback handbacks/T-313.md with Not checked or skipped before the limit.
- Handback: handbacks/T-313.md (commit 798701a)

### T-314 Re-review T-292 after fix T-313
- Role: reviewer
- Status: done
- Blocked by: T-313
- Done checks served: 9, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Narrow re-review of the commit of T-313 plus 36ef17c for BienBanPage.svelte state handling. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-311.md, handbacks/T-313.md. Replay evidence/T-311/probe-more.mts moves and the stale/keys probes; try every way the month shown can change (delete, arrow, year strip, add form on a page with and without a month arg, a month appearing from outside, leave-ask) with typed text, and show typed text is never lost without a question and never saved into another month. Do not leave unsaved text before app.close(). Findings need proof; never edit code. Probes in evidence/T-314/.
- Handback: handbacks/T-314.md (changes needed: 1 must-fix, 2 optional; third open path)

### T-315 Fix T-314 review finding (page wants one month, shows another after delete)
- Role: coder
- Status: done
- Blocked by: T-314
- Done checks served: 9, 12
- Tags: design
- Fix of: T-313
- Problem: Biên bản page stale text
- What to do: Design Task. Load impeccable first. FINAL fix round for this Problem (the user agreed, GOAL Clarifications 2026-12-12); if not clean, hand back blocked. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md decision 14, handbacks/T-311.md, T-313.md, T-314.md (proof; replay: npx tsx evidence/T-314/probe.mts stale, output evidence/T-314/probe-stale.txt cases E2 and E). Fix at the ROOT in src/renderer/pages/BienBanPage.svelte (lines ~40-49, 86, 142-144, 157-169): the page must never be in a state where the month wanted (arg/pinned) differs from the month shown. After Xoá biên bản re-point the page (arg, pinned, nav) to the month actually shown, so a later add or outside write of the deleted month goes through the same path as any other later month (ask 'Bỏ chữ chưa lưu?' when text is typed, Ở lại keeps month and text). Also: optional 2 (the month shown removed from outside while typing: keep the typed text with a plain notice, never lose it silently), optional 3 (no 'Nếu rời trang này' question for same-month moves, own-year button and Thêm bản PDF). Add e2e tests for cases E2 and E (fail before, pass after) and for every way the month can change with typed text (delete then add same month, delete then restore from outside, arrows, year strip, rail). Re-run the full check parts, one local commit with T-315 in the message, never push. About 80 turns: root fix first, commit-ready early; Handback handbacks/T-315.md with Not checked or skipped before the limit.
- Handback: handbacks/T-315.md (commit 94587e4; root fix; Page.svelte now rebuilds on nav.n for every page)

### T-316 Re-review T-292 after fix T-315
- Role: reviewer
- Status: done
- Blocked by: T-315
- Done checks served: 9, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Final re-review of the commit of T-315 plus earlier T-292 commits for BienBanPage.svelte state handling. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-314.md, handbacks/T-315.md. Replay evidence/T-314 probes (update them to answer the new question) and try systematically every transition of the month shown (delete, add, outside write/delete/restore, arrows, keys, year strip, rail, Alt+←, window close, leave church) with typed text: typed text must never be lost without a question or notice, never saved into another month. State clearly pass or changes needed. Do not leave unsaved text before app.close(). Probes in evidence/T-316/. Never edit code.
- Handback: handbacks/T-316.md (changes needed: 1 must-fix BienBanPage.svelte line 255 Đang đọc… swap; optional 2, 3)

### T-317 Fix T-316 review finding (outside change swaps the page body and drops typed keys)
- Role: coder
- Status: done
- Blocked by: T-316
- Done checks served: 9, 12
- Tags: design
- Fix of: T-292
- Problem: Biên bản page reload drops typing
- What to do: Design Task. Load impeccable first. The user agreed to this fix (GOAL Clarifications 2026-12-12). Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-316.md (proof; replay: npx tsx evidence/T-316/probe.mts focus, output evidence/T-316/probe-focus.txt) and handbacks/T-315.md. MUST-FIX in src/renderer/pages/BienBanPage.svelte line ~255 {#if !loaded || notes.loading}: any change in the Biên bản folder from outside (a sync) while the pastor types swaps the page body for 'Đang đọc…' and re-makes the text boxes, focus falls to BODY and the next keys are dropped with no question or notice. Show 'Đang đọc…' only before the FIRST read; later re-reads keep the page body, the text boxes and the focus as they are (typed text and caret stay). Write the e2e test first (outside write while typing, then type ' HAI', text must contain it) and show it fails before the fix. Optional 2 (same cause): after Lưu ghi chú by keyboard focus must stay in the text box or move to a named place, not BODY. Optional 3: a note made unreadable from outside must not hide the typed text (lines ~282-296): keep the typed text visible with the plain notice. Do not touch the month logic of T-315. Re-run the full check parts, one local commit with T-317 in the message, never push. About 80 turns: must-fix first, commit-ready early; Handback handbacks/T-317.md with Not checked or skipped before the limit.
- Handback: handbacks/T-317.md (commit aa0e0c7; flaky form-focus.spec.ts on Family/Chi phái pages noted, also on old build)

### T-318 Re-review T-292 after fix T-317
- Role: reviewer
- Status: done
- Blocked by: T-317
- Done checks served: 9, 12
- Tags: design
- Fix of: -
- Problem: -
- What to do: Narrow re-review of the commit of T-317 plus earlier T-292 commits for BienBanPage.svelte. Read CONSTITUTION.md and PLAN.md first, docs/plans/plan-8.md, handbacks/T-316.md, handbacks/T-317.md. Replay evidence/T-316 probes (focus, stale, moves, out, extra). Try every kind of outside change (new, changed, removed file of the month shown, of another month, of the Biên bản folder as a whole, note made unreadable) while typing, with and without keys typed right after: typed text and keys must never be lost without a question or notice, nothing saved into another month. Also check Lưu ghi chú by keyboard keeps focus sensibly and that the first read still shows Đang đọc… once. Do not leave unsaved text before app.close(). Probes in evidence/T-318/. Never edit code.
- Handback: handbacks/T-318.md (pass; 3 optional, 2 flaky tests)

### T-319 Fix flaky tests (form-focus.spec.ts Chi phái/Family; bienban.spec.ts:216 test timing)
- Role: coder
- Status: done
- Blocked by: T-312
- Done checks served: 14
- Tags: 
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, handbacks/T-317.md and handbacks/T-318.md. Two tests fail now and then and would make the final full check unreliable (check 14). (1) tests/e2e/bienban.spec.ts around line 216 (T-308 keyboard test): proven test timing, the test's Tabs move focus into the PDF frame late and steal the focus after the test's own .focus() on the left arrow button (reproduced 1 of 8; person's way Shift+Tab back then Enter works 10 of 10). Fix the TEST only (no product change) so it is stable: wait for the PDF frame focus to settle or do not Tab into the PDF. (2) tests/e2e/form-focus.spec.ts Chi phái page (line ~141, Đổi tên not focused for 15 s, reproduced 1 of 8, also Family): NOT diagnosed. Find out with evidence (activeElement and hasFocus at the failure) whether it is test timing or a real focus bug after Lưu; fix the test if timing, or if a real product bug fix the product with the smallest change and a test that fails before. Run each fixed test at least 20 times in a row (one heavy run at a time, mem.py first) and report pass counts before and after. Re-run the full check parts once. One local commit with T-319 in the message, never push. About 80 turns: commit-ready early; Handback handbacks/T-319.md with Not checked or skipped.
- Handback: handbacks/T-319.md (commit 928eb97, NOT RISKY; real race in VaultStore.refresh fixed; full check parts 1-8 green, part 9 not run by Coder)

### T-320 Test T-293 (Quyết định lớn page on screen, checks 11 and 13)
- Role: tester
- Status: done
- Blocked by: T-293
- Done checks served: 11, 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (audit layer). Read CONSTITUTION.md and PLAN.md first, GOAL.md checks 11 and 13, QUICKSTART.md, design/STYLE.md, docs/plans/plan-8.md, handbacks/T-293.md, handbacks/T-309.md. Test commit c157247 through the real screen (fake church, headless CM_E2E_OFFSCREEN=1, app.close(), screenshots with webContents.capturePage(), never leave unsaved text in a page before app.close()). Check 11: the page lists every decision of every biên bản, oldest first, each with its month; search box filters (try with accents, without accents, a month, a word that matches nothing); clicking a decision opens exactly that month's biên bản; a month whose note is unreadable is named in a warning; empty church shows the plain empty sentence. Entry buttons on both Tài liệu and Biên bản pages work by mouse and by keyboard in a sensible order; coming from a Biên bản page with typed unsaved text still asks 'Bỏ chữ chưa lưu?' and never loses the text silently. Check 13: Tài liệu, Biên bản and Quyết định lớn at 1280, 1920, 2560, 3840 wide: no sideways scroll, centred or filled, delete dialog still right; also run tests/e2e/fullscreen.spec.ts. Quick re-check of checks 9, 10 and one rename on Chi phái (Đổi tên then Lưu, 10 times by keyboard, focus stays) since the app changed since T-309. Taste checks: do not decide; list screenshot paths and one question for the user. Evidence in evidence/T-320/. Never edit code or mark a pass; recommend a status per check. Write the Handback early, then update it.
- Handback: handbacks/T-320.md (pass; 3 minor)

### T-321 Final review of the whole Goal (final-pass)
- Role: reviewer
- Status: done
- Blocked by: T-320
- Done checks served: all
- Tags: final-pass,design
- Fix of: -
- Problem: -
- What to do: Final pass of the whole Goal. Read CONSTITUTION.md and PLAN.md first, GOAL.md (every story, Done check, edge case, out-of-scope), docs/plans/plan-8.md, BOARD.md, all handbacks of this Goal (T-288 to T-320; the closed Goal's older handbacks are not yours). Review the whole diff from commit d3e5daf (plan change) to HEAD against the Goal and CONSTITUTION: secrets, data loss (delete paths, Recycle Bin, biên bản strong delete, copyIn never overwrites), network exposure (church-file protocol, CSP, network guard, no port), untrusted input (file names, junctions, hidden folders, photo files, PDFs, markdown notes), tests that really test (not only happy path), pure core, git-friendly files and one log line per write, the media folder rule, fake data only, fullscreen spec for every new page. CONVERGE: for every Done check 1 to 14 and every user story say whether the code and tests deliver exactly what the Goal says (missing, partial, contradicts, unrequested): list what is NOT delivered or goes beyond the Goal. Known open items to judge, not to redo: T-318 optional findings 1-3, T-309 minor findings 1-6, PDF size equals the sum of the photo sizes, Reviewer questions about taste. Findings need proof; never edit code. Run no heavy test run unless a finding needs it (one at a time, mem.py first). Verdict pass or changes needed, plus converged yes or no. Handback handbacks/T-321.md written early and updated.
- Handback: handbacks/T-321.md (changes needed, converged NO: 1 must-fix vault.ts case-only rename; 3 optional; 1 unrequested: year headings + count on Quyết định lớn)

### T-322 Fix T-321 review finding (case-only rename outside the app leaves two notes in the store)
- Role: coder
- Status: done
- Blocked by: T-321
- Done checks served: 14
- Tags: 
- Fix of: T-319
- Problem: VaultStore refresh case rename
- What to do: Read CONSTITUTION.md and PLAN.md first, handbacks/T-319.md and handbacks/T-321.md (proof; replay: npx tsx evidence/T-321/case-rename.mts, output evidence/T-321/case-rename.txt). MUST-FIX in src/main/vault.ts lines ~93-96 (T-319 second look before dropping a file the walk did not list): a note renamed outside the app with only letter case changed (Obsidian: 'Lê thị B.md' to 'Lê Thị B.md') stays in the store under BOTH names after the watcher refresh because Windows finds the old name on the second look; a later save on the old record renames the file back and undoes the pastor's rename. Fix: in the second look, do not keep a file whose name the walk already listed in another letter case (compare case-insensitively with a lower-cased seen set; also keep Unicode normalisation in mind, NFC vs NFD names from macOS-synced folders, and decide with evidence), and keep T-319's race test passing (the app's own rename while a refresh walks must still not report removed). Add the case-only rename (outside) test and an NFC/NFD case to tests/main/vault.test.ts, failing before the fix. Re-run tests/e2e form-focus.spec.ts (Chi phái and Family) 20 times and bienban spec once, then the full check parts; one local commit with T-322 in the message, never push. Optional, only if tiny: none. About 80 turns; Handback handbacks/T-322.md written early with Not checked or skipped.
- Handback: handbacks/T-322.md (commit e7bb8e7; vault.ts + vault.test.ts only; full check green per Coder)

### T-323 Final re-review after fix T-322 (final-pass)
- Role: reviewer
- Status: done
- Blocked by: T-322
- Done checks served: all
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Narrow final re-review of the commit of T-322 and of src/main/vault.ts as a whole (every change since commit d3e5daf, including T-319's second look) for the whole app: rename by the app, rename outside (case-only, NFC/NFD, rename-over), delete outside, file created outside, refresh racing with the app's own write, watcher debounce, store held across two vaults. Read CONSTITUTION.md and PLAN.md first, handbacks/T-319.md, T-321.md, T-322.md. Replay evidence/T-321/case-rename.mts and write extra probes in evidence/T-323/. Pass or changes needed; converged yes or no (the rest of the Goal was judged in T-321; say only if anything else changed since). Never edit code. Handback handbacks/T-323.md written early.
- Handback: handbacks/T-323.md (changes needed: 1 must-fix NFC/NFD twin files loop in old refresh code, since d3e5daf; T-322 fix holds)

### T-324 Fix T-323 review finding (twin NFC/NFD files make every refresh report changed and loop the watcher)
- Role: coder
- Status: done
- Blocked by: T-323
- Done checks served: 14
- Tags: 
- Fix of: T-322
- Problem: VaultStore twin names loop
- What to do: Read CONSTITUTION.md and PLAN.md first, handbacks/T-322.md and handbacks/T-323.md (proof; replay: npx tsx evidence/T-323/twins.mts exits 1, evidence/T-323/old.mts shows it on older commits too). MUST-FIX in src/main/vault.ts refresh() lines ~81-91 (old code): when a folder holds two files whose names differ only in Unicode form (NFC and NFD), every refresh reports the note changed, the watcher logs 'Sửa ngoài ứng dụng', the log write wakes the watcher and it loops (about 3 log lines and 3 page updates a second while the app is open); only one of the two shows and which one flips each round. Fix at the root: in refresh take each NFC name once per pass (a Set filled before the await in the pool, first name in a stable sort order wins, so the choice does not flip), so a twin is read once and does not report changed on every pass; the other twin is simply not a second note. Add unit test(s) in tests/main/vault.test.ts with twin files (fails before the fix), keep T-319 race and T-322 case tests passing, and show the watcher no longer loops (twins.mts exits 0). Do not widen the change. Re-run the full check parts (one heavy run at a time, mem.py OK first; if memory is LOW wait, do not skip); one local commit with T-324 in the message, never push. About 80 turns; Handback handbacks/T-324.md written early with every field filled and Not checked or skipped.
- Handback: handbacks/T-324.md (commit b6316c4; vault.ts + vault.test.ts)

### T-325 Final re-review after fix T-324 (final-pass)
- Role: reviewer
- Status: done
- Blocked by: T-324
- Done checks served: all
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Narrow final re-review of the commit of T-324 and src/main/vault.ts refresh() as a whole. Read CONSTITUTION.md and PLAN.md first, handbacks/T-322.md, T-323.md, T-324.md. Replay evidence/T-323 probes (twins, cases, fuzz, fold) on the new commit and add probes in evidence/T-325/. Scope rule: the rest of the Goal was judged in T-321 and T-323; a finding in code this Goal did not touch goes to the report as 'pre-existing' (optional) unless it loses or overwrites data; must-fix only for what this Goal's changes cause or for data loss. Pass or changes needed; converged yes or no. Never edit code. Handback handbacks/T-325.md written early.
- Handback: handbacks/T-325.md (pass, converged yes; 3 optional)

### T-326 Darker small grey text (contrast at least 4.5:1)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 13,14
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, and design/STYLE.md. Dan decided on 2026-12-12: make the small grey text darker. Today the --muted colour token gives only 4.03:1 on the app's backgrounds at 13 px (see handbacks/T-320.md minor finding 1). Change the token (and any other hard-coded grey text colour used for small text) so every text colour used for text of 13 px or smaller reaches at least 4.5:1 against the background it sits on, in every page (Tài liệu, Biên bản, Quyết định lớn, and the older pages) and in the delete dialog. Keep it recognisably grey and keep the look otherwise unchanged: no layout, size or wording change. Measure before and after with a script (contrast ratio per text/background pair actually used; keep the list in evidence/T-326/). Update design/STYLE.md only where it names the old value. Run the full check one part at a time (mem.py first), one local commit with T-326 in the message, never push. About 80 turns; write handbacks/T-326.md early with every field filled and Not checked or skipped.
- Handback: handbacks/T-326.md (commit 20f3505; theme.css + design/STYLE.md only; full check green per Coder)

### T-327 Tester: contrast audit and screenshots after T-326
- Role: tester
- Status: cancelled
- Blocked by: T-326
- Done checks served: 13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (use audit). Read CONSTITUTION.md, PLAN.md, design/STYLE.md. Test the commit of T-326 on the fake church through the real screen: every page (Tài liệu cards and table, Biên bản, Quyết định lớn, the delete dialog, and the older pages in the left bar) at 1280 and 1920 wide. Prove with numbers that every text of 13 px or smaller reaches at least 4.5:1 contrast (list each pair), that nothing else moved (no overflow, no wrapping change), and take screenshots in evidence/T-327/ for Dan. Re-run Done check 13 (fullscreen.spec.ts). Never edit code. Handback handbacks/T-327.md written early.
- Handback: -

### T-328 Mở buttons use the theme accent (Tài liệu cards and table)
- Role: coder
- Status: done
- Blocked by: T-326
- Done checks served: 1,2,13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first, design/STYLE.md, and handbacks/T-326.md (the grey text change just before this one). Dan decided on 2026-12-12: the Mở buttons on the Tài liệu page (src/renderer/pages/DocumentsPage.svelte, the card at about line 174 and the table row at about line 197) use the theme's main accent: solid --accent background with --on-accent text, same pill shape as the other primary buttons of the app (reuse the existing primary button style, do not invent a new one), hover --accent-deep, visible focus ring, text at least 4.5:1. The Xoá buttons keep their present light style so Mở reads as the main action. Do not touch the Mở button on the Tài chính page. No layout or wording change; the cards and rows must not get wider or taller than needed (check 1280 and 1920 wide, no overflow). Keep existing tests passing and update a test only if it depends on the old look. Run the full check one part at a time (mem.py first), one local commit with T-328 in the message, never push. About 80 turns; write handbacks/T-328.md early with every field filled and Not checked or skipped.
- Handback: handbacks/T-328.md (commit b007a84; DocumentsPage 2 lines + spec + STYLE + QUICKSTART; full check green per Coder)

### T-329 Tester: contrast and Mở look after T-326 and T-328
- Role: tester
- Status: done
- Blocked by: T-328
- Done checks served: 1,2,13
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first (use audit). Read CONSTITUTION.md, PLAN.md, design/STYLE.md, handbacks/T-326.md and T-328.md. Test the commit of T-328 on the fake church through the real screen, every page (Tài liệu cards and table, Biên bản, Quyết định lớn, the delete dialog, and the older pages in the left bar) at 1280 and 1920 wide. Prove with numbers that every text of 13 px or smaller reaches at least 4.5:1 contrast (list each pair), that the two Mở buttons are solid accent with readable text and a visible focus ring, that Xoá still looks secondary, that Mở on Tài chính is unchanged, and that nothing overflowed or moved. Re-run Done checks 1, 2 and 13 (documents.spec.ts, fullscreen.spec.ts). Screenshots in evidence/T-329/ for Dan (cards, table, one Biên bản page, Quyết định lớn). Never edit code. Handback handbacks/T-329.md written early.
- Handback: handbacks/T-329.md (pass; contrast >=4.66:1 everywhere, Mở accent both views; screenshots evidence/T-329/)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- IDs: this Goal's first Tasks were numbered T-272 to T-279, which clashed with handbacks of the closed Goal (T-287 was the last). Renumbered T-272..T-279 to T-288..T-295 here, in the handbacks and in evidence/. Commit messages df6dcf6 (T-272 = now T-288) and 88d8b2d (T-273 = now T-289), and the plan-8 lines in PLAN.md and plan-changes.md still say the old numbers.
- T-295 finding 2 (for the final pass): unpackaged run lets 127.0.0.1/localhost ports through the network cancel (dev reload allowance); page images/frames got 0 hits; a packaged build was not tested. Finding 3: dashboard list 'Thăm tuần này' looks cut by its button, not touched by plan 8, probably by design.
- T-309 minor findings carried to final pass/REPORT: Esc wording on Thêm biên bản form ('chưa bấm Lưu'), 13 Tab stops in PDF viewer, Khác menu no menuitem role, trailing space accepted in confirm, targets under 44px, one unexplained 'Assertion failed' pageerror (likely Chrome PDF viewer). Taste question: should page and dialog grow on 4K? Also T-318 optional 1-3 unfixed.
- T-320 minor findings carried to REPORT: --muted token 4.03:1 contrast at 13px (app-wide, AA 4.5:1); first-of-month label bold by design; Chrome PDF viewer ERR_ABORTED logs when moving fast. Taste question: 4K width of page and dialog.
- Orchestrator miss: risky.py said NOT RISKY for T-319 (928eb97) although it changed shared src/main/vault.ts under a 'fix flaky tests' brief; the final pass found a bug in it (T-321). From now on I read the file list of every Coder commit myself before accepting NOT RISKY.
- Final run (Orchestrator, commit b6316c4): check:part1..part9 all green in order (925 unit tests; end-to-end 29/29/29/29/29/29/28/28); check 14 probe PASS (evidence/final-check/). Part 5 first run was killed by the system for low memory; re-run with Dan's OK passed. T-321 final pass found a letter-case rename bug in vault.ts refresh (fixed T-322); T-323 found a separate old bug, NFC/NFD twin files looping the watcher (fixed T-324); T-325 final pass: pass, converged. Optional, not fixed: T-325 findings 1-3, T-318 optional 1-3, T-309 minor 1-6, T-320 minor 1-3, T-321 optional (pdf.ts hard link vs rename; pickedPhotos set only grows). Unrequested by T-321: year headings and count on Quyet dinh lon.
- Design polish after Dan's answers: T-326 darker small grey (20f3505), T-328 Mở accent (b007a84), T-329 Tester pass (contrast >=4.66:1, no overflow). Orchestrator re-ran full check on b007a84: parts 1-9 green + check 14 PASS (evidence/final-check-2/). Memory pressure killed my runs twice (parts 6 and 5-9); re-run after Dan's OK. T-327 cancelled (merged into T-329).
