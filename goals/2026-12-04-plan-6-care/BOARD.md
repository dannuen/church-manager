# BOARD

Goal: see GOAL.md (plan 6 of 11: Care / Thăm viếng)
Team version: 0.2.3

Counts: Tasks created 31 of cap 60 | fix Tasks 7 | blocked 0 | teammates spawned 32

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (last was T-171), so handbacks never collide. Handbacks stay in `handbacks/`, evidence in `evidence/`.

## Tasks

### T-172 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Update PLAN.md and QUICKSTART.md for plan 6 (Care) and the three plan 5 fixes (GOAL.md check 6).
- Handback: handbacks/T-172.md (commit cde6872; Open questions none, Packages none)
- Note: resumed 2026-12-03: the earlier coder left no changes or Handback, so the Task restarts from zero

### T-173 Care rules
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: US1, US2. Read CONSTITUTION.md and PLAN.md first (section 'Decisions for plan 6'), then docs/plans/2026-11-28-vault-app-6-care.md. Where they differ, PLAN.md wins. Do build plan Task 1 with PLAN.md decisions 6.1 and 6.17: src/core/care.ts and tests/core/care.test.ts. Finished: npx vitest run tests/core/care.test.ts, npm test and the type check pass; one commit.
- Handback: handbacks/T-173.md (commit b03f59c; risky.py: NOT RISKY)

### T-174 Visit log, flag, person and family sections
- Role: coder
- Status: done
- Blocked by: T-173
- Done checks served: 3, 4, 7
- Tags: -
- Fix of: -
- What to do: US1. Read CONSTITUTION.md and PLAN.md first (section 'Decisions for plan 6'), then docs/plans/2026-11-28-vault-app-6-care.md. Where they differ, PLAN.md wins. Do build plan Task 3 with PLAN.md decisions 6.2-6.5, 6.7, 6.8, 6.11 (clock.svelte.ts and its test hook, which VisitForm and CarePage use), 6.12-6.15: CarePage, CareFlag, VisitForm, VisitList, person and family sections, fake church 300 visits and 12 flags, tests/e2e/care.spec.ts, add Thăm viếng to tests/e2e/fullscreen.spec.ts, keep QUICKSTART.md current. Finished: care.spec.ts, fullscreen.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-174.md (commit a3de78c; risky.py: RISKY)
- Note: from T-173 (handbacks/T-173.md): lastVisits(visits, people, families, mode, today); pool takes the lastVisits map as optional 4th argument; CareItem.flag may carry from; flagOf is exported; logVisitChanges returns the base rel, the page picks (2), (3). From T-178: also add to the bad-date test in tests/core/care.test.ts a non-zero-padded date visit('2026-1-2', '[[An]]', 'short') with 'short' in the expected list.

### T-175 Per-church settings and Cài đặt page
- Role: coder
- Status: done
- Blocked by: T-174
- Done checks served: 2, 7
- Tags: -
- Fix of: -
- What to do: US2. Read CONSTITUTION.md and PLAN.md first (section 'Decisions for plan 6'), then docs/plans/2026-11-28-vault-app-6-care.md. Where they differ, PLAN.md wins. Do build plan Task 2 with PLAN.md decisions 6.6, 6.14, 6.15: Hub settings file, bridge calls, settings page, tests/main/church-settings.test.ts, tests/e2e/settings.spec.ts, add Cài đặt to tests/e2e/fullscreen.spec.ts, keep QUICKSTART.md current. Finished: settings.spec.ts, fullscreen.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-175.md (commit 21d3dc5; risky.py: RISKY)

