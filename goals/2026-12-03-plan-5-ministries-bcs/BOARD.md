# BOARD

Goal: see GOAL.md (plan 5 of 11: Ministries + Ban Chấp sự)
Team version: 0.2.2

Counts: Tasks created 30 of cap 60 | fix Tasks 6 | blocked 0 | teammates spawned 41

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (last was T-141), so handbacks never collide. Handbacks stay in `handbacks/`, evidence in `evidence/`.

## Tasks

### T-142 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Update PLAN.md and QUICKSTART.md for plan 5 (see the spawn brief: new data files and keys, page ids, log texts, decisions for gaps in the build plan, including first term creation and term member editing).
- Handback: handbacks/T-142.md (commit 41e4934; Open questions none, Packages none, 22 decisions)
- Skills loaded (reported): none

### T-143 Ministry rules
- Role: coder
- Status: done
- Blocked by: T-142
- Done checks served: 1, 11
- Tags: -
- Fix of: -
- What to do: (US1, US2) Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 5" settles gaps in the build plan and wins over it). Fake data only, outside OneDrive. Only theme.css variables and plain class hooks (design step D3 styles later). All writes through the bridge and its write guard. New pages go into tests/e2e/fullscreen.spec.ts in the same commit. Keep QUICKSTART.md current. One commit. Build plan Task 1 (src/core/ministries.ts and its tests), with PLAN.md decisions 1-4, 6, 10. Build plan: docs/plans/2026-11-28-vault-app-5-ministries-bcs.md.
- Handback: handbacks/T-143.md (commit 2566b91; risky.py: NOT RISKY; npm test 420 of 420)
- Skills loaded (reported): -

### T-144 Ministry pages, person section, Chuyển, fake ministries
- Role: coder
- Status: done
- Blocked by: T-148
- Done checks served: 2, 3, 4, 9, 10, 11
- Tags: -
- Fix of: -
- What to do: (US1, US2) Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 5" settles gaps in the build plan and wins over it). Fake data only, outside OneDrive. Only theme.css variables and plain class hooks (design step D3 styles later). All writes through the bridge and its write guard. New pages go into tests/e2e/fullscreen.spec.ts in the same commit. Keep QUICKSTART.md current. One commit. Build plan Task 2 with PLAN.md decisions 5, 7-11, 18, 20 (ministries part), 21, 22. Build plan: docs/plans/2026-11-28-vault-app-5-ministries-bcs.md.
- Handback: handbacks/T-144.md (commit cef13a6; risky.py: RISKY)
- Note: from T-148, Chuyển into a ministry the person is already in must not add a second open entry
- Skills loaded (reported): -

### T-145 Ban Chấp sự rules, page, history, tile, fake terms
- Role: coder
- Status: done
- Blocked by: T-152
- Done checks served: 5, 6, 7, 10, 11
- Tags: -
- Fix of: -
- What to do: (US3) Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 5" settles gaps in the build plan and wins over it). Fake data only, outside OneDrive. Only theme.css variables and plain class hooks (design step D3 styles later). All writes through the bridge and its write guard. New pages go into tests/e2e/fullscreen.spec.ts in the same commit. Keep QUICKSTART.md current. One commit. Build plan Task 3 with PLAN.md decisions 12, 15, 16, 19, 20 (terms part), 21, 22. Build plan: docs/plans/2026-11-28-vault-app-5-ministries-bcs.md.
- Handback: handbacks/T-145.md (commit e31622a; risky.py: RISKY)
- Skills loaded (reported): -

### T-146 Term editing (first term, dates, members, positions, remove)
- Role: coder
- Status: done
- Blocked by: T-155
- Done checks served: 6, 9, 11
- Tags: -
- Fix of: -
- What to do: (US3) Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 5" settles gaps in the build plan and wins over it). Fake data only, outside OneDrive. Only theme.css variables and plain class hooks (design step D3 styles later). All writes through the bridge and its write guard. New pages go into tests/e2e/fullscreen.spec.ts in the same commit. Keep QUICKSTART.md current. One commit. PLAN.md Task 3b: decisions 13, 14, 18 (term part). Build plan: docs/plans/2026-11-28-vault-app-5-ministries-bcs.md.
- Handback: handbacks/T-146.md (commit 39d89d1; risky.py: RISKY)
- Note: from T-154, a hand-written plain-link thanh_vien list is dropped on read; a save must never delete those lines
- Skills loaded (reported): -

