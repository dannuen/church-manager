# BOARD

Goal: see GOAL.md (mục 13 và 14: hộp hỏi, con trỏ, gom code chép)
Team version: 0.2.7

Counts: Tasks created 25 of cap 60 | fix Tasks 4 | blocked 0 | teammates spawned 28

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Task ids continue from the earlier Goals (last was T-262).

### T-263 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- Problem: -
- What to do: Plan Task. Read CONSTITUTION.md, GOAL.md (start commit 4a1f02a), PLAN.md, the last line of docs/plans/plan-changes.md. This Goal is a refactor plus a keyboard fix: no new stack, package or saved data. Add to PLAN.md only what the later Tasks share: the shared ask-dialog component (file name, props, how Escape, focus return and LeaveAsk holdLeave/closing(fn, typed) work with showModal(); check Frame 'Sua bo cuc' / 'Xong' because .ask-scrim today lets clicks through), the rule for focus return after a form closes (copy what MinistriesPage, MinistryPage, BcsPage do), and where the date check and its sentence live. Keep it short. Update the Goal line and the Rules check section; QUICKSTART.md only if needed. One local commit.
- Handback: handbacks/T-263.md (commit 1116b2c)

### T-264 Một hộp hỏi chung bằng <dialog>
- Role: coder
- Status: done
- Blocked by: T-263
- Done checks served: 1, 2, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do 'Viec 1' in GOAL.md exactly, all bullets. Write screen (e2e) tests for each kind of ask box: Tab and Shift+Tab loop inside, Escape picks the safe choice, focus returns where it was.
- Handback: handbacks/T-264.md (commit 7380dbe; risky.py: NOT RISKY; full check green)

### T-265 Đóng form thì con trỏ về nút đã mở
- Role: coder
- Status: done
- Blocked by: T-276
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do 'Viec 2' in GOAL.md. e2e tests: close by Huy, Escape and Luu on Families, ChiPhaiList, Family, ChiPhai and Person page forms; focus returns to the opening button.
- Handback: handbacks/T-265.md (commit 909324f; risky.py: RISKY)
- Note: From T-272 finding 3: person edit, Huỷ then 'Bỏ chữ đã gõ' closes the form with focus on body, not on Sửa.

### T-266 Gom kiểm tra ngày
- Role: coder
- Status: done
- Blocked by: T-278
- Done checks served: 4, 5, 6
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do 'Viec 3' in GOAL.md. Unit tests: year, year-month, year-month-day, month 13, day 45, empty.
- Handback: handbacks/T-266.md (commit 6951d8f; risky.py: NOT RISKY)

### T-267 Gom lưu có mốc
- Role: coder
- Status: done
- Blocked by: T-285
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do item 4a in GOAL.md. Merge only if the code gets shorter and behaviour is identical; otherwise leave it and write why (no commit needed then).
- Handback: handbacks/T-267.md (not merged: would add 5 lines; no commit)

### T-268 Gom phần đổi tên
- Role: coder
- Status: done
- Blocked by: T-267
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do item 4b in GOAL.md. Merge only if the code gets shorter and behaviour is identical; otherwise leave it and write why.
- Handback: handbacks/T-268.md (commit ba0c3ff; risky.py: NOT RISKY)

### T-269 Gom kiểm tra tên mới
- Role: coder
- Status: done
- Blocked by: T-286
- Done checks served: 5, 6
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Do item 4c in GOAL.md. Merge only if the code gets shorter and behaviour is identical; otherwise leave it and write why.
- Handback: handbacks/T-269.md (commit 96239aa; risky.py: NOT RISKY)

### T-270 Tài liệu và full check
- Role: coder
- Status: done
- Blocked by: T-287
- Done checks served: 6, 7, 9
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints and the 'Viec phai lam' section). No new package, no change to saved keys or file formats, no visible change beyond the Goal. Do not drop or loosen a test; a test you must change gets its reason in the Handback. Fake data only, in a temp folder outside OneDrive; test windows off screen. One local commit with the Task ID. Handback gives lines added and removed in src (git diff --numstat). Update docs/plans/plan-changes.md (one line), QUICKSTART.md only if a usage step changed, and mark findings 13 and 14 in docs/kiem-tra-2026-12-07.md (say what was left unmerged and why). Report src lines added/removed for the whole Goal (from 4a1f02a) and for part B alone (must be net shorter). Then run the full check check:part1 to check:part9, one per call, mem.py before each.
- Handback: handbacks/T-270.md (commit 0a7c4e4; check:part1-9 green)

