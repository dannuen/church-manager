# BOARD

Goal: see GOAL.md (góp ý đợt 1: lọc Chi phái, thêm/bỏ gia đình tại Chi phái, gợi ý người vào ban)
Team version: 0.2.7

Counts: Tasks created 21 of cap 60 | fix Tasks 4 | blocked 0 | teammates spawned 22

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Task ids continue from the earlier Goals (last was T-329).

### T-330 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task for the góp ý đợt 1 Goal. Read CONSTITUTION.md, GOAL.md (Start commit b900944), PLAN.md, the last line of docs/plans/plan-changes.md, docs/plans/plan-7.md and plan-8.md (the shape to copy), docs/plans/plan-4.md decision 6 and docs/plans/plan-5.md decision 5, docs/gop-y-dung-thu.md items G5, G1, G3 (read only; never edit or commit it), and the code named in GOAL.md Constraints: gatherChiPhai (src/core/chiphai.ts), familiesOf, moveChiPhai, endsBefore (src/core/families.ts), ageSuggestion, genderSuggestion, joinMinistry (src/core/ministries.ts), saveMany, kept (src/renderer/nav.svelte.ts), the Tín hữu page, Chi phái page, Ban page, Person page, src/shared/api.ts, src/preload/index.ts, tests/e2e/fullscreen.spec.ts. Write docs/plans/gop-y-1.md (plan 9 to 11 are other Goals), same shape as plan-8.md: a Bridge and pages section plus numbered Decisions. Decide and write down: the new core function that ends a family's stay in a Chi phái (only the end date of the open stay, older stays untouched); how one Lưu writes several family files and ONE log line, and how a Lưu stopped by a locked file recomputes from fresh data so nothing is written twice; the exact Vietnamese sentences (add rows to docs/plans/error-codes.md); how the Tín hữu Chi phái filter is remembered with kept() and falls back to Mọi Chi phái; the people-in-two-families rule; the ban suggestion list reusing the same rule as the person page, with 10 rows and Xem hết; Thêm (saves at once) and Thêm tất cả (asks first). Update decision 6 of plan-4.md and decision 5 of plan-5.md (they say each change writes one file) and add one line to plan-changes.md. Then update PLAN.md and QUICKSTART.md as the templates say, with the Rules check, Open questions (none if you can), and Packages (none). End with the list of Tasks you recommend, one per story at least, each naming the Done checks it serves. No app code, no risky or tester Task for the Plan Task. One local commit with the Task ID.
- Handback: handbacks/T-330.md (commit 684cf6b; Plan Task, no risky/tester)

### T-331 Lọc Chi phái trên trang Tín hữu
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md in full (19 decisions; it wins over older plan files) and GOAL.md (your Done checks and the text 'You will see'). Plain markup and theme.css variables only; no new package. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. Build US1: core peopleChiPhai, kept.peopleChiPhai with reset(), the Chi phái button row on the Tín hữu page (same style as the status row, Mọi Chi phái and Chưa có Chi phái), the fallback to Mọi Chi phái when the chosen name is gone, empty-result sentence, no row when the church has no Chi phái; unit tests (include equality with gatherChiPhai) and tests/e2e/people.spec.ts; fullscreen screen 'Người, lọc Chi phái'. Decisions 1-3, 18. Checks 1, 2, 3 and the US1 part of 10.
- Handback: handbacks/T-331.md (commit 5df534e; risky.py: NOT RISKY; file list read: core, PeoplePage, theme.css, tests)

