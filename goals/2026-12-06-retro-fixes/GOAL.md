# GOAL

Status: reached
Team version: 0.2.5
Task cap: 25

## Outcome

"Fix all" (2026-12-06): fix everything the retro of the money-check Goal found, so the next Goal does not repeat it. The app must read every money number by one rule that a standing test guards, the flaky test must stop failing, and the team's own tools must catch money changes, count fix rounds per kind of problem, avoid duplicate full runs and keep Handbacks honest about the checks that ran. Nothing the pastor sees changes.

Earlier Goal: `goals/2026-12-06-money-check/` (reached). Retro findings: that Goal's `REPORT.md` and this file.

## User stories

### US1 (P1) ONE RULE FOR EVERY MONEY NUMBER
- Why it matters: the last Goal needed four fix rounds because the file reader and the page boxes read the same number two different ways.
- Given any money value (Thu, Chi, Đầu kỳ, Cuối kỳ, a fund line) written in a file or typed in a box, when the app reads it, then one core function decides what it is, and a standing test proves the page, report, tile and saves can never drop, rewrite or miscount it.

### US2 (P2) NO FLAKY TEST
- Why it matters: `tests/e2e/person.spec.ts:93` failed once in two full runs and cost re-runs each time.
- Given the full check, when it runs, then that test passes every time for the right reason.

### US3 (P3) TEAM TOOLS LEARN FROM THE RETRO
- Why it matters: the team's scripts and rules let money changes skip review, counted fix rounds per Task instead of per problem, ran the 8-minute check several times per commit, and let a Handback say "no tests ran" when the commit hook ran 539.
- Given the next Goal in any project, when the team works, then these four gaps are closed.

## Done checks

1. One money-reading rule: a single function in `src/core/` decides how a money value reads, separately for "written in a file" and "typed in a box"; every place that reads money (year file, fund file, page boxes, fund view boxes, report, tile, saves) calls it; no other code parses a money string.
   - Story: US1
   - How to check: the Reviewer reads `src/core/` and greps `src/` for every money parse call; `npx vitest run tests/core/`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-250.md, T-255.md, T-257.md, T-260.md (grep of src/, 576 core tests)
2. Standing class test: the Reviewer's probe (`evidence/T-248/class-probe.test.ts`, 159 cases) lives in `tests/core/` as a property test over every money field and both sources, and runs in `npm run check` (so the pre-commit hook blocks a regression). Made to fail on purpose once (red), then green.
   - Story: US1
   - How to check: `npm run check`; the Coder's red-then-green log.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: tests/core/money-reading.test.ts; evidence/T-250/red.log, green.log; evidence/T-261/red-*.log; handbacks/T-260.md
3. Nothing the pastor sees changed: every money behaviour of the last Goal still holds (refused decimals in a file such as `812.347`, `120.000` read as thousands in a file and a box, `812.347` typed in a box saves as 812347, `Dùng số tính` and `Lưu` never drop a refused value).
   - Story: US1
   - How to check: `npx playwright test tests/e2e/money.spec.ts money-report.spec.ts money-tile.spec.ts`, plus the proofs in `evidence/T-238/`, `T-242/`, `T-245/` (playwright configs), plus the Tester by hand on the fake church.
   - Who checks: team
   - You will see: the Tài chính page exactly as before.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-254.md (money specs 34/34, T-238/242/245 proofs); handbacks/T-257.md; alias answer A
