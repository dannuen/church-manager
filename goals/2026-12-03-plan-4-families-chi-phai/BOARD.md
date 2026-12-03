# BOARD

Goal: see GOAL.md (plan 4 of 11: Families + Chi phái)
Team version: 0.2.0

Counts: Tasks created 38 of cap 60 | fix Tasks 8 | blocked 0 | teammates spawned 38

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

Task ids continue from the earlier Goals (T-01 to T-59 in `goals/2026-11-27-plan-1-foundation/`, T-60 to T-102 in `goals/2026-11-29-plan-3-people-lists/`), so handbacks never collide. Handbacks stay in `handbacks/`, evidence in `evidence/`.

## Tasks

### T-103 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md and the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md` (and the design doc `docs/specs/2026-11-27-markdown-vault-redesign-design.md` sections 5, 6.3 and 6.4). Update PLAN.md for this Goal: point it at the new build plan; add the data this plan stores (the family file `Gia đình/<ten>.md`, the Chi phái file `Chi phái/<ten>.md`, their keys and order, the dated `tu`/`den` entries, family private notes at `<Hub>/private/<church id>/Gia đình/<tên>.md`, the four log texts from GOAL.md check 8); add the new page ids (`families`, `family`, `chiphai-list`, `chiphai`) and any new bridge or main-process call; add a Plan changes line. Check the build plan against the code plans 1 and 3 actually built (function names in `src/core`, `src/main`, `src/shared`: `NoteRec`, `str`, `arr`, `linkName`, `linkTo`, `useNotes`, `go`, `PersonName`, `PrivateNote`, `parsePerson`, `ageAndGrade`, `isInside`, `readList`, `createNote`, `saveNote`, `saveMany`, `renameNote`, the write guard in `serializeNote`) and write any mismatch into PLAN.md Open questions, or settle it in PLAN.md when it is only naming. Settle in PLAN.md: (1) where the church photo folder is and how the photo path is stored and shown today, and how the file dialog is opened from the window (GOAL.md check 10; the one new main-process call and its error table row if any); (2) that the Chi phái page can rename a Chi phái through the same `renameNote` path as a family (GOAL.md check 8); (3) which saves go through `saveMany` and which through `saveNote`. Keep QUICKSTART.md current. Write no app code. Finished = PLAN.md agrees with the build plan and the code, Rules check has a line for every rule, Open questions `none` (or a `blocked` Handback), Packages `none`.
- Handback: handbacks/T-103.md (commit b0d37a0; PLAN.md Open questions none, Packages none, 12 decisions for plan 4)
- Skills loaded (reported): see handback

### T-104 Family and Chi phái rules (src/core/families.ts, chiphai.ts)
- Role: coder
- Status: done
- Blocked by: T-103
- Done checks served: 1, 9, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build **Task 1** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`, exactly as written there (files, interfaces, tests, steps). Pure code, no screen. Also cover in tests: unknown fields keep their place and `tu`/`den` history is never dropped by `addMember`, `endMember`, `moveChiPhai`, `setLeader` (GOAL check 9); a family with no `chi_phai` entry parses as having no Chi phái, not dropped. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-104.md (commit 5521e1d; risky.py: NOT RISKY; npm test 370 of 370, tsc 0)
- Skills loaded (reported): -

### T-105 Fake church families and Chi phái 1 on createPackage
- Role: coder
- Status: done
- Blocked by: T-103
- Done checks served: 2, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build **Task 2** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`, exactly as written there. `tests/main/speed.test.ts` must still pass. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-105.md (commit ba9a5fe; risky.py: RISKY, only fake-data and one starter-note write; npm test 372 of 372; 281 families, 8 Chi phái)
- Skills loaded (reported): -

### T-106 Families page: list, create, Chưa có gia đình
- Role: coder
- Status: done
- Blocked by: T-104, T-105
- Done checks served: 3, 6, 9, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build the first part of **Task 3** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`: `src/renderer/pages/FamiliesPage.svelte`, `src/renderer/components/FamilyForm.svelte`, the registry entries for `families` and `family` (the `family` page may be a stub that T-107 fills), the family count (current families only), `Gia đình cũ`, search without accents, `Lập gia đình mới` (Chi phái required, `Lưu` disabled until chosen and a first member given, per PLAN.md decision), the `Chưa có gia đình` section with `Lập gia đình một người`, log text `Lập gia đình: [[<tên>]]`. Write the matching part of `tests/e2e/families.spec.ts` first (families page, create, no-family, same name not overwritten, filter or search change under 200 ms on the 1,000-person fake church). Add a rail or tile entry only as PLAN.md says. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-106.md (commit aec8c90; risky.py: RISKY, main createNote name check plus e2e fixture writes; npm test 373, e2e 35)
- Skills loaded (reported): -

### T-107 Family page: members, history, rename, private note
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 8, 9, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build the second part of **Task 3** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`: `src/renderer/pages/FamilyPage.svelte` (member table Họ tên, Vai trò, Tuổi, Lớp, Trạng thái; "Chưa tin Chúa: …"; `Thêm thành viên`; `Rời gia đình` asks a date, row moves to `Thành viên cũ`; `Đổi Chi phái` asks a date and keeps the old; "Chi phái chưa có ghi chú" for a Chi phái with no note; edit address and shared notes; rename through `saveNote` then `renameNote`; the family private note with `PrivateNote` rel `Gia đình/<tên>.md`; the log texts `Thêm thành viên [[<người>]] vào [[<gia đình>]]`, `[[<người>]] rời [[<gia đình>]]`, `Đổi Chi phái [[<gia đình>]] → [[<chi phái>]]`). Also, as PLAN.md decision 6 says, make the `Vai trò gia đình` rename on the Lists page rewrite family files through `saveMany` (small plan 3 change; add a test). Extend `tests/e2e/families.spec.ts` first. Check the Hub private note never lands in the church folder or the log. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id). From the T-111 test: a blank date must never reach the core (the page fills in the current month `YYYY-MM` first; `endMember`/`moveChiPhai` with a blank date leave the entry open); the page must refuse to add a person who is already a current member of that family (`addMember` has no duplicate guard). Add e2e steps for both. From the T-120 review: renaming a family or Chi phái must refuse a new name that any existing note already uses (same rule as `createNote`, letter case and accents ignored), so a rename can never merge two notes or rewrite another family's `chi_phai` link; add a test. The warning for a family note with an error ("Ghi chú có lỗi") must also show on the family page, and the first-member picker in `Lập gia đình mới` must not offer a member whose only family note is broken.
- Handback: handbacks/T-107.md (commit 3861696; risky.py: RISKY, family writes, rename and Lists role rewrite; npm test 380, e2e 40)
- Skills loaded (reported): -

### T-108 Person page: current and past families, family address
- Role: coder
- Status: done
- Blocked by: T-107
- Done checks served: 5, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build the person-page part of **Task 3** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md` (`src/renderer/pages/PersonPage.svelte`, `src/renderer/components/PersonForm.svelte`): `Gia đình` with the current family link, `Gia đình trước đây`, the warning "Đang ở 2 gia đình" with both links, and the person form hiding its own address field and showing the family address when in a family. Extend `tests/e2e/families.spec.ts` and keep `tests/e2e/person.spec.ts` passing. Do not touch the Ảnh field (T-110). Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-108.md (commit b1f0ab7; risky.py: RISKY, only e2e fixture writes; npm test 380, e2e 41)
- Skills loaded (reported): -

### T-109 Chi phái pages
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7, 8, 9, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build **Task 4** of the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`, exactly as written there, plus renaming a Chi phái through `saveNote` then `renameNote` as PLAN.md decision 7 says (links follow; a Chi phái with no note needs `Tạo ghi chú` first), and log texts as PLAN.md lists. `tests/e2e/chiphai.spec.ts` first. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-109.md (commit 001a712; npm test 380, e2e 44; also changed `src/renderer/data.svelte.ts` renameNote to reload every fixed note)
- Skills loaded (reported): -