### T-332 Bỏ khỏi Chi phái tại trang Chi phái
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md in full (19 decisions; it wins over older plan files) and GOAL.md (your Done checks and the text 'You will see'). Plain markup and theme.css variables only; no new package. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. Build US2a: core joinChiPhai, leaveChiPhai, lastChiPhaiDate with unit tests; the row button Bỏ khỏi Chi phái and its small form (Từ ngày, Lưu, Huỷ) on the Chi phái page; look at every other place that assumed a family always has a Chi phái (Families page, dashboard counts) and keep them right; tests/e2e/chiphai.spec.ts. Decisions 4, 5, 9. Check 5 and the keyboard part of 10. Report in the Handback every place you found that assumed a Chi phái.
- Handback: handbacks/T-332.md (commit d0c3229; risky.py: NOT RISKY; file list read: core families, ChiPhaiPage, FamilyForm, theme.css, tests)

### T-333 Thêm gia đình vào Chi phái (chọn nhiều)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 6, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md in full (19 decisions; it wins over older plan files) and GOAL.md (your Done checks and the text 'You will see'). Plain markup and theme.css variables only; no new package. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. Build US2b: the Thêm gia đình picker (inline section, search without accents, current Chi phái text on each row, count line, Từ ngày, Lưu, Huỷ, empty and broken-file cases), EARLY_MOVE refused before any write, writeMany first-pass naming of the changed note (src/main/writer.ts; tests/main/bridge.test.ts), plainManyError and the reworded part-way note_locked sentence (tests/shared/errors.test.ts), the resend rule (decision 7); e2e for check 6 (outside edit, locked 2nd of 3 file, too-early date) and run lists.spec.ts and care.spec.ts too because the part-way sentence changes; fullscreen screen 'Chọn gia đình'. Decisions 6-8, 14. Checks 4, 6 and the keyboard part of 10.
- Handback: handbacks/T-333.md (commit 43ec234; risky.py: RISKY: src/main/writer.ts, flagged line is a JS 'delete picked[...]', not a file delete)
- Note: From T-332 and T-337: also close two early-date gaps: FamilyPage 'Đổi Chi phái' and FamilyForm Sửa must refuse a date before lastChiPhaiDate(rec.data) with EARLY_MOVE (decision 14) after a family has left a Chi phái; add tests. Also fix the outside-edit sentence shown by the Bỏ khỏi Chi phái form (T-337 finding: it speaks of typed text this form has not; read handbacks/T-337.md). Check 5 'thêm lại được' through Thêm gia đình is yours.

### T-334 Gợi ý người chưa vào ban trên trang ban
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7, 8, 9, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md in full (19 decisions; it wins over older plan files) and GOAL.md (your Done checks and the text 'You will see'). Plain markup and theme.css variables only; no new package. Tests start the app headless (CM_E2E_OFFSCREEN=1) and end it with app.close(); fake data only in a temp folder. Add each new screen to tests/e2e/fullscreen.spec.ts in the same commit (CONSTITUTION 14). Keep QUICKSTART.md current. One local commit with the Task ID after the full check parts TEAM-RULES asks for; heavy runs one at a time (mem.py first). Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/ or goals/2026-12-12-gop-y-dot-1/. Build US3: core personSuggestions (exactly the PersonPage rule; PersonPage switches to it), suggestedFor, joinOnce with unit tests for every check-9 case; MinistryPage section with Thêm (saves at once), Thêm tất cả (asks first, then one saveMany with a fixed batch, Thử lại), 10 rows plus Xem hết; the right heading for age and gender bans; none for functional bans; tests/e2e/ministries.spec.ts; fullscreen screen 'Ban có gợi ý' with many people. Decisions 10-13. Checks 7, 8, 9 and the keyboard part of 10.
- Handback: handbacks/T-334.md (commit c2b87af; risky.py: NOT RISKY; file list read: core ministries, MinistryPage, PersonPage, theme.css, tests)

