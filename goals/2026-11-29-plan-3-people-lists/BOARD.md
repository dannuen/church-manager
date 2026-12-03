# BOARD

Goal: see GOAL.md
Team version: 0.2.0

Counts: Tasks created 42 of cap 60 | fix Tasks 13 | blocked 0 | teammates spawned 26

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the plan 1 Goal (T-01 to T-59, filed in `goals/2026-11-27-plan-1-foundation/`), so handbacks never collide.

## Tasks

### T-60 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md` (and the design doc `docs/specs/2026-11-27-markdown-vault-redesign-design.md` sections 5 and 6.2). Update PLAN.md for this Goal: point it at the new build plan; add the data this plan stores (person keys, the 4 `Danh sách/` list files, Hub private notes `<Hub>/private/<church id>/<rel>`, Hub log); add the new bridge calls and the page router; add a Plan changes line. Check the build plan against the code plan 1 actually built (function names in `src/core`, `src/main`, `src/shared/api.ts`) and write any mismatch into PLAN.md Open questions, or settle it in PLAN.md when it is only naming. Keep QUICKSTART.md current. Write no app code. Finished = PLAN.md agrees with the build plan and the code, Open questions `none` (or a `blocked` Handback).
- Handback: handbacks/T-60.md (commit c695528)
- Skills loaded (reported): ponytail:ponytail

### T-61 Generic note bridge and private notes
- Role: coder
- Status: done
- Blocked by: T-60
- Done checks served: 5, 6, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 1** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-61.md (commit f31e8d6; risky.py: RISKY, writes and deletes in src/main/private.ts)
- Skills loaded (reported): mattpocock-skills:tdd, ponytail:ponytail

### T-62 Page router, rail navigation, note cache
- Role: coder
- Status: done
- Blocked by: T-60, T-61
- Done checks served: 1, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 2** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-62.md (commit 91d7e7e; risky.py: RISKY, only test-fixture writes in tests/e2e/nav.spec.ts)
- Skills loaded (reported): mattpocock-skills:tdd, ponytail:ponytail

### T-63 Person rules (src/core/people.ts, text.ts)
- Role: coder
- Status: done
- Blocked by: T-60, T-61
- Done checks served: 3, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 3** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Task 3 consumes `StatusLists`, `StatusGroup`, `groupOf` and `readStatusLists` from Task 4: write those in `src/core/lists.ts` here first, exactly as Task 4 names them, with their unit tests. Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-63.md (commit 72c19ab; risky.py: NOT RISKY; npm test 186, one flaky T-61 test)
- Skills loaded (reported): mattpocock-skills:tdd, superpowers:verification-before-completion, ponytail:ponytail

### T-64 Lists (Danh sách) and the Lists page
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 4** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). `src/core/lists.ts` types already exist from T-63; build the rest of Task 4. Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan. Plan change allowed in this Task, error table only: `bad_name` now also refuses `< > \" ? *`, tab and control characters (T-73, commit 07c8474); update the `bad_name` sentence in `src/shared/errors.ts` (line 23) and its row in the PLAN.md error table and add one PLAN.md Plan changes line, so a pastor who types `?` is told which characters are not allowed. Nothing else in PLAN.md.
- Handback: handbacks/T-64.md (commit 7106bf6; risky.py: RISKY, bulk file writes; npm test 199, e2e 11)
- Skills loaded (reported): mattpocock-skills:tdd, ponytail:ponytail

### T-65 People page, people tile, week.ts
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 5** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-65.md (commit f2ab399; risky.py: RISKY, fixture writes plus the create-person write; npm test 203, e2e 13)
- Skills loaded (reported): mattpocock-skills:tdd, ponytail:ponytail

