# BOARD

Goal: see GOAL.md (retro fixes: one money-reading rule, flaky test, team tools)
Team version: 0.2.5

Counts: Tasks created 14 of cap 60 | fix Tasks 4 | blocked 0 | teammates spawned 16

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (last was T-248). The money-check Board is in `goals/2026-12-06-money-check/BOARD.md`.

## Tasks

### T-249 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Plan Task. Read CONSTITUTION.md, GOAL.md (new Goal: retro fixes), PLAN.md, QUICKSTART.md, goals/2026-12-06-money-check/REPORT.md and handbacks/T-245.md, T-246.md, T-248.md. Update PLAN.md (no app code): a 'Money reading rule' decision: which one function in src/core/ decides a money value for the two sources (written in a file, typed in a box), its name and signature, every caller it replaces (grep src/ for parseDong, parseSigned, readBalance, readValue, keepMoneyText and any other money parse), and the exact behaviours it must keep (GOAL check 3 list); where the standing property test lives (tests/core/) and how it covers every money field and both sources; the risky-paths file this project gives the team's risky.py (name and place, for example .team/risky-paths.txt, with src/core/money.ts, src/core/funds.ts, src/core/note.ts); Rules check, Open questions (anything the one rule cannot keep as today, with a recommended answer), Packages (expected none). Update QUICKSTART.md only if a step changes. Finished: PLAN.md updated, one local commit with the Task ID, Handback written with Not checked or skipped line.
- Handback: handbacks/T-249.md (docs commit fdfb08b; readMoney(v, from, kind) in money.ts; tests/core/money-reading.test.ts; .team/risky-paths.txt; Packages none; Open questions 13 (alias, ask user) and 14 (risky-paths lists the test too: yes, Orchestrator, team tooling only))

### T-250 One money-reading rule (readMoney) and standing property test
- Role: coder
- Status: done
- Blocked by: T-249
- Done checks served: 1, 2, 3, 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (section 'Money reading rule (retro fixes Goal)', Open questions 13 and 14), then GOAL.md checks 1-3 and handbacks/T-248.md. Build readMoney(v, from: 'file'|'box', kind: 'amount'|'balance') in src/core/money.ts as PLAN says, replace every caller in PLAN's table (parseDong, parseSigned, readValue, readBalance stop being exported), keep keepMoneyText in note.ts as the YAML step. Build tests/core/money-reading.test.ts from evidence/T-248/class-probe.test.ts plus the seeded property part: every money field, both sources, byte-for-byte saves; show it red once on purpose (log it), then green. YAML alias (Open question 13): follow the answer written in GOAL.md Clarifications. Keep every GOAL check 3 behaviour; if one cannot be kept, stop with a blocked Handback. Run the proofs: npm run build, then npx playwright test --config evidence/T-238/playwright.config.ts, T-242, T-245; npx playwright test tests/e2e/money.spec.ts tests/e2e/money-report.spec.ts tests/e2e/money-tile.spec.ts. Finished: npm run check:part1 then check:part2 green on your commit, one local commit with the Task ID, Handback with 'Checks the commit hook ran:' line and Not checked or skipped line.
- Handback: handbacks/T-250.md (commit df4e4cc; readMoney only reader; tests/core/money-reading.test.ts 210 tests, red twice then green; proofs and check part1+part2 green; gap: whole-month alias '02': *a still counts 5.000 as 5)

### T-251 Fix the flaky person.spec.ts:93 at its cause
- Role: coder
- Status: done
- Blocked by: T-253
- Done checks served: 4, 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md check 4. tests/e2e/person.spec.ts:93 (private note rename, ENOENT on the Hub private file) failed once in check:part2 in T-229 and T-246 and passed alone. Find the cause (race, temp folder, file watch, timing; read the test and the code it drives: src/main/private.ts, writer.ts renameNote), name it in the Handback with proof, and fix the cause (no blind retry, no longer timeout alone). Prove: npx playwright test tests/e2e/person.spec.ts:93 --repeat-each=20 all pass (after npm run build), and a stress run that made it fail before (describe it) passes after. Finished: check:part1 then check:part2 green, one local commit with the Task ID, Handback with 'Checks the commit hook ran:' and Not checked or skipped lines.
- Handback: handbacks/T-251.md (commit 995651a; cause: test race, read private file between renameNote and movePrivate in church:renameNote IPC; fix test waits for Sửa button; forced 300ms delay red 5/5 then green; repeat 20/20, 40/40, 80/80 workers 6; check part1 and part2 green)