### T-335 Final pass and full check
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 11
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Final pass (tag final-pass) for the góp ý đợt 1 Goal. Read CONSTITUTION.md and PLAN.md first, then GOAL.md in full (Start commit b900944), docs/plans/gop-y-1.md, every Handback T-330 to T-341 in handbacks/. Review the whole change since b900944 (git diff b900944..HEAD, code and tests, ignoring docs/gop-y-dung-thu.md, goals/, and docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md which are not part of this Goal). Look for: data loss or overwrite of an outside edit, family or person written twice, history lost, secrets, network exposure (no new IPC or listener expected), untrusted input, tests that would not fail on wrong code, anything that breaks other pages (Families page, dashboard, Danh sách, Thăm viếng, Người page) because a family can now have no Chi phái, and every CONSTITUTION rule. Then CONVERGE: for each of GOAL checks 1 to 10 and each user story say whether the code matches it (missing, partial, contradicts) and list anything built that GOAL did not ask for (unrequested). Run the project check yourself (heavy runs one at a time, mem.py first) and report the result. Findings need proof (file, line, how to trigger). Never edit code. Write handbacks/T-335.md with verdict pass or changes needed, 'converged: yes/no', and a 'Not checked or skipped' line.
- Handback: handbacks/T-335.md (changes needed, converged no; 1 must-fix; full check parts 1-9 green on 307c4b1)
- Note: Known minor findings already logged in BOARD Problems log (T-336, T-337, T-339, T-341); do not repeat them unless worse than described.

### T-336 Test: lọc Chi phái trên Tín hữu
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 1, 2, 3 and the US1 part of 10, docs/plans/gop-y-1.md decisions 1-3 and 18, handbacks/T-331.md (commit 5df534e). Use the real app on a fake church in a temp folder (CM_E2E_OFFSCREEN=1 as the e2e does, or the real window if you can see it) like a person: follow QUICKSTART.md 'Góp ý đợt 1, US1'; do every 'How to check' and compare every 'You will see' of checks 1, 2, 3, plus keyboard-only and widths 1280 to 3840 (audit plus screenshots; text readable, no overflow, track wraps). Also try: a Chi phái with a very long name, a church with no Chi phái, a family with no members, a broken family note, rename the chosen Chi phái outside the app. Look for errors and anything out of place. Check 3 'mở hội thánh khác': use a second fake church if you can. Never edit code. Write handbacks/T-336.md with pass or fail per check, evidence files in evidence/T-336/, a 'Not checked or skipped' line.
- Handback: handbacks/T-336.md (pass; evidence/T-336/)

### T-337 Test: Bỏ khỏi Chi phái
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md check 5 and the keyboard part of 10, docs/plans/gop-y-1.md decisions 4, 5, 9, handbacks/T-332.md (commit d0c3229). Use the real app on a fake church in a temp folder like a person; follow QUICKSTART.md 'Góp ý đợt 1, US2: Bỏ khỏi Chi phái'. Do every 'How to check' and compare every 'You will see' of check 5 (Huỷ changes nothing; Lưu: family leaves list, family page says Chưa có Chi phái, the family file only gains an end date and loses no line, ONE log line; adding the family back through 'Đổi Chi phái' works; Thêm gia đình is a later Task so skip it). Also: an end date earlier than the stay's start, a bad date, Escape, keyboard only, widths 1280 to 3840 with the form open (audit plus screenshots), a Chi phái with one family, the Families page and Sửa form for a family with no Chi phái (it can now save address and notes), a family with two open entries if you can build one. Never edit code. Write handbacks/T-337.md, evidence in evidence/T-337/, a 'Not checked or skipped' line.
- Handback: handbacks/T-337.md (pass; evidence/T-337/)

### T-338 Review: Thêm gia đình, writeMany, câu lỗi dùng chung
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 4, 6
- Tags: design
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md decisions 6-8 and 14, GOAL.md checks 4 and 6, handbacks/T-333.md, commit 43ec234 (diff vs 43ec234^). Review for: data loss (a family file written twice, an outside edit overwritten, a half-written batch that cannot be finished, the history of the old Chi phái lost), the resend rule (one log line for the whole batch even after a stopped Lưu), the src/main/writer.ts change and the reworded part-way note_locked sentence now shown by ListsPage and VisitForm (check no other caller or test relies on the old wording; run grep), EARLY_MOVE refused before any write, untrusted input (family names with odd characters, accent-free search, a broken family file), tests that really fail when the code is wrong, and match to GOAL.md. Findings need proof (file, line, how to trigger). Design Task: also use critique on the picker. Never edit code. Write handbacks/T-338.md with verdict pass or changes needed, a 'Not checked or skipped' line.
- Handback: handbacks/T-338.md (pass; 5 optional findings)

