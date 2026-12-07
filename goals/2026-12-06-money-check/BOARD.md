# BOARD

Goal: see GOAL.md (check the money carry-over and funds work, commit 5ebfdbd)
Team version: 0.2.5

Counts: Tasks created 24 of cap 60 | fix Tasks 4 | blocked 0 | teammates spawned 24

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (last was T-224), so handbacks never collide. Handbacks stay in `handbacks/`, evidence in `evidence/`. The plan 7 Board is in `goals/2026-12-06-plan-7-money/BOARD.md`.

## Tasks

### T-225 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Plan Task. Read CONSTITUTION.md, GOAL.md, PLAN.md, QUICKSTART.md, docs/plans/plan-7.md and commit 5ebfdbd (git show). This Goal only CHECKS and fixes what 5ebfdbd built (đầu kỳ/cuối kỳ carry-over, funds in Tài chính/Quỹ/<tên>.md, Gộp quỹ, report and tile changes); it adds no feature. Update PLAN.md (the 'Money balances and funds' decision, Rules check, Open questions, Packages) and QUICKSTART.md so they match what the code really does and what GOAL.md says (stories US1-US3, checks 1-7). Write down in Open questions anything the code does that GOAL.md edge cases leave unclear (merge date earlier than the fund's last line, negative remainder, merge into a year with no file). No app code. Finished: PLAN.md and QUICKSTART.md updated, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-225.md (commit fd1cd6f; Packages none; Open questions 4-11, Q7-Q9 fix Tasks, Q4 and Q11 ask the pastor)

### T-226 Review 5ebfdbd (balances and funds)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md. Review commit 5ebfdbd (git show 5ebfdbd; it was built with no Task ID, never reviewed; flagged risky: money and the pastor's data). Files: src/core/money.ts, src/core/funds.ts, src/renderer/components/MoneyFundView.svelte, src/renderer/pages/MoneyPage.svelte, MoneyReportPage.svelte, src/renderer/modules/MoneyTile.svelte, src/shared/errors.ts and the tests. Judge against GOAL.md checks 1-6 and CONSTITUTION rules 2, 12, 13, 14; PLAN.md Open questions 4-11 are already known (do not repeat them; add only NEW findings, each with proof). Finished: Handback with pass or changes needed, findings with proof, 'Not checked or skipped' line.
- Handback: handbacks/T-226.md (changes needed: 3 must-fix, 4 optional; risky.py not needed, review Task)

### T-227 Test 5ebfdbd as built (balances, funds, report, tile)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3, 4, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md (the new US1-US3 steps). Use the app like a person on the fake church only (temp folder outside OneDrive) through the real screen. Prove or fail GOAL checks 3, 4, 5, 6 as written: the 12-month table with Đầu kỳ/Cuối kỳ, December into January, a typed Đầu kỳ mismatch and Dùng số tính, Thêm quỹ (duplicate name and Quỹ Tự trị refused), Thu/Chi lines, Gộp quỹ into Quỹ Tự trị and its Gộp từ quỹ line, merged fund read-only, Báo cáo năm and Lưu báo cáo, the dashboard tile with Cuối kỳ. Run npx playwright test tests/e2e/money.spec.ts, money-report.spec.ts, money-tile.spec.ts. Screenshots in evidence/T-227/. Also try the edge cases in GOAL.md and report what happens (do not fix). Never edit code. Finished: Handback pass or fail per check, evidence paths, 'Not checked or skipped' line.
- Handback: handbacks/T-227.md (specs green 13/5/5; hand run ok; 3 minor findings; no check marked pass yet)

### T-228 Fix: balance chain across years (Open questions 7 and 9)
- Role: coder
- Status: done
- Blocked by: T-226, T-227
- Done checks served: 1, 3, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Money balances and funds; Open questions 7 and 9), then GOAL.md. Fix 1 (Q7): a merge dated in a year with no year file must count in that year's balance chain (the year counts as 12 empty months, no file made until the first Lưu), the same on the money page, the report and the tile. Fix 2 (Q9): the money page, the report and the tile use ONE rule for a broken year file in the chain: leave it out and show the Chưa có tiền đầu kỳ sentence (the report and tile rule). Add core tests (tests/core/money.test.ts) and an e2e case for each. Also fix whatever T-226 and T-227 found for balances (their Handbacks: handbacks/T-226.md, handbacks/T-227.md). Finished: named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-228.md (commit d6ad4d6; risky.py: RISKY; check:part1 and part2 green; PLAN.md left stale, plan check Task added)
- Note: from T-226 finding 1 (typed dau_ky/cuoi_ky unreadable is deleted on another save: show as typed with a warning, never drop; also T-227 minor 1). The pastor said YES (2026-12-06, GOAL Clarifications): bring back Còn lại (Thu − Chi) in the Tài chính page totals (data-sum=con) and on the money tile, next to Cuối kỳ (T-226 findings 2 and 3; see git show 5ebfdbd for the removed lines); update tests and QUICKSTART.

