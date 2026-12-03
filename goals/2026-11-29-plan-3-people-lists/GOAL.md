# GOAL

Status: reached

Team version: 0.2.0

Task cap: 60

## Outcome

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds **plan 3 of 11: People + Lists**. The pastor can list, search, add and edit people (every field in spec §6.2), see each person's status and milestone timeline, convert a Thân hữu with "Tin Chúa", keep a private note per person in the Hub, and edit the lists (statuses, chức vụ, family roles, visit kinds). It also lays the shared ground every later plan uses: the note bridge, private notes, page navigation from the rail, and a shared note cache.

Full design (approved by the user 2026-11-27): `docs/specs/2026-11-27-markdown-vault-redesign-design.md`

Task-by-task build plan (the source of truth for every Task): `docs/plans/2026-11-28-vault-app-3-people-lists.md`

Earlier Goal (plan 1, foundation, reached 2026-11-28): `goals/2026-11-27-plan-1-foundation/`

## User stories

### US1 (P1) FIND AND SEE PEOPLE

- Why it matters: "the app is essentially compiling all the markdown files and displaying them on a dashboard"; the pastor needs to find a person fast.
- Given the dashboard, when the pastor clicks `Người` in the rail, then the People page lists the church people (the Inside group by default) with age or grade, status and phone, and a search without accents finds them.
- Given a person, when the pastor opens them, then the page shows all their details and one timeline of statuses and milestones.

### US2 (P2) KEEP PEOPLE UP TO DATE

- Why it matters: people come, believe, get baptised, move away; the history must never be lost.
- Given a person, when the pastor edits a field, changes the status, adds a milestone, presses `Tin Chúa` for a Thân hữu, or renames them, then the file is updated, past statuses are kept with dates, and every `[[link]]` follows a rename.
- Given the Lists page, when the pastor adds, renames or hides a status, chức vụ, family role or visit kind, then every person file using it follows, with one change-log line.

### US3 (P3) PRIVATE STAYS PRIVATE, FILES STAY SAFE

- Why it matters: "private notes must never reach a church folder or a handover"; the vault is synced with git and edited in Obsidian.
- Given a person, when the pastor writes a private note, then it is saved only in the Hub, never in the church folder or its log.
- Given a file edited in Obsidian (unknown fields, broken YAML), when the app shows or saves it, then unknown fields keep their place and a broken file is shown read-only with a warning, never overwritten.

## Done checks

1. Rail navigation: every rail item is a button reachable with Tab and a visible focus; `Người` opens the People page; `Alt+←` and `Quay lại` go back to the dashboard.
   - Story: US1
   - How to check: run `npx playwright test tests/e2e/nav.spec.ts`; click through by hand.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-102.md, evidence/T-102/; handbacks/T-72.md; npm run e2e 32 of 32 (nav.spec.ts)