### T-176 Thăm tuần này tile
- Role: coder
- Status: done
- Blocked by: T-188
- Done checks served: 2, 5, 7
- Tags: -
- Fix of: -
- What to do: US2. Read CONSTITUTION.md and PLAN.md first (section 'Decisions for plan 6'), then docs/plans/2026-11-28-vault-app-6-care.md. Where they differ, PLAN.md wins. Do build plan Task 4 with PLAN.md decisions 6.9-6.12: CareWeekTile, Module.see field, tests/e2e/care-week.spec.ts, keep QUICKSTART.md current. Finished: care-week.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-176.md (commit 49d82e9; risky.py: NOT RISKY)
- Note: from T-187 (handbacks/T-187.md), also fix with tests: finding 1 (a save that moves a broken settings file aside must still show the notice; do it without changing the bridge types, e.g. settingsStore reads through churchSettings() before saving and keeps movedTo), finding 2 (strip a UTF-8 BOM before JSON.parse in src/main/settings.ts), finding 4 (after a failed read, a save must not replace care keys the page does not show). From T-188 (handbacks/T-188.md), also fix: finding 1 (settings radios stretched to 44px high) and finding 2 (typing 1,5 saves 15; refuse it with PER_WEEK).

### T-177 Three plan 5 fixes
- Role: coder
- Status: done
- Blocked by: T-192
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: US3. Read CONSTITUTION.md and PLAN.md first (section 'Decisions for plan 6'), then docs/plans/2026-11-28-vault-app-6-care.md. Where they differ, PLAN.md wins. Do PLAN.md decision 6.16 a, b, c (tile wording, Quay lại keeps the People filter, stuck rename plus second Sửa ngày) with the tests it names, and update QUICKSTART.md. Finished: npx playwright test tests/e2e/bcs.spec.ts tests/e2e/deacon-mark.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-177.md (commit e803c45; risky.py: RISKY)

### T-178 Test care rules
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: US1, US2. Verify GOAL.md Done check 1 on commit b03f59c: run npx vitest run tests/core/care.test.ts and check the tests really cover every rule in check 1 and PLAN.md decision 6.1.
- Handback: handbacks/T-178.md (pass)

### T-179 Review visit log and flag
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- What to do: US1. Review commit a3de78c (T-174): writes to person and family notes and new visit files. Look at data loss, untrusted input, tests, and match to GOAL.md checks 3 and 4.
- Handback: handbacks/T-179.md (changes needed: 3 must-fix)

### T-180 Test visit log and flag
- Role: tester
- Status: done
- Blocked by: T-182
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- What to do: US1. Verify GOAL.md Done checks 3 and 4 through the real screen on a fake church; follow QUICKSTART.md plan 6 US1; run tests/e2e/care.spec.ts; read the files written.
- Handback: handbacks/T-180.md (check 3 pass; check 4 fail: 1 major, 5 minor)

### T-181 Fix visit save and private note loss
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3, 4
- Tags: -
- Fix of: T-174
- What to do: US1. Read CONSTITUTION.md and PLAN.md first, then handbacks/T-179.md and evidence/T-179/review.spec.ts. Fix must-fix findings 1 (half-way visit save then Lưu writes the visit twice), 2 (next visit to same person gets no log line; src/main/writer.ts is shared, check its other callers), 3 (Xong drops an unsaved private note; same gap on FamilyPage PrivateNote if cheap) and optional 4 (empty loai refused with a plain sentence). Each fix gets a test. The review proofs must pass. Finished: care.spec.ts, the review proofs, npm test and type check pass; one commit.
- Handback: handbacks/T-181.md (commit 2c0ada1; review proof F1b challenged)

### T-182 Review the visit fix
- Role: reviewer
- Status: done
- Blocked by: T-181
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- What to do: US1. Review the T-181 commit against handbacks/T-179.md findings 1-4, including other callers of src/main/writer.ts.
- Handback: handbacks/T-182.md (pass; 4 optional notes)

