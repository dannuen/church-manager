# BOARD

Goal: see GOAL.md (plan 7 of 11: Money / Tài chính)
Team version: 0.2.4

Counts: Tasks created 22 of cap 60 | fix Tasks 3 | blocked 0 | teammates spawned 21

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (last was T-202), so handbacks never collide. Handbacks stay in `handbacks/`, evidence in `evidence/`.

## Tasks

### T-203 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Plan Task for plan 7 (Money). Update PLAN.md and QUICKSTART.md from GOAL.md, docs/plans/2026-11-28-vault-app-7-money.md and design spec sections 2 and 6.8. No app code.
- Handback: handbacks/T-203.md (commit 3f248e5; Packages none; Open questions 3, asked the pastor)

### T-204 Money rules
- Role: coder
- Status: done
- Blocked by: T-203
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Decisions for plan 7; it wins over the build plan where they differ), then GOAL.md and docs/plans/2026-11-28-vault-app-7-money.md. Stories US1, US3. Build plan Task 1: src/core/money.ts and tests/core/money.test.ts. Finished: the named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-204.md (commit af7b336; risky.py: RISKY)

### T-205 Money page and graph
- Role: coder
- Status: done
- Blocked by: T-211
- Done checks served: 2, 3, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Decisions for plan 7; it wins over the build plan where they differ), then GOAL.md and docs/plans/2026-11-28-vault-app-7-money.md. Story US1. Build plan Task 2: Money page, MoneyChart with 4 remembered toggles, fake church Tai chinh years, tests/e2e/money.spec.ts, fullscreen.spec.ts and nav.spec.ts changes from PLAN decision 15. Finished: the named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-205.md (commit 76f6cc7; risky.py: RISKY)
- Note: from T-208 and T-211: a Thu/Chi box still holding a warned value (e.g. 52400000.5) must be refused with MONEY_AMOUNT so a note-only save cannot drop the number (add one e2e case). Also check that saving only a note on a month with a line 'thu: 500.000   # c' does not drop the comment or rewrite the number; fix if cheap, else say so in the Handback.

### T-206 Money tile
- Role: coder
- Status: done
- Blocked by: T-213
- Done checks served: 4, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Decisions for plan 7; it wins over the build plan where they differ), then GOAL.md and docs/plans/2026-11-28-vault-app-7-money.md. Story US2. Build plan Task 3: MoneyTile and tests/e2e/money-tile.spec.ts, tile works from 1x1. Finished: the named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-206.md (commit ec35b88; risky.py: NOT RISKY)

### T-207 Year-end report
- Role: coder
- Status: done
- Blocked by: T-219
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (Decisions for plan 7; it wins over the build plan where they differ), then GOAL.md and docs/plans/2026-11-28-vault-app-7-money.md. Story US3. Build plan Task 4: report page, Luu bao cao, tests/e2e/money-report.spec.ts, fullscreen.spec.ts. npm run check:full must pass and opening then closing the app leaves a git-committed fake church unchanged. Finished: the named tests pass, npm run check passes, QUICKSTART.md says what you really saw, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-207.md (commit aca015c; risky.py: RISKY)

### T-208 Review money rules
- Role: reviewer
- Status: done
- Blocked by: T-204
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Review commit af7b336 (src/core/money.ts, tests). Read CONSTITUTION.md and PLAN.md first.
- Handback: handbacks/T-208.md (pass; note for T-205)

### T-209 Test money rules
- Role: tester
- Status: done
- Blocked by: T-208
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Prove Done check 1: npx vitest run tests/core/money.test.ts, and that the tests cover each sentence of the check.
- Handback: handbacks/T-209.md (FAIL check 1: unquoted 500.000 counted as 500)

### T-210 Fix: hand-typed decimal counted silently
- Role: coder
- Status: done
- Blocked by: T-209
- Done checks served: 1
- Tags: -
- Fix of: T-204
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-209.md finding 1. A year file read through parseNote then parseYear counts unquoted thu: 500.000 as 500, 52.000 as 52, 52400000.0 as 52400000, with no warning (YAML drops the written text). Fix so any hand-typed number written with a decimal point and not readable as dot-grouped whole dong by the PLAN decision 2 reading rule gives no silent wrong amount: warned and not counted, or read as PLAN says. 500.000 must never count as 500. Saving another month must leave the written text byte for byte. Add tests that start from YAML text. Do not change how other note types are read. Finished: npx vitest run tests/core/money.test.ts and npm run check pass, one local commit with the Task ID, Handback written.
- Handback: handbacks/T-210.md (commit 0c18c63; risky.py: NOT RISKY)

### T-211 Re-test money rules
- Role: tester
- Status: done
- Blocked by: T-210
- Done checks served: 1
- Tags: -
- Fix of: -
- What to do: Re-run Done check 1 including handbacks/T-209.md finding 1 (evidence/T-209/probe.test.ts).
- Handback: handbacks/T-211.md (pass; check 1 pass; 3 minor rare findings)
- What: Re-run Done check 1, including handbacks/T-209.md finding 1. Expected now (commit 0c18c63): dot-grouped whole dong such as 500.000 counts as 500000 (the same reading as a typed box, consistent with 52.400.000); real decimals (52400000.0, 1.5, 52.4) are warned and not counted; saving another month keeps the written text byte for byte.

### T-212 Review money page
- Role: reviewer
- Status: done
- Blocked by: T-205
- Done checks served: 2, 3
- Tags: -
- Fix of: -
- What to do: Review commit 76f6cc7.
- Handback: handbacks/T-212.md (changes needed: 2 data-loss findings)