### T-147 Deacon mark everywhere
- Role: coder
- Status: done
- Blocked by: T-159
- Done checks served: 8, 11
- Tags: -
- Fix of: -
- What to do: (US4) Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 5" settles gaps in the build plan and wins over it). Fake data only, outside OneDrive. Only theme.css variables and plain class hooks (design step D3 styles later). All writes through the bridge and its write guard. New pages go into tests/e2e/fullscreen.spec.ts in the same commit. Keep QUICKSTART.md current. One commit. Build plan Task 4 with PLAN.md decision 17. Build plan: docs/plans/2026-11-28-vault-app-5-ministries-bcs.md.
- Handback: handbacks/T-147.md (commit 1a6f04e; risky.py: RISKY; 453 unit, 77 e2e)
- Skills loaded (reported): -

### T-148 Test ministry rules
- Role: tester
- Status: done
- Blocked by: T-143
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Check GOAL.md Done check 1 against commit 2566b91 (pure core, no screen).
- Handback: handbacks/T-148.md (check 1 pass)
- Skills loaded (reported): -

### T-149 Review ministry pages
- Role: reviewer
- Status: done
- Blocked by: T-144
- Done checks served: 2, 3, 4, 9, 10
- Tags: -
- Fix of: -
- What to do: Review commit cef13a6.
- Handback: handbacks/T-149.md (pass; 3 optional findings)
- Skills loaded (reported): -

### T-150 Test ministry pages
- Role: tester
- Status: done
- Blocked by: T-149
- Done checks served: 2, 3, 4, 9, 10
- Tags: -
- Fix of: -
- What to do: Check GOAL.md checks 2, 3, 4, 9 (ministries), 10 (ministries) on commit cef13a6.
- Handback: handbacks/T-150.md (verdict fail: Chuyển end date before start, major; broken-note suggestion, minor)
- Skills loaded (reported): -

### T-151 Fix Chuyển date and broken-note suggestion
- Role: coder
- Status: done
- Blocked by: T-150
- Done checks served: 3, 4
- Tags: -
- Fix of: T-144
- What to do: Fix T-150 F1, F2 and keyboard findings 1, 2.
- Handback: handbacks/T-151.md (commit 6e61aa6; risky.py: RISKY)
- Skills loaded (reported): -

### T-152 Re-test ministry fix
- Role: tester
- Status: done
- Blocked by: T-153
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- What to do: Re-run GOAL.md checks 3 and 4 and the T-150 findings fixed by T-151.
- Handback: handbacks/T-152.md (pass)
- Skills loaded (reported): -

### T-153 Review ministry fix
- Role: reviewer
- Status: done
- Blocked by: T-151
- Done checks served: 3, 4
- Tags: -
- Fix of: -
- What to do: Review commit 6e61aa6.
- Handback: handbacks/T-153.md (pass; 1 optional finding)
- Skills loaded (reported): -

### T-154 Review Ban Chấp sự page
- Role: reviewer
- Status: done
- Blocked by: T-145
- Done checks served: 5, 6, 7, 10
- Tags: -
- Fix of: -
- What to do: Review commit e31622a.
- Handback: handbacks/T-154.md (changes needed: 2 must-fix)
- Skills loaded (reported): -

### T-155 Test Ban Chấp sự page
- Role: tester
- Status: done
- Blocked by: T-157
- Done checks served: 5, 6, 7, 10
- Tags: -
- Fix of: -
- What to do: Check GOAL.md checks 5, 6 (view, tile, new term), 7, 10 (terms) on e31622a.
- Handback: handbacks/T-155.md (pass; 8 minor)
- Skills loaded (reported): -

### T-156 Fix duplicate-entry crashes on tile and history
- Role: coder
- Status: done
- Blocked by: T-154
- Done checks served: 6, 7
- Tags: -
- Fix of: T-145
- What to do: Fix the 2 must-fix of T-154.
- Handback: handbacks/T-156.md (commit cfa27f6; risky.py: RISKY)
- Skills loaded (reported): -

### T-157 Review the Ban Chấp sự fix
- Role: reviewer
- Status: done
- Blocked by: T-156
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: Review the T-156 commit.
- Handback: handbacks/T-157.md (pass)
- Skills loaded (reported): -

### T-158 Review term editing
- Role: reviewer
- Status: done
- Blocked by: T-146
- Done checks served: 6, 9
- Tags: -
- Fix of: -
- What to do: Review commit 39d89d1.
- Handback: handbacks/T-158.md (changes needed: 2 must-fix)
- Skills loaded (reported): -

### T-159 Test term editing
- Role: tester
- Status: done
- Blocked by: T-161
- Done checks served: 6, 9
- Tags: -
- Fix of: -
- What to do: Check GOAL.md checks 6 (editing) and 9 (terms) on 39d89d1.
- Handback: handbacks/T-159.md (pass; 8 minor)
- Skills loaded (reported): -

