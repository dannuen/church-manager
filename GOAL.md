# GOAL

Status: reached

Team version: 0.2.2

Task cap: 60

## Outcome

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds **plan 5 of 11: Ministries (Ban ngành) + Ban Chấp sự**. The pastor can keep age and functional ministries with dated members and roles, see who has outgrown a ministry and move them, keep deacon terms with positions and history, and see current deacons marked wherever their name appears.

Full design (approved by the user 2026-11-27): `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5 Membership history, §6.5 Ministries, §6.6 Ban Chấp sự)

Task-by-task build plan (the source of truth for every Task): `docs/plans/2026-11-28-vault-app-5-ministries-bcs.md`

Earlier Goals: `goals/2026-11-27-plan-1-foundation/`, `goals/2026-11-29-plan-3-people-lists/`, `goals/2026-12-03-plan-4-families-chi-phai/`.

## User stories

### US1 (P1) MINISTRIES AND THEIR MEMBERS

- Why it matters: the pastor needs to see who serves in which ministry and in what role.
- Given the dashboard, when the pastor opens the Ministries page, then he sees age ministries (with age range) and functional ministries, each with a member count, and `Thêm ban` makes a new one.
- Given a ministry, when the pastor adds a person, changes a role or ends a membership, then the member table updates and the old entry is kept with its dates.

### US2 (P2) AGE SUGGESTION AND NEW-YEAR MOVE

- Why it matters: people grow out of age ministries.
- Given a person with a known age and no age ministry, when the pastor opens their page, then a suggested ministry shows with a button to add them.
- Given a member outside the ministry's age range, when the pastor opens the ministry, then an alert lists them with `Chuyển`.

### US3 (P2) BAN CHẤP SỰ TERMS

- Why it matters: deacons serve in terms, and the pastor must not miss the end of one.
- Given the Ban Chấp sự page, when a term is running, then it shows the members by position, and `Nhiệm kỳ mới` copies them into the next term.
- Given a term ending within a month, when the pastor looks at the dashboard, then he sees "Nhiệm kỳ sắp hết".
- Given past terms, when the pastor opens `Các đời Chấp sự`, then every deacon ever is listed with their terms.

### US4 (P3) DEACON MARK

- Why it matters: current deacons' names are highlighted everywhere.
- Given a current deacon, when their name appears in any list, then it carries the deacon mark; a former deacon has a small note on their own page only.

## Done checks

1. Ministry rules: suggestion by age, no suggestion for unknown age, out-of-range list, Move closes the old entry and opens a new one with the role back to Ban viên.
   - Story: US1, US2
   - How to check: `npx vitest run tests/core/ministries.test.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-143.md; handbacks/T-148.md
2. Ministries page and ministry page: age and functional ministries with member counts; `Thêm ban` asks name, kind and (age kind) range; member table (Họ tên, Vai trò, Tuổi); `Thêm người`, `Đổi vai trò`, `Rời ban`, `Sửa độ tuổi`. Age roles: Trưởng ban, Phó ban, Thư ký, Thủ quỹ, Ủy viên. Functional: only Trưởng ban.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/ministries.spec.ts`; screenshot.
   - Who checks: team
   - You will see: the two pages in plain style; the styled look comes later (design step D3).
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-144.md; handbacks/T-150.md; evidence/T-150/shots/
3. Out-of-range alert: an 18-year-old in Thiếu niên (12–17) shows under "1 người không còn trong độ tuổi"; `Chuyển` moves them (asking which when two ministries fit) and writes one log line; unknown age is never flagged.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/ministries.spec.ts`.
   - Who checks: team
   - You will see: the alert on the ministry page, gone after the move.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-151.md; handbacks/T-153.md; handbacks/T-152.md
4. Person page: section `Ban ngành` with current memberships and roles; a person with a known age and no age ministry shows "Gợi ý: <ban>" and `Thêm vào ban`.
   - Story: US1, US2
   - How to check: `npx playwright test tests/e2e/ministries.spec.ts`.
   - Who checks: team
   - You will see: the new section on the person page.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-151.md; handbacks/T-153.md; handbacks/T-152.md
