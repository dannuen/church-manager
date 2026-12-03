# GOAL

Status: approved

Team version: 0.2.0

Task cap: 60

## Outcome

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds **plan 4 of 11: Families + Chi phái**. The pastor can keep one note per household (address, Chi phái, members with roles and dates, shared notes, a private note in the Hub) and one note per Chi phái (a dated Trưởng Chi phái; families and people gathered by the app), see each on its own page, and see on every person page the families they are in now and were in before. Plus one small ask from the pastor: a "Chọn ảnh…" file picker on the person's Ảnh field.

Full design (approved by the user 2026-11-27): `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5 Membership history, §6.3 Families, §6.4 Chi phái)

Task-by-task build plan (the source of truth for every Task): `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`

Earlier Goals: plan 1 `goals/2026-11-27-plan-1-foundation/`, plan 3 `goals/2026-11-29-plan-3-people-lists/` (reached 2026-11-29). Design step D2 (the look of the People, person and Lists pages) ran on 2026-11-29 and stopped at round 15; its code stays as it is.

## User stories

### US1 (P1) SEE AND START FAMILIES

- Why it matters: "a household under one roof, in one simple note"; the pastor needs to see who lives together and who has no family yet.
- Given the dashboard, when the pastor opens the Families page, then he sees the count of current families, a search box and the list of families; `Lập gia đình mới` asks for a name, a Chi phái (required), an address and a first member with a role, and creates `Gia đình/<tên>.md`.
- Given a family, when the pastor opens it, then he sees a member table (Họ tên, Vai trò, Tuổi, Lớp, Trạng thái), the names of members who do not believe yet, and the shared notes.
- Given an Inside person with no family, when the pastor looks at the "Chưa có gia đình" section, then he can make a one-person family with one click.

### US2 (P2) KEEP FAMILY HISTORY

- Why it matters: families change (marriage, a child leaves, a move to another Chi phái); the past must never be lost.
- Given a family, when the pastor adds a member, ends a membership (`Rời gia đình`, with a date) or changes the Chi phái (`Đổi Chi phái`, with a date), then the old entry is kept with its dates, the ended member moves to `Thành viên cũ`, and a log line is written.
- Given a person, when the pastor opens their page, then it shows `Gia đình` (current link) and `Gia đình trước đây`; a person in two current families shows "Đang ở 2 gia đình" with both links.
- Given a family or Chi phái, when the pastor renames it in the app, then every `[[link]]` to it follows.

### US3 (P3) CHI PHÁI

- Why it matters: Chi phái is how the church is cared for in groups; "families point to their Chi phái; the app gathers the list".
- Given the Chi phái list, when the pastor opens it, then each Chi phái shows its Trưởng, its family count and its people count (current members only).
- Given a Chi phái, when the pastor opens it, then there are two views, `Theo gia đình` and `Theo người` (Họ tên, Tuổi, Sinh nhật, Lớp, Trạng thái, sortable); `Đổi Trưởng Chi phái` asks for a person and a date and keeps the old Trưởng under `Các Trưởng trước`; `Thêm Chi phái` creates a note.

### US4 (P3) PICK A PHOTO (asked by the pastor 2026-11-29)

- Why it matters: typing a photo path by hand is slow ("the Ảnh field gets a file picker").
- Given the person form, when the pastor presses `Chọn ảnh…`, then a file dialog opens filtered to images and starting in the church photo folder, and the chosen path is filled in; typing the path by hand still works.

## Done checks

1. Family and Chi phái rules (pure code): a family with members A (Chủ hộ), B (Vợ), C (Con, ended 2025) has current members A and B and past member C; `familiesOf` gives C no current family and one past family; a person in two families has two current; a family pointing to `[[Chi phái 9]]` with no file still appears in `gatherChiPhai` as `Chi phái 9` with no note; `moveChiPhai` closes the old entry with `den` and appends a new one (length grows by 1); a family with every member ended is `ended`.
   - Story: US1, US2
   - How to check: `npx vitest run tests/core/families.test.ts tests/core/chiphai.test.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-111.md; handbacks/T-135.md (vitest run again 2026-12-03)
