# GOAL

Status: reached (2026-12-06)

Team version: 0.2.4

Task cap: 60

## Outcome

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds **plan 7 of 11: Money / Tài chính**. The pastor can type each month's Thu and Chi with a note, see a graph, see the money tile on the dashboard, and save a year-end report.

Full design (approved by the user 2026-11-27): `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§2 money rule, §6.8)

Task-by-task build plan (the source of truth for every Task): `docs/plans/2026-11-28-vault-app-7-money.md`

Earlier Goals: `goals/` (plans 1, 3, 4, 5, 6).

## User stories

### US1 (P1) MONTHLY THU AND CHI
- Why it matters: the pastor needs to keep the church's monthly money numbers and what happened that month.
- Given a year, when the pastor types a month's Thu, Chi and note and presses `Lưu`, then the table, totals and graph show them, and they are still there after a restart.

### US2 (P2) MONEY ON THE DASHBOARD
- Why it matters: the pastor wants to see this month at a glance.
- Given the dashboard, when the pastor opens it, then the money tile shows this month's Thu, Chi, Còn lại and a small graph.

### US3 (P3) YEAR-END REPORT
- Why it matters: the pastor needs a report of the year to show and keep.
- Given a year with data, when the pastor opens `Báo cáo năm` and presses `Lưu báo cáo`, then the report is on screen and saved in the church folder.

## Done checks

1. Money rules: whole dong only; `52.400.000` and `52 400 000` are read, letters, decimals and negatives are refused; a month with no data is left out of the averages; editing one month leaves every other month's text unchanged; a decimal typed by hand is warned about and not counted.
   - Story: US1, US3
   - How to check: `npx vitest run tests/core/money.test.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-211.md, evidence/T-211/
2. Money page: year picker with `Năm mới`; a 12-month table, each month saved on its own row with a note; Tổng thu, Tổng chi, Còn lại; bad input shows `Hãy nhập số tiền bằng đồng, ví dụ 52400000` and saves nothing; each save writes a log line.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/money.spec.ts`; read the files.
   - Who checks: team
   - You will see: a new Tài chính page.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-213.md, evidence/T-213/
3. Graph: Thu and Chi bars per month and two average lines, with 4 toggles (`Thu`, `Chi`, `TB Thu`, `TB Chi`) that are remembered after restart.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/money.spec.ts`; screenshot.
   - Who checks: team
   - You will see: the graph on the Tài chính page.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-213.md, evidence/T-213/
4. Money tile: this month's Thu, Chi, Còn lại and a small graph; a month with no data shows `Chưa nhập tháng N` and `Nhập ngay`; a change to the year file from outside shows within 2 seconds.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/money-tile.spec.ts`; screenshot.
   - Who checks: team
   - You will see: a working money tile.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-219.md, evidence/T-219/
5. Year-end report: totals, month table, graph, month notes and comparison with last year (only when last year has data); `Lưu báo cáo` writes `Tài chính/Báo cáo <năm>.md` and one log line; saving again with no change writes nothing; the year file is untouched.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/money-report.spec.ts`; read the saved file.
   - Who checks: team
   - You will see: the report page and a new file in the church folder.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-221.md, evidence/T-221/
6. All tests and the type check pass, every new page is in the full-screen test (1280 to 3840 wide), the fake church has 2025 (12 months) and 2026 (Jan to Nov) with 4 month notes, and opening and closing the app on a git-committed fake church leaves it unchanged.
   - Story: US1, US2, US3
   - How to check: `npm run check:full`; `git status` on the fake church.
   - Who checks: team
   - You will see: nothing on screen; the results go in the report.
   - Status: pass
   - Date: 2026-12-05
   - Evidence: handbacks/T-221.md, evidence/T-221/

## Edge cases

- A year with no data, or an empty church.
- A hand-typed number as text (`"52.400.000"`) is read; a decimal is warned about and never rewritten unless the pastor edits that month.
- The pastor's own lists, links and sub-headings under a month stay as typed.

## Assumptions

- Monthly totals only, no single items; one file per year.
- Pages have plain look for now; the design step D3 comes after this plan.
- Money totals and month notes are kept in the church folder, as the approved design says.
- A dashboard layout saved before may need `Sửa bố cục` to show the tile.
- Plan 6's small known faults are not fixed in this Goal.

## Out of scope

- Documents, history, photos, roster, handover (plans 8 to 11).
- Line-by-line bookkeeping, receipts, bank links, export to Excel or print.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Stack: Electron + TypeScript + Svelte 5. No new package (the graph is drawn by hand).
- Every write goes through the existing safe-write bridge.
- Fake church only, in a temp folder outside OneDrive.
- Task ids continue after the last plan 6 Task.

## Clarifications

### 2026-12-05
- Q: Approve this Goal, with no special rule to add for it? -> A: "yes" (the pastor).
- Q: Is `Còn lại` only Thu minus Chi of that month or year, with no balance carried from earlier years? -> A: "yes" (the pastor).
- Q: When a Thu or Chi box is emptied and saved, remove the number without asking? -> A: "yes" (the pastor).
- Q: When a different year report is already saved, ask before replacing it? -> A: "yes" (the pastor).
- Note: the pastor first answered "1", then answered "yes" to all three; no balance is carried over.

## Changes

- 2026-12-05: GOAL drafted from the approved build plan 7 and design §6.8.