### T-271 Xem lần cuối
- Role: reviewer
- Status: done
- Blocked by: T-270
- Done checks served: 8
- Tags: final-pass
- Fix of: -
- Problem: -
- What to do: Final pass over git diff 4a1f02a..HEAD against GOAL.md and CONSTITUTION.md, with converge check. Watch in particular: typed text lost, and edits made in Obsidian being overwritten. Also check that no test was dropped or loosened without a written reason.
- Handback: handbacks/T-271.md (pass; converged; no must-fix)

### T-272 Test hộp hỏi bằng bàn phím
- Role: tester
- Status: done
- Blocked by: T-264
- Done checks served: 1, 2, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit 7380dbe (T-264) against Done checks 1, 2, 5 in GOAL.md and 'Việc 1'. Use the app through the real screen with the keyboard.
- Handback: handbacks/T-272.md (fail: PeoplePage focus)

### T-273 Hộp ở Thêm người trả con trỏ về chỗ cũ
- Role: coder
- Status: done
- Blocked by: T-272
- Done checks served: 2
- Tags: -
- Fix of: T-264
- Problem: ask box focus return
- What to do: Fix finding 1 in handbacks/T-272.md: after the safe choice in the 'Thêm người' question box the cursor must return where it was (stay() in PeoplePage.svelte moves it to Họ tên). Add a case to tests/e2e/asks.spec.ts opening that box from Huỷ.
- Handback: handbacks/T-273.md (commit f95de92)

### T-274 Test lại hộp Thêm người
- Role: tester
- Status: done
- Blocked by: T-273
- Done checks served: 2
- Tags: -
- Fix of: -
- Problem: -
- What to do: Retest finding 1 of handbacks/T-272.md on the T-273 commit: box opened from Huỷ, Lưu and the text boxes returns the cursor.
- Handback: handbacks/T-274.md (pass)

### T-275 Hết hộp lỗi EPIPE
- Role: coder
- Status: done
- Blocked by: T-274
- Done checks served: 10
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md Done check 10. Bug the user saw several times: the Electron main process shows 'Uncaught Exception: Error: EPIPE: broken pipe, write' from console.error in retry() of src/main/watch.ts. It happens when the process that started the app is gone, so stdout/stderr is a closed pipe, and a refresh or log write fails. All console writes in src/main can hit it (index.ts, watch.ts, writer.ts), so fix it once at start-up: ignore EPIPE on process.stdout and process.stderr only. Do not add a general uncaughtException handler that hides other errors. Regression test first: red before, green after; the app must keep running and refreshing. The test must end its own app and must never show a box on screen. Also check that no spec or helper in tests/ or scripts/ leaves the app alive (app.process().kill() appears to end only the launcher; use app.close() and delete temp folders after it). Never stop processes you did not start. No new package. One local commit with the Task ID; include the waiting QUICKSTART.md wording line (from T-273) in it. Handback gives lines added and removed in src.
- Handback: handbacks/T-275.md (commits e745f3e, ead4338; risky.py: NOT RISKY)

### T-276 Test hộp lỗi EPIPE
- Role: tester
- Status: done
- Blocked by: T-275
- Done checks served: 10
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md and GOAL.md Done check 10. On the T-275 commit: start the app off screen with fake data, close the reading end of its stdout and stderr, make a refresh fail, and show that the app stays alive with no uncaught exception and no error box, and still picks up a later file change. End your probe with app.close(), delete temp folders after it, then list electron processes you started: none may be left. Never stop processes you did not start.
- Handback: handbacks/T-276.md (pass)

### T-277 Xem lại con trỏ sau khi đóng form
- Role: reviewer
- Status: done
- Blocked by: T-265
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Review commit 909324f (T-265) against GOAL.md 'Viec 2', Done checks 3 and 5, CONSTITUTION.md. risky.py flagged the save calls in PersonPage.svelte. Look for: typed text lost when a form closes (Escape now also closes Doi trang thai, Them moc, Tin Chua; the '!asking' guard was removed from the Sua form), a save that closes the form after a failure or over newer text, outside edits overwritten, rename flow (done, replaceArg, carry of private text).
- Handback: handbacks/T-277.md (changes needed: 1 must-fix, older than 909324f)

### T-278 Test con trỏ sau khi đóng form
- Role: tester
- Status: done
- Blocked by: T-284
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md (rule 15), PLAN.md, GOAL.md Done checks 3 and 5, handbacks/T-265.md. By keyboard on the real screen: close by Huy, Escape, Bo chu da go and Luu on the Families, ChiPhaiList, Family, ChiPhai and Person forms; the cursor is on the opening button (exceptions: the table in the Handback). Also Thu lai after a rename that stopped part-way, and typed text kept. Run form-focus and the unsaved, outside-edit and rename specs. End apps with app.close(), check each recorded process ID is gone.
- Handback: handbacks/T-278.md (pass; 1 minor)
- Note: Also try T-277 finding 2: Escape in an open drop-down, suggestion list or date picker on Đổi trạng thái, Thêm mốc, Tin Chúa may also close the form.