### T-339 Test: Thêm gia đình (chọn nhiều, lưu gặp trục trặc)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 5, 6, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 4, 5 (the 'thêm lại' part), 6 and the keyboard part of 10, docs/plans/gop-y-1.md decisions 6-9 and 14, handbacks/T-333.md (commit 43ec234) and the Reviewer's handbacks/T-338.md. Use the real app on a fake church in a temp folder like a person; follow QUICKSTART.md for Thêm gia đình. Do every 'How to check' and compare every 'You will see' of checks 4 and 6: pick two or three families (one with no Chi phái, one in another Chi phái), accent-free search, the count line, Lưu, then read the files (old stay kept with end date, ONE log line); outside edit while the picker is open; lock the second of three family files (Windows) then unlock and Lưu again, nothing written twice; a date earlier than the old stay; Bỏ khỏi Chi phái then add the same family back with Thêm gia đình (check 5). Also: no family left to add, a broken family file, a family with no members, keyboard only, widths 1280 to 3840 with the picker open and many families (audit plus screenshots), lists.spec and care.spec still show the reworded part-way sentence correctly. Never edit code. Write handbacks/T-339.md, evidence in evidence/T-339/, a 'Not checked or skipped' line.
- Handback: handbacks/T-339.md (pass; evidence/T-339/)
- Note: From T-338/T-340 (commit 2d187ef also in scope): Enter in the search box must do nothing; a ticked family removed or broken outside is counted in one plain line (T-340). Probe both. Reviewer taste questions go to the pastor at the end: a line listing ticked families; names across or down.

### T-340 Fix: Enter in Thêm gia đình search saves; ticked family dropping out silently
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 6
- Tags: design
- Fix of: T-333
- Problem: picker Enter saves early
- What to do: Design Task. Load impeccable first. Read design/STYLE.md first. Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md decision 8, handbacks/T-338.md findings 1 and 3 (read them), handbacks/T-333.md. Fix 1: in the Thêm gia đình card on ChiPhaiPage.svelte the search box is inside the form, so Enter there saves the ticked families with this month's date before Từ ngày is typed. Make Enter in the search box do nothing (preventDefault), keep Enter in Từ ngày and the Lưu button working; add an e2e test that ticks two families, types in the search box, presses Enter and asserts nothing was written and the card is still open. Fix 3: when a ticked family is no longer readable (deleted, renamed outside, or broken) show the existing broken-family line or one short plain Vietnamese sentence naming the count left out, so it does not drop silently; add a test; update docs/plans/gop-y-1.md decision 8 and error-codes.md if you add a sentence. Do not touch anything else. Tests start the app headless (CM_E2E_OFFSCREEN=1), end with app.close(); fake data only. Full check parts per TEAM-RULES (heavy runs one at a time, mem.py first). One local commit with the Task ID; git add files by name. Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/, goals/2026-12-12-gop-y-dot-1/, docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md.
- Handback: handbacks/T-340.md (commit 2d187ef; risky.py: NOT RISKY; file list read: ChiPhaiPage, theme.css, tests, docs)

