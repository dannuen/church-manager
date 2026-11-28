# BOARD

Goal: see GOAL.md
Team version: 0.2.0

Counts: Tasks created 7 of cap 25 | fix Tasks 0 | blocked 0 | teammates spawned 0

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the plan 1 Goal (T-01 to T-59, filed in `goals/2026-11-27-plan-1-foundation/`), so handbacks never collide.

## Tasks

### T-60 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md` (and the design doc `docs/specs/2026-11-27-markdown-vault-redesign-design.md` sections 5 and 6.2). Update PLAN.md for this Goal: point it at the new build plan; add the data this plan stores (person keys, the 4 `Danh sách/` list files, Hub private notes `<Hub>/private/<church id>/<rel>`, Hub log); add the new bridge calls and the page router; add a Plan changes line. Check the build plan against the code plan 1 actually built (function names in `src/core`, `src/main`, `src/shared/api.ts`) and write any mismatch into PLAN.md Open questions, or settle it in PLAN.md when it is only naming. Keep QUICKSTART.md current. Write no app code. Finished = PLAN.md agrees with the build plan and the code, Open questions `none` (or a `blocked` Handback).
- Handback: handbacks/T-60.md (commit c695528)
- Skills loaded (reported): ponytail:ponytail

### T-61 Generic note bridge and private notes
- Role: coder
- Status: in progress
- Blocked by: T-60
- Done checks served: 5, 6, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 1** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

### T-62 Page router, rail navigation, note cache
- Role: coder
- Status: todo
- Blocked by: T-60, T-61
- Done checks served: 1, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 2** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

### T-63 Person rules (src/core/people.ts, text.ts)
- Role: coder
- Status: todo
- Blocked by: T-60, T-61
- Done checks served: 3, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 3** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Task 3 consumes `StatusLists`, `StatusGroup`, `groupOf` and `readStatusLists` from Task 4: write those in `src/core/lists.ts` here first, exactly as Task 4 names them, with their unit tests. Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

### T-64 Lists (Danh sách) and the Lists page
- Role: coder
- Status: todo
- Blocked by: T-60, T-62, T-63
- Done checks served: 4, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 4** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). `src/core/lists.ts` types already exist from T-63; build the rest of Task 4. Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

### T-65 People page, people tile, week.ts
- Role: coder
- Status: todo
- Blocked by: T-60, T-64
- Done checks served: 2, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 5** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

### T-66 Person page: timeline, Tin Chúa, private note
- Role: coder
- Status: todo
- Blocked by: T-60, T-65
- Done checks served: 3, 5, 6, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 6** of the build plan `docs/plans/2026-11-28-vault-app-3-people-lists.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` (design step D2 styles later, in its own cook session). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: -
- Skills loaded (reported): -

## Problems log

- Do NOT create build Tasks again: T-61 to T-66 cover every Task of the build plan. Tester, Reviewer and fix Tasks are added as usual.
