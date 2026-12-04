# GOAL

Status: reached (2026-12-04)

Team version: 0.2.3

Task cap: 60

## Outcome

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds **plan 6 of 11: Care / Thăm viếng**. The pastor can log visits, flag who needs a visit and why, set how many visits a week, and see "Thăm tuần này" on the dashboard.

Full design (approved by the user 2026-11-27): `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5 Week, §6.7)

Task-by-task build plan (the source of truth for every Task): `docs/plans/2026-11-28-vault-app-6-care.md`

Earlier Goals: `goals/` (plans 1, 3, 4, 5).

## User stories

### US1 (P1) VISIT LOG AND "CẦN THĂM" FLAG
- Why it matters: the pastor needs to remember who was visited and who needs a visit.
- Given a person or family, when the pastor flags them or logs a visit, then the flag and the visit show on their page and on the Thăm viếng page.

### US2 (P2) WEEKLY PLAN ON THE DASHBOARD
- Why it matters: the pastor wants to see who to visit this week.
- Given a weekly number set in Cài đặt, when the pastor opens the dashboard, then "Thăm tuần này" shows the names and the progress.

### US3 (P3) THREE SMALL FIXES FROM PLAN 5
- Why it matters: they were reported as unfinished edges.
- Given the fixes, when the pastor uses the Chấp sự tile, `Quay lại` and `Sửa ngày`, then they behave as expected.

## Done checks

1. Care rules: flagged first, then longest without a visit, never visited before visited; week is Monday to Sunday; pool is Inside plus Thân hữu; a family visit counts for its members and a member visit for the family; a future or bad date is ignored.
   - Story: US1, US2
   - How to check: `npx vitest run tests/core/care.test.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-178.md, evidence/T-178/care-test.log (commit b03f59c)
2. Cài đặt page: `Số lần thăm mỗi tuần` (1 to 20) and `Tính theo` (`Người` / `Gia đình`), kept after restart; a broken settings file is moved aside, never overwritten, and the page says so.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/settings.spec.ts`.
   - Who checks: team
   - You will see: a new Cài đặt page.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-189.md (commit 49d82e9)
3. Flag: `Đánh dấu cần thăm` with `Bệnh`, `Mới đến`, `Ngưng nhóm` or free text, `Bỏ đánh dấu`; the Thăm viếng page lists flagged people and families with the reason.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/care.spec.ts`.
   - Who checks: team
   - You will see: the flag on person and family pages and the new Thăm viếng page.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-180.md (commit 2c0ada1)
4. `Ghi lần thăm`: date, who was visited, who went along, kind, short note; clears the flag unless `Giữ đánh dấu`; a visit to one family member also takes the family's mark off, and when counting by family a visit to the family takes its current members' marks off, both unless `Giữ đánh dấu`; a second visit the same day makes its own file; person and family pages list visits newest first; a log line is written; a private note stays out of the church folder.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/care.spec.ts`; read the files.
   - Who checks: team
   - You will see: the visit form and the visit lists.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-199.md (walk-through, commit 0443d7c), T-201.md (commit 4f4746c)
5. Tile "Thăm tuần này": progress such as 1/2, this week's names (flagged first with reason), `Ghi lần thăm` beside each, `Để tuần sau` swaps in the next name for this week only; resets on Monday without restarting the app.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/care-week.spec.ts`; screenshot.
   - Who checks: team
   - You will see: a working dashboard tile.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-191.md; rerun handbacks/T-201.md (commit 4f4746c)
6. Three fixes: the Chấp sự tile uses the same wording as its page when all terms have ended; `Quay lại` from a person keeps the People filter; pressing `Sửa ngày` again while a rename is stuck never leaves a term file with the wrong name.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/bcs.spec.ts tests/e2e/deacon-mark.spec.ts`.
   - Who checks: team
   - You will see: the corrected tile wording and kept filter.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-194.md (commit e803c45)
7. All tests and the type check pass, every new page is in the full-screen test (1280 to 3840 wide), the fake church has 300 visits over 2 years and 12 flags, and opening and closing the app on a git-committed fake church leaves it unchanged.
   - Story: US1, US2, US3
   - How to check: `npm test`, `npm run e2e`, type check, `git status` on the fake church.
   - Who checks: team
   - You will see: nothing on screen; the results go in the report.
   - Status: pass
   - Date: 2026-12-04
   - Evidence: handbacks/T-201.md (commit 4f4746c)

## Edge cases

- Weekly number larger than the pool: shows everyone once.
- A Thân hữu with no family in family mode counts as one.
- No visits yet, or an empty church.
- A visit file edited by hand with a bad or future date: listed with a warning.

## Assumptions

- The three plan 5 fixes are included, as the plan 5 report recommended.
- New pages reuse the look the existing pages have now; the full design step (D3) comes after plan 7.
- A dashboard layout saved before may need `Sửa bố cục` to show the tile.

## Out of scope

- Money, documents, history, photos, roster, handover (plans 7 to 11).
- Reminders or messages sent outside the app.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Stack: Electron + TypeScript + Svelte 5. No new package.
- Every write goes through the existing safe-write bridge.
- Fake church only, in a temp folder outside OneDrive.
- Task ids continue from T-172.

## Clarifications

### 2026-12-03
- Q: Approve this goal, with nothing special to add for this app? -> A: "yes" (the pastor).

## Changes

- 2026-12-03: GOAL drafted from the approved build plan 6 and design §6.7.
- 2026-12-04: pastor said "yes" to option A: a visit to one family member takes the family's mark off (and the reverse when counting by family) unless `Giữ đánh dấu`. Check 4 changed and reset; Goal reopened.