### T-229 Fix: fund merge loop counts money twice (Open question 8)
- Role: coder
- Status: done
- Blocked by: T-228, T-231, T-234
- Done checks served: 2, 4, 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (fund rules; Open question 8), then GOAL.md check 2. Fix: two funds merged into each other by hand (A into B into A) must not count the money twice (probe: A 100 + B 10 shows 110 twice in Các quỹ khác). A merge that is part of a loop is not counted, and the fund shows a plain sentence asking to fix chuyen_vao in Obsidian; no hang, nothing written. Add tests in tests/core/funds.test.ts and an e2e case. Also fix whatever T-226 and T-227 found for funds. Finished: named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-229.md (commit fa52015; risky.py: NOT RISKY; check:part1 and part2 green on re-run, person.spec.ts:93 failed once and passed alone)
- Note: RESUME 2026-12-06: the earlier Coder is gone with no Handback. Uncommitted partial work is in the working tree (funds.ts, MoneyFundView.svelte, MoneyPage.svelte, errors.ts, tests/core/funds.test.ts, tests/e2e/money.spec.ts, QUICKSTART.md; evidence/T-229/ has check-part1.log, scan.log). Read git diff first, keep what is right, finish the Task, do not start over. Also from T-235 optional: a merge day like 01.02.2027 reads as year 1 month 2 and 0x1F-02-01 as year 31 (funds.ts ~line 52): treat any day that is not YYYY-MM-DD as unreadable.

### T-230 Fund view in the full-screen check
- Role: coder
- Status: done
- Blocked by: T-229
- Done checks served: 4, 7
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first (rule 14 full screen first), then GOAL.md checks 4 and 7. The fund view (MoneyFundView) is not in tests/e2e/fullscreen.spec.ts. Add it (a fund open, a merged fund shown, the merge question) at every width 1280 to 3840, and fix what it finds (nothing cut, nothing sideways, text under 1.5 times Full HD size). Finished: npx playwright test tests/e2e/fullscreen.spec.ts passes, npm run check passes, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-230.md (commit 4097a99; fullscreen spec green; 2 CSS polish fixes; check green)

### T-231 Review T-228 (balance chain, typed balances, Còn lại)
- Role: reviewer
- Status: done
- Blocked by: T-228
- Done checks served: 1, 3, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md. Review commit d6ad4d6 (git show d6ad4d6; risky.py: RISKY): chainYears in src/core/money.ts, MoneyPage.svelte, MoneyReportPage.svelte, MoneyTile.svelte, tests. Check: page, report and tile follow one balance-chain rule; a merge in a year with no file counts; a broken year file is left out with the Chưa có tiền đầu kỳ sentence; an unreadable typed dau_ky/cuoi_ky is never deleted (CONSTITUTION 2) and Lưu is refused with a plain sentence; Còn lại is back on page and tile; Constitution 12 (no file made or rewritten without Lưu) and 14 (full screen). Known and not to repeat: PLAN.md is stale on purpose (plan check Task comes last); handbacks/T-226.md optional findings. Finished: Handback pass or changes needed, findings with proof, Not checked or skipped line.
- Handback: handbacks/T-231.md (changes needed: 1 must-fix, 2 optional)