### T-110 Photo picker `Chọn ảnh…`
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 10, 11
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md "Decisions for plan 4" settles gaps in the build plan). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Use only the CSS variables in `src/renderer/theme.css` and plain class hooks (design step D3 styles later); no raw colors or fonts. All writes go through the bridge and its write guard (`saveNote`, `createNote`, `saveMany`), never another way. Build the photo picker from PLAN.md decision 12 and GOAL.md check 10 (not in the build plan): the `pickPhoto` bridge and main-process call, `Chọn ảnh…` beside the Ảnh field on the person form, dialog filtered to images and opening in the church photo folder (`Ảnh & Video`), path stored relative, a file outside the folder refused with `photo_outside` and its plain sentence, typing a path by hand still works, the chosen file never copied, moved or deleted. Unit or main test for the call, and a step in `tests/e2e/person.spec.ts` with the dialog stubbed through `electronApp.evaluate`. Commit message `feat(person): photo picker`. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan (add the Task id).
- Handback: handbacks/T-110.md (commit 5be40d2; risky.py: RISKY, new main-process file dialog call plus fixture writes; npm test 394, e2e 48; the real Windows dialog not opened)
- Skills loaded (reported): -

### T-111 Test of T-104 (family and Chi phái rules)
- Role: tester
- Status: done
- Blocked by: T-104
- Done checks served: 1, 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. No screen uses the new rules yet, so test through the real code: run `npx vitest run tests/core/families.test.ts tests/core/chiphai.test.ts` and `npm test`; then try to break the rules by hand with a small script on fake data in a temp folder outside OneDrive (a person in two families, a family whose Chi phái has no note, an all-ended family, a family with no `chi_phai`, NFD names, a member with no dates, `moveChiPhai` twice on the same day, `endMember` for a person not in the family, passing the result through `serializeNote` so the write guard sees it). Report what you ran and saw for Done checks 1 and 9 (the rules part only). Edit no code.
- Handback: handbacks/T-111.md (pass for rules part of checks 1 and 9; 43 of 44 hand checks OK, the 1 is the blank-date note; evidence/T-111/)
- Skills loaded (reported): -

### T-112 Review of T-105 (risky: new file writes in createPackage and the fake church script)
- Role: reviewer
- Status: done
- Blocked by: T-105
- Done checks served: 2, 11
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit ba9a5fe (T-105) in `F:\Church Manager App`. Check: `createPackage` writes `Chi phái/Chi phái 1.md` only inside the new church folder and never overwrites an existing note or church; the fake-church script still refuses OneDrive paths and never touches a real church; no real personal data; the new files go through `serializeNote`; tests match Done check 2. Every finding needs proof (file, line, the input that breaks it). Edit no code.
- Handback: handbacks/T-112.md (changes needed: 1 must-fix, fake-church.ts:124 crashes with --people 0; evidence/T-112/)
- Skills loaded (reported): -

### T-113 Test of T-105 (fake church families, createPackage)
- Role: tester
- Status: done
- Blocked by: T-115
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. No screen uses the families yet. Run `npx vitest run tests/main/fake-families.test.ts tests/main/speed.test.ts` and `npm test`; generate the 1,000-person fake church in a temp folder outside OneDrive and check Done check 2 with your own count script (8 Chi phái each with a Trưởng, 250 to 450 families, every Inside person in exactly one current family, at least 20 families with a past member, every family with a Chi phái); open a fresh church through `createPackage` in a temp folder and confirm `Chi phái/Chi phái 1.md` exists and reads back; read the app's note count before and after. Report what you ran and saw. Edit no code.
- Handback: handbacks/T-113.md (pass for check 2: 8 Chi phái, 281 families, 751 of 751 Inside people in one current family, 44 with a past member, warm open 263-331 ms; evidence/T-113/)
- Skills loaded (reported): -

### T-114 Fix of T-105: fake church crashes with 0 people
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: fix
- Fix of: T-105
- What to do: Read CONSTITUTION.md and PLAN.md first. Fix the must-fix in `handbacks/T-112.md`: `scripts/fake-church.ts:124` reads `files[Math.floor(r3() * people)][0]` before the `people > 0` check, so `--people 0` crashes (`TypeError ... reading '0'`) and leaves a half-made church; the old script made an empty church fine. Build `now` (and anything else that needs a person) only inside the `people > 0` branches. Move the failing test `evidence/T-112/people-zero.test.ts` into `tests/main/` (it must fail before and pass after). Change nothing else. Finished = `npm test` passes, one local git commit with T-114 in the message.
- Handback: handbacks/T-114.md (commit 78b748e; test fails before and passes after; npm test 374 of 374)
- Skills loaded (reported): -

### T-115 Review of T-114 (small fix of the fake church script)
- Role: reviewer
- Status: done
- Blocked by: T-114
- Done checks served: 2
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-114 commit: `--people 0` and `--people 1` make a good church, the failing test fails without the fix and passes with it, nothing else changed, OneDrive refusal and the `exists` check still run first. Every finding needs proof. Edit no code.
- Handback: handbacks/T-115.md (pass; --people 0 and 1 fine, output for people>0 byte-identical, evidence/T-115/)
- Skills loaded (reported): -



### T-117 Review of T-106 (risky: main createNote name check, new notes written by the Families page)
- Role: reviewer
- Status: done
- Blocked by: T-106
- Done checks served: 3, 6, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit aec8c90 (T-106): the `createNote` name check in `src/main/writer.ts`, every write from the Families page, the log line, blank dates, a family named like a Chi phái; match to Done checks 3, 6 and 9. Every finding needs proof. Edit no code.
- Handback: handbacks/T-117.md (changes needed: 1 must-fix, a broken family note counted as ended; 3 optional; evidence/T-117/)
- Skills loaded (reported): ponytail:ponytail-review, mattpocock-skills:code-review, superpowers:verification-before-completion

### T-118 Test of T-106 (Families page)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3, 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Use the real app window like a person on the 1,000-person fake church (temp folder outside OneDrive; `npm run build`, then `npm start`; `npx tsx scripts/fake-church.ts <temp folder>`). Check Done checks 3 and 6: the Families page count (current only), `Gia đình cũ`, search without accents, `Lập gia đình mới` (`Lưu` disabled until a name, a Chi phái and a first member), file created with keys `ten`, `dia_chi`, `chi_phai`, `thanh_vien` in order, a taken name not overwritten, the `Chưa có gia đình` section and `Lập gia đình một người`, the 200 ms bound on a search change, and a broken family note shown as "Ghi chú có lỗi" and not counted. Then try to break it: empty name, a name with `/`, `:` or `..`, a very long name, NFD text, a person added twice, Escape and `Huỷ` with typed text, the Obsidian-style edit of a family file while the page is open. Screenshots into `evidence/T-118/`. Run `npx playwright test tests/e2e/families.spec.ts`. Edit no code.
- Handback: handbacks/T-118.md (pass for checks 3 and 6 on a clean copy of 0ee9f8b; e2e 4 of 4; count 281 = 281 rows = 281 files; search 4.4 ms; 3 minor findings; evidence/T-118/)
- Skills loaded (reported): -

