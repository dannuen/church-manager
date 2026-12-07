# GOAL

Status: reached

Team version: 0.2.5

Task cap: 60

## Outcome

Check, and fix where needed, the money work built in commit `5ebfdbd` (no Task ID): tiền đầu kỳ / cuối kỳ carried from month to month, separate funds (Quỹ) and Gộp quỹ, and how they show on the Tài chính page, the year report and the dashboard tile. Nothing new is added. The pastor must be able to trust the balances and never lose money numbers or notes.

Earlier Goal this builds on: `goals/2026-12-06-plan-7-money/` (plan 7 of 11, reached). Design: `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§2 money rule, §6.8). What was built: `PLAN.md` ("Money balances and funds") and the commit message of `5ebfdbd`.

## User stories

### US1 (P1) BALANCE CARRIES FROM MONTH TO MONTH
- Why it matters: the pastor needs each month to start with the money the month before ended with.
- Given a year with Thu and Chi in several months, when the pastor opens Tài chính, then every month shows Đầu kỳ, Thu, Chi, Gộp quỹ and Cuối kỳ, and each Đầu kỳ equals the month before's Cuối kỳ (tháng 1 takes tháng 12 of last year; the very first month with data starts at 0 unless he types a number).
- Given he types an Đầu kỳ that does not match, when he saves, then it is saved, it carries on, and the page names the month and the gap.

### US2 (P2) SEPARATE FUNDS AND GỘP QUỸ
- Why it matters: the pastor keeps money for one purpose (for example a Christmas event) apart from the main fund, and joins it back when the purpose ends.
- Given the Tài chính page, when he adds a fund and types Thu and Chi lines, then the fund adds them up on its own.
- Given a fund with money left, when he presses Gộp quỹ and picks a date and a target, then the fund closes and its remainder joins Quỹ Tự trị (or another open fund) in the month of that date.

### US3 (P3) REPORT AND DASHBOARD SHOW THE BALANCES
- Why it matters: the year report and the dashboard must tell the same story as the page.
- Given a year with balances and funds, when he opens Báo cáo năm or the dashboard, then the report shows Đầu kỳ, Cuối kỳ and Các quỹ khác, and the money tile shows Cuối kỳ.

## Done checks

Each check is something the user could see working. Status is `not checked`, `pass`, `fail` or `needs your look`. A `pass` with no evidence does not count.

1. Balance rules: đầu kỳ = cuối kỳ of the month before; tháng 1 = tháng 12 of last year; first month with no earlier data starts at 0; cuối kỳ = đầu kỳ + thu − chi + gộp quỹ; a typed đầu kỳ or cuối kỳ wins and carries on; a mismatch is a warning naming the month and the gap, never a refusal; only whole đồng.
   - Story: US1
   - How to check: `npx vitest run tests/core/money.test.ts`, plus the Reviewer reading `ledger` in `src/core/money.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: commands re-run by the Orchestrator 2026-12-06 at 181ce90: `npx vitest run tests/core/money.test.ts tests/core/funds.test.ts` 40 passed; Reviewer reading of `ledger`/`chainYears`/`keepMoneyText`: `handbacks/T-248.md`; screen proof: `handbacks/T-232.md`, `T-244.md`, `T-247.md`
2. Fund rules: a fund's balance = its Thu − Chi + what was merged into it; Gộp quỹ closes the fund and sends its whole remainder to Quỹ Tự trị or another open fund; a fund with money left cannot be closed without a target; a closed fund refuses edits; a loop made by hand-editing (A into B into A) does not hang or count money twice; only the merged fund's own file is written.
   - Story: US2
   - How to check: `npx vitest run tests/core/funds.test.ts`, plus the Reviewer reading `src/core/funds.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: `tests/core/funds.test.ts` 40 passed (Orchestrator re-run); loop, early day, unknown name, bad merge day: `handbacks/T-229.md`, `handbacks/T-237.md`; Reviewer: `handbacks/T-248.md`
3. Money page balances: the 12-month table shows Đầu kỳ, Thu, Chi, Gộp quỹ, Cuối kỳ; December carries into next January; a typed Đầu kỳ that does not match shows `Đầu kỳ tháng 3 là … nhưng cuối kỳ tháng 2 là …, lệch … đ.` and `Dùng số tính` clears it; saving one month leaves every other month's text and notes as they were; a year file with a broken shape is not written over.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/money.spec.ts`, then the Tester uses the page by hand on the fake church.
   - Who checks: team
   - You will see: the table with five money columns, the mismatch sentence with the gap, and a screenshot of each.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: `handbacks/T-232.md`, `T-237.md`, `T-240.md`, `T-244.md`, `T-247.md` (hand runs on the fake church, screenshots in `evidence/T-232/`, `T-240/`, `T-244/`, `T-247/`); `npx playwright test tests/e2e/money.spec.ts` 23 passed (T-247)
4. Funds page: `Thêm quỹ` makes a fund; a name already used, or `Quỹ Tự trị`, is refused with a plain sentence and nothing is overwritten; Thu or Chi lines (only one of the two per line, a valid date) add up; `Gộp quỹ` moves the remainder into Quỹ Tự trị in the month of the chosen date and the main table shows `Gộp từ quỹ …`; a merged fund shows no edit boxes and is hidden until `Quỹ đã gộp`; every change writes a log line.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/money.spec.ts`, then the Tester uses the page by hand.
   - Who checks: team
   - You will see: the fund list, a fund's lines and total, the merge, and the `Gộp từ quỹ` line in the main table, with screenshots.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: `handbacks/T-237.md`, `evidence/T-237/` (41 hand asserts, 0 failed, screenshots); `money.spec.ts` 23 passed; Gộp quỹ and fund warnings: `handbacks/T-229.md`
5. Year report: `Báo cáo năm` shows Đầu kỳ, Cuối kỳ, the Gộp quỹ column and `Các quỹ khác` (each fund with Thu, Chi, left and its state); `Lưu báo cáo` saves it as `Tài chính/Báo cáo <năm>.md`; saving again with no change writes nothing; the report matches the page's numbers.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/money-report.spec.ts`, then the Tester compares the report with the page.
   - Who checks: team
   - You will see: the report on screen, the saved file text, and a screenshot.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: `handbacks/T-232.md` and `T-247.md` (report vs page, `evidence/T-232/*-report-*.png`); `money-report.spec.ts` green in `check:part1` 71 passed (Orchestrator run 2026-12-06)