### T-341 Test: gợi ý người chưa vào ban
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 7, 8, 9, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 7, 8, 9 and the keyboard/width part of 10, docs/plans/gop-y-1.md decisions 10-13, handbacks/T-334.md (commit c2b87af). Build the app from the latest commit before testing. Use the real app on a fake church in a temp folder like a person; follow QUICKSTART.md for the ministry suggestions. Do every 'How to check' and compare every 'You will see': open an age ministry, a gender ministry and a functional ministry; three people from the list, open each person page and see the same suggestion there; Thêm one person (saves at once, role Ban viên, this month); Thêm tất cả (asks, Huỷ changes nothing, then agree: all join, list disappears, ONE log line); 10 rows plus Xem hết with a ministry that has many fitting people. Check 9 cases: no birth date, already in another age ministry (still suggested for a gender ministry), status in the ended group, no gender, a broken note, a ministry with no age range or no gender. Compare the list with the person page for a sample of 20 people. Also: keyboard only, widths 1280 to 3840 (audit plus screenshots), the files written by Thêm tất cả (only the ministry rows, nothing else changed), a stopped Thêm tất cả (lock one file, Thử lại) if you can. Never edit code. Write handbacks/T-341.md, evidence in evidence/T-341/, a 'Not checked or skipped' line.
- Handback: handbacks/T-341.md (pass; 5 minor; evidence/T-341/)

### T-342 Fix: stale part-way log key in writeMany; Sửa asks for a date it has no box for
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 6, 8
- Tags: -
- Fix of: T-335
- Problem: writeMany stale part-way log key
- What to do: Read CONSTITUTION.md and PLAN.md first, then docs/plans/gop-y-1.md decision 7, handbacks/T-335.md finding 1 and 2 (read them), src/main/writer.ts lines ~300-340. Fix 1 (must): when a batch stops part-way, writeMany remembers it by 'log text | last file'; that memory is cleared only when the same batch finishes, so after Huỷ it stays and a later save of the same batch (after undoing one item) writes 2 files and NO log line (CONSTITUTION 12). Make the memory remember which notes (rel) were left when the batch stopped (a set, in place of true); on the next call with the same key skip the log line only if every file written in this call is in that set, otherwise write the line and clear the key. Keep the rule that a true resend of the same batch still gives ONE log line in total. Turn the Reviewer's proof into a real test: copy evidence/T-335/stale-log.test.ts into tests/main/ (adapt imports so it runs with the normal vitest config, delete the evidence-only config use), see it fail on old code and pass on new; keep the existing resend tests green. Fix 2 (small): FamilyForm.svelte Sửa, when a Chi phái is picked for a family whose history holds a date after this month, the EARLY_MOVE sentence asks for a date but this form has no date box; make it point to 'Đổi Chi phái' on the family page instead (add the sentence to src/shared/errors.ts, its test, docs/plans/error-codes.md); add one test. Do not touch anything else. Fake data only; tests end with app.close(). Full check parts per TEAM-RULES (heavy runs one at a time, mem.py first). One local commit with the Task ID; git add files by name. Never touch docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/, goals/2026-12-12-gop-y-dot-1/, docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md.
- Handback: handbacks/T-342.md (commit 8cdc53a; risky.py: NOT RISKY; I read the writer.ts diff myself: 7 lines, set of left notes; final pass re-reviews it)

### T-343 Test: lô lưu dở rồi lưu lại, Sửa gia đình
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 6, 8
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 4, 6 and 8, docs/plans/gop-y-1.md decision 7, handbacks/T-335.md (finding 1 and 2) and handbacks/T-342.md (commit 8cdc53a). Build the app from the latest commit before testing. Re-run ONLY the affected checks on a fake church in a temp folder, like a person: (a) check 6: lock the second of three family files, Lưu (saved in part), unlock, Lưu again: one log line, no family twice; (b) the Reviewer's sequence through the screen: Thêm gia đình with A and B, B locked so it stops, Huỷ, Bỏ khỏi Chi phái on A, Thêm gia đình again A and B and Lưu: the log must now have a new line for that save and match the files; the same with Thêm tất cả on a ministry (stop, Huỷ, Rời or undo one, Thêm tất cả again); (c) check 4 and 8 still give ONE log line for a normal save; (d) family page Sửa for a family whose Chi phái history holds a date after this month: Sửa points to Đổi Chi phái (no ask for a date without a box). Also run lists.spec and care.spec. Never edit code. Write handbacks/T-343.md, evidence in evidence/T-343/, a 'Not checked or skipped' line.
- Handback: handbacks/T-343.md (pass; evidence/T-343/)