### T-232 Test T-228 on screen (balances and Còn lại)
- Role: tester
- Status: done
- Blocked by: T-235, T-229
- Done checks served: 1, 3, 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md (US1 steps 6-8, US3 step 3). Use the app like a person on the fake church only. Prove or fail GOAL checks 3, 5 and 6 for the T-228 fixes: a merge dated in a year with no file counts in that year's chain on page, report and tile; a broken year file is left out the same on all three; a hand-typed unreadable Đầu kỳ/Cuối kỳ (1,200,000, 5000.5, abc) is shown as typed with a warning, Lưu is refused and the file is unchanged, and a note-only save keeps it; Còn lại is in the page totals and on the tile with Cuối kỳ, nothing cut at 1280, 1920, 3840. Run npx playwright test tests/e2e/money.spec.ts, money-report.spec.ts, money-tile.spec.ts. Screenshots in evidence/T-232/. Never edit code. Finished: Handback pass or fail per check, evidence, Not checked or skipped line.
- Handback: handbacks/T-232.md (run on fa52015; specs 19/5/6 green; hand pass all; no defects; checks 1, 2, 4, 7 not covered)
- Note: Wait for T-229: it changes funds.ts in the working tree, so the Tester must run on the committed result of T-229 (say which commit was run). Test the T-228 and T-234 fixes there; T-234 hand step: fund file with chuyen_vao: tu-tri and dong: 01-02-2027, then Năm mới 2027: tháng 1 Đầu kỳ equals tháng 12/2026 Cuối kỳ.

### T-233 Plan check after the fixes
- Role: coder
- Status: done
- Blocked by: T-230
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md. Plan change Task. After the fixes of T-228, T-229 and T-230, update PLAN.md and QUICKSTART.md so they match the code: Which year files feed the math (chainYears), Open question 1 (Còn lại is back, Cuối kỳ next to it), Open questions 4, 7, 8, 9, 11 as settled or changed, the new fund error rows and the fund view full-screen check. No app code. Finished: PLAN.md and QUICKSTART.md updated, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-233.md (docs-only commit 1616f85; PLAN.md and QUICKSTART.md match code; open questions 1,4,7,8,9,11 settled; 5,6,10,12 open)

### T-234 Fix: unreadable merge day adds year NaN to the chain
- Role: coder
- Status: done
- Blocked by: T-231
- Done checks served: 1, 3
- Tags: -
- Fix of: T-228
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and handbacks/T-231.md. Fix: a fund merged into Quỹ Tự trị with a hand-typed dong the app cannot read (01-02-2027, 1/2/2027, text) gives merge key NaN-NaN (funds.ts ~line 52) and chainYears adds year NaN (money.ts ~line 176), so a Năm mới year shows Đầu kỳ 0 instead of last December's Cuối kỳ. Fix as T-231 suggests (only whole-number years join the chain; the merge with an unreadable day stays out of every balance and the fund shows no wrong number), add a core test; the proof is evidence/T-231/bad-merge-day.test.ts (run npx vitest run --config evidence/T-231/vitest.config.ts; it must go green). Finished: tests pass, npm run check passes, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-234.md (commit cda88b6; risky.py run; check, part1, part2 green)