### T-279 Lưu chậm không đóng form mở sau
- Role: coder
- Status: done
- Blocked by: T-277
- Done checks served: 3, 5
- Tags: -
- Fix of: T-265
- Problem: late save closes another form
- What to do: Fix finding 1 (must-fix) in handbacks/T-277.md: a save that ends late closes a form opened after it and drops its typed text. Pages: PersonPage, FamilyPage, ChiPhaiPage; check FamiliesPage, ChiPhaiListPage, MinistryPage, MinistriesPage and BcsPage for the same and fix where proven. Move the probe evidence/T-277/late-save.spec.ts into tests/e2e as the regression test. The focus return of T-265 must still work.
- Handback: handbacks/T-279.md (commit 848f8e7; risky.py: RISKY; full check green)

### T-280 Xem lại bản sửa lưu chậm
- Role: reviewer
- Status: done
- Blocked by: T-279
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Re-review finding 1 of handbacks/T-277.md on the T-279 commit: a late save no longer closes another form or drops typed text on any page with forms; no new loss; focus return still works; no test loosened.
- Handback: handbacks/T-280.md (changes needed)
- Note: T-279 untested: BcsPage moveTerm still sets mode='' when late; a late rename (Person, Family, ChiPhai) still calls replaceArg and may drop a newer form.

### T-281 Đổi tên chậm không đóng form mở sau
- Role: coder
- Status: done
- Blocked by: T-280
- Done checks served: 3, 5
- Tags: -
- Fix of: T-279
- Problem: late save closes another form
- What to do: Fix the finding in handbacks/T-280.md: a rename that ends late (BcsPage moveTerm and Thử lại; PersonPage, FamilyPage, ChiPhaiPage replaceArg) closes a newer form and drops its typed text. Regression tests in tests/e2e from the evidence/T-280 probe. Rename must still finish, private text must still carry over, focus return must still work.
- Handback: handbacks/T-281.md (commit f549d03; full check green)

### T-282 Xem lại bản sửa đổi tên chậm
- Role: reviewer
- Status: done
- Blocked by: T-281
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Re-review the finding of handbacks/T-280.md on the T-281 commit: no typed text lost, rename still completes, private text carried, no test loosened.
- Handback: handbacks/T-282.md (changes needed)

### T-283 Đổi tên không làm mất chữ đang gõ
- Role: coder
- Status: done
- Blocked by: T-282
- Done checks served: 3, 5
- Tags: -
- Fix of: T-281
- Problem: late save closes another form
- What to do: Read CONSTITUTION.md and PLAN.md first, then GOAL.md (Done checks, Out of scope, Constraints) and handbacks/T-282.md. Fix finding 1 there: a rename or Thử lại drops typed text of a form already open, without asking. List every text box on PersonPage, FamilyPage, ChiPhaiPage, BcsPage (forms, Cần thăm, Nhiệm kỳ mới) and check each against Đổi tên/Sửa and Thử lại. User approved on 2026-12-08: Thử lại asks 'Bỏ chữ chưa lưu?' first (BcsPage counts the new-term form too), and Đổi tên / Sửa cannot be pressed while Cần thăm is open. No other visible change; if more is needed, hand back blocked. Move evidence/T-282/retry-open-form.spec.ts into tests/e2e as the regression test, red before, green after. Focus return and private-text carry must still work. Do not drop or loosen a test; give the reason for any test you change. No new package, no change to saved keys or formats. Fake data in a temp folder outside OneDrive, windows off screen, end apps with app.close(). One local commit with the Task ID. Run the full check, one part per call, mem.py before each. Handback gives lines added and removed in src.
- Handback: handbacks/T-283.md (commit d987cae; risky.py: NOT RISKY; full check green)

### T-284 Xem lại bản sửa chữ đang gõ khi đổi tên
- Role: reviewer
- Status: done
- Blocked by: T-283
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Re-review finding 1 of handbacks/T-282.md on the T-283 commit: on PersonPage, FamilyPage, ChiPhaiPage, BcsPage no text box loses typed text through rename or Thử lại without asking; rename still completes, private text carried, focus return works, no test loosened.
- Handback: handbacks/T-284.md (pass)