### T-252 Team tools: risky paths, fix limit per Problem, one full check, honest Handbacks
- Role: coder
- Status: done
- Blocked by: T-251
- Done checks served: 5, 6, 7, 8, 9
- Tags: -
- Fix of: -
- What to do: Read GOAL.md checks 5-9 (the user approved editing ~/.claude/agent-team/, ~/.claude/agents/{orchestrator,coder,tester,reviewer}.md and F:\Claudian Teams\.scratch\agent-team\issues\ for this Goal). Then read ~/.claude/agent-team/TEAM-RULES.md, README.md, CHANGELOG.md, VERSION, scripts/risky.py, board.py, test_team_scripts.py, and the four souls. (5) risky.py: read an optional project file .team/risky-paths.txt (one exact path per line, # comments; a commit touching a listed path prints RISKY with a 'path' hit); accept a bare commit as a positional argument as well as --ref; no file means exactly today's behaviour; create F:\Church Manager App\.team\risky-paths.txt listing src/core/money.ts, src/core/funds.ts, src/core/note.ts, tests/core/money-reading.test.ts (PLAN Open question 14: yes). (6) board.py: optional 'Problem' field on add (--problem), counts fix Tasks per Problem, prints a warning line when one Problem reaches fix_task_limit from config.json; old boards without it count as 'unknown'; Orchestrator soul and TEAM-RULES say the limit is per Problem. (7) TEAM-RULES and tester/coder/orchestrator souls: a Tester runs only the specs for its own checks; the full check (check:part1 and check:part2) runs once on the Coder's commit and once by the Orchestrator before judging the Goal. (8) TEAM-RULES Handback list and coder soul: a line 'Checks the commit hook ran:' with command and result. Add tests to test_team_scripts.py for (5) and (6); run python test_team_scripts.py and test_trace_check.py green. Write ticket F:\Claudian Teams\.scratch\agent-team\issues\17-retro-fixes.md (what changed and why, from goals/2026-12-06-money-check/REPORT.md), a CHANGELOG line, VERSION 0.2.6. Commit only the .team/risky-paths.txt in this project (one local commit with the Task ID); if ~/.claude/agent-team is a git repo commit there too. Finished: Handback listing every file changed with 'Checks the commit hook ran:' and Not checked or skipped lines.
- Handback: handbacks/T-252.md (project commit ff15e76 .team/risky-paths.txt; risky.py risky paths + bare commit; board.py --problem with per-Problem warning; TEAM-RULES, BOARD template, orchestrator/coder/tester souls; ticket 17, CHANGELOG, VERSION 0.2.6; script tests 9/9 and 8/8; commit hook failed twice on timeouts while Tester e2e ran, passed third 765/765)

### T-253 Fix: a whole-month YAML alias is refused like a value alias
- Role: coder
- Status: done
- Blocked by: T-250
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: T-250
- What to do: Read CONSTITUTION.md and PLAN.md first (Money reading rule, Open question 13), then GOAL.md Clarifications (the user chose A: a money value written as a YAML alias is refused: notice shown, counts nowhere, file text kept as written) and handbacks/T-250.md. Gap left by T-250: an alias to a whole month ('02': *a with a: &a {thu: 5.000}) or to a fund line still counts 5 instead of being refused. Make every alias that reaches a money value (value alias, month alias, fund line alias, merge keys like <<: *a) follow answer A, through readMoney/keepMoneyText only. Add cases to tests/core/money-reading.test.ts (seen red first, log in evidence/T-253/), keep the file's bytes on any save. Finished: npm run check passes, npx playwright test tests/e2e/money.spec.ts green after npm run build, one local commit with the Task ID, Handback with 'Checks the commit hook ran:' and Not checked or skipped lines.
- Handback: handbacks/T-253.md (commit 0bb2192; month, fund line, merge-key, whole thang/khoan aliases refused in keepMoneyText; 219 core tests, red 8 then green; npm run check 761 passed; money.spec 23 passed; PLAN Open question 13 line now stale)
- Problem: alias money value

### T-254 Test the money-reading rule on screen
- Role: tester
- Status: done
- Blocked by: T-257
- Done checks served: 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Money reading rule), then GOAL.md check 3 and QUICKSTART.md (US1 steps 4, 6, 6b-6e). Test on the committed T-253 code after a fresh npm run build (say which commit). Fake church only. Prove on the real screen that nothing the pastor sees changed: 812.347 written in a file is refused with the notice; 120.000 reads as thousands in a file and a box; 812.347 typed in a box saves as 812347; Dùng số tính and Lưu never drop or rewrite a refused value; a YAML alias (value and whole month) shows the notice, counts nowhere and the file keeps its bytes; normal months and funds still save and add up; page, report and tile agree. Run ONLY the specs for this check: npx playwright test tests/e2e/money.spec.ts tests/e2e/money-report.spec.ts tests/e2e/money-tile.spec.ts and the evidence/T-238, T-242, T-245 playwright configs (no check:part1/part2). Screenshots in evidence/T-254/. Never edit code. Finished: Handback pass or fail, evidence, Not checked or skipped line.
- Handback: handbacks/T-254.md (pass check 3 on a3259b1: money specs 34/34, T-238 2/2, T-242 1/1, T-245 3/3, own on-screen script 6 cases, no errors; not driven: T-256 nested forms and whole thang/khoan alias on screen)