4. Flaky test fixed: the cause of the `person.spec.ts:93` failure is named and fixed (no blind retry), and the test passes 20 runs in a row.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/person.spec.ts:93 --repeat-each=20`; the Coder's Handback names the cause.
   - Who checks: team
   - You will see: nothing on screen; 20 passes.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-251.md, T-258.md (person.spec.ts:93 20/20)
5. Risk script sees money: `risky.py` prints RISKY for a commit that touches a path the project lists as risky (this project lists `src/core/money.ts`, `src/core/funds.ts`, `src/core/note.ts`), read from a file in the project, so other projects keep working; it also accepts a bare commit (`risky.py --repo . 181ce90`). Its own tests cover both.
   - Story: US3
   - How to check: `python ~/.claude/agent-team/scripts/risky.py --repo . 181ce90` prints RISKY; `python ~/.claude/agent-team/scripts/test_team_scripts.py` passes.
   - Who checks: team
   - You will see: nothing on screen; RISKY and green tests.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-259.md; T-260.md (risky.py RISKY on 181ce90, 9 script tests OK)
6. Fix rounds counted per kind of problem: a fix Task carries a "Problem" field naming its kind; `board.py` counts fix Tasks per Problem and prints a warning when one Problem reaches `fix_task_limit`; the Orchestrator soul and TEAM-RULES say the limit is per Problem.
   - Story: US3
   - How to check: `board.py --help`; its tests; read `~/.claude/agents/orchestrator.md` and `~/.claude/agent-team/TEAM-RULES.md`.
   - Who checks: team
   - You will see: nothing on screen.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-259.md; T-260.md (board.py --problem, souls, TEAM-RULES)
7. One full check per final commit: TEAM-RULES and the Tester and Coder souls say a Tester runs only the specs for its own checks, and the full check (`check:part1` and `check:part2`) is run once on the final commit by the Coder (its commit) and once by the Orchestrator before judging the Goal.
   - Story: US3
   - How to check: read `TEAM-RULES.md`, `~/.claude/agents/tester.md`, `coder.md`, `orchestrator.md`.
   - Who checks: team
   - You will see: nothing on screen.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-259.md; T-260.md (TEAM-RULES, tester/coder/orchestrator souls)
8. Honest Handbacks: the Handback rule in TEAM-RULES and the Coder soul ask for a line "Checks the commit hook ran:" with the command and its result.
   - Story: US3
   - How to check: read `TEAM-RULES.md` and `~/.claude/agents/coder.md`.
   - Who checks: team
   - You will see: nothing on screen.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: handbacks/T-259.md; T-260.md
9. Nothing broke: `npm run check:part1` and `npm run check:part2` green; team script tests green; the final Reviewer pass finds no must-fix.
   - Story: US1, US2, US3
   - How to check: the two commands, `python ~/.claude/agent-team/scripts/test_team_scripts.py` and `test_trace_check.py`, then the final review.
   - Who checks: team
   - You will see: green runs.
   - Status: pass
   - Date: 2026-12-07
   - Evidence: evidence/orchestrator-final/part1-5bc92b4.log (71 e2e, 784 unit), part2-5bc92b4.log (71); handbacks/T-260.md (pass, converged)

## Edge cases

- A money value written as a YAML alias (`thu: *x`) or a YAML number type the app has never met: the one rule must decide it the same way everywhere (keep it as typed with a notice).
- A project with no risky-paths file: `risky.py` behaves exactly as today.
- An old BOARD.md with fix Tasks that have no Problem field: `board.py` still works and counts them under "unknown".

## Assumptions

- No money behaviour changes; this is a refactor plus tests. If the one rule forces a behaviour change, the Coder stops with a `blocked` Handback and I ask you.
- The team tools are edited in place (`~/.claude/agent-team/`, `~/.claude/agents/`) with a CHANGELOG line and a new ticket `17-retro-fixes.md` in `F:\Claudian Teams\.scratch\agent-team\issues\`, so tickets and souls stay in step. Team version goes to 0.2.6.

## Out of scope

- New app features; the open money questions (negative remainder, 0 left, tháng 1 sentence); the report wording findings from the last Goal.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Fake church only, in a temp folder outside OneDrive.
- Agents may edit `~/.claude/agents/{orchestrator,coder,tester,reviewer}.md` and `F:\Claudian Teams\.scratch\agent-team\issues\` for this Goal only (you said "fix all", 2026-12-06).

## Clarifications

### 2026-12-06
- Q: Fix every retro finding (one money rule plus standing test, flaky test, risk script, fix limit per problem, one full check per commit, honest Handbacks)? -> A: "Fix all"
- Q: Approve this Goal as written (9 checks, cap 25)? -> A: yes
- Q: (PLAN Open question 13) A money value written as a YAML alias (`thu: *x`): refuse it like any unreadable number (notice, counts nowhere, file text kept as written)? -> A: A (yes)
- Q: (PLAN Open question 14, decided by the Orchestrator, team tooling only) .team/risky-paths.txt also lists tests/core/money-reading.test.ts? -> A: yes

## Changes