### T-344 Final pass 2 and full check
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 11
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Second final pass (tag final-pass) for the góp ý đợt 1 Goal after fix T-342. Read CONSTITUTION.md and PLAN.md first, then GOAL.md in full (Start commit b900944), docs/plans/gop-y-1.md, and READ EVERY Handback in handbacks/ from T-330 to T-343 (the last final pass read only two). Review git diff b900944..HEAD (code and tests; not docs/gop-y-dung-thu.md, goals/, docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md). Pay special attention to the new writeMany memory in src/main/writer.ts (T-342): a true resend must log ONE line in total; a different save after Huỷ must log its own line; nothing can log twice or never; look for a path that breaks the existing Danh sách and Thăm viếng resend rule; and optional finding 4 of handbacks/T-335.md (Bỏ khỏi Chi phái may need Lưu twice after an outside edit): try to prove it, if proven it is a finding. Then CONVERGE per GOAL checks 1 to 10 and each story: missing, partial, contradicts, unrequested. Run the project check yourself (heavy runs one at a time, mem.py first). Findings need proof. Never edit code. Write handbacks/T-344.md with verdict pass or changes needed, 'converged: yes/no', and a 'Not checked or skipped' line.
- Handback: handbacks/T-344.md (changes needed, converged no; 1 must-fix, evidence/T-344/)

### T-345 Fix: Thử lại after a stopped batch can write with no log line; Bỏ khỏi Chi phái needs 3 Lưu; Thêm hides Thử lại
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7, 9, 10
- Tags: design
- Fix of: T-344
- Problem: writeMany log line missing
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-344.md in full (findings 1-3, replay files in evidence/T-344/: left-set.test.ts, probe-f1.spec.ts, probe-f4.spec.ts, vitest/pw configs) and handbacks/T-342.md. MUST FIX finding 1: in src/main/writer.ts writeMany, replace the Set of left notes with a Map<rel, raw text at the moment of the stop>; a call is a resend only if every note it writes still has that text right before its write (pre[i].raw); a left note changed in between gets a new log line. True resend keeps ONE line in total; T-181 case, Danh sach and Tham viEng resend keep working. Move the replay test (left-set.test.ts) into tests/main/ so it fails before and passes after. Also fix optional 2 (ChiPhaiPage.svelte line ~197: leaveBase = live.get(f.rec.rel)?.rec.mtimeMs ?? null; add an e2e that two Luu presses suffice, adapt probe-f4) and optional 3 (MinistryPage addOne clears batch so Thu lai and Them tat ca stay right; add a test). Not finding 4 (decision 13). Design Task: load impeccable first, read design/STYLE.md. Tests headless (CM_E2E_OFFSCREEN=1), app.close(); fake data in temp. Keep QUICKSTART.md current. One local commit with Task ID after the full check parts in order, one per call, mem.py first. Never touch docs/gop-y-dung-thu.md or goals/.
- Handback: handbacks/T-345.md (commit 5d496c9; risky.py: NOT RISKY; file list read: writer.ts 13 lines, ChiPhaiPage, MinistryPage, tests)