### T-255 Review the money-reading rule (risky)
- Role: reviewer
- Status: done
- Blocked by: T-253
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Money reading rule), then GOAL.md checks 1-3 and Clarifications (alias answer A), handbacks/T-250.md and T-253.md. risky.py printed RISKY on df4e4cc (deletes in src/core/money.ts setMonth). Review commit df4e4cc and the T-253 commit: data loss on save (refused or aliased values never dropped or rewritten, bytes kept), every money parse goes through readMoney (grep src/ for any other money parse), the standing test really guards the class (would it go red if a caller bypassed readMoney?), alias handling for value, month, fund line and merge keys. Findings need proof (a failing test or exact file:line). Never edit code. Finished: Handback pass or changes needed, Not checked or skipped line.
- Handback: handbacks/T-255.md (changes needed: must-fix PLAN.md:302 Open question 13 stale; optional 2 nested merge / list-of-maps alias gives thu null with no notice (evidence/T-255/alias-gaps.test.ts); 3 anchor month save throws note_unsafe, no loss; 4 box half not guarded by vitest, e2e covers; every parse via readMoney, saves keep bytes, test red on 5 mutations)

### T-256 Fix: nested alias shows the notice; PLAN Open question 13 brought up to date
- Role: coder
- Status: done
- Blocked by: T-255
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: T-255
- What to do: Read CONSTITUTION.md and PLAN.md first (Money reading rule), then GOAL.md Clarifications (alias answer A: refused, notice shown, counts nowhere, file bytes kept), handbacks/T-253.md and T-255.md. (1) Reviewer finding 2: a merge key in two steps (<<: *b with b = {<<: *a}) or an alias to a list of maps reads thu as null with no notice (src/core/note.ts:47-51); proof evidence/T-255/alias-gaps.test.ts (4 failed). Make these follow answer A with the notice, in keepMoneyText only; move those cases into tests/core/money-reading.test.ts, red first (log in evidence/T-256/), then green; bytes kept on save. (2) Must-fix 1, docs: PLAN.md Open question 13 (line ~302) says every alias that reaches a money value is refused (value, month, fund line, merge key incl. nested, list, whole thang/khoan; T-250, T-253, T-256), marked decided by the user (A, 2026-12-06), plus a dated Plan changes line. Finished: npm run check passes; npm run build then npx playwright test tests/e2e/money.spec.ts green; one local commit with the Task ID; Handback with 'Checks the commit hook ran:' and 'Not checked or skipped' lines. Do not run check:part1/part2.
- Handback: handbacks/T-256.md (commit a3259b1; nested merge and merge-to-list aliases refused with notice; 223 core tests red 4 then green; npm run check 765; money.spec 23; PLAN Open question 13 settled; left: inline merge map <<: {thu: 5.000} dropped with no notice; anchor-month save note_unsafe)
- Problem: alias money value

### T-257 Re-review the alias fix and PLAN line
- Role: reviewer
- Status: done
- Blocked by: T-256
- Done checks served: 1, 2, 3
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md Clarifications, handbacks/T-255.md and T-256.md. Review only the T-256 commit: finding 2 closed (run npx vitest run --config evidence/T-255/vitest.config.ts and tests/core/), PLAN Open question 13 now true to the code, no save path writes alias text or drops bytes. Findings need proof. Never edit code. Targeted tests only. Finished: Handback pass or changes needed, Not checked or skipped line.
- Handback: handbacks/T-257.md (pass; finding 2 closed; PLAN 13 true; saves keep bytes; seen-set stops loops; optional: inline merge map <<: {thu} and <<: {<<: *a} give no notice, count nowhere, bytes kept, judged outside check 3; self-loop data on screens not checked)