### T-119 Fix of T-106: broken family note counted as ended, family named like a Chi phái
- Role: coder
- Status: done
- Blocked by: T-106
- Done checks served: 3, 6, 9
- Tags: fix
- Fix of: T-106
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-117.md` and `evidence/T-117/probe.test.ts`. (1) Must-fix: `src/renderer/pages/FamiliesPage.svelte` never checks `rec.error`, so a family note with broken YAML is counted as ended and its members show under `Chưa có gia đình`. Keep notes with `rec.error` out of `current`, `old` and the `withoutFamily` input; show them in their own list with "Ghi chú có lỗi" and no save button; move the probe test into the real tests (fails before, passes after) and add an e2e step. (2) Refuse a new family or Chi phái name that a note in another folder already uses, in `createNote` and in `FamilyForm.svelte`, with the plan 4 `exists` sentence; add a test. Change nothing else; do not edit PLAN.md. Finished = `npm test` and `npm run e2e` pass, one local commit with T-119 in the message.
- Handback: handbacks/T-119.md (commit 0ee9f8b; npm test 377, e2e 36; red then green shown)
- Skills loaded (reported): -

### T-120 Review of T-119
- Role: reviewer
- Status: done
- Blocked by: T-119
- Done checks served: 3, 6, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-119 commit against `handbacks/T-117.md`: a broken family note is no longer counted or listed as ended and its members stay out of `Chưa có gia đình`; the warning shows with no save button; a new family or Chi phái name used by a note in another folder is refused in main and in the form with nothing overwritten; no regression of the T-117 "held" probes (`evidence/T-117/probe.test.ts`). Every finding needs proof. Edit no code.
- Handback: handbacks/T-120.md (pass; 0 must-fix, 4 optional; 13 probes held; name scan 0.4 ms per family create; evidence/T-120/)
- Skills loaded (reported): -

### T-121 Review of T-107 (risky: family writes, rename, role rename rewriting family files)
- Role: reviewer
- Status: done
- Blocked by: T-107
- Done checks served: 4, 8, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit 3861696 (T-107) in `F:\Church Manager App`. Check: every write from `FamilyPage.svelte` goes through `saveNote` and the write guard (unknown fields and `tu`/`den` history kept, nothing else changed); `Rời gia đình`, `Đổi Chi phái`, `Thêm thành viên` with blank, odd and future dates and a duplicate member; family rename (`saveNote` then `renameNote`) with a name that exists, NFD, case, `:`, a part-way failure and every `[[link]]` following, including the private note; main `renameNote` refusal of a taken name; the `Vai trò gia đình` rename on the Lists page rewriting family files in one `saveMany` with one log line and no other byte changed; the Hub private note never in the church folder or either log; a broken family note read-only. Every finding needs proof (file, line, the input that breaks it). Edit no code.
- Handback: handbacks/T-121.md (changes needed: 2 must-fix in Đổi tên, a name only main refuses leaves `ten` changed, an empty name wipes `ten`; 4 optional; evidence/T-121/)
- Skills loaded (reported): -

### T-122 Test of T-107 (Family page)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 8, 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test a clean copy of the reviewed commit (git worktree in a temp folder outside OneDrive, `node_modules` linked, `npm run build`, `npm start`; evidence into the project's `evidence/T-122/`) on the 1,000-person fake church, like a person in the real window. Check Done checks 4, 8 and 9 (family page parts): member table columns; "Chưa tin Chúa: …"; `Thêm thành viên` (and refusal of a person already a member); `Rời gia đình` asks a date and the row moves to `Thành viên cũ`; `Đổi Chi phái` keeps the old entry; "Chi phái chưa có ghi chú"; edit address and notes; rename a family and look at every note that linked it (and the log); family private note only in `<Hub>/private/<church id>/Gia đình/` and a search of the church folder for its text finds nothing; rename a `Vai trò gia đình` item on the Lists page and look at the family files; unknown fields in a family file keep their place after each action; a family with broken YAML is read-only. Try to break it: blank, odd and future dates, rename to a taken name, double click, an Obsidian-style edit while the page is open. Screenshots. Run `npx playwright test tests/e2e/families.spec.ts` in the copy. Edit no code.
- Handback: handbacks/T-122.md (pass for checks 4, 8, 9 family-page parts on HEAD a890cc7 built from project src into a temp folder; families e2e 10, chiphai e2e 4, vitest 46, 14 window probes, 29 screenshots; 5 minor findings; evidence/T-122/)
- Skills loaded (reported): -

### T-123 Review of T-108 (person page families, person form address)
- Role: reviewer
- Status: done
- Blocked by: T-108
- Done checks served: 5, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit b1f0ab7 (T-108). The risk script flagged only e2e fixture writes, so check that the app side only reads: no write path was added; the person form with the address box hidden never drops the person's own `dia_chi` from the file on save (unknown and unshown keys keep their place through the write guard, byte for byte); the "Đang ở N gia đình" warning and the past list read the right entries (a person who left and rejoined; ended entries; NFD names; a family with no `thanh_vien`; a broken family note); how long the page takes to work out the families of one person on the 1,000-person fake church. Every finding needs proof (file, line, the input that breaks it). Edit no code.
- Handback: handbacks/T-123.md (changes needed: 1 must-fix, hidden address text saved over the person's own `dia_chi`; 3 optional; evidence/T-123/)
- Skills loaded (reported): -

### T-124 Test of T-108 (person page families)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test a clean copy of the reviewed commit (git worktree in a temp folder outside OneDrive, `node_modules` linked, `npm run build`, `npm start`; evidence into `evidence/T-124/`) on the 1,000-person fake church, like a person in the real window. Check Done check 5: `Gia đình` with the current family link; `Gia đình trước đây` after ending a membership in the family page; a person in two families shows "Đang ở 2 gia đình" with both links and both family pages list them (edit a family file by hand, Obsidian-style, while the app is open); the person form hides its own address box when in a family and shows the family address; a person with no family and a person with a broken family note; that saving the person keeps their own `dia_chi` line in the file. Screenshots. Run `npx playwright test tests/e2e/families.spec.ts tests/e2e/person.spec.ts` in the copy. Edit no code.
- Handback: handbacks/T-124.md (pass for check 5 on HEAD a890cc7 built from project src into a temp folder; families e2e 10, person e2e 16, rename-t125 3, 5 window probes, 21 screenshots; 2 minor findings; evidence/T-124/)
- Skills loaded (reported): -

### T-125 Fix of T-107: rename saves a name main then refuses, empty name wipes `ten`; same path on the Chi phái page
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 5, 7, 8, 9
- Tags: fix
- Fix of: T-107, T-108
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-121.md`, `evidence/T-121/probe.test.ts` and `evidence/T-121/probe.spec.ts`. Must-fix 1: `Đổi tên` in `src/renderer/pages/FamilyPage.svelte` (about lines 103-116) saves `ten` first and only then asks main to rename the file; the page checks the new name against `Gia đình`, `Chi phái` and `Người` only, but main `renameNote` (`src/main/writer.ts` about line 138) refuses a name used by any note, so typing `Chức vụ` leaves `ten: Chức vụ` in the file with the file name unchanged and no way back. Make the page check the same as main (every note), and make the order safe: refuse before any save; if the file rename fails after `ten` was saved, restore the old `ten` or offer a repair that works (typing the old name back must not just close the form). Must-fix 2: an empty or space-only new name wipes `ten` (`ten: ""`); refuse it on the page and in main `renameNote` with `bad_name`. Do the fix ONCE in a shared helper used by both `FamilyPage.svelte` and the new `ChiPhaiPage.svelte` (T-109 uses the same save-then-rename path; apply the fix there too). Also from the review, optional 3 (half): refuse an end date earlier than the start of the entry it closes (`Rời gia đình`, `Đổi Chi phái`, `Đổi Trưởng Chi phái`), with a plain sentence. Move the two failing probes into the real tests (fail before, pass after) and add e2e steps for both pages. Do not edit PLAN.md. Fake data outside OneDrive. Finished = `npm test` and `npm run e2e` pass, one local commit with T-125 in the message. ALSO fix the T-108 must-fix from `handbacks/T-123.md` in the same commit: `src/renderer/components/PersonForm.svelte` (about lines 77 and 86-91) saves the hidden `Địa chỉ` text over the person's own `dia_chi` when a family file starts listing the person while the form is open; while `family` is set, skip `dia_chi` in the save loop and in the dirty check so the person's own value stays untouched, and add an e2e step (probe: `evidence/T-123/t123.spec.ts` test 4; fails before, passes after). Optional 2 of that review too: on `PersonPage.svelte` (about line 295) show the family address in `Liên hệ` only when it is not empty, so an empty family address does not hide the person's own.
- Handback: handbacks/T-125.md (commit 3155cca; shared helper src/renderer/rename-group.ts; npm test 389, e2e 47; red then green shown)
- Skills loaded (reported): -