### T-213 Test money page and graph
- Role: tester
- Status: done
- Blocked by: T-215
- Done checks served: 2, 3
- Tags: -
- Fix of: -
- What to do: Use the Tai chinh page like a person; Done checks 2 and 3.
- Handback: handbacks/T-213.md (pass; checks 2, 3; 6 minor)

### T-214 Fix: silent overwrite and silent delete on money save
- Role: coder
- Status: done
- Blocked by: T-212
- Done checks served: 2
- Tags: -
- Fix of: T-205
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-212.md findings 1 and 2. (1) MoneyPage.svelte about line 105: after a save, move only the drafts that stood on the copy this save started from, so a row typed before an outside edit is still refused with note_changed. (2) money.ts setMonth: a hand-typed bare month value (thang '01': 500000) must not be deleted by a note-only save: refuse with MONEY_SHAPE. Move the proof tests in evidence/T-212 into tests/. Finished: tests, npm run check and money e2e pass, one commit with the Task ID, Handback.
- Handback: handbacks/T-214.md (commit 45ca895)

### T-215 Re-review money page fix
- Role: reviewer
- Status: done
- Blocked by: T-214
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: Review the T-214 commit against handbacks/T-212.md.
- Handback: handbacks/T-215.md (pass)

### T-216 Harden flaky ministries e2e test
- Role: coder
- Status: cancelled
- Blocked by: T-207
- Done checks served: 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. tests/e2e/ministries.spec.ts:274 (fails at line 293) fails now and then in full e2e runs (see handbacks/T-205.md, T-214.md) and passes alone. Fix the wait in the test, or the app if it is a real race; do not weaken what it checks. Finished: npm run check:full passes twice in a row, one commit with the Task ID, Handback.
- Handback: -
- Note: Race already fixed (test only) in aca015c by T-207; the check 6 run repeats the full suite.

### T-217 Test money tile
- Role: tester
- Status: done
- Blocked by: T-206
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: Use the money tile like a person; Done check 4.
- Handback: handbacks/T-217.md (FAIL: 2 major)

### T-218 Fix: tile amounts cut off; QUICKSTART path
- Role: coder
- Status: done
- Blocked by: T-217
- Done checks served: 4
- Tags: -
- Fix of: T-206
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-217.md findings 1 and 2. (1) Money tile: no amount up to 999.999.999.999 d is ever cut with an ellipsis or overflows, at 1x1 and 1x2, widths 1280 to 3840 (shrink or stack; theme.css .money-kpis dd). Add an e2e case. (2) QUICKSTART.md line 62: replace with exactly: 3. In Obsidian (or any editor) add December's `thu` and `chi` to `Tài chính\2026.md` and save. Finished: money-tile e2e and npm run check pass, one commit with the Task ID, Handback.
- Handback: handbacks/T-218.md (commit 43b7422; risky.py: NOT RISKY)

### T-219 Re-test money tile
- Role: tester
- Status: done
- Blocked by: T-218
- Done checks served: 4
- Tags: -
- Fix of: -
- What to do: Re-run Done check 4 and handbacks/T-217.md findings 1 and 2.
- Handback: handbacks/T-219.md (pass; check 4)

### T-220 Review year report
- Role: reviewer
- Status: done
- Blocked by: T-207
- Done checks served: 5
- Tags: -
- Fix of: -
- What to do: Review commit aca015c.
- Handback: handbacks/T-220.md (pass; 2 optional)

### T-221 Test year report and check 6
- Role: tester
- Status: done
- Blocked by: T-220
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- What to do: Done checks 5 and 6.
- Handback: handbacks/T-221.md (pass; checks 5, 6)

### T-222 Final review pass
- Role: reviewer
- Status: done
- Blocked by: T-221
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Final pass and converge check over plan 7.
- Handback: handbacks/T-222.md (pass; converged)

### T-223 Retro tooling fixes
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Retro fixes the user approved 2026-12-06: e2e screenshots out of evidence/, check:part1/part2 scripts, split PLAN.md by plan, text check for control characters
- Handback: handbacks/T-223.md

### T-224 Review retro tooling
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Review commit adb7556 (T-223 tooling), flagged RISKY for child_process
- Handback: handbacks/T-224.md

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-204 and later wait for the pastor's answers to PLAN.md Open questions 1-3.
- Pastor accepted all 3 recommended answers to PLAN.md open questions (GOAL.md Clarifications); T-204 unblocked.
- T-210: plain hand-typed 500.000 in a year file counts as 500.000 dong (same reading as a typed box); mention in REPORT.
- T-211 minor findings (for REPORT): YAML aliases still miscount silently; a bare-number month warning shows 500 not 500.000; saving a month can drop a # comment on a rewritten plain number.
- T-205: ministries.spec.ts:293 failed once in 2 full e2e runs (not money code, passed 3/3 alone); fullscreen.spec.ts long-line rule now skips svg.
- T-213 minor (for REPORT): bare-value warning wording wrong; amounts of 11+ digits clipped in the box; year picker blank if file deleted outside; focus lost after keyboard save; Chi bar and small label contrast low (design step D3).
- T-217 minor (for REPORT): broken year file shows as 'not entered' on tile; warned value has no warning on tile; double-click Nhap ngay loses focus; tile graph has no legend; contrast. Seen in passing, not money: Nguoi tile red rule over number and Ban Chap su 'Xem tat ca' squashed at 1280.
- Goal reached 2026-12-06; REPORT.md written.
- T-223: user approved retro fixes after the Goal was reached; team files updated to 0.2.5.
- T-223: kept the two control-character repairs in goals/*/BOARD.md. No Tester Task after T-224: tooling only, no screen to use.
- T-224 pass. Optional, not fixed: md-control stops on a deleted-but-unstaged .md; does not catch invalid UTF-8.