### T-66 Person page: timeline, Tin Chúa, private note
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 5, 6, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 6** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan. From the T-71 review: an unknown page shows its id as heading, and `registerPage` cannot set `rail: false` (`src/renderer/modules/registry.ts:24,28`): fix both for the person page. Alt+Left or `Quay lại` drops unsaved typed text without asking (`src/renderer/Frame.svelte:23`): the person page must keep or ask before dropping an unsaved edit. From the T-74 test: `believe` in `src/core/people.ts` has no guard. Add one with tests: on a person who is not a Thân hữu it changes nothing (no demotion of a Tín hữu, no overwrite of an existing người chăm sóc); run twice it adds only one Tin Chúa milestone; a blank date never writes `ngay: ''` (use today's date or refuse). The `Tin Chúa` button shows only for a Thân hữu.
- Handback: handbacks/T-66.md (commit 62606df; risky.py: RISKY; npm test 221, e2e 21)
- Skills loaded (reported): mattpocock-skills:tdd, superpowers:verification-before-completion, ponytail:ponytail

### T-67 Review of T-61 (risky: private notes, file writes)
- Role: reviewer
- Status: done
- Blocked by: T-61
- Done checks served: 5, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit f31e8d6 (T-61) in `F:\Church Manager App`. Check secrets, data loss, path escape (`../x`, `_log/`, `_app/`, non-`.md`), private notes never reaching a church folder or its log, the Hub log line holding no note text, untrusted input, tests, and match to Done checks 5 and 6 and to the "Decisions for plan 3" in PLAN.md. Every finding needs proof (file, line, the input that breaks it). Edit no code.
- Handback: handbacks/T-67.md (changes needed: 1 must-fix, colon in note name; evidence/T-67/probe.test.ts)
- Skills loaded (reported): -

### T-68 Test of T-61 (note bridge and private notes)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. No screen uses the new bridge yet, so test through the real code paths: run `npx vitest run tests/main/bridge.test.ts tests/main/private.test.ts tests/core/records.test.ts` and `npm test`; then try to break it by hand on a fake church in a temp folder outside OneDrive (paths `../x`, absolute paths, `_log/x.md`, `_app/x.md`, `x.txt`, an NFD name, a private note containing text then a search of the whole church folder for that text, the Hub log line). Report what you ran and saw for Done checks 5 and 6 (the bridge parts only). Edit no code.
- Handback: handbacks/T-68.md (pass; bridge parts of checks 5 and 6 at function level; evidence/T-68/)
- Skills loaded (reported): -

### T-69 Fix of T-61: refuse a colon in a note path
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6
- Tags: fix
- Fix of: T-61
- What to do: Read CONSTITUTION.md and PLAN.md first. Fix the must-fix in `handbacks/T-67.md`: `checkNotePath` in `src/main/writer.ts` (about lines 193-197) accepts a colon in a note name, so on Windows a save of `Người/Mai: chị của An.md` fails with a raw error and leaves a stray file. Refuse `:` anywhere in the path (same plain error code as the other bad-path refusals; never raw error text, see PLAN.md error table). Add the colon case to `tests/main/bridge.test.ts` (the probe is `evidence/T-67/probe.test.ts` test P7: it must fail before and pass after). Also add the part-way `saveMany` `note_locked` test (probe P3 in the same file shows it works; copy it into `tests/main/bridge.test.ts`). Change nothing else (the other review items are logged, not fixed). Work in `F:\Church Manager App`, fake data in a temp folder outside OneDrive. Finished = `npm test` passes, one local git commit with T-69 in the message.
- Handback: handbacks/T-69.md (commit 445e6ae; T-67 probe P7 now passes; npm test 173)
- Skills loaded (reported): -

### T-70 Re-review of T-61 after T-69
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Re-check only the T-67 must-fix: the colon refusal from T-69 in `src/main/writer.ts` and its tests. Run `npx vitest run --config evidence/T-67/vitest.config.ts` (P7 must now pass) and `npm test`. Also try other characters Windows refuses in file names (`< > " | ? *`, a trailing space or dot, `CON`, `NUL`) in a note path and report which are refused and which are not, with proof. Edit no code.
- Handback: handbacks/T-70.md (pass; 4 optional; evidence/T-70/)
- Skills loaded (reported): -

### T-71 Review of T-62 (risky flag: test fixtures only)
- Role: reviewer
- Status: done
- Blocked by: T-62
- Done checks served: 1, 8
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit 91d7e7e (T-62: page router, rail buttons, note cache, `PersonName`). `risky.py` flagged only the test fixture writes in `tests/e2e/nav.spec.ts`; check those stay in a temp folder outside OneDrive and never touch real data. Then check the renderer: untrusted note text rendered as text not HTML, no hard-coded colors or fonts (theme.css variables only), the word "Vault" on no screen, Tab and visible focus on every rail button, Alt+Left and "Quay lại" going back, unsaved dashboard layout edits surviving a page visit, and match to Done check 1. Every finding needs proof. Edit no code. Do not review `src/main/writer.ts` (T-69 is changing it).
- Handback: handbacks/T-71.md (pass; 5 optional findings; evidence/T-71/checks.txt)
- Skills loaded (reported): -

### T-72 Test of T-62 (rail navigation)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Use the real app through the real screen on a fake church in a temp folder outside OneDrive: Tab through every rail item and see the focus; click `Người` and see the page title (the People page itself comes in a later Task, so "Chưa có trang này" for pages without one is expected); go back with `Alt+←` and with `Quay lại`; edit the dashboard layout, visit a page, come back, check the edit is kept. Run `npx playwright test tests/e2e/nav.spec.ts` and `npm test`. Take screenshots into `evidence/T-72/`. Then look for errors and anything out of place. Report per Done check 1 what you ran and saw. Edit no code.
- Handback: handbacks/T-72.md (pass; evidence/T-72/; check 1 fully met only after the People page, T-65)
- Skills loaded (reported): -

### T-73 Fix: stable `npm test` and clean refusal of Windows-forbidden characters
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6, 8
- Tags: fix
- Fix of: T-61
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-70.md`. Two fixes. (1) `npm test` is not stable (3 runs gave 3, 2, 1 failures): the "300 files" test in `tests/main/bridge.test.ts` times out at 5000 ms under load. Make it reliable (a larger timeout for that test, or a smaller fixture that still proves the same thing; say which and why); find and fix the other failures in `evidence/T-70/npm-test.txt` too, if they come from the tests and not from code in flux. Run `npm test` 3 times in a row: all must be fully green. (2) In `checkName` (`src/main/writer.ts` about line 100) refuse the characters Windows forbids in a file name (`< > " ? *`, tab, control characters) with the same clean `bad_name` error as `|`, so the screen never shows the "try again" sentence for a refusal that will never work; this also stops an empty folder being left behind. Add test lines for each. Do the same character check in `savePrivate` (`src/main/private.ts`) so private paths refuse what vault paths refuse (`|`, trailing space or dot on a folder). Change nothing else. Finished = `npm test` green 3 times in a row, one local git commit with T-73 in the message.
- Handback: handbacks/T-73.md (commit 07c8474; risky.py: NOT RISKY; npm test 188/188 three runs in a row)
- Skills loaded (reported): -

### T-74 Test of T-63 (person rules)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-63.md`. Test the person rules of commit 72c19ab (`src/core/people.ts`, `text.ts`, `lists.ts`) against Done check 3 and the Goal's edge cases. Run `npx vitest run tests/core/people.test.ts tests/core/text.test.ts tests/core/lists.test.ts` and `npm test`. Then try to break the rules with your own inputs through the real functions (a throwaway test file under `evidence/T-74/`, not in `tests/`): a name in NFD vs composed form, a search without accents (`nguyen van` finds `Nguyễn Văn`), `ngay_sinh: ?` (no age, no grade, no crash), a status change keeps the old status with an end date, the timeline order newest first, `Tin Chúa` on a Thân hữu adds the milestone and sets `Tân tín hữu` with the Người phụ trách as người chăm sóc (and does nothing wrong on a non-Thân hữu), two people with the same name, an unknown field kept in place, a broken-YAML file. Report what you ran and saw per Done check 3 (core parts only; the person screen comes in T-66). Edit no code in `src/` or `tests/`.
- Handback: handbacks/T-74.md (pass, core only; 3 minor in `believe`; evidence/T-74/)
- Skills loaded (reported): -

### T-75 Review of T-64 (risky: bulk rename across person files)
- Role: reviewer
- Status: done
- Blocked by: T-64
- Done checks served: 4, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-64.md`. Review commit 7106bf6 (T-64: `src/core/lists.ts` `renameItem`, list files on disk, `package.ts`, `fake-church.ts`, `errors.ts` `plainManyError`, `src/renderer/data.svelte.ts` save helpers, the Lists page). Check data loss (a rename that rewrites a file it should not, loses a field, or changes bytes of files that do not use the old name), the part-way failure path (list file written last, retry finishes the job), two people or an Obsidian edit racing the rename (`note_changed` refusal), a rename to an empty or taken name, hiding the last visible status of a group, one `_log` line only with no personal text beyond the item name, untrusted text rendered as text, theme.css variables only, no word "Vault" on screen, and match to Done check 4. Every finding needs proof (file, line, input). Edit no code.
- Handback: handbacks/T-75.md (changes needed: 2 must-fix, proof tests in evidence/T-75/)
- Skills loaded (reported): -

### T-76 Test of T-64 (Lists page)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and QUICKSTART.md first, then `handbacks/T-64.md`. Use the real app through the real screen on the 1,000-person fake church (QUICKSTART.md says how to make it; temp folder outside OneDrive, git-init and commit it first so you can diff). Open `Danh sách` from the rail; add, rename, hide and show an item in each of the 4 lists; rename `Tín hữu`: check by hand and with `git status` / `git diff --stat` that exactly the files using it changed, every other file is byte-identical, `_log` gained exactly one line, and the people count is unchanged; try an empty name and a taken name; try to hide the last visible status of a group; move a status up and down inside its group. Run `npx playwright test tests/e2e/lists.spec.ts` and `npx vitest run tests/core/lists.test.ts`. Screenshots into `evidence/T-76/`. Report per Done check 4 what you ran and saw. Edit no code. Do not run the full `npm test` while others may be running tests; if you do, re-run failures alone.
- Handback: handbacks/T-76.md (pass; 751 files changed on rename, 1 log line; 2 minor; evidence/T-76/)
- Skills loaded (reported): -

### T-77 Fix of T-64 (with Plan change): refuse stale writes, keep non-text list items
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 6
- Tags: fix, plan-change
- Fix of: T-64
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-75.md` and its proof tests `evidence/T-75/lists-review.test.ts` (run with `npx vitest run --config evidence/T-75/vitest.config.ts`). Fix, in this order. (1) MUST-FIX 1, a rename or a save overwrites an Obsidian edit made while it runs: the screen sends whole files from its cached copy and main only checks them against main's own cache, which the watcher refreshes about 300 ms after an outside edit. Make every write refuse with the existing `note_changed` error when the file changed after the copy the screen holds: send each note's `mtimeMs` (already in `NoteRec`) with `saveNote`, `saveMany` and the private-note save if it has the same gap, and refuse in `checkOne` when `store.get(rel).mtimeMs` differs. Update every caller (`src/renderer/data.svelte.ts` save helpers, `ListsPage.svelte`, and the People page and its create-person path built by T-65) and `src/shared/api.ts`. Plan change allowed in this Task (bridge shape only): update the bridge calls in PLAN.md and add one dated Plan changes line; change nothing else in PLAN.md. Proof: F1a and F1b in the proof tests must pass; also add the tests to `tests/main/bridge.test.ts`. (2) MUST-FIX 2: `texts()` in `src/core/lists.ts` (lines 16-17) drops non-text list items (`- 2020`); turn numbers and booleans into text instead of dropping them, and also keep a group whose value is not a list (`trong: Tín hữu`) from being replaced by defaults (read it as a one-item list). Proof: F4 must pass. (3) Also, small: add the empty-name and taken-name guard to core `renameItem` (proof F5); log the rename line once even when a part-way stop is finished with `Thử lại` (proof F2: expected 1 line, was 2; if you find the PLAN decision 6 contradicts this, keep PLAN as is and say so); give `tests/main/fake-church-lists.test.ts` its own time limit (it makes 1,000 files). Change nothing else. Use fake data in a temp folder outside OneDrive. `npm test` must be green (re-run a failing timing test alone), `npx playwright test` green, tsc clean, one local git commit with T-77 in the message (no cook/ files, never push).
- Handback: handbacks/T-77.md (commit 1434627; T-75 proof tests 6/6; npm test 211; e2e 14)
- Skills loaded (reported): -

### T-78 Re-review of T-64 after T-77
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 4, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-75.md` and `handbacks/T-77.md`. Re-check the two T-75 must-fixes and the bridge change: run `npx vitest run --config evidence/T-75/vitest.config.ts` (all must pass) and re-run the real-watcher race (F1b) several times. Check every caller of `saveNote`, `saveMany` and the private save sends the mtime and handles `note_changed` with a plain sentence (no raw error, no lost typed text), that a normal save right after the app's own write is not refused wrongly (the app's own earlier write must update the copy the screen holds), and that the T-65 People page create path is covered. Every finding needs proof. Also re-check T-82 (a `/` or `\` in a new person's name, 29 February rule) with `evidence/T-80/t80.test.ts` (FINDING 1 and 2 must pass). The T-82 Coder says proof FINDING 1 in `evidence/T-80/t80.test.ts` fails only because its helper copies the tile's old line (`weekDays(...).slice(5)`); they added `evidence/T-82/t80-tile-line.test.ts` with the tile's new line (`birthdayDays` in `src/core/week.ts`): judge whether that challenge is right (is a 29 February birthday shown on 28 February in a year without one, and is it listed once, not twice, in a leap year?). Edit no code.
- Handback: handbacks/T-78.md (pass; T-82 Coder's 29 February challenge upheld; evidence/T-78/)
- Skills loaded (reported): -

### T-80 Review of T-65 (People page, tile, week.ts)
- Role: reviewer
- Status: done
- Blocked by: T-65
- Done checks served: 2, 7
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-65.md`. Review commit f2ab399 (People page, `Thêm người` create path with the same-name rule, people tile, `src/core/week.ts`, the changed e2e helpers `tests/e2e/inside.ts`). Check: search folds accents and NFD and never matches by accident; the five filters mean what GOAL.md says (`Trong` = Inside group by default); `Thêm người` never overwrites an existing file (same name, same name and year, a name with forbidden characters, an empty name, a name that differs only by NFD or case), creates status `Khách`, and the second and third same-name cases follow GOAL.md Done check 2; people with `ngay_sinh: ?` do not crash the table or the tile; week logic Monday to Sunday including a birthday on Sunday, on Monday, 29 February and across a year end; untrusted names rendered as text, no `@html`; theme.css variables only; no "Vault" on any screen (the e2e fixtures may use the disk folder name Vault, screens must not); the 1,000-row table stays fast; match to Done checks 2 and 7. Note: T-77 (a fix to the save calls, mtime check) is being built right now and will touch the create path and `data.svelte.ts`; do not review those save-call details, review the page as committed in f2ab399 via `git show`. Every finding needs proof. Edit no code.
- Handback: handbacks/T-80.md (changes needed: 1 must-fix, `/` in a new person's name; 5 optional; evidence/T-80/)
- Skills loaded (reported): -

### T-81 Test of T-65 (People page and tile)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and QUICKSTART.md first, then `handbacks/T-65.md`, `handbacks/T-80.md`, `handbacks/T-77.md`. Use the real app through the real screen on the 1,000-person fake church (temp folder outside OneDrive). Done check 1: Tab to `Người` in the rail, open it, see the People page, go back with `Alt+←` and `Quay lại`. Done check 2: type `nguyen van` (no accents) and see the table filter; try each filter (`Trong` default, `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`) and time a filter change (must render under 200 ms; report your measurement and how); `Thêm người` with a new name creates `Người/<Họ tên>.md` with status `Khách`; add the same name again (gets ` (YYYY)` or is asked for a short tag) and check by file that nothing was overwritten; a name with a forbidden character or empty name gives a plain sentence. Done check 7: the dashboard people tile shows the Inside count, `Thân hữu: N` and the names of Inside people with a birthday this week (edit one fake person's birthday to today in Obsidian-style from outside the app and see the tile follow). Run `npx playwright test tests/e2e/people.spec.ts tests/e2e/nav.spec.ts` and `npx vitest run tests/core/week.test.ts`. Screenshots (desktop and about 420 px wide) into `evidence/T-81/`. Look for errors and anything out of place. Report per Done check what you ran and saw. Edit no code.
- Handback: handbacks/T-81.md (pass; commit 62606df; filter 27-48 ms with paint; 7 minor; evidence/T-81/)
- Skills loaded (reported): -

### T-82 Fix of T-65: path separators in a new person's name, 29 February
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2, 7
- Tags: fix
- Fix of: T-65
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-80.md` and the proof tests `evidence/T-80/t80.test.ts` (run with its own vitest config as the file says). Start from the code as T-77 left it (it edits `add()` in `src/renderer/pages/PeoplePage.svelte` and `src/renderer/data.svelte.ts`; read `handbacks/T-77.md`). (1) MUST-FIX: a name with `/` (or `\`) makes `Thêm người` save outside `Người/` (`../Lê Thị Mai` lands in the church top folder, `../Danh sách/X` in `Danh sách/`). Refuse a name containing `/` or `\` with a plain Vietnamese sentence, in the page and also in core (`personFileName` or the create path) so no caller can build a path from a name; also make main refuse a person create whose path is not directly under `Người/` (in the bridge, with the clean `bad_path` error). Proof: "FINDING 2" must pass; add tests in `tests/`. (2) A person born 29 February: in a year without a 29 February the birthday counts on 28 February (an Orchestrator assumption, recorded in GOAL.md Assumptions); fix `src/core/week.ts` and its tests; proof: "FINDING 1" must pass. (3) From `handbacks/T-77.md`: when an outside edit arrives after part of a batch was already saved, the `note_changed` sentence says nothing changed, which is wrong. Give that case its own plain sentence (some files were saved, which are left; `Thử lại` finishes it) using the part-way wording style of `plainManyError`; Plan change allowed for this one error-table row and one dated Plan changes line, nothing else in PLAN.md. Change nothing else; the other T-80 optional findings stay unfixed. Use fake data in a temp folder outside OneDrive. `npm test` green (re-run a failing plan 1 timing test alone before blaming your change), `npx playwright test` green, tsc clean, scanners pass, one local git commit with T-82 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped". Final message to Orchestrator: outcome, one-line summary, file path.
- Handback: handbacks/T-82.md (commit 0e67038; npm test 218, e2e 15; Coder challenges proof FINDING 1 helper (old tile line); T-78 judges it)
- Skills loaded (reported): -

### T-83 Review of T-66 (person page, private notes, rename with links)
- Role: reviewer
- Status: done
- Blocked by: T-66
- Done checks served: 3, 5, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-66.md`. Review commit 62606df (person page, `PersonForm.svelte`, timeline, `Đổi trạng thái`, `Thêm mốc`, `Tin Chúa`, private note, rename with `[[link]]` updates, leave guard, broken-file warning, `believe` guard, registry changes). `risky.py` flagged the form's edit and delete lines and the page's write helper. Check: every save, rename and private write uses the last-seen mtime or text and handles `note_changed` with a plain sentence and no lost typed text; a rename updates every `[[link]]` (also NFD and alias forms like `[[Tên|nhãn]]`, links inside other people's files and notes, a name that is a prefix of another name) and moves the private note, never overwriting, and a part-way failure leaves a state a retry can finish; the private note text goes only to `<Hub>/private/<church id>/Người/` and never into the church folder, the church log or the Hub log; a path like `../x` is refused; unknown fields keep their place on save; a broken file shows "Ghi chú này có lỗi, hãy sửa trong Obsidian" with no `Lưu` anywhere reachable (also via keyboard); the form's free-text parsing (line 59 regex) cannot corrupt or inject fields; the Tin Chúa guard and dates; untrusted text rendered as text, no `@html`; theme.css variables only; no "Vault" on any screen; match to Done checks 3, 5 and 6. Every finding needs proof (file, line, input). Another agent (a Tester) may run the app at the same time. Edit no code.
- Handback: handbacks/T-83.md (changes needed: 4 must-fix, 8 optional; proofs in evidence/T-83/)
- Skills loaded (reported): -

### T-84 Test of T-66 (person page)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and QUICKSTART.md first, then `handbacks/T-66.md` and `handbacks/T-83.md`. Use the real app through the real screen on the 1,000-person fake church (temp folder outside OneDrive, git-init and commit it first). Done check 3: open a person from the People page; edit each spec 6.2 field and save (check the file on disk: the field changed, unknown fields kept in place); `Đổi trạng thái` keeps the old status with an end date; the timeline lists statuses and milestones newest first; `Tin Chúa` on a Thân hữu adds the milestone, sets `Tân tín hữu` and makes the Người phụ trách the người chăm sóc, and is absent on someone who is not a Thân hữu; rename a person who is linked from other people's files and notes: every `[[link]]` follows. Done check 5: write a private note, then search the whole church package folder for its text (must find nothing), look at `<Hub>/private/<church id>/Người/` (must hold it) and the Hub log line (no note text); try to make a path like `../x`. Done check 6: add an unknown field outside the app and save in the app; break a person file's YAML and open it (warning, no `Lưu`); edit the file outside while the page is open and save (plain refusal, outside edit kept); press `Quay lại` or `Alt+←` with unsaved typed text (the app must keep the text or ask). Done check 8 git step: commit the fake church, open and close the app, run `git status` (must be clean). Run `npx playwright test tests/e2e/person.spec.ts` and `npx vitest run tests/core/people.test.ts tests/main/private.test.ts tests/main/bridge.test.ts`. Screenshots (desktop and about 420 px wide) into `evidence/T-84/`. Look for errors and anything out of place. Report per Done check what you ran and saw. Edit no code.
- Handback: handbacks/T-84.md (pass at 19b0c35; 7 minor; vitest 44/44, person.spec 8/8; git status clean; evidence/T-84/)
- Skills loaded (reported): -

### T-85 Fix of T-66: stopped rename, lost text, phone and email box
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-83.md` and its proofs in `evidence/T-83/` (`t83.spec.ts` is a Playwright test, `t83.test.ts` a vitest file; run both as `evidence/T-83/e2e-run.txt` shows; write your own output under `evidence/T-85/`, and do not empty `test-results/`). Fix the four must-fix findings: (1) a stopped (part-way) rename cannot be finished: `ho_ten` is saved, the page says "Chưa có gì thay đổi", and a second `Lưu` closes the form without renaming; make the page remember the pending rename, show the part-way sentence with `Thử lại`, and finish the links and the private-note move on retry (`PersonPage.svelte:67`, `:82-95`; test P1). (2) Dead links after a rename show no message and no `Thử lại` because the page remounts and drops the sentence (`PersonPage.svelte:87-92`, `Page.svelte:15`; test P2). (3) Typed, unsaved private text is lost on a rename without a question (same remount; test P6): keep it or ask. (4) Editing the phone, email or custom-date box destroys file data (`PersonForm.svelte:46-66`; tests P3, P4, P9, P10): plain-text phones and emails are deleted, an unquoted phone loses its leading 0, an extra key moves to another phone, a date name with a colon is split wrong; the form must round-trip whatever the file held (unknown shapes stay as they were; show them as text and write back exactly unless the pastor changed that box). Also fix these four optional findings from the same review, each with a test: (5) a person with no status becomes `Khách` on any edit (add the status only for a new person or when the select was changed; P5); (6) an untouched NFD field counts as typed text and is rewritten to NFC when another field is saved (compare cleaned values; P7); (8) `Tin Chúa` does nothing and says nothing when the person already has a Tin Chúa milestone (hide the button then, or say so); (9) dates like `2026-13` or `2026-02-45` are accepted in `Đổi trạng thái` and `Thêm mốc` (refuse with a plain sentence, accept `YYYY`, `YYYY-MM`, `YYYY-MM-DD` that are real dates). Change nothing else; the other findings stay unfixed. Use fake data in a temp folder outside OneDrive. All proof tests must pass; `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change; a Tester is running the app at the same time, build into the usual place but tell me if it clashes), tsc clean, scanners pass, QUICKSTART.md current, one local git commit with T-85 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-85.md (commit ad33400; 12 T-83 probes pass; npm test 226; e2e 23; changed serializeNote and one line in writer.ts)
- Skills loaded (reported): -

### T-86 Re-review of T-66 after T-85
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-83.md` and `handbacks/T-85.md`. Re-run every T-83 proof (`evidence/T-83/`) and the Coder's new tests: all must pass. Re-check the four must-fix findings in the real window, then try harder on the phone, email and custom-date box: values with quotes, colons, leading zeros, multi-line, very long, a value the file holds as a number, an unknown extra key, NFD text; open, change one other field, save: the file's other bytes in that box must be unchanged. Check the pending-rename state across a part-way failure and a retry, and that typed private text is never lost. Every finding needs proof. Also re-check T-87 (name rules and small page fixes from the T-81 test) with its tests. T-85 also changed `serializeNote` (it now edits a changed list in place when at least one old item is kept, for every list the app writes) and one line in `src/main/writer.ts` (`Thử lại` on a note repaired in Obsidian): check both do not break the Lists page, `Trạng thái.md`, the other list files, comments and key order in existing files, and the plan 1 byte-identical tests. Edit no code.
- Handback: handbacks/T-86.md (changes needed: 4 must-fix, 5 optional; T-83 probes 12/12; npm test 230; evidence/T-86/)
- Skills loaded (reported): -

### T-87 Fix of T-65: name rules and small People page fixes
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: fix
- Fix of: T-65
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-81.md` (minor findings) and `handbacks/T-85.md`. Start from the code as T-85 left it. Fix, each with a test: (1) a colon in a person's name gives a sentence that tells the pastor to "choose another folder", which is wrong advice (CONSTITUTION rule 3): the sentence must say which characters a name cannot hold (fix the sentence for the `Thêm người` name only; `bad_name`/`bad_path` rows of the PLAN error table may get one wording change with one dated Plan changes line); (2) names `.`, `..`, `CON`-style reserved names, and a name ending in a dot or space are accepted and make odd files such as `...md` or `CON.md`: refuse them with the same plain sentence, in core and in the bridge create; (3) a name of 430 characters gives a generic error: refuse a name longer than 120 characters with a sentence that says it is too long; (4) an empty search shows `0 người` with no sentence: show a short plain sentence when the search or filter matches nobody; (5) opening `Thêm người` by keyboard leaves focus on the page body and Escape does not close the form: focus the name box on open and close on Escape. (6) From `handbacks/T-85.md`: the new part-way rename sentences on the person page have no row in the PLAN error table: add them (Plan change allowed for error-table rows and one dated Plan changes line, nothing else in PLAN.md). Change nothing else (the cramped birthday list on the tile and the 407 px sideways scroll are plan 2's job). Use fake data in a temp folder outside OneDrive. `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md current, one local git commit with T-87 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-87.md (commit 395a4de; npm test 230; e2e 25)
- Skills loaded (reported): -

### T-88 Fix of T-66 (second round): phone round-trip, retry after refusal
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-86.md`, `handbacks/T-85.md`, and the proofs in `evidence/T-86/` (`t86.spec.ts` Playwright, `t86.test.ts` vitest; run as `evidence/T-86/t86-e2e.txt` and `t86-vitest.txt` show; write your own output under `evidence/T-88/`; do not empty `test-results/`). Start from HEAD 395a4de. Fix three must-fix findings: (1) changing only a phone's label drops a number phone's leading 0 and its extra key (test B3; `PersonForm.svelte:42-43, 74-85`); (2) `dien_thoai: 0901234567` (one number, not a list) loses its leading 0 when a line is added, under a sentence saying it is kept as in the file (test B4; `PersonForm.svelte:60, 86`, `note.ts:72-76`); (3) `Thử lại` after "links not fixed", when the retry itself is refused (`note_locked` or `note_changed`), removes the sentence and the button while the link is still dead (tests R3, R5; `PersonPage.svelte:112-114`): keep the sentence and the button until the links are really fixed. The root cause of (1) and (2) is the same: the form rebuilds every contact item from its own text boxes. Make the form diff per item instead: an item the pastor did not touch is written back exactly as the file held it (type, quotes, leading zero, extra keys), and an item whose label alone changed keeps its number value and extra keys exactly; only the fields the pastor typed in change. One scalar value in a key that is normally a list must stay a scalar unless the pastor adds a line. Do the same check for the email and custom-date boxes, with tests for each. Also fix one small optional finding: (N4) Escape on `Thêm người` drops typed text without asking: ask first, as `Quay lại` does. Known limit, do NOT fix, say so in your Handback: after a part-way rename and an app restart nothing on the page can finish the rename (test R2; disclosed in T-85); the Orchestrator will decide. Change nothing else. Use fake data in a temp folder outside OneDrive. All proof tests pass except T-86 R2 and T-83 R2; `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md current, one local git commit with T-88 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-88.md (commit 0eaf339; npm test 243; e2e 25; only the known-limit probes R2 fail)
- Skills loaded (reported): -

### T-89 Re-review of person page after T-88
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-86.md` and `handbacks/T-88.md`. Re-run the T-86 proofs (`evidence/T-86/`) and the T-83 proofs: all must pass except the two deliberately unfixed ones (T-83 R2 link in another letter case; T-86 R2 finish a rename after restart). Then try the phone, email and custom-date boxes harder for item-level round-trip loss: scalar vs list, label-only change, number vs quoted number, `+84`, leading zeros, extra keys on every item, items reordered by the file, duplicate items, comments inside the list, CRLF files; open, change one thing, save: every untouched byte of the contact keys must be unchanged. Check `Thử lại` stays until the links are really fixed, in each refusal case (`note_locked`, `note_changed`, not found). Check Escape on `Thêm người` asks before dropping typed text. Every finding needs proof. Run `npm test` once (re-run a failing plan 1 timing test alone). T-88 also changed `serializeNote` again: it edits changed items in place, and if that would not read back as the saved data (a YAML anchor `&x` used by another key) it prints the frontmatter afresh, which drops comments in that note: check that fallback runs only when truly needed, never on an ordinary file with comments, and that it loses nothing else (key order, other values). Also check that `Huỷ` on `Thêm người` dropping typed text without asking is minor. Edit no code.
- Handback: handbacks/T-89.md (changes needed: 2 must-fix, 5 optional, all with failing tests; evidence/T-89/)
- Skills loaded (reported): -

### T-90 Fix of T-66 (third round): serializeNote safety net, unlabelled contact items
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-89.md`, `handbacks/T-88.md`, and the proofs in `evidence/T-89/` (`t89.test.ts` vitest, `t89.spec.ts` Playwright; run as `t89-vitest.txt` and `t89-e2e.txt` show; write your own output under `evidence/T-90/`; do not empty `test-results/`). Start from HEAD 0eaf339. This is the third fix round on the person page, so keep each change narrow and correct at the root. Fix two must-fix findings: (1) `src/core/note.ts:74-75` (compare at `:35-41`): the read-back compare in `serializeNote` treats `.inf` and `.nan` as unequal (NaN never equals NaN), so every save of a file holding such a value falls into the "print the frontmatter afresh" net, which turns `dien_thoai: 0901234567` into `901234567`, `ma: 007` into `7`, drops comments and moves `2020:` to the top as `"2020":`. Fix the compare so equal values (including `.inf`, `-.inf`, `.nan`) read as equal; and make the net itself lossless where possible: when it must run (an anchor `&x` used by another key), it must still keep quoting and leading zeros of untouched values (print from the parsed YAML document or keep original scalar text, not from JS values), and say plainly in a code comment what it still cannot keep. Proof: core F5, F6, F3, F4; main M1; window W1. (2) `src/core/people.ts:181-204`: changing only the number of a phone with no label drops its other key (`ghi`); changing only the date of a custom date with no name saves it as `ten` and drops `ngay` and the other key; a label containing a colon is cut wrong. Items like these are written by hand in Obsidian, which this pastor uses: an item the pastor did not change stays byte-exact, and a change to one field keeps every other key. Proof: core P11, P12, D4; window W2, W3. Do not fix the optional findings 3 to 7 (say so in the Handback). Known limits, not to fix: T-86 R2 and T-83 R2. Use fake data in a temp folder outside OneDrive. All proof tests pass except those two; `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md current, one local git commit with T-90 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-90.md (commit 19b0c35; npm test 251; e2e 25; only optional and known-limit probes fail)
- Skills loaded (reported): -

### T-91 Re-review of person page after T-90
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-89.md` and `handbacks/T-90.md`. Re-run the T-89, T-86 and T-83 proofs (`evidence/T-89/`, `evidence/T-86/`, `evidence/T-83/`; write your own output under `evidence/T-91/`; do not empty `test-results/`): all must pass except the two known limits (T-83 R2, T-86 R2). Then hunt for byte loss on files Obsidian users write by hand: front matter with `.inf`/`.nan`, anchors and aliases, comments everywhere, quoted and unquoted numbers, leading zeros, flow lists and block lists, CRLF, Vietnamese NFD, unlabelled phone items with extra keys, nameless dates, labels with colons: open in the app, change one field, save: every other byte must be unchanged (diff the file before and after) and the "print afresh" net must run only when truly needed and lose nothing it can avoid. Also run the Lists page and `Trạng thái.md` saves again, and the plan 1 byte-identical tests. Every finding needs proof. Run `npm test` once (re-run a failing plan 1 timing test alone). T-90 changed the safety net into three steps (edit in place; if that does not read back, edit a copy where each `*x` alias is replaced by a copy of its target; if that still fails, refuse with `note_has_error`): check each step, that refusing never loses the pastor's typed text, and the Coder's gaps: same-place pairing runs only when the line count is unchanged (add a line and change an unlabelled phone's number at once: that phone loses its other key), a `%YAML` line, and merge keys (`<<: *x`). Edit no code. NOTE FOR THE ORCHESTRATOR: this is the third fix round on this area, so the limit for the same problem is reached if you find another must-fix; say so plainly.
- Handback: handbacks/T-91.md (changes needed: 3 must-fix, all hand-written file shapes; 4 optional; evidence/T-91/). FIX LIMIT REACHED (T-85, T-88, T-90): user asked.
- Skills loaded (reported): -

### T-92 Fix of T-66 (fourth round, approved by the user 2026-11-28): the three hand-written shapes and small person-page fixes
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-91.md`, `handbacks/T-90.md`, `handbacks/T-84.md`, and the proofs in `evidence/T-91/` (`t91.test.ts` vitest, `t91.spec.ts` Playwright; run as `t91-vitest.txt` and `t91-e2e.txt` show). Start from HEAD 19b0c35. The user chose "fix all 3 properly" after the fix-loop limit, so fix each at its root, not by refusing. (1) A key YAML reads as a number (`2023: ["[[Lê Thị Mai]]"]`): a rename writes the new value under a second key `"2023":` at the end, the old dead links stay, and the page and log say all links were fixed (`src/core/note.ts:71-72`; proofs W5, M2, S6-S9): keys must be matched by their original text, never by a converted JS value; the rename must change the value in place and the page must never say "fixed" while a link is still dead. (2) A phone reached through an alias (`- *p` or `dien_thoai: *p`) is printed from its value when its label changes, so `0901234567` becomes `901234567` (`note.ts:114-116`; proofs B13, B14). (3) Add or delete a line in the same save as changing an unlabelled phone or a nameless date drops that item's other keys, and the date is saved as a name with `ngay` gone (`src/core/people.ts:206`, `:181-184`; proofs W3, W4, G1, G2): pair old and new lines by the best match (same text, same number, same position as fallback), not only when the line count is unchanged; when one box line cannot be told from a new one, keep the old item's hidden keys (the user's rule: never lose a key silently). Also fix four small findings from `handbacks/T-84.md`, each with a test: (4a) the person header is missing a space: `Tín hữutừ 1996`; (4b) a double click on `Lưu` in `Sửa` writes 2 log lines and once showed a false error: disable `Lưu` while saving; (4c) `Huỷ` and Escape in `Sửa` drop typed text without asking: ask first, as `Quay lại` does (also `Huỷ` on `Thêm người`). Do not fix the other optional findings (say so in the Handback). Known limit, not to fix: T-86 R2 (finish a stopped rename after an app restart) and T-83 R2 (link typed in another letter case). Write your own output under `evidence/T-92/`; do not empty `test-results/`. Use fake data in a temp folder outside OneDrive. All proof tests pass except the known limits and the unfixed optionals (P18, P22, T4); `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md current, one local git commit with T-92 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-92.md (commit 667ceb3; npm test 266; e2e 28; all T-91 must-fix proofs pass)
- Skills loaded (reported): -

### T-93 Re-review of person page after T-92
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-91.md` and `handbacks/T-92.md`. Re-run the T-91, T-89, T-86 and T-83 proofs (`evidence/T-91/`, `T-89/`, `T-86/`, `T-83/`; write your own output under `evidence/T-93/`; do not empty `test-results/`): all must pass except the known limits (T-83 R2, T-86 R2) and the optional findings not fixed (P18, P22, T4). Then hunt again for byte loss and false "fixed" messages on hand-written files: bare-number keys (`2023:`, `0123:`, `1e3:`), keys that look like booleans or null (`yes:`, `null:`), aliases for phones and dates, merge keys, add or delete a line together with a change to an unlabelled phone or nameless date, two identical lines, reordered lines, CRLF, NFD. Every saved file must differ from the original only where the pastor changed it (diff before and after). Check `Lưu` disabled while saving (no double log line), `Huỷ` and Escape ask before dropping typed text, and the header spacing. Judge two Coder decisions from `handbacks/T-92.md`: (a) key matching goes by the key's original text first, and only when no key has that text falls back to the one key whose read value fits (so `True:` is changed in place); the brief said never by a converted value: does the fallback ever pick the wrong key or rewrite two keys (try `yes:` and `true:` together, `1:` and `1.0:`)? (b) when a line is deleted and a new one typed in the same save, they are paired and the old hidden keys are kept: could that carry a wrong item's hidden keys onto a different phone number? Also the Coder emptied the git-ignored root `test-results/` once (harmless, logged). If you find another must-fix in the contact boxes or `serializeNote`, say so plainly: it is the fourth fix round and the Orchestrator must ask the user again. Every finding needs proof. Run `npm test` once (re-run a failing plan 1 timing test alone). Edit no code.
- Handback: handbacks/T-93.md (changes needed: 2 must-fix in serializeNote, 5 optional; evidence/T-93/). User asked again.
- Skills loaded (reported): -

### T-94 Fix of T-66 (fifth round, the general safety check chosen by the user 2026-11-29)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-93.md`, `handbacks/T-92.md` and the proofs in `evidence/T-93/` (`t93.test.ts` vitest, `t93.spec.ts` Playwright; run as `t93-vitest.txt` and `t93-e2e.txt` show; run Playwright with `--output evidence/T-94/test-results` so the root `test-results/` is not emptied). Start from HEAD 667ceb3. The user chose ONE GENERAL SAFETY CHECK instead of more shape-by-shape fixes. Build a write guard in the one place every person and list save goes through (`serializeNote` in `src/core/note.ts` and its callers in `src/main/writer.ts`; core stays pure): after the new file text is built and before anything is written, parse the original and the new text and check, key by key and in the file's own text: (a) every key whose intended value equals its old value is still byte-identical in the new text (its raw source lines, including quotes, leading zeros, comments, anchors and aliases), (b) the keys present and their order are exactly the intended ones (no stray key such as `"":` or `"2023":` added, none dropped, none duplicated), (c) every changed key reads back to exactly the intended value, (d) the body and the line endings (LF or CRLF) are unchanged unless the pastor changed the body. If any check fails the save is refused with the existing `note_has_error`-style plain sentence ("Ghi chú này có lỗi, hãy sửa trong Obsidian" or a close, plain one), nothing is written, and the screen keeps the typed text. Same for a batch (`saveMany`): check every file before writing the first one. Also never let the page or log say "all links were fixed" unless a re-read of the notes shows no link still pointing to the old name: otherwise show the part-way sentence. Fix the two simple cases where cheap: (1) a link under a key written `~:` or `null:` (`note.ts:102-104`): match keys by their original text (proofs W1, N1-N5); (2) delete one phone line and change the label of a later line in the same save (`note.ts:142-149`; proofs W2, Q1-Q5): pair lines by text first; if the guard still catches a case, refusing is correct. Hidden keys: when a deleted line and a typed line are paired only by position (no matching text, number or date), the new line gets NO hidden keys (the user's rule: never carry hidden keys to a different number; test C1 from T-93 must now expect that). Add tests for the guard itself: a deliberately broken serializer result for each of (a) to (d) must be refused, and a normal save of an ordinary file must pass untouched; add one test that runs the guard over every file the fake church makes (1,000 people) and over the T-83, T-89, T-91 and T-93 proof files, with no false refusal. Do not fix the other optional findings. Known limits, not to fix: T-86 R2 and T-83 R2. Write your own output under `evidence/T-94/`. Use fake data in a temp folder outside OneDrive. All proof tests pass except the known limits and the unfixed optionals, and a proof that now ends in a clean refusal instead of a fix is fine if you say which and why; `npm test` and `npx playwright test` green (re-run a failing plan 1 timing test alone before blaming your change; check the guard keeps the 1,000-person rename fast), tsc clean, scanners pass, QUICKSTART.md and PLAN.md decision list current (one dated Plan changes line for the guard and its sentence, error-table row if you add a code), one local git commit with T-94 in the message (no cook/ files, never push). Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-94.md (commit 82da517; npm test 279; e2e 29; no false refusal on 1,004 fake files / 4,016 edits)
- Skills loaded (reported): -

### T-95 Attack the safety check of T-94
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-93.md` and `handbacks/T-94.md`. The user chose a general safety check (the guard) as the fifth fix round, so judge the guard itself, not shape by shape: try to make a person or list save that damages an untouched byte, adds, drops or reorders a key, changes line endings, or wrongly says "all links fixed", yet passes the guard; and try to make the guard refuse a perfectly ordinary save (false refusal) on ordinary files (the 1,000-person fake church, files written by the app, files with Obsidian comments, CRLF, NFD, quoted and unquoted numbers). Re-run the T-93, T-91, T-89, T-86 and T-83 proofs (write your output under `evidence/T-95/`; pass Playwright `--output evidence/T-95/test-results`): all must pass except the known limits (T-83 R2, T-86 R2) and the optional findings not fixed, and a proof now ending in a clean refusal is fine if it is plain and loses no typed text. Check the refusal sentence is plain Vietnamese with correct advice, the typed text is kept, a batch checks every file before writing the first, the 1,000-person rename stays fast, and the pairing rule (a deleted line and a typed line paired only by position carry no hidden keys). Judge the Coder's open decision from `handbacks/T-94.md`: the check is strict, so a hand-written file whose untouched lines the YAML library would lay out again (an unindented list under a key, `? key`, folded long lines, `key:   value` with extra spaces, tab or quote style changes) or one that shares a value between keys with `&x`/`*x` can no longer be saved from the app, and the refusal sentence does not say what to fix. Test with REALISTIC files an Obsidian user has: front matter as Obsidian's own Properties panel writes it, as Dataview, Templater, Pandoc, git merges or other editors write it, with unindented and indented lists, long wrapped values, tags, aliases, multi-line strings: how many are falsely refused when the pastor only changes one field? Report the refusal rate per file style, so the Orchestrator can tell the user. Also the Coder says the check compares only top-level keys (inside a changed list the other items rely on the pairing code) and ignores blank-line changes: try to exploit both. Every finding needs proof. Say plainly if you find a must-fix in the guard. Run `npm test` once (re-run a failing plan 1 timing test alone). Edit no code.
- Handback: handbacks/T-95.md (changes needed: 2 must-fix, 6 optional; evidence/T-95/). (2026-11-29: first reviewer lost with the session, no Handback; restarted, partial files in evidence/T-95/ may be reused)
- Skills loaded (reported): -

### T-96 Fix of T-66 (sixth round, approved by the user 2026-11-29): guard must not refuse good hand-written files
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-95.md`, `handbacks/T-94.md` and the proofs in `evidence/T-95/` (`attack-vitest.txt`, `t95-e2e.txt`, `realistic-out.txt` and their test files). Start from HEAD 82da517. The user chose "fix it properly". (1) MUST-FIX 1: `serializeNote` (`src/core/note.ts:63-73`, `:198`) must keep the original text lines of every untouched top-level key byte-for-byte (comments, quotes, extra spaces, trailing spaces, unindented lists, wrapped or folded long text, empty slots such as `ngay_sinh: `, mixed line endings) and print only changed and new keys, so a good hand-written file is never refused just because the YAML library would lay it out differently. Keep the guard (checks a to d from T-94) as the last line of defence; it must still refuse a deliberately broken result. A changed key whose value is a list: edit only the changed items, leave the other items' lines as they were. (2) MUST-FIX 2: the refusal sentence (`src/shared/errors.ts:16`, `src/main/writer.ts:253`) must be true and give advice that can be followed: say the app could not save this note safely without changing parts you did not touch, nothing was saved, your typed text is kept, and name the file (for a batch such as a list rename, name the first file refused and how many). Update the PLAN.md error table with one dated Plan changes line. (3) Optional findings: fix the mixed-line-ending one only if it falls out of (1); leave the others and say so in the Handback. Tests: every proof in `evidence/T-95/` (attack F1-F7, window W1, W2, W2b, W3) must pass; the realistic-file sweep must now refuse 0 of the good styles (keep the refusal only for truly broken files); the 1,000-person fake church sweep still 0 refusals and 0 wrong bytes; the 1,000-person rename must stay fast (give the number; T-95 saw the e2e wait margin thin, widen that test's own wait if needed and say so). All earlier proofs (T-83, T-86, T-89, T-91, T-93) still pass except the known limits T-83 R2 and T-86 R2. `npm test` and `npx playwright test --output evidence/T-96/test-results` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md and PLAN.md current, one local git commit with T-96 in the message (no cook/ files, never push). Write your own output under `evidence/T-96/`; do not empty `test-results/`. Use fake data in a temp folder outside OneDrive. Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-96.md (commit bfed50a; npm test 333; e2e 29; realistic sweep 0 of 528 refused; optionals 4,5,7 unfixed)
- Skills loaded (reported): -