### T-183 Fix dropped companion and visit form faults
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4
- Tags: -
- Fix of: T-174
- What to do: US1. Read CONSTITUTION.md and PLAN.md first, then handbacks/T-180.md (screenshots in evidence/T-180/). Fix finding 1 (major: a name typed in Đi cùng without Thêm is silently dropped on Lưu: add a valid typed name, refuse an unknown one with a plain sentence), 2 (a half-typed visit form asks before it is dropped), 3 (bad visit rows name the file to fix), 5 (200-letter unbroken reason or word must not cause side scroll). Also T-182 optional 2: the part-way sentence on the visit form must name Lưu, not Thử lại. Each fix gets a test. Finished: care.spec.ts, fullscreen.spec.ts, npm test and type check pass; QUICKSTART.md current; one commit.
- Handback: handbacks/T-183.md (commit 830e6dd; risky.py: NOT RISKY)

### T-184 Retest Ghi lần thăm
- Role: tester
- Status: done
- Blocked by: T-183
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: US1. Re-run GOAL.md Done check 4 on the T-183 commit through the real screen, plus findings 1, 2, 3, 5 of handbacks/T-180.md.
- Handback: handbacks/T-184.md (fail: Thêm shows [object PointerEvent]; long reason squeezes the table)

### T-185 Fix Thêm message and long reason table
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4
- Tags: -
- Fix of: T-183
- What to do: US1. Read CONSTITUTION.md and PLAN.md first, then handbacks/T-184.md. Fix finding A (VisitForm.svelte:117 onclick={addGoer} shows [object PointerEvent]; test: click Thêm with an empty and an unknown name) and finding C (a 200-letter unbroken reason squeezes names, dates and buttons in the Cần thăm table at 1280 to 3840) so QUICKSTART plan 6 US1 step 12 is true as written. Finished: care.spec.ts, fullscreen.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-185.md (commit f003e93; risky.py: NOT RISKY)

### T-186 Retest Thêm and the table
- Role: tester
- Status: done
- Blocked by: T-185
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: US1. On the T-185 commit, retest findings A and C of handbacks/T-184.md, QUICKSTART plan 6 US1 steps 10-12, run care.spec.ts, and confirm check 4 still passes.
- Handback: handbacks/T-186.md (pass; 1 minor)

### T-187 Review settings file handling
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: US2. Review commit 21d3dc5 (T-175): src/main/settings.ts copies a broken settings file aside and removes the original; check no data loss, path checks, the two bridge calls, tests, match to GOAL.md check 2.
- Handback: handbacks/T-187.md (pass; 5 optional)

### T-188 Test Cài đặt page
- Role: tester
- Status: done
- Blocked by: T-187
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: US2. Verify GOAL.md Done check 2 through the real screen on a fake church; follow QUICKSTART.md plan 6 US2 step 1; run tests/e2e/settings.spec.ts.
- Handback: handbacks/T-188.md (pass; 6 minor)

### T-189 Test weekly tile and settings fixes
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 2, 5
- Tags: -
- Fix of: -
- What to do: US2. On commit 49d82e9, verify GOAL.md Done checks 5 and 2 through the real screen (check 5 needs a screenshot), including the settings fixes (T-187 findings 1, 2, 4; T-188 findings 1, 2); follow QUICKSTART.md plan 6 US2; run care-week.spec.ts and settings.spec.ts.
- Handback: handbacks/T-189.md (check 2 pass; check 5 fail: 2 major, 5 minor)

