# BOARD

Goal: see GOAL.md (góp ý đợt 1: lọc Chi phái, thêm/bỏ gia đình tại Chi phái, gợi ý người vào ban)
Team version: 0.2.7

Counts: Tasks created 1 of cap 60 | fix Tasks 0 | blocked 0 | teammates spawned 1

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Task ids continue from the earlier Goals (last was T-329).

### T-330 Plan
- Role: coder
- Status: in progress
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task for the góp ý đợt 1 Goal. Read CONSTITUTION.md, GOAL.md (Start commit b900944), PLAN.md, the last line of docs/plans/plan-changes.md, docs/plans/plan-7.md and plan-8.md (the shape to copy), docs/plans/plan-4.md decision 6 and docs/plans/plan-5.md decision 5, docs/gop-y-dung-thu.md items G5, G1, G3 (read only; never edit or commit it), and the code named in GOAL.md Constraints: gatherChiPhai (src/core/chiphai.ts), familiesOf, moveChiPhai, endsBefore (src/core/families.ts), ageSuggestion, genderSuggestion, joinMinistry (src/core/ministries.ts), saveMany, kept (src/renderer/nav.svelte.ts), the Tín hữu page, Chi phái page, Ban page, Person page, src/shared/api.ts, src/preload/index.ts, tests/e2e/fullscreen.spec.ts. Write docs/plans/gop-y-1.md (plan 9 to 11 are other Goals), same shape as plan-8.md: a Bridge and pages section plus numbered Decisions. Decide and write down: the new core function that ends a family's stay in a Chi phái (only the end date of the open stay, older stays untouched); how one Lưu writes several family files and ONE log line, and how a Lưu stopped by a locked file recomputes from fresh data so nothing is written twice; the exact Vietnamese sentences (add rows to docs/plans/error-codes.md); how the Tín hữu Chi phái filter is remembered with kept() and falls back to Mọi Chi phái; the people-in-two-families rule; the ban suggestion list reusing the same rule as the person page, with 10 rows and Xem hết; Thêm (saves at once) and Thêm tất cả (asks first). Update decision 6 of plan-4.md and decision 5 of plan-5.md (they say each change writes one file) and add one line to plan-changes.md. Then update PLAN.md and QUICKSTART.md as the templates say, with the Rules check, Open questions (none if you can), and Packages (none). End with the list of Tasks you recommend, one per story at least, each naming the Done checks it serves. No app code, no risky or tester Task for the Plan Task. One local commit with the Task ID.
- Handback: -

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- Goal này ghi Task cap 25 (GOAL.md); config.json cho 60. Em giữ trần 25 của Goal. Bản nháp ở goals/2026-12-12-gop-y-dot-1/ của phiên khác, em không đụng.