### T-97 Attack the line-by-line save of T-96
- Role: reviewer
- Status: done
- Blocked by: T-96
- Done checks served: 3, 6
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-95.md` and `handbacks/T-96.md`. Review commit bfed50a: `serializeNote` now copies the old file's lines for everything untouched and prints only changed and new keys and items; the guard got stricter; new code `note_unsafe`. Try to make a save that damages an untouched byte, adds, drops or reorders a key, changes line endings, loses a comment, or says "all links fixed" wrongly, yet passes the guard. Try to make an ordinary good file be refused. Use the realistic-file styles from `evidence/T-95/` (re-run that sweep: refusals must be 0 for good files; also add new styles: tabs, BOM, `---` with trailing spaces, a `...` end marker, front matter only, no body, empty front matter, keys with quotes and colons, multi-line block scalars `|` and `>`, flow lists `[a, b]`, nested maps, anchors, duplicate keys, very long lines, CRLF and mixed endings, NFD). Check the fall-back path (when the line method cannot read a layout) is never silent damage: it must refuse or be proven safe. Re-run the T-83, T-86, T-89, T-91, T-93, T-95 proofs (output under `evidence/T-97/`; Playwright `--output evidence/T-97/test-results`): only known limits (T-83 R2, T-86 R2), unfixed optionals and clean refusals may fail. Check the refusal sentence is plain and true, typed text kept, a batch checks every file before writing, the 1,000-person rename stays fast (report the number), plan 1 byte-identical tests, and that `note_has_error` is again only for broken notes. Every finding needs proof. This is the sixth fix round on this area: say plainly if you find a must-fix. Run `npm test` once (re-run a failing plan 1 timing test alone). Edit no code.
- Handback: handbacks/T-97.md (changes needed: 1 must-fix, 9 optional; evidence/T-97/)
- Skills loaded (reported): -

### T-98 Fix of T-66 (seventh round, approved by the user 2026-11-29): empty front matter, useless Thử lại
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: fix
- Fix of: T-66
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-97.md`, `handbacks/T-96.md` and the proofs in `evidence/T-97/` (`attack.test.ts`, `attack-t97-vitest.txt`). Start from HEAD bfed50a. Two narrow fixes only. (1) MUST-FIX: a note whose top part has no field (`---` then `---`) is rewritten by the fall-back on a body-only save or a rename (a `{}` line added, `---` spaces and blank lines lost) and the rename says all fixed (`src/core/note.ts:59-82`, `:280`; proofs 1a-1f). Fix: when the data did not change, return the old top part byte for byte plus the new body (this also clears the T-97 optional findings 2 and 3 if it falls out). Check the same for a note with no top part at all, and one with only comments in the top part. (2) T-97 optional 6: after a rename, a note the guard refused (`note_unsafe`) gets the `links_not_fixed` sentence with `Thử lại`, which can never work: show the `note_unsafe` sentence (names the note, says what to do) with no `Thử lại` for that note, and never say "all fixed" while a link is dead. Do NOT fix the other optional findings (say so in the Handback). Known limits, not to fix: T-83 R2, T-86 R2. All T-97 proofs pass except the unfixed optionals; the earlier proofs (T-83, T-86, T-89, T-91, T-93, T-95, T-96) keep their results; realistic sweep still 0 refused; 1,000-person sweep still 0 refused and 0 wrong bytes; `npm test` and `npx playwright test --output evidence/T-98/test-results` green (re-run a failing plan 1 timing test alone before blaming your change), tsc clean, scanners pass, QUICKSTART.md and PLAN.md current (one dated Plan changes line only if an error-table row changes), one local git commit with T-98 in the message (no cook/ files, never push). Write your output under `evidence/T-98/`; do not empty `test-results/` and do not overwrite older evidence. Use fake data in a temp folder outside OneDrive. Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-98.md (commit e89b530; npm test 348; e2e 29; realistic sweep 0 of 528 refused; T-97 must-fix proofs pass)
- Skills loaded (reported): -