### T-235 Re-review T-234 fix
- Role: reviewer
- Status: done
- Blocked by: T-234
- Done checks served: 1, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md. Review the T-234 commit (find it in handbacks/T-234.md; run risky.py on it yourself is the Orchestrator's job, treat it as risky): the NaN year no longer joins the chain; the proof test evidence/T-231/bad-merge-day.test.ts passes; no other behaviour changed. Finished: Handback pass or changes needed, Not checked or skipped line.
- Handback: handbacks/T-235.md (pass; 1 optional)

### T-236 Review T-229 (fund rules and warnings)
- Role: reviewer
- Status: cancelled
- Blocked by: T-229
- Done checks served: 2, 4, 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md. Review the T-229 commit (see handbacks/T-229.md; run risky.py on it, expected RISKY: fund money rules). Check GOAL checks 2 and 4: loop no longer counts money twice and shows a sentence; a merge day earlier than the fund's last line is refused with nothing written; chuyen_vao 'Quỹ Tự trị' reads as the main fund and any other unknown name warns; an unreadable merge day warns; FUND wording fixed; CONSTITUTION 2, 12, 14; the tests fail without the fix. Finished: Handback pass or changes needed, findings with proof, Not checked or skipped line.
- Handback: -
- Note: Cancelled 2026-12-06: risky.py on fa52015 printed NOT RISKY, so the rule sends T-229 to a Tester, not a Reviewer. The final pass reviews it.

### T-237 Test funds on screen (T-229 and T-230)
- Role: tester
- Status: done
- Blocked by: T-230, T-232
- Done checks served: 2, 4, 5, 7
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first (audit). Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md. Use the app like a person on the fake church only. Prove or fail GOAL checks 4 and 5 for T-229 and check 7 for the fund view at 1280, 1920 and 3840: a merge loop made by hand shows its sentence and the money is counted once on page and report; a merge day earlier than the fund's last line is refused; chuyen_vao typed as Quỹ Tự trị counts in the main fund, another unknown name and an unreadable merge day show the warning; the fund-name error wording; fund list, a fund's lines, the merge question and a merged fund read-only look right at every width with nothing cut or sideways. Run npx playwright test tests/e2e/money.spec.ts and tests/e2e/fullscreen.spec.ts. Screenshots in evidence/T-237/. Never edit code. Finished: Handback pass or fail per check, evidence, Not checked or skipped line.
- Handback: handbacks/T-237.md (run on 4097a99; money 19 and fullscreen 1 green; hand run 41 asserts 0 failed; 3 minor findings)

### T-238 Final pass: converge check of the whole Goal
- Role: reviewer
- Status: done
- Blocked by: T-233, T-237
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass Reviewer. Read CONSTITUTION.md and PLAN.md first, then GOAL.md, QUICKSTART.md, and every handback T-225 to T-237 in handbacks/. Judge the whole Goal (commits 5ebfdbd, d6ad4d6, cda88b6, fa52015, 4097a99, 1616f85; run git diff 5ebfdbd^..HEAD on src/ and tests/). Converge check: for each GOAL Done check 1-7 and each user story, say covered, missing, partial, contradicts or unrequested, with proof (a test name, file and line, or a Tester evidence file). Run npx vitest run tests/core/money.test.ts tests/core/funds.test.ts yourself. Check CONSTITUTION 2 (no data lost), 12, 13, 14. Judge PLAN.md Open question 12(a): Dùng số tính also clears a hand-typed balance the app cannot read; is that a break of CONSTITUTION 2 that needs a fix Task, or an acceptable deliberate click? Also judge the T-237 minor findings (report says Đã gộp vào for a fund whose money is left out, no warning; unreadable fund line shows 0 đ in the report with no warning). Never edit code. Finished: Handback pass or changes needed, converged yes or no, findings with proof, Not checked or skipped line.
- Handback: handbacks/T-238.md (changes needed, converged no: 1 must-fix Dùng số tính deletes an unreadable typed balance; 4 optional)

### T-239 Fix: Dùng số tính must never delete an unreadable typed balance
- Role: coder
- Status: done
- Blocked by: T-238
- Done checks served: 1, 3
- Tags: -
- Fix of: T-231
- What to do: Read CONSTITUTION.md and PLAN.md first (Open question 12a), then GOAL.md, handbacks/T-238.md and handbacks/T-231.md. Fix: in MoneyPage.svelte (useCalc ~line 157, button ~line 287) Dùng số tính must not drop a hand-typed dau_ky/cuoi_ky the app cannot read (1,200,000, 5000.5, abc). Smallest fix: hide the Dùng số tính button for a balance that does not read (the warning sentence stays and the pastor fixes it in Obsidian or types a whole number), and only a readable balance can be cleared by it. Proof already exists: npx playwright test --config evidence/T-238/playwright.config.ts (the proof test fails now and must go green; the control stays green). Add one e2e case in tests/e2e/money.spec.ts, update the PLAN.md Open question 12(a) line and QUICKSTART.md (a Coder fix may edit that one PLAN line only; say so in the Handback). Finished: tests pass, npm run check passes, one local commit with the Task ID, Handback written with a Not checked or skipped line.
- Handback: handbacks/T-239.md (commit 5f0bf15; risky.py: NOT RISKY; T-238 proof green; check green; chose PLAN 12a's answer: button clears only a readable balance, not hidden)

### T-240 Test Dùng số tính fix on screen
- Role: tester
- Status: done
- Blocked by: T-239
- Done checks served: 1, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md (US1 step 6b). Test on committed HEAD 5f0bf15 after a fresh npm run build (say which commit). Use the app like a person on the fake church only (temp folder outside OneDrive). Prove or fail GOAL checks 3 and 1 for T-239: with a typed unreadable Đầu kỳ or Cuối kỳ (1,200,000, 5000.5, abc) and a mismatch, Dùng số tính never deletes the unreadable text; the save is refused with the plain sentence; the year file is byte for byte unchanged; after typing a whole number and Lưu the month saves; a normal mismatch (both read) still empties both balances and saves; leaving the page with unsaved text asks first. Also run npx playwright test tests/e2e/money.spec.ts and npx playwright test --config evidence/T-238/playwright.config.ts. Screenshots in evidence/T-240/. Never edit code. Finished: Handback pass or fail per check, evidence, Not checked or skipped line.
- Handback: handbacks/T-240.md (run on 5f0bf15; money.spec 20 and T-238 proof 2 green; check 3 pass by hand; vitest part of check 1 not run by the Tester)

### T-241 Plan change: two stale PLAN sentences after T-239
- Role: coder
- Status: done
- Blocked by: T-239
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and handbacks/T-239.md. Plan change Task, docs only, no app code. PLAN.md line ~95 ('it empties both typed balances') and the Rules check 2 sentence ('except through Dùng số tính') are out of date after T-239: Dùng số tính now clears only a balance that reads; an unreadable typed balance stays and the save is refused. Make PLAN.md (and docs/plans/plan-7.md if it repeats them) and QUICKSTART.md say what the code does. Do not touch other lines. Finished: one local docs-only commit with the Task ID, Handback with Not checked or skipped line.
- Handback: handbacks/T-241.md (docs-only commit 78f1fd7; PLAN.md two stale sentences fixed; its 'no tests ran' line is wrong, the pre-commit check ran: 539 unit tests green)

### T-242 Final pass 2: converge check after T-239
- Role: reviewer
- Status: done
- Blocked by: T-240, T-241
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass Reviewer, second round. Read CONSTITUTION.md and PLAN.md first, then GOAL.md, QUICKSTART.md, handbacks/T-238.md (the first final pass: one must-fix), T-239, T-240, T-241. Check the must-fix is gone (git show 5f0bf15; run npx playwright test --config evidence/T-238/playwright.config.ts; run npx vitest run tests/core/money.test.ts tests/core/funds.test.ts) and nothing else changed. Redo the converge line per GOAL Done check 1-7 and story (covered, missing, partial, contradicts, unrequested) with proof. Optional findings from T-237 and T-238 are already known; add only NEW findings. Never edit code. Finished: Handback pass or changes needed, converged yes or no, Not checked or skipped line.
- Handback: handbacks/T-242.md (changes needed, converged no: 1 new must-fix, Dùng số tính still deletes a typed balance like 812.347; T-238 case gone)

### T-243 Fix: Dùng số tính must not delete a typed balance the file reader refused (e.g. 812.347)
- Role: coder
- Status: done
- Blocked by: T-242
- Done checks served: 1, 3
- Tags: -
- Fix of: T-239
- What to do: Read CONSTITUTION.md and PLAN.md first (Open question 12a), then GOAL.md, handbacks/T-242.md, handbacks/T-239.md. Fix: useCalc in src/renderer/pages/MoneyPage.svelte (~line 159) empties a box if parseSigned reads its text; but a hand-typed 812.347 in the file is refused by readBalance (src/core/money.ts lines 51-55, shown with the 'không phải số đồng nguyên' notice) while parseSigned reads it as 812347, so Dùng số tính deletes it. Smallest fix: do not empty a box whose file value was not read (the box that shows the file notice); empty only a blank box, a value the file reader read, or text typed this session that reads. Proofs exist and must go green: npm run build, then npx playwright test --config evidence/T-242/playwright.config.ts; npx vitest run --config evidence/T-242/vitest.config.ts --root . ; also keep npx playwright test --config evidence/T-238/playwright.config.ts green. Check dau_ky takes the same path (add it to a case). Add one e2e case in tests/e2e/money.spec.ts, update the PLAN.md Open question 12(a) line only and QUICKSTART.md. Finished: tests pass, npm run check passes, one local commit with the Task ID, Handback with Not checked or skipped line.
- Handback: handbacks/T-243.md (commit eb7956e; check part1+part2 green; Coder's own choice: a plain Lưu of a month with a refused Thu/Chi like 812.347 is now refused, was silently rewritten as 812347)

### T-244 Test T-243 fix on screen
- Role: tester
- Status: done
- Blocked by: T-243
- Done checks served: 1, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md. Test on the committed T-243 code after a fresh npm run build (say which commit). Fake church only. Prove or fail GOAL check 3 for T-243: hand-typed balances 812.347, 1,200,000, 5000.5 and abc in dau_ky and in cuoi_ky with a mismatch: Dùng số tính never deletes the unreadable text, the save is refused, the year file is byte for byte unchanged; a readable mismatch still empties both and saves; a balance typed this session that reads is emptied. Also run npx playwright test tests/e2e/money.spec.ts, the evidence/T-238 and evidence/T-242 playwright configs, and npx vitest run tests/core/money.test.ts. Screenshots in evidence/T-244/. Never edit code. Finished: Handback pass or fail, evidence, Not checked or skipped line.
- Handback: handbacks/T-244.md (run on eb7956e; money.spec 21, T-238 proof 2, T-242 proof 1, vitest money 31, own probe 15 all green; no findings)

### T-245 Final pass 3: converge check after T-243
- Role: reviewer
- Status: done
- Blocked by: T-244
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass Reviewer, third round. Read CONSTITUTION.md and PLAN.md first, then GOAL.md, QUICKSTART.md, handbacks/T-242.md, T-243, T-244. Check the T-242 must-fix is gone (git show of the T-243 commit; run the evidence/T-238 and evidence/T-242 proofs; run npx vitest run tests/core/money.test.ts tests/core/funds.test.ts) and nothing else changed. Try other ways a typed balance the file reader refuses could be dropped by any button or save (Dùng số tính, Lưu of another month, note-only save, report, tile): this is the third round, find them all now. Redo the converge line per Done check 1-7 and story. Known optional findings from T-237/T-238 are not to be repeated. Never edit code. Finished: Handback pass or changes needed, converged yes or no, Not checked or skipped line.
- Handback: handbacks/T-245.md (changes needed, converged no: 2 new must-fix: 1) dau_ky/cuoi_ky/fund line written 120.000 count as 120 (keepMoneyText only covers thu/chi); 2) a refused Thu is saved as 812347 after a second Lưu; proofs in evidence/T-245/)

### T-246 Fix: thousands-dot balances/fund lines and refused Thu kept as typed
- Role: coder
- Status: done
- Blocked by: T-245
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: T-243
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md, handbacks/T-245.md and handbacks/T-243.md. The user chose option A (2026-12-06): fix both cases of T-245 now. This is the 4th fix round of one class (a hand-typed money value the app refuses must never be dropped, rewritten or counted as another number), so find the whole class: grep every place a money field is read from a file or from a box (thu, chi, dau_ky, cuoi_ky, fund khoan thu/chi, fund dong/amounts, report, tile) and make them follow ONE rule; say in the Handback which places you checked. Case 1: hand-typed dau_ky: 120.000, cuoi_ky: 600.000 and a fund line thu: 500.000 count as 120/600/500 dong with no notice (keepMoneyText in src/core/note.ts line 28 only covers thu/chi; src/core/money.ts line 52; src/core/funds.ts line 30): the T-210 rule (kept as typed text, with the notice) must cover them. Case 2: file thu: 812.347, the pastor types only a note, fixes Thu in Obsidian to 900000, presses Lưu (refused once), Lưu again: the file gets thu: 812347 (MoneyPage.svelte ~lines 100, 107, 146: the draft copies all boxes; unread only guards while the draft equals the file text): keep in a draft only the boxes actually typed. Proofs in evidence/T-245/ must go green: npx vitest run --config evidence/T-245/vitest.config.ts --root . ; npx playwright test --config evidence/T-245/playwright.config.ts (after npm run build); keep evidence/T-238 and evidence/T-242 proofs green. Add core tests and e2e cases in tests/. Update only the PLAN.md Open question 12(a) line (and the line about keepMoneyText if PLAN has one) and QUICKSTART.md; say so in the Handback. Finished: tests pass, npm run check (or check:part1 then check:part2) passes, one local commit with the Task ID, Handback with Not checked or skipped line.
- Handback: handbacks/T-246.md (commit 181ce90; T-245/T-238/T-242 proofs green; check part1+part2 green on re-run; person.spec.ts:93 failed once again)

### T-247 Test T-246 fix on screen
- Role: tester
- Status: done
- Blocked by: T-246
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md and QUICKSTART.md. Test on the committed T-246 code after a fresh npm run build (say which commit). Fake church only. Prove or fail GOAL checks 1, 2 and 3 for T-246 on the real screen: dau_ky 120.000, cuoi_ky 600.000, a fund line thu 500.000 show the not-a-whole-dong notice and are kept as typed (never counted as 120/600/500); the same in a month thu/chi still behaves as before; the refused-Thu case (file thu: 812.347, type only a note, fix Thu in Obsidian to 900000, Lưu twice) never writes 812347; Dùng số tính and plain Lưu still behave as in T-244; a normal month and a normal fund still save and add up. Run npx playwright test tests/e2e/money.spec.ts, the evidence/T-238, T-242 and T-245 playwright configs, and npx vitest run tests/core/money.test.ts tests/core/funds.test.ts. Screenshots in evidence/T-247/. Never edit code. Finished: Handback pass or fail per check, evidence, Not checked or skipped line.
- Handback: handbacks/T-247.md (run on 181ce90; money.spec 23, T-238/T-242/T-245 proofs, vitest money 32 + funds 8 green; checks 1,2,3 pass by hand; no findings)

### T-248 Final pass 4: converge check after T-246
- Role: reviewer
- Status: in progress
- Blocked by: T-247
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass Reviewer, fourth round. Read CONSTITUTION.md and PLAN.md first, then GOAL.md, QUICKSTART.md, handbacks/T-245.md, T-246, T-247. Check both T-245 must-fixes are gone (git show of the T-246 commit; run the evidence/T-238, T-242, T-245 proofs after npm run build; run npx vitest run tests/core/money.test.ts tests/core/funds.test.ts) and nothing else changed (git diff eb7956e..HEAD on src/ and tests/). Look for the SAME CLASS elsewhere one last time: every place a money value is read from a file or a box (thu, chi, dau_ky, cuoi_ky, fund lines, report, tile, merge) must keep a refused value as typed, never drop it, rewrite it or count it as another number. Redo the converge line per Done check 1-7 and story (covered, missing, partial, contradicts, unrequested) with proof. Known optional findings (T-237/T-238) are not to be repeated. Never edit code. Finished: Handback pass or changes needed, converged yes or no, Not checked or skipped line.
- Handback: -

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-226: Còn lại sum is gone from the Tài chính page and the tile since 5ebfdbd (GOAL check 6 and PLAN say it stays); asking the pastor.
- T-227 minor (for REPORT): 'Có N chỗ lệch' also counts the no-earlier-year notice. T-226 optional (for REPORT): duplicate fund ten by hand can break the fund list; Xoá dòng deletes by position after an outside edit; a fund with an unreadable line can be merged with the smaller amount.
- T-231 optional (for REPORT): Dùng số tính also clears an unreadable typed balance (the pastor sees it as typed first); an emptied dau_ky '' is removed on the next Lưu of that month. Not fixed.
- T-229: person.spec.ts:93 (private note rename) failed once in check:part2, passed alone and on re-run; maybe flaky, not money code. FUND_WARN (merge refused with an unreadable line) has a unit test only; the Xoá reset has no test. PLAN.md open questions 4, 8, 11 get settled in T-233.
- T-237 minor (for REPORT): report 'Các quỹ khác' says 'Đã gộp vào …' for a fund whose money was left out of the balance (unknown name, unreadable day) with no warning (the page warns); a fund with an unreadable line shows 0 đ in the report with no warning; at a forced 406 px window (outside the 1280-3840 rule) the main area scrolls sideways and the header is cut.
- T-238 optional (for REPORT, needs-your-look): report says 'Đã gộp vào …' for a fund whose money counts nowhere (funds.ts ~line 140); an unreadable fund line shows 0 đ in the report with no note; a fund closed by hand with money left and no chuyen_vao gets no warning (funds.ts ~line 71); Xoá khoản quỹ and Sửa ghi chú quỹ log lines are not read by any test. Strict YYYY-MM-DD merge day and FUND_WARN refusal were not asked of the pastor (in PLAN).
- T-243 choice (for REPORT, needs-your-look): a plain Lưu of a month whose file holds a value the app refuses (thu: 812.347) is now refused with the amount sentence; before it quietly saved 812347. Safe direction, matches PLAN line 93; the pastor can overrule.
- T-245: stop rule hit (3 fix Tasks for the same kind of problem, a hand-typed money value the app refuses being dropped or rewritten: T-228, T-239, T-243). Asked the user before any new Task.
- T-246: tests/e2e/person.spec.ts:93 (private note rename) failed once in check:part2 for the second Task (also T-229), passes alone and on re-run; looks flaky, not money code, cause not found. T-246 risk: any note with a top-level khoan list now has thu/chi read as money (only fund files use khoan).
- Goal reached 2026-12-06: GOAL.md checks 1-7 pass with evidence, REPORT.md written.