5. Ban Chấp sự rules: current term, overlap warning, "ending soon" from one month before the end, missing Thư ký / Thủ quỹ, next term (2 years, same members).
   - Story: US3
   - How to check: `npx vitest run tests/core/bcs.test.ts`.
   - Who checks: team
   - You will see: nothing on screen; the tests pass.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-145.md; handbacks/T-155.md
6. Ban Chấp sự page and tile: members by position; "Chưa có Thư ký" / "Chưa có Thủ quỹ" when empty; the pastor can create the first term, change a term's dates, add a member, change a position and remove a member (it asks first); `Nhiệm kỳ mới` creates the next term; the dashboard tile shows the current term and the "Nhiệm kỳ sắp hết" line when due.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/bcs.spec.ts`; screenshot.
   - Who checks: team
   - You will see: the page and a new dashboard tile in plain style.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-155.md (view, tile, new term); handbacks/T-159.md (editing)
7. `Các đời Chấp sự` lists every deacon ever once, with their terms, newest first.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/bcs.spec.ts`.
   - Who checks: team
   - You will see: the history page.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-155.md; handbacks/T-157.md
8. Deacon mark: a current deacon's name is marked in the People table, a family member table and the Chi phái person view; the person page shows "Chấp sự (<term>)" or "Từng là Chấp sự"; filtering 1,000 people stays under 200 ms.
   - Story: US4
   - How to check: `npx playwright test tests/e2e/deacon-mark.spec.ts`.
   - Who checks: team
   - You will see: a plain mark on current deacons; its final look comes in D3.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-163.md; handbacks/T-165.md; handbacks/T-166.md
9. Safe saves: saving a ministry, term or person keeps unknown fields and past entries; a broken note is read-only; a note edited in Obsidian while a form is open is never silently overwritten; every change writes a log line.
   - Story: US1, US3
   - How to check: `npx playwright test tests/e2e/ministries.spec.ts tests/e2e/bcs.spec.ts`.
   - Who checks: team
   - You will see: the same warnings the family pages already use.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-150.md (ministries); handbacks/T-159.md (terms)
10. Fake church has 5 age ministries, 2 functional ministries, memberships for 80 % of Inside people with a known age, 3 members out of range, and 3 deacon terms with 9 to 11 deacons each.
    - Story: US1, US3
    - How to check: `npx vitest run` on the fake church tests; count the files.
    - Who checks: team
    - You will see: nothing on screen by itself.
    - Status: pass
    - Date: 2026-12-03
    - Evidence: handbacks/T-150.md (ministries); handbacks/T-155.md (terms)
11. All tests and the type check pass, every new page is in the full-screen test (1280 to 3840 wide), and opening and closing the app on a git-committed fake church leaves it unchanged.
    - Story: US1, US2, US3, US4
    - How to check: `npm test`, `npm run e2e`, type check, `git status` on the fake church.
    - Who checks: team
    - You will see: nothing on screen; the results go in the report.
    - Status: pass
    - Date: 2026-12-03
    - Evidence: handbacks/T-171.md; evidence/T-171/

## Edge cases

- A person with unknown age: no suggestion, never flagged, can be added by hand.
- Two age ministries with overlapping ranges.
- A term missing Thư ký or Thủ quỹ.
- Two terms whose dates overlap: the latest start wins and the page warns.
- No ministry or no term yet (empty church).
- Broken or hand-edited ministry and term notes.

## Assumptions

- The build plan has no step for creating the first term or editing a term's members. Check 6 adds it, because a real church could not use the page without it (added 2026-12-03).
- Screens stay plain; design step D3 (after plan 7) styles them.
- Renaming or deleting a ministry or a term is not in this Goal.
- The known plan 4 problems (date sanity checks, `Huỷ` dropping typed text, rename log lines) stay as logged.

## Out of scope

- Care, money, documents, history, photos, roster, handover (plans 6 to 11).
- The look of these screens (design step D3).
- Importing data from the old app.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Stack: Electron + TypeScript + Svelte 5. No new package.
- Every write goes through the existing safe-write bridge.
- Fake church only, in a temp folder outside OneDrive.
- Task ids continue from T-142.

## Clarifications

### 2026-12-03

- Q: Approve this goal, with nothing special to add for this app? -> A: "yes" (the pastor).

## Changes

- 2026-12-03: GOAL drafted from the approved build plan 5 and design doc. Approved by "yes" (the pastor, 2026-12-03).