### T-126 Review of T-125 and T-109 (rename fix, Chi phái pages)
- Role: reviewer
- Status: done
- Blocked by: T-125
- Done checks served: 4, 5, 7, 8, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-125 commit against `handbacks/T-121.md` and the T-109 commit (Chi phái pages): rename of a family and of a Chi phái refuses an empty name, a name any note uses and a part-way failure with nothing left half-saved; links follow on a good rename; the Chi phái pages' writes (`Đổi Trưởng Chi phái`, `Thêm Chi phái`, `Tạo ghi chú`) go through the bridge and write guard and keep `tu`/`den` history and unknown fields; people and family counts count current members only and match the families list; a Chi phái with broken YAML or known only from links; sort by each column; dates earlier than the start refused. Every finding needs proof (file, line, input). Use probe tests under `evidence/T-126/`. Edit no code. Also check the T-108 fix (`PersonForm.svelte` keeps the person's own `dia_chi` byte for byte while the family address is shown; `evidence/T-123/` probes pass). Also review the T-109 change in `src/renderer/data.svelte.ts` (`renameNote` now reloads every note the rename fixed, and all loaded folders after a part-way stop): no stale family or person on screen after a person, family or Chi phái rename, no extra load of a 1,000-person church that makes a rename slower than 3 s.
- Handback: handbacks/T-126.md (changes needed: 1 must-fix, `Đổi Trưởng Chi phái` deletes a hand-written non-list `truong` without asking; rest held: renames, counts 281 families, history, speed 920 ms Chi phái rename; evidence/T-126/)
- Skills loaded (reported): -

### T-127 Test of T-109 (Chi phái pages)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 7, 8
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test a clean copy of the reviewed commit (git worktree in a temp folder outside OneDrive, `node_modules` linked, `npm run build`, `npm start`; evidence into `evidence/T-127/`) on the 1,000-person fake church, like a person in the real window. Check Done checks 7 and 8 (Chi phái parts): the list with each Chi phái's Trưởng, family count and people count (compare the counts with your own count of the files, current members only); the Chi phái page, `Theo gia đình` and `Theo người` with every column sorted both ways; `Đổi Trưởng Chi phái` (person and date, old Trưởng under `Các Trưởng trước`; the same person again; a date earlier than the start); `Thêm Chi phái`; a Chi phái known only from links and `Tạo ghi chú`; rename a Chi phái and look at every family file that linked it and the log; a Chi phái note with broken YAML; an Obsidian-style edit while the page is open; Tab order and visible focus. Screenshots. Run `npx playwright test tests/e2e/chiphai.spec.ts tests/e2e/families.spec.ts` in the copy. Edit no code.
- Handback: handbacks/T-127.md (pass for checks 7 and 8 Chi phái parts on HEAD a890cc7 built from project src into a temp folder; chiphai e2e 4, families e2e 10; counts match for all 8 Chi phái; rename updated 36 of 36 family files and the log; 1 minor that is really a must-fix: Sửa ghi chú silently overwrites an outside edit made while the form is open; evidence/T-127/)
- Skills loaded (reported): -

### T-128 Review of T-110 (photo picker: new main-process dialog call)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 10
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review commit 5be40d2 (T-110). Check: `src/main/photo.ts` and its handler in `src/main/index.ts` (only the allowed IPC shape; the call takes no path from the page; the dialog opens in the church photo folder; image filter); the result is always a path relative to the photo folder, with `..`, absolute paths, another drive, a junction or shortcut link, letter-case differences, NFD names and a folder like `..cũ` handled; the chosen file is never copied, moved, deleted or read beyond its path; `photo_outside` wording matches PLAN decision 12; a typed path still saves through the write guard and keeps the person's other keys byte for byte; cancel changes nothing; a non-image name past the filter. Every finding needs proof (file, line, input). Edit no code.
- Handback: handbacks/T-128.md (pass; 0 must-fix, 6 optional; 14 probes pass; real Windows dialog not opened; evidence/T-128/)
- Skills loaded (reported): -

### T-129 Test of T-110 (photo picker)
- Role: tester
- Status: done
- Blocked by: T-128
- Done checks served: 10
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test a clean copy of the reviewed commit (git worktree in a temp folder outside OneDrive, `node_modules` linked, `npm run build`, `npm start`; evidence into `evidence/T-129/`) on a fake church. Check Done check 10 like a person: open a person, Sửa, press `Chọn ảnh…`; look at the real Windows file dialog if you can drive it (the Coder never saw it): does it open in `Ảnh & Video` and show only images; pick a photo inside the folder, a photo in a subfolder, then cancel; try a file outside the folder; typing a path by hand; saving and reopening; the photo file is unchanged. Say plainly if you could not drive the native dialog. Screenshots. Run `npx playwright test tests/e2e/person.spec.ts` in the copy. Edit no code.
- Handback: handbacks/T-129.md (pass in the real window with the dialog stubbed; e2e person 16 of 16; photo hashes unchanged; native Windows dialog NOT opened, desktop automation was denied to the Tester; evidence/T-129/)
- Skills loaded (reported): -