2. People page on the 1,000-person fake church: search `nguyen van` (no accents) filters the table; filters `Trong` (default), `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`; a filter change renders in under 200 ms; `Thêm người` creates `Người/<Họ tên>.md` with status `Khách`; a second person with the same name gets ` (YYYY)` or is asked for a short tag, and nothing is overwritten.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/people.spec.ts`; screenshot.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-102.md (filters 751/111/55/83/1,000; change-to-paint 22.9-47.6 ms; same name gets (1990), then asks a tag; nothing overwritten), handbacks/T-81.md
3. Person page: all spec §6.2 fields are editable; `Đổi trạng thái` keeps the old status with an end date; the timeline shows statuses and milestones newest first; `Tin Chúa` on a Thân hữu adds the milestone, sets `Tân tín hữu`, and makes the Người phụ trách the người chăm sóc; renaming a person updates every `[[link]]` to them.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/person.spec.ts`; `npx vitest run tests/core/people.test.ts`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-99.md, handbacks/T-84.md, handbacks/T-101.md; person.spec.ts in npm run e2e
4. Lists page: renaming `Tín hữu` on the 1,000-person fake church updates every file that used it, writes exactly one `_log` line, leaves every other file byte-identical, and the people count does not change.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/lists.spec.ts`; `npx vitest run tests/core/lists.test.ts`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-99.md (751 files changed, 1 _log line, people count 751, rest identical), handbacks/T-76.md; rename 2.3-3.0 s in the real window, 1,962 ms in T-101
5. Private notes: a private note is written under `<Hub>/private/<church id>/Người/`; a search of the whole church package for its text finds nothing; the Hub log line has no note text; a path like `../x` is refused.
   - Story: US3
   - How to check: `npx vitest run tests/main/private.test.ts`; the private-note step of `tests/e2e/person.spec.ts`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-99.md, handbacks/T-84.md, handbacks/T-68.md; tests/main/private.test.ts
6. Safe edits: saving a person keeps an unknown field and its position; a broken person file shows the warning "Ghi chú này có lỗi, hãy sửa trong Obsidian" with no `Lưu` button; `saveNote` refuses paths outside the vault, in `_log/` or `_app/`, or not ending `.md`.
   - Story: US3
   - How to check: `npx vitest run tests/main/bridge.test.ts`; `tests/e2e/person.spec.ts`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-99.md, handbacks/T-95.md to T-101.md (write guard, 17,552 sweep saves, 0 wrong bytes); tests/main/bridge.test.ts
7. People tile: shows the Inside count, `Thân hữu: N`, and the names of Inside people with a birthday this week (Monday to Sunday).
   - Story: US1
   - How to check: screenshot of the dashboard on the fake church; `npx vitest run tests/core/week.test.ts`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: handbacks/T-102.md (tile 751, Thân hữu: 111, 7 birthday names; outside edit followed in 533 ms), handbacks/T-81.md; tests/core/week.test.ts 6 of 6
8. `npm test` and `npm run e2e` pass, including the core purity test; opening and closing the app on a git-committed fake vault leaves `git status` clean.
   - Story: US3
   - How to check: run both; `git init` + commit the fake vault, open and close the app, run `git status`.
   - Status: pass
   - Date: 2026-11-29
   - Evidence: npm test 355 of 355, npm run e2e 32 of 32, tsc exit 0 (run by the Orchestrator 2026-11-29 at c2c39a0); git status empty after open/close (handbacks/T-102.md)

## Edge cases

- Vietnamese names in NFD form (from git or another OS) still match by search, name and `[[link]]`.
- Two people with the same name and no known birth year.
- A person file edited in Obsidian with fields the app does not know.
- A broken person file (bad YAML).
- A status renamed while 300 people use it.
- People of unknown age (`ngay_sinh: ?`): no age, no grade, no crash.

## Assumptions

- The app lives in `F:\Church Manager App\` (this folder).
- Styling stays plain in this Goal: design step D2 (`docs/plans/2026-11-28-design-steps.md`) styles these screens later in its own cook session. Use only the CSS variables in `src/renderer/theme.css`; hard-code no colors or fonts in components.
- The plan 1 Goal's rule still holds: no "Vault" word on any screen (say Hub and Hội Thánh; the disk folder stays `Vault`).

- A person born 29 February has the birthday on 28 February in a year without a 29 February (assumed 2026-11-28, no rule was given; change it if you prefer 1 March).

## Out of scope

- Families, Chi phái, ministries, Ban Chấp sự, care, money, documents, history, photos, roster, handover (plans 4–11, each its own Goal later).
- The dashboard's final look and arrangement (design steps D2-D5).
- Importing data from the old SQLite app.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Follow the build plan file above task by task; it fixes file names, interfaces and tests.
- Stack: Electron + TypeScript + Svelte 5 (user decided 2026-11-27). No new package in this Goal.
- Never use the user's real church copies or real vaults. Use the fake church in a temp folder outside OneDrive.

## Clarifications

### 2026-11-28

- Q: Grill again? -> A: No. Every decision is in the approved design doc and the build plan; read them instead of asking.
- Q: Anything special for this app? -> A: Same as before, see "This app's own rules" in CONSTITUTION.md.
- Q: Packages? -> A: No new package. The approved list from the plan 1 Goal stays.

## Changes

- 2026-11-28: GOAL, BOARD pre-written from the approved build plan 3, so the Orchestrator resumes instead of grilling. Plan 1's Goal was filed in `goals/2026-11-27-plan-1-foundation/`.
- 2026-11-28: the user raised the Task cap to 60 for this Goal and all future work (`config.json`: cap 60, warning at 48).
- 2026-11-29: Goal reached. Fix-loop decisions by the user: round 4 "fix all 3 properly", round 5 "one general safety check", round 6 "fix it properly", round 7 "fix it, then test".