### T-346 Test: sửa T-345 (lô dừng giữa chừng, Bỏ khỏi Chi phái, Thêm sau Thêm tất cả)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 6, 7, 9, 10
- Tags: design
- Fix of: -
- Problem: -
- What to do: Design Task. Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 6, 7, 9, 10, handbacks/T-344.md (findings 1-3) and handbacks/T-345.md (commit 5d496c9). Use the real app on a fake church in a temp folder (CM_E2E_OFFSCREEN=1) like a person. Replay by screen: (a) finding 1: ban page, Thêm tất cả for 3 people, another program holds the 2nd file so it stops, then Thêm person 3 and Rời ban person 3, free the file, Thử lại: the log must have a line for every save and no write without a line; a true resend still logs ONE line total. (b) Bỏ khỏi Chi phái after an outside edit: Lưu twice at most. (c) a row's Thêm after a stopped Thêm tất cả keeps Thử lại and Thêm tất cả right. Also rerun regression by screen: Thêm gia đình part-way then Lưu again, Danh sách rename stop and Thử lại, Thăm viếng stop and Lưu again; nothing written twice or lost, log lines match. Never edit code. Write handbacks/T-346.md with pass or fail per item, evidence in evidence/T-346/, and a 'Not checked or skipped' line.
- Handback: handbacks/T-346.md (pass; evidence/T-346/)

### T-347 Final pass 3 and full check
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 11
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Third final pass (tag final-pass) after fix T-345. Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Start commit b900944), docs/plans/gop-y-1.md, handbacks/T-344.md, T-345.md, T-346.md. Review git diff 2643ff6..HEAD in full and re-check src/main/writer.ts writeMany for any path logging twice or never; then CONVERGE per GOAL checks 1 to 10 and each story (missing, partial, contradicts, unrequested; earlier passes read everything else and found only finding 1). Run the project check yourself (every check:part, in order, one per call, mem.py first). Never edit code. Write handbacks/T-347.md with verdict, 'converged: yes/no', 'Not checked or skipped'.
- Handback: handbacks/T-347.md (changes needed, converged no; 1 narrow must-fix; evidence/T-347/)

### T-348 Fix: two stops in a row, then an outside undo, then retry writes with no log line
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 4
- Tags: -
- Fix of: T-347
- Problem: writeMany log line missing
- What to do: Read CONSTITUTION.md and PLAN.md first, then handbacks/T-347.md in full (finding 1, replay test evidence/T-347/log-paths.test.ts, test F) and handbacks/T-345.md. In src/main/writer.ts writeMany: when a retry stops again, drop the notes it wrote from the left memory (reviewer's suggestion, not tried: in the catch near line 328, if left exists and resend() is true, delete written notes' rels from left), so a later write of such a note is not a resend and gets its own line. Keep green: true resend ONE line total, two-stop case with nothing in between (test B), bridge.test.ts, stale-log-t342.test.ts, left-changed-t345.test.ts, Danh sach and Tham viEng resend. Move log-paths.test.ts into tests/main/ (fails before, passes after). No UI change. One local commit with Task ID after the full check parts in order, one per call, mem.py first. Never touch docs/gop-y-dung-thu.md or goals/. Keep QUICKSTART.md current only if a step changes.
- Handback: handbacks/T-348.md (commit 3a37adf; risky.py: RISKY: flagged line is a JS Map delete, not a file delete; I read the 2-line writer.ts diff myself; final pass re-reviews it)

### T-349 Test: hai lần dừng liên tiếp rồi hoàn tác bên ngoài (T-348)
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 8
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md checks 4 and 8, handbacks/T-347.md finding 1 and handbacks/T-348.md (commit 3a37adf). With the real app on a fake church in a temp folder (CM_E2E_OFFSCREEN=1; rebuild out/ first if older than the commit): ban page, Thêm tất cả for 3-4 people; a real file lock stops it (stop 1), Thử lại while another note is still held (stop 2, resend writes some), free everything, put back one note the retry wrote outside the app to its exact earlier text, Thử lại: the log must have its own line for that write and no write without a line; a plain stop then Thử lại still logs ONE line total; Thêm gia đình part-way then Lưu, Danh sách rename stop then Thử lại, Thăm viếng stop then Lưu: nothing twice, nothing lost, log matches. Never edit code. Write handbacks/T-349.md with pass or fail per item, evidence in evidence/T-349/, 'Not checked or skipped'.
- Handback: handbacks/T-349.md (pass; evidence/T-349/)