### T-130 Fix of T-109: a hand-written non-list `truong` (or `chi_phai`, `thanh_vien`) is overwritten without a word
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7, 9
- Tags: fix
- Fix of: T-109
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-126.md` and `evidence/T-126/` (`probe.test.ts` test 8, and the window probe "FINDING 1" in `evidence/T-126/`). Must-fix: `Đổi Trưởng Chi phái` (`src/renderer/pages/ChiPhaiPage.svelte` about lines 99-102, through `moveEntry` in `src/core/families.ts` about lines 80-84 and `arr` in `src/core/records.ts`) deletes a hand-written Trưởng when `truong` is present but not a list (for example `truong: "[[Lê Văn Cha]]"` or a single map): the page shows "chưa có", saving writes only the new Trưởng and the old one is gone. CONSTITUTION rule 2 and PLAN "History is never lost" forbid that. Fix it once in the shared readers and writers: treat a single link or a single map as a one-entry list and keep it (and its dates) as an entry when saving, or refuse in plain words; choose the first, and make the page show it as the current Trưởng. The same must hold for `chi_phai` and `thanh_vien` on the family page (same readers). Move the failing probes into the real tests (fail before, pass after; show red and green in `evidence/T-130/`) and add e2e steps for the Chi phái page and the family page. Do not edit PLAN.md. A Reviewer is reading commit 5be40d2 in the same folder: do not touch `src/main/photo.ts` or `PersonForm.svelte`. Fake data outside OneDrive. Finished = `npm test` and `npm run e2e` pass, one local commit with T-130 in the message.
- Handback: handbacks/T-130.md (commit a890cc7; risky.py: RISKY, only e2e fixture writes plus core readers; shared reader `entries`; npm test 399 of 400, e2e 49 of 50, the 2 failures are timing tests that fail under load and pass alone; red then green in evidence/T-130/)
- Skills loaded (reported): -

### T-131 Review of T-130
- Role: reviewer
- Status: done
- Blocked by: T-130, T-128
- Done checks served: 7, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-130 commit against `handbacks/T-126.md`: a single-link or single-map `truong`, `chi_phai` and `thanh_vien` keeps its entry and its dates through every action (`Đổi Trưởng Chi phái`, `Đổi Chi phái`, `Thêm thành viên`, `Rời gia đình`), shows as current, and nothing else in the file changes (unknown fields, comments, CRLF); a `truong` that is a string without a link, an empty value, a number; no regression of the 13 held probes in `evidence/T-126/`. Every finding needs proof. Edit no code.
- Handback: handbacks/T-131.md (pass; 0 must-fix, 5 optional; 25 writer probes and 4 window probes pass; vitest 400 of 400; no slowdown; evidence/T-131/)
- Skills loaded (reported): -

### T-132 Fix of T-107, T-109: an edit form saves over an outside edit made while it was open
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 7, 9
- Tags: fix
- Fix of: T-107, T-109
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-127.md` (finding 1, `evidence/T-127/probe-run-1.txt` test 7) and `handbacks/T-122.md`. Must-fix: on a Chi phái page press `Sửa ghi chú`, type in `Ghi chú chung`, edit the same note in Obsidian (append a line), wait about 3 s, press `Lưu`: no alert, and the file now holds only the form text, the outside line is gone. CONSTITUTION rule 2 ("No surprise data loss", ask before overwriting) and GOAL check 9 forbid that; the stale warning only fires when the file changed in the last instant before `Lưu`. Fix it once and for every edit form of a family or Chi phái note (`Sửa ghi chú` and the address and notes edit on the family page, `FamilyForm`): when the note on disk changed after the form opened, `Lưu` must not overwrite; either refresh the form's untouched fields from the new file and keep what the pastor typed, or refuse with the existing `note_changed` sentence and the new text kept for the pastor to retry; pick the simplest that loses nothing. Also check, and report in the Handback without fixing it unless it is the same shared helper, whether the person page form and the Lists page forms have the same problem. Optional, small, same commit if easy: (a) the `Trưởng mới` picker and the first-member picker must not offer a person whose note has an error, or the refusal must say the note is broken; (b) a blank `Thêm Chi phái` name shows "Hãy gõ tên." (as the family form does); (c) a refused rename (`Đổi tên`) writes no log line. Add a failing-first test for the main case (core or main test plus an e2e step for the Chi phái page and the family page; red then green in `evidence/T-132/`). Do not edit PLAN.md. Fake data outside OneDrive. Run the two timing tests (`tests/main/speed.test.ts`, the 1,000-person rename in `tests/e2e/lists.spec.ts`) alone if they fail under load. Finished = `npm test` and `npm run e2e` pass (timing tests alone if flaky), one local commit with T-132 in the message.
- Handback: handbacks/T-132.md (commit cb0a8ae; risky.py: RISKY, only e2e fixture writes plus renderer save flow; npm test 400, e2e 52; red then green in evidence/T-132/; options a and b done, c not done)
- Skills loaded (reported): -

### T-133 Review of T-132
- Role: reviewer
- Status: done
- Blocked by: T-132
- Done checks served: 4, 7, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-132 commit against `handbacks/T-127.md` finding 1: an outside edit made while any family or Chi phái edit form is open is never lost on `Lưu` (try: 3 s, 300 ms, edit of the same field, edit of another field, note deleted outside, note made broken outside); what the pastor typed is not lost either; nothing else in the file changes (unknown fields, comments, CRLF); no regression of the held probes in `evidence/T-126/`, `evidence/T-127/` and `evidence/T-131/`; the optional items, if done. Every finding needs proof (file, line, input). Edit no code.
- Handback: handbacks/T-133.md (changes needed: 2 must-fix; main fix held in 29 of 29 window cases; held probes T-126, T-127, T-131 pass; npm test 400, e2e copies 52; evidence/T-133/)
- Skills loaded (reported): -