2. Fake church with families: the 1,000-person fake church has 8 Chi phái notes (`Chi phái 1` to `Chi phái 8`, each with a Trưởng), 250 to 450 families, every Inside person in exactly one current family, at least 20 families with a past member, every family with a Chi phái; `createPackage` makes `Chi phái/Chi phái 1.md`; the plan 1 speed test (warm open under 1 s) still passes.
   - Story: US1
   - How to check: `npx vitest run tests/main/fake-families.test.ts tests/main/speed.test.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-113.md; handbacks/T-135.md (own count: 8 Chi phái, 281 families, 1,000 people)
3. Families page: shows the count of current families only (a family with every member ended is not counted and shows under `Gia đình cũ`), a search without accents, and `Lập gia đình mới` where `Lưu` stays disabled until a Chi phái is chosen, then creates `Gia đình/<tên>.md` with the keys `ten`, `dia_chi`, `chi_phai`, `thanh_vien` in that order; a second family with the same name is not overwritten; a filter or search change on the 1,000-person fake church renders in under 200 ms.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/families.spec.ts`; screenshot.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-118.md; handbacks/T-120.md; handbacks/T-135.md
4. Family page: the member table has the columns Họ tên, Vai trò, Tuổi, Lớp, Trạng thái; a line "Chưa tin Chúa: <names>" shows when any member is Outside or Coming; `Thêm thành viên` adds a member with a role and date; `Rời gia đình` asks a date and the row moves to `Thành viên cũ`; `Đổi Chi phái` asks a date and keeps the old Chi phái with its dates; a family whose Chi phái has no note shows "Chi phái chưa có ghi chú" and is still counted under that name.
   - Story: US1, US2
   - How to check: `npx playwright test tests/e2e/families.spec.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-122.md; handbacks/T-127.md; handbacks/T-135.md
5. Person page: shows `Gia đình` with the current family link and `Gia đình trước đây` with past ones; a person who is a current member of two families shows "Đang ở 2 gia đình" with both links and both family pages list them; when a person is in a family, the form hides its own address field and shows the family address.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/families.spec.ts tests/e2e/person.spec.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-124.md; handbacks/T-140.md; handbacks/T-135.md
6. "Chưa có gia đình": the section lists the Inside people in no current family; `Lập gia đình một người` creates `Gia đình <Họ tên>` with that person as `Chủ hộ` after a Chi phái is picked, and the person leaves the section.
   - Story: US1
   - How to check: `npx playwright test tests/e2e/families.spec.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-118.md; handbacks/T-135.md
7. Chi phái pages: the list shows each Chi phái with its Trưởng, family count and people count (current members only); the Chi phái page has `Theo gia đình` and `Theo người` (columns Họ tên, Tuổi, Sinh nhật, Lớp, Trạng thái, each sortable); `Đổi Trưởng Chi phái` asks a person and a date and keeps the old one under `Các Trưởng trước`; `Thêm Chi phái` creates a note; a Chi phái known only from links shows a `Tạo ghi chú` button that creates its note.
   - Story: US3
   - How to check: `npx playwright test tests/e2e/chiphai.spec.ts`; screenshot.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-127.md; handbacks/T-131.md; handbacks/T-135.md