### T-350 Final pass 4 and full check
- Role: reviewer
- Status: done
- Blocked by: T-349
- Done checks served: 11
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Fourth final pass (tag final-pass) after fix T-348. Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Start commit b900944), handbacks/T-347.md, T-348.md, T-349.md. Review git diff 5d496c9..HEAD (2 lines in src/main/writer.ts plus tests) and re-check writeMany for any path logging twice or never, including the T-342, T-345 and T-348 memory together; then CONVERGE per GOAL checks 1 to 10 (earlier passes found only writeMany log gaps). Run the project check yourself: every check:part in order, one per call, mem.py first. Never edit code. Write handbacks/T-350.md with verdict, 'converged: yes/no', 'Not checked or skipped'.
- Handback: handbacks/T-350.md (pass, converged yes; evidence/T-350/)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- Goal này ghi Task cap 25 (GOAL.md); config.json cho 60. Em giữ trần 25 của Goal. Bản nháp ở goals/2026-12-12-gop-y-dot-1/ của phiên khác, em không đụng.
- T-330: kế hoạch đổi câu 'lưu một phần' dùng chung (Danh sách, Thăm viếng cũng hiện) và bỏ luật 'gia đình luôn có Chi phái'; cả hai Goal đòi hoặc là sửa lỗi, Reviewer của T-333 xem lại.
- T-336: 4 lỗi nhỏ về hình (rìa phải hàng nút ngắn hơn bảng 12 px; dòng ghi chú lỗi lệch 4 px; lọc về ban đầu khi tải lại cửa sổ, đúng kế hoạch; tên Chi phái 120 chữ thành một nút rộng). Chưa sửa, đưa vào REPORT. Tệp docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md bị đổi tiêu đề thành chữ HOA bởi nguồn không phải của team; em không commit.
- T-337: 2 lỗi nhỏ (câu 'sửa từ ngoài' nhắc chữ đang gõ mà form không có; tiêu đề thẻ 2 dòng bị canh giữa). Chưa sửa; câu đó thuộc T-333 vì dùng chung câu lỗi.
- T-339: 3 lỗi nhỏ (nút Lưu hơi thấp dưới mép ở 1920x1080 khi có cảnh báo; chữ mờ ở hàng đã chọn 4.52:1; QUICKSTART bước 11 nói chưa test hai câu trống, Tester đã xem tay). Chưa sửa.
- T-341: 5 lỗi nhỏ, chưa sửa: dòng nhật ký 'Thêm tất cả' nói số người dự định chứ không phải số đã lưu khi bị dừng giữa chừng; tiêu đề cột là 'Việc' thay vì 'Thêm'; không có thông báo đọc to sau khi bấm Thêm; giới tính viết 'Nữ' hoa bị bỏ qua (luật cũ); tên người trong bảng cao 17 px.
- T-335: bản duyệt cuối cần sửa 1 lỗi: nhật ký thiếu 1 dòng sau chuỗi 'lưu dở, Huỷ, hoàn tác một mục, lưu lại cùng lô' (không tệp nào sai). Nguyên nhân cũ trong writeMany; giao T-342 sửa. 3 điều tuỳ chọn: 1 sửa kèm, 2 ghi lại (Thử lại thêm người vừa đổi trạng thái theo đúng kế hoạch), 1 chưa chứng minh.
- Resume: T-344 đang chạy nhưng người làm đã mất; đặt lại todo, khởi động lại reviewer mới.
- T-346: 1 lỗi nhỏ, chưa sửa: ở bề rộng 390px, thông báo lô dừng giữa chừng làm chữ 'Thử lại' xếp dọc và trang cuộn ngang ~31px (có thể đã có từ trước).
- Goal góp ý đợt 1 reached: 11/11 pass, full check green on 3a37adf (Orchestrator), final pass 4 converged.