### T-160 Fix outside-edit cases in term editing
- Role: coder
- Status: done
- Blocked by: T-158
- Done checks served: 6, 9
- Tags: -
- Fix of: T-146
- What to do: Fix the 2 must-fix of T-158.
- Handback: handbacks/T-160.md (commit c18501d; risky.py: RISKY)
- Skills loaded (reported): -

### T-161 Review the term editing fix
- Role: reviewer
- Status: done
- Blocked by: T-160
- Done checks served: 6, 9
- Tags: -
- Fix of: -
- What to do: Review the T-160 commit.
- Handback: handbacks/T-161.md (pass; 1 optional)
- Skills loaded (reported): -

### T-162 Review deacon mark
- Role: reviewer
- Status: done
- Blocked by: T-147
- Done checks served: 8
- Tags: -
- Fix of: -
- What to do: Review commit 1a6f04e.
- Handback: handbacks/T-162.md (pass; 3 optional)
- Skills loaded (reported): -

### T-163 Test deacon mark
- Role: tester
- Status: done
- Blocked by: T-162
- Done checks served: 8
- Tags: -
- Fix of: -
- What to do: Check GOAL.md check 8 on 1a6f04e.
- Handback: handbacks/T-163.md (fail: 2 major; check 8 lines pass)
- Skills loaded (reported): -

### T-164 Fix families list mark, scroll position, hover
- Role: coder
- Status: done
- Blocked by: T-163
- Done checks served: 8, 11
- Tags: -
- Fix of: T-147
- What to do: Fix T-163 findings 1, 2, 3 and re-run check 11 steps.
- Handback: handbacks/T-164.md (commit 1849fe9; risky.py: RISKY; 453 unit, 78 e2e)
- Skills loaded (reported): -

### T-165 Re-test deacon mark fix
- Role: tester
- Status: done
- Blocked by: T-166
- Done checks served: 8, 11
- Tags: -
- Fix of: -
- What to do: Re-check GOAL.md check 8 and T-163 findings 1-3 (after review if risky).
- Handback: handbacks/T-165.md (fail: Quay lại wording; check 8 lines pass)
- Skills loaded (reported): -

### T-166 Review the deacon mark fix
- Role: reviewer
- Status: done
- Blocked by: T-164
- Done checks served: 8
- Tags: -
- Fix of: -
- What to do: Review commit 1849fe9.
- Handback: handbacks/T-166.md (pass; 3 optional)
- Skills loaded (reported): -

### T-167 Correct the Quay lại wording in QUICKSTART
- Role: coder
- Status: done
- Blocked by: T-165
- Done checks served: 8
- Tags: -
- Fix of: T-164
- What to do: Docs only: QUICKSTART must say what Quay lại really does.
- Handback: handbacks/T-167.md (commit 6cec9cf, docs only)
- Skills loaded (reported): -

### T-168 Check the corrected QUICKSTART steps
- Role: tester
- Status: done
- Blocked by: T-167
- Done checks served: 8
- Tags: -
- Fix of: -
- What to do: Follow QUICKSTART deacon mark steps 1 and 2 on screen.
- Handback: handbacks/T-168.md (fail: guide wording only)
- Skills loaded (reported): -

### T-169 Make the Quay lại steps simple and true
- Role: coder
- Status: done
- Blocked by: T-168
- Done checks served: 8
- Tags: -
- Fix of: T-167
- What to do: Docs only: remove position claims that are not always true.
- Handback: handbacks/T-169.md (commit 7badf45, docs only)
- Skills loaded (reported): -

### T-170 Check the QUICKSTART steps again
- Role: tester
- Status: done
- Blocked by: T-169
- Done checks served: 8
- Tags: -
- Fix of: -
- What to do: Follow QUICKSTART deacon mark steps on screen.
- Handback: handbacks/T-170.md (pass)
- Skills loaded (reported): -

### T-171 Final pass of plan 5
- Role: reviewer
- Status: done
- Blocked by: T-170
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Review the whole Goal, converge check, check 11, safety note.
- Handback: handbacks/T-171.md (pass, converged)
- Skills loaded (reported): -

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->

- T-155: fake test churches left in %TEMP%\agent-team\T-155\ (cleanup stopped by the safety check, not retried).
- Minor, not fixed (for REPORT): T-152 move-step warning lacks role=alert; T-153 hand-edited double entry can still get end before start; T-155 findings 1-8.
- T-146: tests/main/watch.test.ts (200 files, 1 s) failed once under load, passed 3 of 3 alone.
- T-160: coder session stopped mid-run on an expired login (2026-12-03); resumed after login, same Task.
- Minor, not fixed (for REPORT): T-159 findings 1-8; T-161 focus lost when a swap closes a form.
- Twice a teammate sat idle after its background test run had finished (T-161, T-147); a nudge restarted it.
- For REPORT: People filter resets to Trong on Quay lại (older behaviour); offer to keep it.