8. Rename, log and private note: renaming a family or a Chi phái in the app updates every `[[link]]` in every note; each family change writes one log line in the given words (`Lập gia đình: [[…]]`, `Thêm thành viên [[…]] vào [[…]]`, `[[…]] rời [[…]]`, `Đổi Chi phái [[…]] → [[…]]`); a family private note is saved only in `<Hub>/private/<church id>/Gia đình/`, a search of the church folder for its text finds nothing, and the log has no note text.
   - Story: US2
   - How to check: `npx playwright test tests/e2e/families.spec.ts`; `npx vitest run tests/main/private.test.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-122.md; handbacks/T-127.md; handbacks/T-135.md
9. Safe saves of family and Chi phái notes: saving a family or Chi phái keeps an unknown field and its position; a note with broken YAML shows the warning and no `Lưu` button; past entries (`tu`/`den`) are never overwritten or deleted by any save; no save of these notes changes a line the pastor did not touch.
   - Story: US2
   - How to check: `npx vitest run tests/core/families.test.ts tests/main/bridge.test.ts`; the family and Chi phái steps of `tests/e2e/families.spec.ts` and `chiphai.spec.ts`.
   - Status: pass
   - Date: 2026-12-03
   - Evidence: handbacks/T-122.md; T-127.md; T-131.md; T-133.md; T-137.md; T-139.md; T-140.md; T-135.md
10. Photo picker: on the person form, `Chọn ảnh…` opens a file dialog that shows only images and starts in the church photo folder; the chosen path is put in the Ảnh field; typing a path by hand still works; the chosen file is not copied, moved or deleted.
    - Story: US4
    - How to check: `npx playwright test tests/e2e/person.spec.ts` (dialog stubbed in the test); by hand once.
    - Status: pass (pastor tried `Chọn ảnh…` by hand in the real Windows window and answered "ok" on 2026-12-03; no details of what was seen were given. The photo itself is not shown on screen until plan 8 adds the file protocol, as planned)
    - Date: 2026-12-03
    - Evidence: handbacks/T-110.md; T-128.md; T-129.md; T-135.md; screenshots evidence/T-129/; pastor's one-word reply "ok" after the by-hand check, in chat 2026-12-03
11. `npm test`, `npm run e2e` and the type check pass (including the core purity test, the plan 3 tests and the plan 1 speed tests); opening and closing the app on a git-committed fake vault with families leaves `git status` clean.
    - Story: US1, US2, US3, US4
    - How to check: run both and `tsc`; `git init` + commit the fake vault, open and close the app, run `git status`.
    - Status: pass
    - Date: 2026-12-03
    - Evidence: handbacks/T-135.md; Orchestrator ran npm test 402 of 402 and tsc exit 0 on 7184d75 (2026-12-03); e2e 56 of 56 and git status clean by the Reviewer on a temp build

## Edge cases

- A person who is a current member of two families (an Obsidian edit).
- A family whose Chi phái link points to a note that does not exist.
- A family with every member ended.
- A church person living alone with no family.
- A person with no known age in a member table: no age, no grade, no crash.
- Two families with the same name; Vietnamese names in NFD form in `[[links]]`.
- A family file edited in Obsidian with fields the app does not know, or with broken YAML.
- A family with no `chi_phai` entry in a hand-written file (shown as having no Chi phái, not dropped).

## Assumptions

- The app lives in `F:\Church Manager App\`.
- Styling stays plain in this Goal: use only the CSS variables in `src/renderer/theme.css`, plain class hooks for every visible part, no raw colors or fonts in components. Design step D3 (after plan 7) styles these screens later.
- The plan 1 rule still holds: no "Vault" word on any screen (say Hub and Hội Thánh).
- The 200 ms bound in check 3 is the same bound the People page had in plan 3 (the build plan gives no number; assumed 2026-11-29).
- The photo picker (check 10) uses the built-in file dialog of the app window; no new package. "The church photo folder" is the photo folder inside the church package (assumed; the Plan Task writes down the exact path).
- The other D2 leftovers in `cook/ROUNDS.md` (sticky `Lưu` bar, "Thêm người" title while adding, a recovery action on the broken-file note, Vietnamese dates, no `Quay lại` on rail pages) are not in this Goal; only the photo picker was asked for by the pastor.
- The known plan 3 limits stay as logged (part-way rename after a restart; a `[[link]]` in a different letter case does not follow a rename).

## Out of scope

- Ministries, Ban Chấp sự, care, money, documents, history, photos (other than the picker), roster, handover (plans 5 to 11, each its own Goal later).
- Any family photo (the design says none).
- The look of these screens (design step D3).
- The D2 leftovers named in Assumptions.
- Importing data from the old SQLite app.

## Constraints

- See CONSTITUTION.md for the rules every Task follows.
- Follow the build plan file above task by task; it fixes file names, interfaces and tests.
- Stack: Electron + TypeScript + Svelte 5. No new package in this Goal.
- Every write goes through plan 3's bridge (`createNote`, `saveNote`, `saveMany`) and its write guard; a family or Chi phái note is never written another way.
- Never use the user's real church copies or real vaults. Use the fake church in a temp folder outside OneDrive.

## Clarifications

### 2026-11-29

- Q: Which plan next? -> A: "start plan 4" (the pastor).
- Q: Grill again? -> A: No. Every decision is in the approved design doc and the build plan; read them instead of asking. Only the photo picker is new, taken from the pastor's own note in `cook/ROUNDS.md`.
- Q: Anything special for this app? -> A: Same as before, see "This app's own rules" in CONSTITUTION.md.
- Q: Packages? -> A: None new.

## Changes

- 2026-11-29: GOAL pre-written from the approved build plan 4 and the design doc. Plan 3's Goal filed in `goals/2026-11-29-plan-3-people-lists/`. Check 10 (photo picker) added from the pastor's own request logged in `cook/ROUNDS.md`. Task cap 60, task ids continue from T-103. Approved by "start plan 4" (the pastor, 2026-11-29); the photo picker is the one addition.
- 2026-12-03: during the run the person page got the same outside-edit guard as the family and Chi phái forms (T-136, T-138) because CONSTITUTION rule 2 is a standing rule; no Done check changed.
- 2026-12-03: check 10 marked pass on the pastor's "ok". All 11 Done checks pass. Goal reached and filed in `goals/2026-12-03-plan-4-families-chi-phai/`.