### T-136 Fix of T-132 and T-77: re-base only on note_changed; person page overwrites an outside edit
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 7, 9
- Tags: fix
- Fix of: T-132
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-133.md` and `evidence/T-133/` (`playwright.config.ts`, `probe-run-2.txt` lines 202-210). Must-fix 1: `src/renderer/pages/ChiPhaiPage.svelte:89` and `src/renderer/pages/FamilyPage.svelte:80` move the saved timestamp `base` to the newest copy after ANY error; only a `note_changed` refusal may do that. Today: outside edit, then a first `Lưu` fails for another reason (a program holds the file: "Không làm được việc này…"), then `Lưu` again saves over the outside line and the warning never shows. Re-base only when the error is `note_changed` (one condition per catch). Probe: `npx playwright test --config evidence/T-133/playwright.config.ts -g "7 FINDING"` (copy it into the Task's own tests; fails before, passes after). Must-fix 2: `src/renderer/pages/PersonPage.svelte:74` sends `rec.mtimeMs` (the copy the watcher already refreshed) at `Lưu`: person `Sửa`, type in `Ghi chú chung`, add a line in Obsidian, wait 3 s, one `Lưu`: no warning, outside line gone. Apply the same fix as T-132 (remember the mtime from when the form opened, send that one, refuse with `note_changed` keeping the typed text, re-base only on `note_changed`). Probe: `-g "8 FINDING"`. Check the person page's other save paths (the form, photo, the private note) for the same pattern and fix the same way if it is the same few lines; report any you leave. Optional, small: a Chi phái note deleted outside while `Sửa ghi chú` is open makes `Lưu` do nothing and say nothing (`ChiPhaiPage.svelte` about line 108): show the existing error sentence for it. Move the probes into the real tests (e2e) with red then green in `evidence/T-136/`. Do not edit PLAN.md. Fake data outside OneDrive. Timing tests (`tests/main/speed.test.ts`, the 1,000-person rename in `tests/e2e/lists.spec.ts`) alone if they fail under load. Finished = `npm test` and `npm run e2e` pass, one local commit with T-136 in the message.
- Handback: handbacks/T-136.md (commit 3413091; risky.py: RISKY, renderer save flow of 3 pages plus e2e fixtures; npm test 401, e2e 56; 4 new e2e tests red then green in evidence/T-136/; optional deleted-note item done)
- Skills loaded (reported): -

### T-137 Review of T-136
- Role: reviewer
- Status: done
- Blocked by: T-136
- Done checks served: 4, 7, 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-136 commit against `handbacks/T-133.md` (must-fix 1 and 2): a failed first `Lưu` (file held by another program, then any other error) never lets the second `Lưu` overwrite an outside edit, on the Chi phái page, the family page and the person page; the person page refuses once with `note_changed`, keeps the typed text, and a second `Lưu` changes only the typed field (unknown fields, comments, CRLF, history kept); every save path of the person page (form, photo, private note) checked; no regression of the held probes in `evidence/T-126/`, `T-127/`, `T-131/`, `T-133/` and of the plan 3 person tests. Every finding needs proof. Edit no code.
- Handback: handbacks/T-137.md (pass; 0 must-fix, 3 optional; person Sửa 21 of 21, actions 18 of 18; held probes pass; npm test 401, e2e copies 56; evidence/T-137/)
- Skills loaded (reported): -

### T-134 Test of T-132 (edit forms and outside edits)
- Role: tester
- Status: done
- Blocked by: T-137
- Done checks served: 4, 7, 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test HEAD 3413091 (T-132 and T-136 in; also the person page `Sửa` with an outside edit while the form is open, and a failed first `Lưu` then a second) like a person in the real window (build the project's own `src/` into a temp `--outDir` as the T-122 and T-127 Testers did; `git diff <commit> -- src tests scripts` must be empty; leave nothing in the project but `evidence/T-134/`), on the 1,000-person fake church: the Chi phái page `Sửa ghi chú` and the family page edit forms with an Obsidian-style edit while the form is open (wait 3 s and 300 ms, press `Lưu`); the pastor's typed text and the outside text; then the earlier Done check 7 and 9 steps still work (one `Đổi Trưởng Chi phái`, one rename, one `Thêm Chi phái`). Run `npx playwright test tests/e2e/chiphai.spec.ts tests/e2e/families.spec.ts` in the copy (trap: the spec copy must launch your build through `CM_MAIN`, not the stale `out/main`). Screenshots. Edit no code.
- Handback: handbacks/T-134.md (FAIL, 1 major: the person page Sửa warning sits above the form and is off screen when Lưu at the bottom is pressed; chiphai, families, person specs 36 of 36 via CM_MAIN; Chi phái and family pages fine; evidence/T-134/)
- Skills loaded (reported): -

### T-138 Fix of T-136: person page outside-edit warning is off screen
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 9
- Tags: fix
- Fix of: T-136
- What to do: Read CONSTITUTION.md and PLAN.md first, then `handbacks/T-134.md` and `evidence/T-134/` (the screenshots and the probe of the person page). Major: on the person page `Sửa`, after an outside edit the first `Lưu` is refused with the `note_changed` sentence, but the alert sits above the form, about 932 px above the visible area when `Lưu` at the bottom is pressed; nothing visible happens, so the pastor presses `Lưu` again and the second press saves over the outside text unseen. The Chi phái and family pages show the sentence next to `Lưu` and are fine. Fix: on the person form show the refusal next to the `Lưu` button (the same way as the family page) and keep it until the next change or save; do not rely on scrolling alone. Also make the sentence for this refusal say what a second `Lưu` does and that the outside text stays on the page under its field: reuse the existing `note_changed` text and add one plain sentence after it ("Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô."), for the person, family and Chi phái forms, in one place in `src/shared/errors.ts` or the forms, with a short test; do not change any other error sentence and do not edit PLAN.md (log the wording in the Handback so a Plan change Task can record it). Add an e2e step on the person page: after the refusal, the alert is inside the visible window (bounding box inside the viewport) without scrolling. Red then green in `evidence/T-138/`. Fake data outside OneDrive. Timing tests (`tests/main/speed.test.ts`, the 1,000-person rename in `tests/e2e/lists.spec.ts`) alone if they fail under load. Finished = `npm test` and `npm run e2e` pass, one local commit with T-138 in the message. This is fix round 3 of 3 for the outside-edit problem: if it cannot be done in a small change, report `blocked` with options.
- Handback: handbacks/T-138.md (commit 7184d75; npm test 402, e2e 56; red then green in evidence/T-138/; new sentence logged in the handback)
- Skills loaded (reported): -

### T-139 Review of T-138
- Role: reviewer
- Status: done
- Blocked by: T-138
- Done checks served: 9
- Tags: risky
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Review the T-138 commit against `handbacks/T-134.md`: on the person page the refusal is next to `Lưu` and visible without scrolling at 1280x900 and at a smaller window; it stays until the next change or save; the added sentence is shown on the person, family and Chi phái forms only for `note_changed` and no other error sentence changed; no regression of the held probes in `evidence/T-133/`, `T-134/`, `T-137/`. Every finding needs proof. Edit no code.
- Handback: handbacks/T-139.md (pass; 0 must-fix, 4 optional; refusal in view in 10 of 10 window sizes and inputs; sentence only on note_changed; held probes pass; npm test 402, e2e copy 56; evidence/T-139/)
- Skills loaded (reported): -

### T-140 Test of T-138 (person page warning)
- Role: tester
- Status: done
- Blocked by: T-139
- Done checks served: 9
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and PLAN.md first. Test HEAD after the T-138 commit like a person in the real window (build the project's own `src/` into a temp `--outDir` as the T-134 Tester did; `git diff <commit> -- src tests scripts` must be empty; leave nothing in the project but `evidence/T-140/`), on the 1,000-person fake church: person, family and Chi phái `Sửa` with an outside edit while the form is open; the sentence is seen next to `Lưu` without scrolling, says what a second `Lưu` does; the second `Lưu` saves the typed text. Screenshots. Run `npx playwright test tests/e2e/chiphai.spec.ts tests/e2e/families.spec.ts tests/e2e/person.spec.ts` in the copy (spec copy must launch your build through `CM_MAIN`). Edit no code.
- Handback: handbacks/T-140.md (pass for check 9 edit forms on HEAD 7184d75; e2e copy 36, probe 12 of 12; sentence in view; timing tests alone pass; evidence/T-140/)
- Skills loaded (reported): -

### T-135 Final pass (whole Goal)
- Role: reviewer
- Status: done
- Blocked by: T-140
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md, `handbacks/` of this Goal (T-103 to T-140) and the build plan `docs/plans/2026-11-28-vault-app-4-families-chi-phai.md`. Final pass over the whole Goal on HEAD 7184d75: (1) converge check: for every user story and Done check 1 to 11 say `met`, `missing`, `partial`, `contradicts` or `unrequested` with proof (file, test, handback); (2) run `npm test`, `npm run e2e` (timing tests alone if flaky) and `npx tsc --noEmit`, and the git-clean check of Done check 11 (`git init` and commit a fake vault with families, open and close the app, `git status` clean); (3) secrets, data loss, network exposure, untrusted input; (4) the optional findings logged in the Problems log of BOARD.md: say which ones you think the pastor should hear about. Edit no code. Build from `src/` into a temp folder, never leave changes in the project except `evidence/T-135/`.
- Handback: handbacks/T-135.md (pass, converged yes for the code; 0 must-fix; checks 1-9 and 11 met, check 10 met in code and stubbed test, real Windows dialog not checked by anyone; npm test 402, tsc 0, e2e copies 56, git-clean check clean; evidence/T-135/)
- Skills loaded (reported): -

### T-141 Plan change: record what the code settled (PLAN.md only)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, PLAN.md and `handbacks/T-135.md` (findings 1 and 2), `handbacks/T-125.md`, `handbacks/T-138.md`, `handbacks/T-139.md`. Edit PLAN.md and QUICKSTART.md only; write no app code and touch no test. Record, each with a dated Plan changes line: (1) the two fonts `@fontsource-variable/newsreader` and `@fontsource/be-vietnam-pro` in `package.json` came from the pastor's design session D1/D2 (commit 44c5344, see `design/STYLE.md`) and are allowed; (2) the `EARLY_END` sentence from `src/shared/errors.ts` in the error table; (3) the T-138 sentence added to the `note_changed` refusal on the person, family and Chi phái edit forms ("Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.") and the rule: an edit form remembers the file's time from when it opened, sends that one at `Lưu`, re-bases only after `note_changed` or after its own successful save; (4) decision 9: main gives `bad_path` for a `:` in a name and the form checks first and shows the `bad_name` sentence; a new family or Chi phái name is refused when any note already uses that name (letter case and accents ignored); (5) the shared reader `entries` in `src/core/records.ts`: a single link, text or map for `truong`, `chi_phai` or `thanh_vien` counts as a one-entry list (bare links inside a real list are still not shown, known limit); (6) `Vai trò gia đình` rename rewrites family files (decision 6, already there: check the wording agrees with the code). Keep "Open questions" `none` and "Packages" accurate. Finished = PLAN.md agrees with the code on these six points, `npm test` untouched and still passing (run it once), one local commit with T-141 in the message, a Handback.
- Handback: handbacks/T-141.md (commit 8aa0c9f; PLAN.md and QUICKSTART.md only; npm test 402 of 402; Open questions none)
- Skills loaded (reported): -

## Problems log

- 2026-11-29 (T-104): family and Chi phái names are compared exactly apart from accent encoding, so `[[chi phái 1]]` and `Chi phái 1` count as two Chi phái, while Obsidian treats them as one. Same kind as the plan 3 known limit (a `[[link]]` in a different letter case). Not fixed; decide at the final pass.
- 2026-11-29 (T-111): the rules accept a blank date (`den: ""`, entry stays open) and `addMember` has no duplicate guard. Handled in the brief of T-107 (the page fills the date and refuses a duplicate).
- 2026-11-29 (T-112): review of T-105 found one must-fix (`--people 0` crash in the fake church script); fix Task T-114 queued behind T-106 (one Coder at a time), then Reviewer T-115, then Tester T-113.
- 2026-11-29 (T-117): review of T-106 found 1 must-fix (broken family note counted as ended) and 3 optional. Fix Task T-119 covers the must-fix and the family-named-like-a-Chi-phái name clash. Not fixed, logged: a `:` in a family name gets `bad_path` from main, not `bad_name` as PLAN decision 9 says (the screen shows the right sentence because the form checks first); a name in a subfolder such as `Gia đình/Cũ/CON.md` skips the name check (no screen builds such a path).
- 2026-11-29 (T-120): review of T-119 passed. Optional, not fixed: a note made outside the app in another folder, before the store refreshes, is not seen by the `createNote` name scan (nothing overwritten); main alone still lets a person or a family be named like a Chi phái (the forms refuse); the `exists` sentence says "gia đình hoặc Chi phái" even when the clash is a person; PLAN.md decision 9 does not record the wider rule (any note with that name). Rename refusal moved into T-107. PLAN.md wording left for a Plan change Task at the end if still wanted. The 8 `svelte-check` errors in `registry.ts` and `App.svelte` already existed before this Goal.
- 2026-11-29 (T-118): Families page tested, pass. Minor, not fixed: Escape, `Huỷ` and Ctrl+R drop typed text in the family form with no question (the same as the family form of plan 3's first screens; the unsaved-text question is a decision for the final pass); the form accepts a first member who already has a current family or sits in a broken family note, with no warning. Look at both again once T-107 and T-108 are in.
- 2026-11-29 (T-121): review of T-107 found 2 must-fix in `Đổi tên` (a name only main refuses leaves `ten` changed; an empty name wipes `ten`). Because T-109 (Chi phái pages) is being built on the same save-then-rename path, fix Task T-125 waits for T-109 and fixes both pages with one shared helper; T-126 reviews both. Optional, not fixed: a future end date moves a member to `Thành viên cũ` today; a broken family note keeps its old role after a `Vai trò gia đình` rename with no note on the Lists page; main `renameNote` passes `a:b` to the file system (raw ENOENT, screens cannot reach it, nothing changes on disk); a rename rewrites the month's log note (older than this Goal).
- 2026-11-29 (T-123): review of T-108 found 1 must-fix (hidden address text saved over the person's own `dia_chi`, narrow trigger) and 3 optional. Folded into T-125 (one Coder, no separate Task); T-126 reviews it; Tester T-124 waits for T-126. Optional, not fixed: a person who left a family and rejoined shows only as current (as PLAN decision 8 says).
- 2026-11-29 (T-125): the early-end-date sentence (`EARLY_END` in `src/shared/errors.ts`) is not in PLAN.md's error table; wording left for a Plan change Task at the end (with the T-120 PLAN note).
- 2026-11-29 (T-110): the real Windows file dialog was not opened by the Coder (tests stub it). If a typed non-image name slips past the filter, the app fills nothing and shows no message (PLAN has no error code for it). Left for the final pass.
- 2026-11-29 (T-126): review of T-125 and T-109 found 1 must-fix (a hand-written non-list `truong` is overwritten by `Đổi Trưởng Chi phái`; same readers for `chi_phai` and `thanh_vien`); fix Task T-130. Everything else held (rename refusals, restore of `ten`, counts 281 families and 1,000 distinct members, speed: Chi phái rename 920 ms, family 201 ms, person 100 ms). Optional, not fixed: a refused rename that restores `ten` writes two log lines for no change (race only); the `Trưởng mới` picker offers people whose note is broken (the pick is refused). `package.json` has two `@fontsource` packages from design step D2 that PLAN's package list does not name; they came with the pastor's own design session.
- 2026-12-02 (T-128): review of T-110 passed, 0 must-fix. Optional, not fixed: a photo stored with an NFD file name gets an NFC path that does not open it; a non-image name past the filter gives no message (PLAN has no code for it); a junction inside the photo folder pointing outside is accepted; a photo folder that is itself a junction may refuse its own files; a typed path (`..\..\x.jpg`, `C:\x.jpg`) is saved as typed; a stale comment in `src/main/index.ts:19`. Findings 1 and 5 matter for the plan that shows photos (find the file whatever the form of its name; refuse a stored path that leaves the photo folder). Real Windows dialog not opened by anyone yet: T-129 tries.
- 2026-12-02: T-130 Coder was gone with no Handback after a session break; Task restarted with a fresh Coder that continues from the uncommitted files.
- 2026-12-03 (T-129): Tester could not open the real Windows file dialog. Not checked: start folder Ảnh & Video, images-only list, shortcut (.lnk) and junction picks. GOAL check 10 says "by hand once": ask the user at the end. Leftover fake-data folder C:\Users\danng\AppData\Local\Temp\t129\ (delete was denied; tell the user).
- 2026-12-03 (T-130): fix passed its own tests. Two timing tests (`tests/main/speed.test.ts` warm open under 1 s, the 1,000-person rename in `lists.spec.ts` under 6000 ms) fail when the machine is busy and pass alone, also on the old code. Testers must run them alone. Not fixed: a bare link inside a real list (`truong: ["[[A]]"]`) is still dropped as before; T-131 checks whether that loses history.
- 2026-12-03 (T-131): review of T-130 passed. Optional, not fixed: a bare link inside a real list (`truong: ["[[A]]"]`, same in `chi_phai`, `thanh_vien`) is not shown and never gets `den`, never lost from the file (pre-existing; one-line fix in `src/core/records.ts` `entries`); an inline comment on a one-link line is dropped when it becomes a list; `thanh_vien: {}` or `true` shows a nameless member; seen once in 5 runs: a family rename right after a Chi phái rename said "links not fixed" naming the log file `2026-12` (cause not found, `src/main` untouched by T-130). Decide at the final pass. The Reviewer was refused a node_modules link and built from the project folder into a temp folder; project `out/` not rebuilt.
- 2026-12-03 (T-122): Family page tested, pass, no console errors. Minor, not fixed: future and absurd dates are accepted (`Thêm thành viên` took 0000, 1800, 2099, 2026-12-31; `Rời gia đình` 2099-01 moves the member to Thành viên cũ at once; the Goal does not say to refuse them); a rename rewrites old log lines to the new name; a name made in Obsidian under about 300 ms before `Đổi tên` is not refused; a member name in another letter case shows the "not in Người" sentence, still refused; page unstyled and cramped at phone width (design step D3). The "links not fixed" log 2026-12 note was not repeated in 11 rounds; lead: a family rename rewrites `[[…]]` in `_log/2026-12.md` while the rename appends its own lines to the same file. Not proven. The node_modules junction into a worktree was refused to testers, so they build from project src into a temp folder (git diff against a890cc7 empty).
- 2026-12-03 (T-124): Person page tested, pass. Minor, not fixed: the "Đang ở 2 gia đình" alert wraps with a lone comma between the links (look, step D3); one probe took 40 s (likely load). Rejoin case not checked. Trap for testers: the family spec copy launches the project stale out/main unless its MAIN line uses CM_MAIN.
- 2026-12-03 (T-127): Chi phái pages tested; checks 7 and 8 Chi phái parts seen working. Finding 1 is a must-fix by CONSTITUTION rule 2: `Sửa ghi chú` silently overwrites an outside edit made while the form is open; fix Task T-132, review T-133, test T-134, final pass T-135. Minor, not fixed unless T-132 does them: a refused rename writes log lines for no change; the `Trưởng mới` picker offers a broken-note person with a wrong refusal sentence; a blank `Thêm Chi phái` name shows the long forbidden-characters sentence; sorting `Lớp` descending puts people with no class first; full dates the app writes are unquoted while year-only dates are quoted (valid); Escape on the Trưởng form drops focus to the page body.
- 2026-12-03 (T-132): fix refuses `Lưu` with the `note_changed` sentence when the note changed after the form opened (typed text kept; pressing `Lưu` again saves). Not done: a refused rename (`Đổi tên`) still writes log lines for no change. The Coder read the person page code and says it has the same overwrite when one field is edited in the app and in Obsidian more than about 300 ms before `Lưu` (not run in the window); the Lists page looks fine. The person page is plan 3 code. Ask the user at the end: fix the person page the same way in this Goal (recommended) or leave it.
- 2026-12-03 (T-133): review of T-132 found 2 must-fix: (1) the page moves its saved timestamp to the newest copy after ANY error, so a first `Lưu` that fails for another reason lets the second `Lưu` overwrite the outside edit; (2) the person page (plan 3 code, T-77) overwrites an outside edit made more than about 300 ms before `Lưu`, proven in the window. Both go to T-136 (one fix Task; the person page is fixed in this Goal because CONSTITUTION rule 2 is a standing rule; the user is told in the report). Fix count for this problem: 2 of 3 allowed. Optional, not fixed: the second `Lưu` drops a same-field outside line by design and the sentence does not say so (the outside text is on the page but out of view while the form is open); the family form loses typed text when the note is deleted or broken outside and comes back; a typed broken name still gets "Hãy chọn một người có trong danh sách Người."; e2e tests cover the 3 s case only. Left in the temp folder, not ours: `cm-t111-LEbtWz`.
- 2026-12-03 (T-136): fix passed its own tests. Person page `Đổi trạng thái`, `Thêm mốc`, `Tin Chúa` build from the copy on screen and keep an outside edit (not changed). Open question for the user at the end: after the outside-edit warning, a second `Lưu` replaces the outside text in that same field; show the outside text next to the box first? Not probed: the person form losing typed text when its note goes missing or broken and comes back; held file tested only with a PowerShell lock.
- 2026-12-03 (T-137): review of T-136 passed. Optional, not fixed: a few-ms theoretical gap at PersonPage.svelte:77; the person form loses typed text when its note is broken then repaired outside (no outside text lost); the user question about showing the outside text before a second Lưu. Not checked: the real Chọn ảnh dialog with an outside edit; Thử lại pressed while a form is open. Left in temp (delete denied, build output only): Temp/t137-out under the user AppData Local folder.
- 2026-12-03 (T-134): test of T-132 and T-136 FAILED on 1 major: the person page `Sửa` warning is off screen (alert above the form, about 932 px above the visible area when `Lưu` is pressed), so a second `Lưu` saves over the outside text unseen. The Chi phái and family pages are fine. Fix Task T-138 is round 3 of 3 for this problem (T-132, T-136, T-138); if it fails the Orchestrator stops and asks the user. The sentence also does not say what a second `Lưu` does: T-138 adds one plain sentence (PLAN error-table wording left for a Plan change Task). This replaces the planned question to the user. Minor, not fixed: Chi phái and family `Sửa` forms look unstyled (step D3). Left in temp (delete denied, build output only): t134-out.
- 2026-12-03 (T-138): person page refusal now sits under Lưu and inside the window; all three edit forms add the sentence "Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô." (PLAN error table not updated: Plan change Task at the end, with the earlier wording notes). Not checked: a 1200x900 window; a pending rename plus a form error on the person page now shows two alerts.
- 2026-12-03 (T-139): review of T-138 passed. Optional, not fixed: the person-page top alert of a stopped rename says "bấm Thử lại" while the `Thử lại` button is hidden (`PersonPage.svelte:244-245`); a stopped rename sentence alone is still off screen at the top, nothing near `Lưu` (older than T-138, no data risk); PLAN.md error table lacks the new sentence and the edit kind (Plan change Task at the end); `tests/e2e/person.spec.ts:447` writes a screenshot into `evidence/T-138` on every e2e run. Left in temp (delete denied): t139-out and the Playwright test-results folders under `evidence/T-139/`.
- 2026-12-03 (T-140): person, family and Chi phái `Sửa` retested, pass; the warning with the new sentence sits next to `Lưu`, in view. Minor: on a long form the sentence sits flush with the bottom edge (737 of 738); the Chi phái `Sửa ghi chú` form is unstyled (step D3).
- 2026-12-03 (T-135): final pass done, pass and converged for the code; I ran `npm test` (402 of 402) and `tsc --noEmit` (exit 0) myself on 7184d75. Check 10 stays open until the pastor tries `Chọn ảnh…` once by hand. PLAN.md paperwork goes to Plan change Task T-141. Left in temp folders (not ours, deletes denied): t129, t134-out, t137-out, t139-out, cm-t111-LEbtWz, about 30 older cm-* folders, t100-red, t100prof (fake data and build output only).
- 2026-12-03 (T-141): PLAN.md now agrees with the code on the six points. One difference from the brief: the name check ignores letter case and treats NFC and NFD as the same, but does NOT ignore accents (`Trần` and `Tran` are two names). A later code Task if the pastor wants otherwise.