### T-258 Test the flaky-test fix
- Role: tester
- Status: done
- Blocked by: T-251
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md check 4 and handbacks/T-251.md. On commit 995651a after a fresh npm run build: run npx playwright test tests/e2e/person.spec.ts:93 --repeat-each=20 (all must pass) and npx playwright test tests/e2e/person.spec.ts --repeat-each=10 --workers=6. Read the test diff and say whether the named cause (race between renameNote and movePrivate in src/main/index.ts:116-129) is real and the wait point is right, not a hidden longer timeout. Run only these specs (no check:part1/part2). Fake church only. Never edit code. Finished: Handback pass or fail with logs in evidence/T-258/, Not checked or skipped line.
- Handback: handbacks/T-258.md (pass check 4: :93 20/20 on 995651a; cause real, event wait not timeout; whole-file 6-worker stress 165 passed 5 failed: afterEach 60s timeouts in :341, :356, :365 while T-252 commit hook ran vitest beside it; cause not diagnosed)

### T-259 Test the team tools
- Role: tester
- Status: done
- Blocked by: T-252, T-258
- Done checks served: 5, 6, 7, 8
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read F:\Church Manager App\GOAL.md checks 5-8 and handbacks/T-252.md. Prove each by command or file read: (5) python ~/.claude/agent-team/scripts/risky.py --repo . 181ce90 prints RISKY with a path hit; a temp git repo with no .team/risky-paths.txt behaves as before (compare with the old logic described in the Handback); test_team_scripts.py green. (6) board.py --help shows --problem; on a copy of BOARD.md in a temp folder add 3 fix Tasks with one Problem and see the WARNING line; an old board with no Problem field still works. (7) TEAM-RULES.md, ~/.claude/agents/tester.md, coder.md, orchestrator.md say a Tester runs only its own specs and the full check runs once on the Coder's commit and once by the Orchestrator. (8) TEAM-RULES Handback list and coder.md ask for 'Checks the commit hook ran:'. Never edit any file outside evidence/T-259/ and your Handback; never touch the real BOARD.md. No npm or e2e runs. Finished: Handback pass or fail per check with quotes and logs in evidence/T-259/, Not checked or skipped line.
- Handback: handbacks/T-259.md (pass checks 5, 6, 7, 8 by command and file read; evidence/T-259/)