### T-285 Test kiểm tra ngày sau khi gom
- Role: tester
- Status: done
- Blocked by: T-266
- Done checks served: 4, 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit 6951d8f (T-266) against GOAL.md Done checks 4 and 5 and 'Việc 3'. On the real screen, on the person, family, Chi phái and ministry date boxes: good partial dates save, month 13 and day 45 are refused with the same sentence and the same example as before (2026-11, or 2026-11-28 on the milestone boxes), typed text stays, an empty box behaves as before. Run rg realDate src and the unit test of src/core/dates.ts. No code edits. Fake data, off screen, app.close().
- Handback: handbacks/T-285.md (pass)

### T-286 Test đổi tên người sau khi gom
- Role: tester
- Status: done
- Blocked by: T-268
- Done checks served: 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit ba0c3ff (T-268) against GOAL.md Done check 5: PersonPage rename now uses moveGroupFile. On the real screen compare with the behaviour before (diff from 6951d8f): successful rename; rename refused (note held, Thử lại); rename where links are not fixed (cm:links_not_fixed: form closes or stays as before, sentence 'Đã lưu một phần. Họ tên mới…', Thử lại finishes); refused Thử lại after that; private note and Cần thăm carried; typed text asked about. Run the person, late-rename, retry-open-form and unsaved specs. No code edits. Fake data, off screen, app.close().
- Handback: handbacks/T-286.md (pass; 1 older minor)

### T-287 Test kiểm tra tên mới sau khi gom
- Role: tester
- Status: done
- Blocked by: T-269
- Done checks served: 5
- Tags: -
- Fix of: -
- Problem: -
- What to do: Test commit 96239aa (T-269) against GOAL.md Done check 5 and item 4c. On the real screen: new family, new Chi phái, new ministry, and rename of family, Chi phái, ministry: a taken name (other letter case, other Unicode form), a name with / or \, empty and too long are refused with the same sentences as before (compare git diff ba0c3ff 96239aa), typed text stays; a good name saves. Run families, chiphai, ministries, rename-t125 and late-rename specs. No code edits. Fake data, off screen, app.close().
- Handback: handbacks/T-287.md (pass; old build not run: auto mode denied)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-264 blocked twice: free memory under 2000 MB (1482, then 1658). Asked the user to close programs.
- Resume 2026-12-07: memory OK (6438 MB free), new Coder continues T-264 from the working tree
- T-272 minors: Sửa bố cục/Xong leave focus on nothing (not in Goal); after a box's action button focus can be on nothing (person edit: check in T-265)
- T-272: possible leftover test window or process (fake data); %TEMP%/agent-team/T-272 not deleted
- User saw an on-screen error box (EPIPE in console.error, src/main/watch.ts retry) on 2026-12-07 about 17:43. Likely a leftover test app whose test script had ended; not proven. The app can show this box whenever the console it was started from is gone and a file refresh or log write fails. Not in this Goal; list in REPORT problems.
- EPIPE box 2026-12-07 22:04: proven to be a leftover test app from T-274's probe (PID 12180, window title Error, parent gone; 8260 is a second leftover). Stopping them was refused by the auto mode classifier; asked the user. App fix: T-275. Every later brief: end probes with app.close(), never app.process().kill().
- User closed the leftover test apps (2026-12-07 22:18). T-272 temp folder deleted. %TEMP%/cm-t274-3goBM6 and cm-t274-HkONn2 (fake data) still there: removal was denied. CONSTITUTION rule 15 added at the user's request.
- T-277: a slow save could close a form opened after it and lose its typed text (older than this Goal; needs a save that takes seconds). Fixed in T-279.
- Resume 2026-12-08: T-279 Coder gone; new Coder continues from tests/e2e/late-save.spec.ts (evidence/T-279/red.log)
- T-282 must-fix: Thử lại with a form open (4 pages) and Cần thăm text on FamilyPage Đổi tên drop typed text. Third fix on this Problem would hit the limit: asked the user.
- 2026-12-08: user approved a third fix on 'late save closes another form' (T-282 finding 1), covering every text box on the four pages
- T-284 optional: after a stopped Đổi tên (family, Chi phái), Thử lại asks 'Bỏ chữ chưa lưu?' though nothing new was typed; nothing lost. List in REPORT problems.
- T-278 minor: after a refused or stopped Lưu the cursor is often nowhere and Escape does nothing until Tab; nothing lost. Not checked whether Escape on the Loại mốc suggestion list also closes the form. List in REPORT.
- T-286 minor, older than this Goal: on the person page the refused-rename sentence can be scrolled out of view. List in REPORT.
- T-270: free memory under 2000 MB before check:part4 (1874 MB after stopping all teammates); asked the user to close programs
- 2026-12-08: user freed memory (3460 MB); new Coder runs check:part4-9 for T-270