6. Dashboard tile: the money tile shows Cuối kỳ next to this month's Thu, Chi and Còn lại, without cutting any amount, and matches the page.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/money-tile.spec.ts`, then the Tester opens the dashboard.
   - Who checks: team
   - You will see: the tile with Cuối kỳ and a screenshot.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: `handbacks/T-232.md` (tile with Cuối kỳ and Còn lại at 1280/1920/3840, `evidence/T-232/D-tile-*.png`) and `T-247.md`; `money-tile.spec.ts` green in `check:part1` 71 passed (Orchestrator run)
7. Nothing broke: the whole check passes (`npm run check:part1` and `npm run check:part2`, both green), the earlier plan 7 checks still hold, and every page still fits full screen from 1280 to 3840 wide. The final Reviewer pass finds no must-fix against `CONSTITUTION.md`.
   - Story: US1, US2, US3
   - How to check: `npm run check:part1`, then `npm run check:part2`, then the final review.
   - Who checks: team
   - You will see: nothing new on screen; green runs and the review Handback.
   - Status: pass
   - Date: 2026-12-06
   - Evidence: Orchestrator runs 2026-12-06 at 181ce90: `npm run check:part1` 71 passed, `npm run check:part2` 71 passed, `npx playwright test tests/e2e/fullscreen.spec.ts` 1 passed (fund view included, `handbacks/T-230.md`, `T-237.md`); final Reviewer pass `handbacks/T-248.md`: pass, converged yes

## Edge cases

- A fund file or year file edited by hand in Obsidian with the money part in a wrong shape: the app does not write over it and says so in plain words.
- A fund with a negative remainder, or a remainder of exactly 0.
- Merge date earlier than the fund's last line, or in a year with no year file yet.
- Two funds merged into each other by hand-editing.
- A fund name with Vietnamese letters, spaces, or characters a file name cannot hold.
- A typed Đầu kỳ or Cuối kỳ with letters, a decimal or a negative number.
- Fake church only; never the pastor's real folder.

## Assumptions

- The Goal only checks and fixes what commit `5ebfdbd` built; it adds no feature. A gap the check finds in the pastor's wording is reported to him as a question, not built silently.
- The first month with no earlier data starts at 0 unless he types a number.
- A merged fund's remainder lands in the month of the merge date, and the merge is written only in the merged fund's file.
- The decimal-typed and comment-dropping notes from plan 7 (REPORT of plan 7) stay as they were unless this Goal's checks touch them.

## Out of scope

- New features, new pages, new money rules.
- Changing the stack or how money is saved (`Tài chính/<năm>.md`, `Tài chính/Quỹ/<tên>.md`).
- Anything outside the Tài chính pages, the report and the money tile.

## Constraints

- See CONSTITUTION.md for the rules every Task follows. Nothing special for this app (the pastor said "none", 2026-12-06).
- Work only on the fake church in a temp folder outside OneDrive.

## Clarifications

### 2026-12-06
- Q: Is the Goal "check the carry-over and funds work as built, fix what fails, add nothing new"? -> A: yes
- Q: First month with no earlier data starts at 0 unless a number is typed; typed number wins and carries on; mismatch is a warning naming month and gap? -> A: yes
- Q: Gộp quỹ closes the fund, remainder joins the target in the merge date's month, target required when money is left, written only in the merged fund's file? -> A: yes
- Q: Anything special for this app? -> A: yes (none)
- Q: Refuse a Gộp quỹ date earlier than the fund's last line, with a plain sentence? -> A: yes (new rule, asked 2026-12-06)
- Q: Bring back `Còn lại` (Thu − Chi) next to Cuối kỳ on the Tài chính page totals and on the dashboard tile? -> A: yes
- Q: Read a hand-typed `Quỹ Tự trị` in a fund's `chuyen_vao` as the main fund, and warn on any other unknown name? -> A: yes
- Q: After three fix rounds on hand-typed money values the app refuses, one more small fix Task for the two cases the third final review found (thousands dot like 120.000 in balances and fund lines; a refused Thu saved as 812347 after two Lưu), then retest and a fourth final review (option A)? -> A: A (asked 2026-12-06)

## Changes

<!-- dated lines: "2026-11-27: added check 4; reset check 2 to not checked" -->
- 2026-12-06: added rule from the pastor: a Gộp quỹ date earlier than the fund's last line is refused (check 2 and 4 now include it; both stay not checked).
- 2026-12-06: `Còn lại` comes back on the Tài chính page totals and the tile (the pastor said yes); checks 3 and 6 now include it; both stay not checked.
- 2026-12-06: a hand-typed `Quỹ Tự trị` in `chuyen_vao` is read as the main fund; any other unknown name shows a warning (the pastor said yes); checks 2 and 4 include it.
- 2026-12-06: new Goal started; the plan 7 Goal moved to `goals/2026-12-06-plan-7-money/`.