### T-260 Final pass
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Final Reviewer pass with converge check. Read CONSTITUTION.md, GOAL.md (all 9 checks, Clarifications), PLAN.md (Money reading rule, Open question 13), every handback T-249 to T-259, and evidence/orchestrator-final/ (Orchestrator's full check on the final commit). Review all commits of this Goal (fdfb08b..HEAD) and the team-tool edits in ~/.claude/agent-team/ (scripts/risky.py, board.py, test_team_scripts.py, TEAM-RULES.md, templates/BOARD.md, CHANGELOG.md, VERSION, README.md), ~/.claude/agents/{orchestrator,coder,tester}.md and F:\Claudian Teams\.scratch\agent-team\issues\17-retro-fixes.md. Check secrets, data loss, untrusted input, tests, match to the Goal. Converge: for each Done check say covered, missing, partial or contradicts, and list anything unrequested. Findings need proof. Targeted tests only (vitest tests/core/, team script tests); no e2e or check:part1/part2. Never edit code. Finished: Handback pass or changes needed, converged yes or no, Not checked or skipped line.
- Handback: handbacks/T-260.md (pass, converged yes, no must-fix, 5 optional notes)
- Note: Orchestrator full check on final commit 5bc92b4: check:part1 exit 0 (71 passed), check:part2 exit 0 (71 passed); logs evidence/orchestrator-final/part1-5bc92b4.log, part2-5bc92b4.log. Review range fdfb08b..5bc92b4; also read handbacks T-261, T-262.

### T-261 Fix: unit tests time out in the full check
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2, 9
- Tags: -
- Fix of: T-250
- Problem: slow unit tests
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 2 and 9 and evidence/orchestrator-final/part1.log. On ff15e76 with nothing else running, npm run check:part1 failed: tests/core/money-reading.test.ts:98 (seeded 500-number test, 5000 ms timeout, file took 22 s) and tests/main/fake-church-lists.test.ts:12 (30000 ms timeout). The pre-commit hook runs these, so a slow test blocks commits at random (T-252 saw it too). Measure each test's time alone and under check:part1; find why it is slow (e.g. per-case parse cost, fake church size, disk) and fix the cause so each runs well under its limit with headroom on this machine, without weakening what the standing test proves (same fields, both sources, same seeded coverage or a documented equal-strength cut; keep it red on the T-250 red mutations, show that again). No bare timeout raise. Finished: npm run check:part1 green twice in a row on your commit (one per call, timeout 600000), timings before and after in evidence/T-261/, one local commit with the Task ID, Handback with 'Checks the commit hook ran:' and 'Not checked or skipped' lines. Do not run check:part2 or anything beside another run.
- Handback: handbacks/T-261.md (commit a2968eb; hook 783/783; Coder's check:part1 killed by low memory; Orchestrator ran check:part1 on a2968eb after user freed memory: exit 0, 71 e2e passed, evidence/orchestrator-final/part1-a2968eb.log)

### T-262 Fix: birthday tile test fails in the full check
- Role: coder
- Status: done
- Blocked by: T-261
- Done checks served: 9
- Tags: -
- Fix of: T-251
- Problem: birthday tile week
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md check 9 and evidence/orchestrator-final/part2.log. On ff15e76, npm run check:part2 failed tests/e2e/people.spec.ts:38 (people tile: Inside count, Thân hữu, birthdays this week): button 'Đỗ Thị Sinh Nhật' not visible (people.spec.ts:57), on Sunday 2026-12-06. Find whether it is the date (week boundary, Sunday, time zone), load, or app code; prove the cause (e.g. run with a fixed clock on each weekday) and fix it at the cause (app if the tile is wrong for the pastor, test if only the test's date is wrong, saying why). Finished: npm run build, npx playwright test tests/e2e/people.spec.ts green, then npm run check:part2 green on your commit; one local commit with the Task ID; Handback with 'Checks the commit hook ran:' and 'Not checked or skipped' lines.
- Handback: handbacks/T-262.md (commit 5bc92b4; cause load: tile appears 2.5-4.3 s, 5 s default wait; test-only fix 15 s; week.test covers Sunday; risky.py NOT RISKY; part2 green 71)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-250: risky.py on df4e4cc (old version, no risky-paths file yet) checked; whole-month alias gap sent to fix T-253 under the user's answer A (no new question).
- T-250: risky.py printed RISKY on df4e4cc (deletes in setMonth); Reviewer T-255 placed after fix T-253, Tester T-254 after the Reviewer.
- T-255 finding 3 (saving a month holding a YAML anchor throws note_unsafe; nothing written, no loss; maybe older than T-250) goes to REPORT needs-your-look, no Task. Finding 4 (box half not guarded by vitest) covered by e2e money specs in T-254.
- T-257 optional findings (inline merge map, alias behind an inline map: no notice, counts nowhere, bytes kept; self-loop file on screens not checked) go to REPORT needs-your-look, no third code round (Reviewer advised against).
- T-252 choice (team tooling, decided by Orchestrator): fix Task with no Problem counts as unknown and never warns; Orchestrator always passes --problem. Unit tests timed out when run beside a Tester's e2e: avoid running a Coder commit hook beside e2e.
- T-259 marked spawned by mistake while the Tester role was busy with T-258 (one agent per role); reset to todo; spawned count is 1 high.
- T-258 stress: 5 afterEach timeouts in person.spec.ts :341/:356/:365 under 6 workers, run beside T-252's commit-hook vitest (load). Judged by the Orchestrator's full check on the final commit; if they fail there, a new Task.
- Orchestrator full check on ff15e76 (nothing else running): part1 exit 1 (2 vitest timeouts: money-reading.test.ts:98 seeded test 5000ms, fake-church-lists.test.ts:12 30000ms; 763/765), part2 exit 1 (people.spec.ts:38 birthday tile: 'Đỗ Thị Sinh Nhật' not visible; 70 passed). Check 9 not passed. Logs evidence/orchestrator-final/.
- T-261: Coder blocked by low PC memory, not a code fault; user freed memory, Orchestrator's check:part1 on a2968eb green. Done checks 2 passes by evidence; 9 still waits on part2 (T-262).
- Orchestrator full check on 5bc92b4 green (part1 71, part2 71). Done check 9 has evidence.