### T-99 Test of person page and Lists page after the save guard (T-94 to T-98)
- Role: tester
- Status: done
- Blocked by: T-98
- Done checks served: 3, 4, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and QUICKSTART.md first, then `handbacks/T-84.md`, `handbacks/T-76.md`, `handbacks/T-96.md` and `handbacks/T-98.md`. The save code was rewritten since your last tests (HEAD e89b530: a save now keeps every untouched line byte for byte, and a write guard refuses unsafe saves). Use the real app through the real screen on the 1,000-person fake church (temp folder outside OneDrive, git-init and commit it first; QUICKSTART.md says how). Repeat the T-84 and T-76 walk-throughs: Done check 3 (edit each spec 6.2 field and save, unknown fields kept in place, `Đổi trạng thái`, timeline order, `Tin Chúa`, rename with every `[[link]]` following), Done check 4 (rename `Tín hữu`: only files using it change, exactly one `_log` line, other files byte-identical, people count unchanged; add, hide, move items), Done check 5 (private note only under `<Hub>/private/<church id>/Người/`, search the church folder for its text, Hub log line, `../x` refused), Done check 6 (add an unknown field outside the app and save; broken YAML shows the warning and no `Lưu`; outside edit while open gives a plain refusal; unsaved text kept on `Quay lại`, Escape, `Huỷ`). Use `git diff` after each save: only the field you changed may differ. Then try hand-written files as an Obsidian user writes them: a person file with a list not indented under its key, a trailing space, a comment, an empty `ngay_sinh: `, long wrapped text, CRLF, empty top part (`---` then `---`): open, change one field, save; the save must work and `git diff` must show only your change. Also check that a file the guard refuses shows a plain true sentence naming the note and that your typed text stays. Run `npx playwright test --output evidence/T-99/test-results` and `npx vitest run tests/core tests/main`. Screenshots (desktop and about 420 px wide) into `evidence/T-99/`. Look for errors and anything out of place. Report per Done check what you ran and saw. Edit no code. Do not empty the root `test-results/`.
- Handback: handbacks/T-99.md (FAIL: 1 major, 5 minor; checks 3,4,5,6 behave right on 1,000 people; evidence/T-99/)
- Skills loaded (reported): -