### T-190 Fix tile Xem tất cả and guide
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5
- Tags: -
- Fix of: T-176
- What to do: US2. Read CONSTITUTION.md and PLAN.md first, then handbacks/T-189.md (screenshots in evidence/T-189/). Fix finding 1 (major: on a wide tile, 2560-3840 or 2x1, the painted cover hides the Xem tất cả label; add a test that catches it), finding 2 (QUICKSTART plan 6 US2 steps 2 and 3: use the replacement text word for word), finding 3 (after Để tuần sau by keyboard, focus stays in the tile) and finding 4 (at 1280x680 the first row's buttons hide under Xem tất cả). Finished: care-week.spec.ts, fullscreen.spec.ts, smoke.spec.ts, npm test and type check pass; one commit.
- Handback: handbacks/T-190.md (commit d0caa47; risky.py: NOT RISKY)

### T-191 Retest weekly tile
- Role: tester
- Status: done
- Blocked by: T-190
- Done checks served: 5
- Tags: -
- Fix of: -
- What to do: US2. On the T-190 commit, retest findings 1-4 of handbacks/T-189.md and GOAL.md Done check 5 with a screenshot; check QUICKSTART plan 6 US2 steps 2-3.
- Handback: handbacks/T-191.md (fail on one QUICKSTART number only; app passes check 5; 1 minor)

### T-192 Guide number in US2 step 5
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5
- Tags: -
- Fix of: T-191
- What to do: US2. In QUICKSTART.md plan 6 US2 step 5 replace exactly: 'the tile starts again at `0/2` without restarting' with: 'the tile starts again at `0/3` (`3` is the number you set in step 1) without restarting'. Change nothing else. One commit.
- Handback: handbacks/T-192.md (commit b5b6871; diff checked by Orchestrator)

### T-193 Review the term rename fix
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 6
- Tags: -
- Fix of: -
- What to do: US3. Review commit e803c45 (T-177): BcsPage.saveDates renames term files and clears pendingRenames. Check data loss, term file names against their ten, tests, match to GOAL.md check 6 and PLAN decision 16.
- Handback: handbacks/T-193.md (pass; 4 optional)

### T-194 Test the three fixes
- Role: tester
- Status: done
- Blocked by: T-193
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: US3. Verify GOAL.md Done check 6 through the real screen on a fake church; follow QUICKSTART.md plan 6 US3; run tests/e2e/bcs.spec.ts and deacon-mark.spec.ts.
- Handback: handbacks/T-194.md (check 6 pass; check 7 fail: stale nav test; rail cut off at 1280x680)
- Note: also GOAL check 7: npm test, full npm run e2e, type check, fake church with 300 visits and 12 flags, git status unchanged after opening and closing the app on a git-committed fake church.

### T-195 Fix rail in short window and stale nav test
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7
- Tags: -
- Fix of: T-175
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-194.md. Fix finding 1 (tests/e2e/nav.spec.ts:51-52 expects 2 Xem tất cả, there are 3), finding 2 (at 1280x680 and 1280x736 the Cài đặt rail item is off screen and the rail cannot scroll; add a test), finding 3 (QUICKSTART paragraph: use the replacement text word for word), finding 5 (tile progress touches the painted band at 1280). Finished: full npm run e2e, npm test, type check pass; one commit.
- Handback: handbacks/T-195.md (commit aa1c508; risky.py: NOT RISKY)

### T-196 Retest whole app
- Role: tester
- Status: done
- Blocked by: T-195
- Done checks served: 7
- Tags: -
- Fix of: -
- What to do: On the T-195 commit, retest findings 1-3 and 5 of handbacks/T-194.md and GOAL.md Done check 7 (all tests, full e2e, type check, git status clean after opening and closing the app on a git-committed fake church).
- Handback: handbacks/T-196.md (pass; 1 minor)

### T-197 Final pass review
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final Reviewer pass for plan 6. Diff: b747e8f..HEAD (plan 6 commits). Review secrets, data loss, network exposure, untrusted input, tests, and match to GOAL.md (all 7 checks, edge cases, Out of scope, CONSTITUTION.md). Converge check: report anything missing, partial, contradicts or unrequested against GOAL.md and PLAN.md. Known minors already logged in BOARD.md Problems log need not be re-reported.
- Handback: handbacks/T-197.md (final pass: pass, converged; 6 optional)

### T-198 Visit clears related family marks
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: Change approved by the pastor 2026-12-04 (see GOAL.md Changes and Done check 4). Read CONSTITUTION.md and PLAN.md (Decisions for plan 6) first. Rule: logging a visit removes (a) the visited note's own can_tham mark (as now); (b) if a person was visited, the mark on each family that person is a current member of (either counting mode); (c) if a family was visited and the counting mode is Gia dinh, the marks on its current members (family mode only). 'Giu danh dau' ticked keeps all of them; the tick box must show whenever any mark would be removed, and the pastor must be able to see on the form whose marks come off. All files go in the same single saveMany with their mtimeMs (all or nothing), no can_tham value the app does not read as a flag is removed, past members and ended memberships are not touched, and the church log says which marks came off. Put the rule in src/core/care.ts with unit tests, add e2e cases in tests/e2e/care.spec.ts (including Giu danh dau and an outside edit of the related file), run npm test, typecheck and the care, care-week and fullscreen specs, update PLAN.md decisions (and In plain words) and QUICKSTART.md. No new package. Do not commit screenshots the e2e run rewrites. One local commit; handback handbacks/T-198.md.
- Handback: handbacks/T-198.md (commit 0443d7c; risky.py: NOT RISKY; 1 care-week case fails, also on base)

### T-199 Test family mark clearing
- Role: tester
- Status: done
- Blocked by: T-198
- Done checks served: 4, 5, 7
- Tags: -
- Fix of: -
- What to do: Test commit 0443d7c on the real screen against GOAL.md Done check 4 as changed 2026-12-04 (counting people and counting families, Giu danh dau, the list of marks on the form, files and log read back, private note stays out of the church folder). Run npm test, typecheck and the full npm run e2e, and git status clean after opening and closing the app on a git-committed fake church. The Coder reports tests/e2e/care-week.spec.ts:158 failing at 1280x680 (progress '5px below the band') also on aa1c508, although handbacks/T-196.md had e2e 103/103 there: reproduce it, say why (date, data, window), and whether the pastor would see a real fault (screenshot). Restore tracked screenshots the e2e run rewrites with git checkout -- evidence/. Handback handbacks/T-199.md.
- Handback: handbacks/T-199.md (fail: check 4 passes; check 7 e2e 104 pass 2 fail)

### T-200 Tile gap at 125% scale; marks line wraps and is announced
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 7
- Tags: -
- Fix of: T-199
- What to do: Read CONSTITUTION.md, PLAN.md and handbacks/T-199.md. Fix: (finding 1) at 1280x680 the care tile progress must keep at least 6px under the painted band at display scale 100, 125, 150 and 200 percent; fix the layout, do not weaken tests/e2e/care-week.spec.ts; force each scale to prove it. (finding 3) the .visit-marks line must wrap a 200-letter reason with no spaces, no sideways scroll at 1280; (finding 6) the line is announced when it changes and tied to the Giu danh dau tick box (aria-live / aria-describedby). Add an e2e case for the wrap. Run npm test, typecheck and the full npm run e2e. people.spec.ts:38 flaked once in T-199: report if it fails again. Do not commit rewritten screenshots; the six under evidence/T-175, T-176, T-190 were already modified before T-199. One local commit; handback handbacks/T-200.md.
- Handback: handbacks/T-200.md (commit 4f4746c; risky.py: NOT RISKY; e2e 108/108)

### T-201 Retest the two fixes and check 7
- Role: tester
- Status: done
- Blocked by: T-200
- Done checks served: 4, 5, 7
- Tags: -
- Fix of: -
- What to do: Retest commit 4f4746c: T-199 findings 1, 3 and 6 on the real screen; npm test, typecheck, full npm run e2e; git status clean after opening and closing the app on a git-committed fake church. Do not redo the T-199 check 4 walk-through beyond one smoke run of the visit form with marks. git checkout -- is allowed only for tracked screenshots your own run rewrote. Handback handbacks/T-201.md.
- Handback: handbacks/T-201.md (pass; 2 minor)

### T-202 Final pass on the family-mark change
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass after the 2026-12-04 change. Diff aa1c508..HEAD (commits 0443d7c, 4f4746c); the earlier plan 6 diff passed in handbacks/T-197.md. Review data loss (marks removed from related files, one saveMany, part-way saves, outside edits), secrets, network, untrusted input, tests, and match to GOAL.md (check 4 as changed, edge cases, Out of scope, CONSTITUTION.md) and PLAN.md decision 18. Converge check: 'converged' or list missing, partial, contradicts, unrequested. Give the plain note for the user (stores, deletes, sends, safe with real data). Known minors in the BOARD Problems log and handbacks/T-199.md, T-201.md need not be re-reported. If your e2e run rewrites tracked screenshots, do not commit them and say so. Handback handbacks/T-202.md.
- Handback: handbacks/T-202.md (final pass: pass, converged; 1 optional)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-172 risk for the report: a family's 'Cần thăm' flag also marks its members (person mode), and a member's flag marks the family (family mode). Coder's choice (PLAN decision 6.1), not the pastor's.
- No design tag on plan 6 Tasks: new pages reuse the current look; the full design step comes after plan 7 (GOAL Assumptions).
- Asked the user 2026-12-03: a visit to a member does not clear a flag that sits on the family (and the reverse in family mode). T-174 builds the current PLAN behaviour; a different answer becomes a follow-up Task.
- T-182 optional, for the report: in a very rare half-way save the visit form's message says 'bấm Thử lại' but the form only has Lưu; an unreadable person file gives the general error sentence; one lists-rename timing line printed 7208 ms (limit 6000) while the PC was busy, check at the end.
- T-180 minor, not being fixed now: a person file locked against reading gives only the general error sentence; the visit form's tick box floats above its label; '· Gia đình' contrast 4.31:1 (needs 4.5:1).
- T-184 minor, not being fixed now: Tab can leave the 'Bỏ chữ chưa lưu?' box into the page behind it (likely the app's other question boxes too, not tried).
- T-186 minor, for the report: two or more visits on the same day list the first logged on top (no time of day is stored); dates across days are newest first.
- T-188 minor, not being fixed now: mouse wheel changes the weekly number box (not saved until Lưu); leaving Cài đặt drops an unsaved change with no question; an out-of-range hand-edited number shows the default; a locked or unreadable settings file gives the general error sentence.
- Done check 2 held open until T-176 fixes T-187 finding 1 (move-aside during a save shows no notice).
- T-189 minor, not being fixed now: a save error on the tile stays until the next Để tuần sau; a very long wrapped name is centred; at 2560 one row puts its buttons under the name.
- T-191 minor, not being fixed now: at 1280x680 a two-line reason cuts the bottom edge of the first row's tile buttons; the list scrolls.
- T-193 optional: no app test makes a real stuck rename (reviewer probes P1-P3 do and pass); a hand-named term file whose ten is the app name is now renamed to match (PLAN 16c, differs from plan 5 decision 13).
- T-194 minor, not being fixed now: muted grey text contrast about 4.0-4.3:1 (needs 4.5:1), also on older pages; running the e2e tests rewrites some tracked screenshots.
- T-196 minor, not being fixed now: in a 1280x680 window the Ban Chấp sự tile's Xem tất cả button is squeezed to 18px high (still readable); at 1280x600 it falls outside the tile.
- Done check 2 hold cleared: T-189 verified the move-aside notice. Goal reached 2026-12-04; REPORT.md written.
- 2026-12-04: pastor answered 'yes' (option A) on family marks. Goal reopened; T-198.
- T-199 minor, not being fixed now: after a part-way stop (file held by another program) the log line is already written before the visit is; pressing Huy then leaves it wrong. people.spec.ts:38 failed once, passed 3/3 alone.
- T-201 minor, not being fixed now: the accent on the church name's first letter is clipped at 1280x680 (125% scale).
- T-202 optional, not being fixed now: after a part-way stop, ticking Giu danh dau then Luu leaves a log line naming a kept mark. The T-172/T-174 family-mark question is closed (option A built). Goal reached again 2026-12-04.