### T-100 Fix of T-64/T-96: Lists rename speed, CRLF body, small person-page fixes
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 6
- Tags: fix
- Fix of: T-64
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-99.md`, `handbacks/T-98.md`, `handbacks/T-76.md` and `evidence/T-99/`. Start from HEAD e89b530. (1) MAJOR: renaming `Tín hữu` on the 1,000-person fake church through the Lists page takes 19 to 24 s in the Tester's real window (T-76 measured 4.2 s before the guard and line-by-line save; your own e2e saw about 15 s). Find where the time goes (profile main: the guard, the line-by-line copy, YAML parsing twice per file, file writes, the watcher reload, the screen reload) and bring the rename of 751 files back to a few seconds (target under 6 s in the real window, give your numbers before and after; do not weaken any guard check; faster means doing the same checks once, not skipping them; a fast path for a file the app wrote itself is allowed only if the guard still runs on the result). QUICKSTART.md must state the true time. (2) Body typed into a CRLF note is saved with LF (CONSTITUTION rule 12): write the new body with the file's own line ending. Test with CRLF and with mixed endings. (3) Small, each with a test: in `Sửa` focus the first field on open so Escape works; a note with an empty top part must not get a status `Khách` the pastor did not pick just because it is edited (only add the status for a new person, as T-85 did for a note with no status; check that the empty-top case takes the same path). Do NOT fix the 406 px overflow (plan 2), the case-variant rename, or the missing end newline (say so in the Handback). Known limits not to fix: T-83 R2, T-86 R2. All earlier proofs keep their results (T-83, T-86, T-89, T-91, T-93, T-95, T-96, T-97, T-98); realistic sweep still 0 refused; 1,000-person sweep still 0 refused and 0 wrong bytes; `npm test` and `npx playwright test --output evidence/T-100/test-results` green (re-run a failing plan 1 timing test alone before blaming your change; no other agent is running now, so measure on a quiet machine), tsc clean, scanners pass, QUICKSTART.md and PLAN.md current, one local git commit with T-100 in the message (no cook/ files, never push). Write your output under `evidence/T-100/`; do not empty `test-results/`; do not overwrite older evidence. Use fake data in a temp folder outside OneDrive. Handback: skills loaded on the first line, evidence, "Done checks touched", "Not checked or skipped".
- Handback: handbacks/T-100.md (commit c2c39a0; rename 751 files 2.3-3.0 s in the real window, was 11.8-20.6 s; npm test 355; e2e 32; last full proof run stopped by low memory, not rerun)
- Skills loaded (reported): -

### T-101 Final pass: review of the whole Goal and the save path after T-100
- Role: reviewer
- Status: done
- Blocked by: T-100
- Done checks served: 1, 2, 3, 4, 5, 6, 7, 8
- Tags: risky, final-pass
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first, then `handbacks/T-99.md`, `handbacks/T-100.md` and `handbacks/T-98.md`. FINAL PASS for this Goal at HEAD c2c39a0. (A) Converge check: read GOAL.md (stories, Done checks, edge cases, out of scope) against the code and the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`: for every Done check say whether the code does it (`covered`), `missing`, `partial`, or `contradicts` the Goal, and list anything built that the Goal did not ask for (`unrequested`). (B) T-100 changed the save path (file calls on the save path are now sync; `writeMany` yields every 25 notes and reuses its first pass's guard-checked text and parse only while the file is still that exact text): attack it. Can a file changed between the first pass and the write (an Obsidian edit, a watcher refresh, another save) be overwritten or written from stale text? Does the guard still run on the exact bytes written? Is `note_changed` / `note_locked` still refused as before? Does yielding every 25 notes let a second save or a screen reload interleave and corrupt a batch? Does a part-way stop still leave a state `Thử lại` can finish? Does the CRLF body fix keep every other byte? Prove with tests where possible. (C) Re-run the guard proofs once: T-83, T-86, T-89, T-91, T-93, T-95, T-97 under `evidence/T-101/` (Playwright `--output evidence/T-101/test-results`); only known limits (T-83 R2, T-86 R2), unfixed optionals and clean refusals may fail; compare with `handbacks/T-98.md` and `handbacks/T-100.md` and report any difference. (D) Standing rules: secrets, private notes never in a church folder or log, untrusted text rendered as text (no `@html`), theme.css variables only, the word "Vault" on no screen, no new package (`package.json` diff since the plan 1 Goal), core purity test. (E) Run `npm test` once and `npm run e2e` once with nothing else running (re-run a failing plan 1 timing test alone); report the numbers. Every finding needs proof. State plainly `pass` or `changes needed`, and whether Done checks 1 to 8 can be marked pass from the code side. Edit no code. Do not empty the root `test-results/`.
- Handback: handbacks/T-101.md (pass; converged, 8 of 8 covered; npm test 355, e2e 32; 8 new race tests pass; rename 1,962 ms; evidence/T-101/)
- Skills loaded (reported): -

### T-102 Final test at HEAD: checks 1, 2, 7 and the git step of check 8
- Role: tester
- Status: done
- Blocked by: T-101
- Done checks served: 1, 2, 7, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and QUICKSTART.md first, then `handbacks/T-81.md`, `handbacks/T-72.md`, `handbacks/T-99.md` and `handbacks/T-101.md`. The code changed (HEAD c2c39a0) since checks 1, 2, 7 were last tried by hand (at 62606df). Nothing else may be running; do not run other test suites at the same time. Use the real app through the real screen on the 1,000-person fake church (temp folder outside OneDrive; git-init and commit it first). Done check 1: Tab through every rail item with visible focus, open `Người`, go back with `Alt+←` and `Quay lại`. Done check 2: type `nguyen van` (no accents) and see the table filter; try the five filters (`Trong` default, `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`) and time a filter change with paint (must be under 200 ms; say how you measured); `Thêm người` with a new name creates `Người/<Họ tên>.md` with status `Khách`; the same name again gets ` (YYYY)` or is asked for a short tag and nothing is overwritten. Done check 7: the dashboard people tile shows the Inside count, `Thân hữu: N`, and the names of Inside people with a birthday this week (Monday to Sunday; change one fake person's birthday to today from outside the app and see the tile follow). Done check 8, git step: with the fake church committed, open the app, click through `Người`, `Danh sách` and one person without saving, close the app, run `git status`: it must be clean. Then open a person and save with no change: `git status` must still show no changed file (or say exactly what changed). Run `npx playwright test tests/e2e/people.spec.ts tests/e2e/nav.spec.ts --output evidence/T-102/test-results` and `npx vitest run tests/core/week.test.ts`. Screenshots (desktop and about 420 px wide) into `evidence/T-102/`. Look for errors and anything out of place. Report per Done check what you ran and saw. Edit no code. Do not empty the root `test-results/`.
- Handback: handbacks/T-102.md (pass at c2c39a0; checks 1, 2, 7 and git step of 8; evidence/T-102/)
- Skills loaded (reported): -

## Problems log

- Do NOT create build Tasks again: T-61 to T-66 cover every Task of the build plan. Tester, Reviewer and fix Tasks are added as usual.
- T-67 optional findings, not fixed this Goal unless a Tester proves they bite: `saveNote` accepts a list as `data`; `note_locked` wording cannot tell part-way from nothing written; a failed private-note move on rename is silent; no guard against a Hub inside a church folder.
- T-71 optional findings carried into the T-66 brief (person page: heading and `rail: false`; unsaved typed text on back). Other T-71 optionals not fixed.
- T-72 minor findings, not fixed (plan 2 styles): church name clipped at 420 px width; `Trang chủ` looked highlighted in one phone screenshot (likely mid-transition, not re-shot). Done check 1 stays `not checked` until the People page exists; the T-65 Tester re-checks `Người` opens it.
- T-70 optional findings: `CON.md`/`NUL.md` names accepted on Windows 11 (no harm seen; older Windows not tested). The rest of T-70's optionals are folded into T-73.
- T-68: timing tests from plan 1 (speed 1,000 people, watch burst, rename R2b) fail only when several agents run tests at the same time; they pass alone. Done check 8 must be judged on a full `npm test` run with nothing else running (final pass). Minor: plain `renameNote` in `src/main/writer.ts` has no path check of its own (the bridge handler checks both paths first, so no screen reaches it); not fixed.
- T-73 got no separate Tester Task: it only widens refusals already tested (new tests failed before, pass after; 3 full green runs); the final pass re-runs everything. The `bad_name` sentence update rides on T-64.
- T-74 minor findings (`believe` guard) carried into the T-66 brief.
- T-75 optional findings 5-7 not fixed (hide-last-status only blocked by disabled button, `Thử lại` enabled while reloading, a broken person file using the old name is skipped silently).
- T-65 Coder also gave `tests/main/fake-church-lists.test.ts` a 30 s limit (T-77 need not repeat it). The tile now counts only Inside people (fixed counts in e2e use the new helper `tests/e2e/inside.ts`). Same-name: second `Lê Thị Mai` born 1990 gets `(1990)`, a third is asked for a short tag (matches GOAL check 2).
- T-80 optional findings not fixed: `Khách` is hard-coded for a new person (stays right unless the status is renamed); the 200 ms e2e stops the clock before paint (the Tester measures with paint); one NFD plus letter-case create passes the bridge when the screen list is stale (no overwrite; T-77 area); `Lưu` has no busy lock.
- T-77 leftover, not fixed: list items that are mappings or dates are still dropped on save (rare; Obsidian-typed `- key: value` in a list). Part-way `note_changed` sentence is handled in T-82. The T-77 e2e would also have passed under the old check; the mtime check itself is proven by unit and proof tests; T-78 re-runs the race.
- T-66 not done by the Coder (logged, not blocking): `lop` is not in the person form; the small `Đổi trạng thái`, `Thêm mốc` and `Tin Chúa` forms are not guarded against leaving with unsaved text; the Done check 8 git-status step was not run (T-84 does it).
- T-76 minor findings, not fixed: a rename differing only by case or spaces from an existing item (` thân hữu ` next to Thân hữu) is accepted; at 390 px width the Lists page scrolls sideways and `Thêm` is cut off (plan 2 styles). A number item `- 2020` survives a rename but is written back as quoted text.
- T-83 optional findings not fixed: link typed in another letter case does not follow a rename (plan 1 code, `src/core/links.ts:26`); a private note that cannot move is left behind silently (PLAN decision 7); the small forms do not ask before leaving (known); T-83 emptied the git-ignored `test-results/` once (harmless).
- T-81 minor findings not fixed (plan 2 or later): cramped 2-line scroll box for birthdays under `Xem tất cả`; sideways scroll at about 407 px width (PC-only app per CONSTITUTION 10); accessibility review (contrast, screen-reader names) not done yet.
- T-86 known limit, not fixed (Orchestrator decision 2026-11-28, goes in REPORT.md as an option for the user): after a part-way person rename and an app restart, nothing on the person page can finish the rename (T-86 test R2; disclosed in T-85). Rare: it needs a refused save and a restart. Workaround: rename the person back to the old name, then rename again. T-86 optionals not fixed: two-line phone split and plain items reordered (B2); bridge gives `bad_path` for colon/slash in a person name where the PLAN row says otherwise (N2); number phones show without `0`/`+` (T-83 finding 12, handled by T-88 if it falls under the same fix); stale pending entry (code read only).
- T-89 optional findings not fixed: a comment on the changed line is dropped (P26); `dien_thoai: ""` becomes a `- ""` item (P18); unshowable items shift place after a delete above them (P22); a second different rename while "links not fixed" shows removes the sentence (T4); in the "not found" case `Thử lại` stays but can never succeed (T3). Fix-loop note: the person-page contact box and `serializeNote` area has had fix Tasks T-85, T-88, T-90; if T-91 finds another must-fix there, stop and ask the user (limit 3).
- 2026-11-28 FIX-LOOP LIMIT: three fix Tasks (T-85, T-88, T-90) on the person-page contact boxes and `serializeNote`; T-91 found 3 more must-fix, all needing a hand-written Obsidian shape the app never writes: (1) a number-like key (`2023: ["[[Lê Thị Mai]]"]`): a rename writes a second key `"2023":` and the page says all links were fixed (`src/core/note.ts:71-72`); (2) a phone reached through an alias (`*p`) loses its leading 0 when the label changes (`note.ts:114-116`); (3) add or delete a line in the same save as changing an unlabelled phone or nameless date drops that item's other keys (`people.ts:206`, `:181-184`). No fix Task until the user answers. T-84 (tester) runs meanwhile on the normal paths.
- 2026-11-28 USER DECISION on the fix limit: "Fix all 3 properly" (asked with options refuse-unsafe / fix-all / leave). T-92 is a fourth fix round by the user's choice. T-84 minor findings not fixed: empty sections show only a heading; no newline at end of file when a body is added to a file that had none; phone width cramped (PC-only app).
- T-92 left alone (logged): `Huỷ` in `Đổi trạng thái`, `Thêm mốc` and `Tin Chúa` still closes without asking; the committed `handbacks/T-92.md` says `COMMIT_ID` (the real commit is 667ceb3); root `test-results/` emptied again by the Coder (git-ignored output, harmless).
- 2026-11-29 FOURTH ROUND: T-93 found 2 more must-fix, both on hand-written file shapes: (1) a link under a key written `~:` or `null:` is not fixed by a rename, a stray `"":` key is added and the page says fixed (`note.ts:102-104`); (2) delete one phone line and change the label of a later line in one save: the kept phone is written into the deleted phone's text, `0281234567` becomes `281234567` and the comments swap (`note.ts:142-149`, older than T-92). Coder decision (a) key by text then by value: judged sound. Decision (b) pairing a deleted line with a typed line can carry the wrong item's hidden keys (test C1): a user choice. Optional: `1e3:` then `"1000":` is not refused. No fix Task until the user answers.
- 2026-11-29 USER DECISION on the fourth round: "One general safety check" (options: general check / fix the 2 again / stop). T-94 builds a write guard: refuse a save with a plain "sửa trong Obsidian" sentence when anything the pastor did not change would change; a deleted line paired with a typed line drops hidden keys. T-95 attacks it.
- 2026-11-29 T-95 (attack on the guard): no value, key or order lost, 0 refusals on 17,552 saves of app-made files. 2 must-fix: (1) the guard refuses saves on about half of hand-typed and other-tool files (trailing space, empty `ngay_sinh: `, unindented list, wrapped long text): 14 of 23 hand-typed styles, 5 of 8 long-text, 5 of 10 other tools, 0 of 3 Obsidian Properties styles; (2) the refusal says the note has an error to fix in Obsidian, but it has none, and a batch does not name the file. Proposed fix: keep old lines of untouched keys, print only changed keys. Counts as a 6th round on this area; waiting for the user.
- 2026-11-29 USER DECISION on T-95: "Fix it properly" (options: fix properly / fix only the message / leave). T-96 is the sixth fix round; T-97 will re-attack it.
- 2026-11-29 T-97: guard fix holds (0 of 528 realistic and 0 of 17,552 sweep saves refused, no byte lost). 1 must-fix, small and older than T-96: a note with empty front matter (`---` then `---`) is rewritten by the fall-back on a body-only save or a rename (a `{}` line added, spaces and blank lines lost) and the rename says all fixed (`note.ts:59-82`, `:280`). Suggested fix: when data did not change, return the old top part plus the new body (about one line). Optional 6: a guard-refused note after a rename gets a `Thử lại` that can never work. Seventh round on this area; waiting for the user.
- 2026-11-29 USER DECISION on T-97: "Fix it, then test" (options: fix then test / leave and list). T-98 is the seventh fix round; then Tester, then final pass.
- 2026-11-29 T-98: risky.py says RISKY (tests write fixtures, the save code writes files). The Tester T-99 started first; the small T-98 change is covered by the final Reviewer pass (tag final-pass), not a separate Reviewer Task. T-98 optional findings 2c, 2d, 4a-4d not fixed. Note: risky.py needs PYTHONIOENCODING=utf-8 on this PC.
- 2026-11-29 T-99 tester: FAIL on speed only. Checks 3,4,5,6 work in the real window on 1,000 people (751 files changed on `Tín hữu` rename, 1 log line, people count 751, private note in the Hub, `../x` refused, hand-written shapes save with only the typed change in git diff). Major: rename takes 19-24 s (was 4.2 s). Minor: CRLF body saved as LF; empty-top note gets status `Khách`; Escape after `Sửa` does nothing; 406 px overflow (plan 2); case-variant rename; no end newline. Not checked: accessibility, checks 1, 2, 7 screens (final pass re-checks). T-100 fixes speed, CRLF, Escape focus, `Khách`.
- 2026-11-29 T-101 final pass: PASS, converged (8 of 8 covered, nothing missing or unrequested). Optional, not fixed: `src/main/vault.ts:92-93` can drop a just-created note from main's copy for about 300 ms (worst case one false `note_changed` refusal). T-102 Tester runs checks 1, 2, 7 and the git step of check 8 at HEAD before the Goal is judged.
- 2026-11-29 GOAL REACHED: all 8 Done checks pass; Orchestrator re-ran tsc (exit 0), npm test (355 of 355) and npm run e2e (32 of 32) at c2c39a0. REPORT.md written.
