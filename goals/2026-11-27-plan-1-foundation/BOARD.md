# BOARD

Goal: see GOAL.md
Team version: 0.2.0

Counts: Tasks created 59 of cap 60 (all done; Goal reached again 2026-11-28 after the user's changes: T-53 to T-59) (cap raised from 50 by the user 2026-11-28) | fix Tasks 8 (T-50 added; T-31, T-33; T-25 was earlier; rename-halfway problem is on its 3rd fix: if T-34 still finds it, ask the user) | blocked 0 | teammates spawned 23

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

Note (2026-11-27): User approved (2026-11-28): 3 extra packages (vite, @sveltejs/vite-plugin-svelte, @types/node) and `npm start` as the start command. Trace check PASS.

### T-01 Plan
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md, PLAN.md (pre-filled) and the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`. Check that PLAN.md is complete and agrees with the build plan; fix any gap in PLAN.md. Write QUICKSTART.md from `~/.claude/agent-team/templates/QUICKSTART.md` (npm install, npm run dev, how to make a fake church). Write no app code. Finished = PLAN.md has every Rules check line, Open questions `none`, QUICKSTART.md exists.
- Handback: handbacks/T-01.md
- Skills loaded (reported): ponytail, superpowers:verification-before-completion

### T-02 Project scaffold
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 1** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-02.md
- Skills loaded (reported): -

### T-03 Frontmatter read and write (src/core/note.ts)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: FIRST tighten tests/core-purity.test.ts so it catches every forbidden import named in handbacks/T-12.md finding 1 (os, child_process, crypto, node: prefixes, require, dynamic import, svelte, ../../src/main, sub-folders of src/core); run evidence/T-12/purity-gap.mjs idea to prove it fails on those, then passes on the real code. THEN Read CONSTITUTION.md and PLAN.md first. Build **Task 2** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-03.md (done, commit 0ec2f24)
- Skills loaded (reported): -

### T-04 Partial dates, age, school grade (src/core/dates.ts)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 3** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-04.md (done, commit 26a6138; test line for 2009 changed to "Lớp 12", accepted)
- Skills loaded (reported): -

### T-05 Links and names (src/core/links.ts)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 4** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-05.md (done, commit cb587bb; NOT RISKY)
- Skills loaded (reported): -

### T-06 Dashboard layout rules (src/core/layout.ts)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 4, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 5** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-06.md (done, commit 2196579; NOT RISKY)
- Skills loaded (reported): -

### T-07 Vault store and safe writer
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Build **Task 6** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-07.md (done, commit e6f7dcf; RISKY: real file writes/deletes)
- Skills loaded (reported): -

### T-08 Fake church + speed check
- Role: coder
- Status: done
- Blocked by: T-06, T-07
- Done checks served: 3
- Tags: -
- Fix of: -
- What to do: NOTE from T-25: after a refused rename the store already holds the outside edits, so a later refresh does not list those notes as changed; make sure the "Sửa ngoài ứng dụng" log still gets a line for them. New error codes (not_utf8, unreadable, bad_path, note_changed) are not in PLAN.md; do not invent screens for them here. NOTE from T-23: markOutsideEdits must be given `added` files as well as changed ones, or Done check 5 fails. Read CONSTITUTION.md and PLAN.md first. Build **Task 7** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-08.md (done, commit 51f6961; RISKY: writes files; warm load 1000 people 158-203 ms)
- Skills loaded (reported): -

### T-09 Folder watcher
- Role: coder
- Status: done
- Blocked by: T-07
- Done checks served: 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. NOTE (resume 2026-11-28): a previous run left tests/main/watch.test.ts (untracked, no watcher yet). Read it; reuse it if it fits the plan, else replace it. Build **Task 8** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-09.md (done, commit c3d866b; RISKY by script, hits only in test file; Orchestrator saw npm test 93/93, tsc 0. Watcher not yet wired to a window.)
- Skills loaded (reported): -

### T-10 Package, Hub and settings
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: ALSO restrict src/main/index.ts so ELECTRON_RENDERER_URL is only loaded when it points at 127.0.0.1 or localhost (handbacks/T-12.md finding 2). Read CONSTITUTION.md and PLAN.md first. Build **Task 9** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. Finished = that Task's tests pass, `npm test` passes, and one local git commit with the message given in the plan.
- Handback: handbacks/T-10.md (done, commit cba659b; RISKY: file writes in settings.ts; Orchestrator saw npm test 124/124, tsc 0; app-start not checked: Coder command was denied)
- Skills loaded (reported): -

### T-11 App shell: start screen, frame, grid, edit mode, people tile
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 3, 4, 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first (PLAN.md now lists every error code with its plain Vietnamese sentence, from T-43). Every error code a screen can meet must show that plain sentence, never raw error text; `links_not_fixed` must read as 'moved, these notes need repair', not 'failed'. Block a double click on create-church (two creates at once make two churches; handbacks/T-42.md optional 1). The church.json `media` path must not be used until a Task limits it. Build **Task 10** of the build plan `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`, exactly as written there (files, interfaces, tests, steps). Work in `F:\Church Manager App`. Use only fake data in a temp folder outside OneDrive. This is a design Task only if the plan says so; if you change how something looks, say so in the Handback. Finished = that Task's tests pass, `npm test` passes, `npx tsc -p .` exit 0, `npm run build` passes, and one local git commit with the message given in the plan (add (T-11) if missing); commit only your files.
- Handback: handbacks/T-11.md (done, commit f17bfd1; Orchestrator saw npm test, tsc; e2e 2 passed; tile 1000->1001 in 439 ms)
- Skills loaded (reported): -

## Problems log

- 2026-11-28: T-49 final pass: changes needed. Must-fix: no way back to the start screen after first open, so QUICKSTART steps for a second church cannot be followed (US1 partial). Orchestrator waits for the user: fix with a `Đổi Hội Thánh` button (recommended) and raise cap to 60 (T-50 fix, T-51 Tester, T-52 final pass), or reword QUICKSTART. Could hurt later: moved church folder cannot be added back; `_log` line per pulled file on every PC risks git merge conflicts (design question); for plan 2: phone numbers read as numbers, extractLinks slow on 50,000 `[[`, cut-off settings.json makes app forget the Hub. Speed warm load 135-138 ms; watch 306-331 ms, burst 1100-1139 ms.

- 2026-11-28: T-45: Done check 6 says a broken-YAML person file is "shown with a warning"; no screen shows it (only the people count). Orchestrator reads this as a gap in the app, not a wrong check: fix T-47 adds a plain warning line on the people tile, Tester T-48 re-checks, then final pass T-49. 49 of 50 Tasks: no room left for another fix round; asked user about the cap. T-45 minor (left open): Người number cut off at 420 px or less; Escape does not close Thêm ô menu; damaged layout falls back silently; reload in edit mode drops unsaved edits; Testers cannot run `npm start` without touching real settings.

- 2026-11-28: T-44 pass, 7 optional. Fix T-46 (small): block navigation away from the app page and new windows (index.ts:100-116); the final pass covers it, no separate re-review. Left open: no way back to the start screen after first open (not in Goal; note for next plan); unknown module ids accepted by validLayout; focus falls to page top after `Sửa bố cục`/removing a tile; silent `…` on failed count; orphan church folder if Hub list write fails after create; e2e does not click Mặc định/Thêm ô/move/resize. Port check at run time was refused by permissions in T-44: Tester T-45 must check no port.

- 2026-11-28: T-40 minor: raw errors for long names/SyntaxError; name with U+202E accepted; BOM file counts as broken; junk layout tiles `[1,null,"a"]` accepted. T-11 coder told to validate layout from disk and show the any-other-error sentence. Recheck at final pass.

- 2026-11-28: GOAL says styling stays plain in this Goal, so no `design` tag and no style brief for T-11. Vietnamese error sentences in PLAN.md (T-43) are not proofread: check at the final pass.

- 2026-11-28: T-42 pass. Optional for T-11: double create-church call both succeed (block double click); raw error text for BOM/cut-off lists and long names; refuseOneDrive exists twice. Plan change T-43 added: PLAN.md gets every error code with a plain Vietnamese sentence before screens (T-11).

- 2026-11-28: T-28 speed test ran while another agent ran tests: warm load of 1,000 people 735, 798, 1432 ms (earlier quiet runs 144-203 ms). Margin against 1 s target is thin under load; recheck on a quiet machine at the final pass. Watch burst test 1104-1418 ms, passed 3/3.

- 2026-11-28: T-39 Reviewer: changes needed (hubChurches treats a non-list churches.json as empty so hubAddChurch overwrites it; createPackage does not check the name). Fix T-41 (also optional 3 junction into OneDrive, 5 parallel hubAddChurch loses entries), re-review T-42, then Tester T-40, then T-11. Left open: loadSettings treats any read error as no settings; BOM/raw-error/unchecked layout tiles/leftover *.tmp (Task 10 notes). Whichever Task first uses church.json `media` path must refuse network paths (\server\share) and never delete or overwrite there on church.json's word. tests/main/watch.test.ts "burst of 200 files" failed once under load, then passed 5 runs: Tester T-40/T-28 rerun it; watch it at final pass (Done checks 5, 7).

- 2026-11-28: T-27 Reviewer: changes needed on scripts/fake-church.ts (`name` option with `..` escapes folder). Fix T-37 (also junction refusal and --people cap, cheap), re-review T-38, then Tester T-28. Optional left open: refused save during a running refresh logs the line twice (P4); locked log file loses the line and caller gets EPERM not note_changed (P5). Recheck at final pass.

- 2026-11-28: T-36 pass on rename path. New optional (left open): UTF-16 note or bad-byte link name stays dead (was dead before); delete-only share lock gives one false "Sửa ngoài ứng dụng" line (writer.ts:136-137); error does not tell broken notes (fix by hand) from locked (retry). Recheck at final pass.

- 2026-11-28: T-35: a rename with a broken/non-UTF-8 linking note ends with `links_not_fixed` although the move worked; a screen must say "moved; these notes need repair", not "failed". Add to PLAN.md at next Plan change.

- 2026-11-28: User approved a 4th fix (T-35) for T-34 must-fix 1 and 2, then re-check T-36. Optional T-34 findings left open (W5 log held >1.5 s waits for next event; X5 injected race; X4 third rename after links_not_fixed; X7 link in YAML key/comment).

- 2026-11-28: T-34 Reviewer: changes needed (W7 mark not removed when move fails; X6 broken/non-UTF-8 linking note silently skipped in rename). 3 fix Tasks already used on rename-halfway (T-25, T-31, T-33): asking the user before a 4th. T-30 Tester, T-24 Tester, T-27 Reviewer, T-28 Tester wait.

- 2026-11-28: T-33 adds error code `links_not_fixed` (note renamed but some links still old; err.notes lists them; same rename again fixes them) and `err.notes` on `note_locked`. Not in PLAN.md; screens must say both in plain words. Memory of leftovers lost on restart; renaming back repairs.

- 2026-11-28: T-31 adds error code `note_locked` (linking note, log or unreadable note is read-only/held; rename refused, nothing changed). Not in PLAN.md; add at next Plan change, screens must say it in plain words. While any note is unreadable, every rename is refused. No rollback if a lock lands between check and writes. T-33 now waits for T-32 (same files).

- 2026-11-28: T-29 Reviewer: changes needed on watch.ts and writer.ts own-write window. Fix T-33 (after T-31, same file writer.ts), re-review T-34, then Tester T-30. Decision by Orchestrator: GOAL US3 says 2 s, so the watcher gets a max-wait cap (no user-visible change besides meeting the Goal).

- 2026-11-28: T-26 Reviewer: changes needed. Fix T-31 (fix 2 of 3 for writer.ts/vault.ts), re-review T-32, then Tester T-24, Reviewer T-27. Optional left open: NFC/NFD twin names make refresh report a change; `.GIT/` `_APP/` trailing-dot folder names pass skip check; renamed non-UTF-8 note loses read-only mark in store; crash after move leaves dead links (rename back repairs); stale temp file never removed.

- 2026-11-28: risky.py crashes printing Vietnamese text on Windows console (UnicodeEncodeError) but still prints the RISKY verdict first. Use `PYTHONIOENCODING=utf-8` when running it.

- 2026-11-28: T-15 saw 16 failing tests and 1 tsc error (tests/core/links.test.ts line 35, 4 args vs 3) while Coder T-25 was mid-edit in the shared working tree. Believed transient (T-25 may change links.ts). Orchestrator must see `npm test` and tsc clean on T-25 handback before accepting; Done check 7 stays open until then.

- 2026-11-28: T-07 adds error code `note_changed` (file on disk differs from store; not in PLAN.md list). Any screen must show it in plain words. Add to PLAN.md at next Plan change. Rename log lines differ slightly from the plan (accepted). No EPERM retry on Windows rename; case-only and NFC/NFD-twin renames untested.
- 2026-11-28: Task cap hit 25; user raised it to 50 (asked 2026-11-28). GOAL.md updated.
- 2026-11-28: T-23 Reviewer: changes needed on writer.ts/vault.ts. Fix T-25, re-review T-26, then Tester T-24. T-08 brief updated: markOutsideEdits must be given added files too.

- 2026-11-28: T-19 Reviewer: T-18 fixes 1-3 hold, but new bug: setting an empty field to 0 saves nothing (note.ts:48). Fix Task T-21 (fix 2 of 3 for note.ts), then T-22 re-check, then Tester T-15. Optional findings (.Inf/.NaN capitals, !!int quotes, `| 5` empty line) not fixed.

- 2026-11-28: T-18 risk: note.ts still reads `sdt: 0912345678` as number 912345678 in data (file text keeps the zero). Any screen showing phone numbers must read them as text; handle in a later Plan change if needed. Optional T-14 findings 4-8 not fixed. T-07 started in parallel with re-review T-19; if T-19 asks for changes to note.ts, T-07 rebases onto the fix.

- 2026-11-28: T-20 minor findings on layout.ts: resizeTile accepts w=0 and NaN (type is only guard); no validate-on-load, so the layout saved in T-10 (Package, Hub and settings) must validate/repair a layout read from disk; addTile allows same module twice (Goal silent). Recheck at final pass.

- 2026-11-28: T-17 minor findings on links.ts, no fix yet, recheck at final pass: repeated `[[` input is quadratic (50k = 13.9 s); `[[ Name ]]` not trimmed; backslash folder links not handled by extract/rename; `[[x and [[Real]]` swallows text; links in code spans and embeds counted; renameLinks does not validate the new name (`]]`, `#`, empty) so any rename screen must check first; matching is case sensitive.
- 2026-11-28: trace_check.py is case-sensitive; GOAL.md headings fixed to "User stories" / "Done checks". PASS.

- 2026-11-28: T-14 Reviewer: changes needed on note.ts (alias crash, numbers rewritten on save, stacked data block). Fix Task T-18 (fix 1 of 3 for note.ts), then re-review T-19, then Tester T-15. Decision taken by Orchestrator (safe side, nothing user-visible changes): a note with no data block whose text starts with a `---` line counts as broken and is read-only.

- 2026-11-28: T-16 minor findings on dates.ts, no fix yet, recheck at final pass: (1) born 2008 gets grade null from 1 Jan 2026 though still in Lớp 12 until June (year-only 18+ cutoff; matches plan); (2) NaN/fractional shift gives nonsense grade; (3) year 0000 accepted, formatPartialDate does not pad year; (4) future birth year gives negative age; (5) empty text override gives empty label.

- 2026-11-28: T-04 Coder changed the build plan test: schoolGrade(2009, 27 Nov 2026) expects "Lớp 12" not "Đã xong lớp 12" (plan formula and real school calendar agree; added shift:1 case for "Đã xong lớp 12"). Accepted. Orchestrator ran risky.py: NOT RISKY.

- 2026-11-27: T-02 to T-11 were written ahead by the design session, one per Task of the build plan. After T-01 (Plan) is done, do NOT create build Tasks again; start T-02. Tester and Reviewer Tasks are added as usual after each Coder Handback.

### T-12 Review T-02 scaffold
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit b1447b3 (T-02 scaffold; risky.py said RISKY: heuristic hits on .env in .gitignore, ELECTRON_RENDERER_URL in src/main/index.ts, registry URLs in package-lock.json, plus a `postinstall` that downloads Electron). Check secrets, network exposure (rule 9: no port opened by the app; dev server pinned to 127.0.0.1), package list = only the 11 approved, rule 11 purity test, and match to GOAL.md checks 1 and 7. Handback: handbacks/T-12.md with proof for every finding.
- Handback: handbacks/T-12.md (pass)
- Skills loaded (reported): -

### T-13 Test T-02 scaffold
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Follow QUICKSTART.md as written: `npm install`, `npm start` (a window titled "Church Manager" must open; screenshot it and read the page text), `npm test`. Judge Done checks 1 and 7 (7 as far as it can be judged now: tests and core purity). Check that no network port is open while the app runs. Stop any server or app you start. Handback: handbacks/T-13.md with evidence under evidence/T-13/.
- Handback: handbacks/T-13.md (pass, scaffold level; checks 1 and 7 stay open until later Tasks and the final pass)
- Skills loaded (reported): -

### T-14 Review T-03 note.ts
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit 0ec2f24 (T-03; risky.py said RISKY: heuristic hits `exec` regex in note.ts:10, key delete in note.ts:40, `execSync` string in purity test). Check data loss (does writing a note ever drop or corrupt user text/keys?), untrusted input (broken or odd frontmatter), rule 11 purity test strength vs handbacks/T-12.md finding 1, tests, match to GOAL.md checks 6 and 7. Handback: handbacks/T-14.md with proof for every finding.
- Handback: handbacks/T-14.md (changes needed: 3 must-fix in note.ts)
- Skills loaded (reported): -

### T-15 Test T-03 note.ts
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`, `npm run build`. Judge checks 6 and 7 as far as note.ts allows now (round trip of fake notes: unchanged notes byte-for-byte, edits keep other keys). Fake data only. Stop anything you start. Handback: handbacks/T-15.md with evidence under evidence/T-15/.
- Handback: handbacks/T-15.md (pass for note.ts: 35 round-trip cases)
- Skills loaded (reported): -

### T-16 Test T-04 dates.ts
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`. Exercise src/core/dates.ts with fake dates through a throwaway script outside the repo: partial dates (YYYY, YYYY-MM, DD/MM/YYYY, ?, empty), impossible dates (2026-02-31), age on a given day, school grade near the Sept boundary and the shift option. Report anything odd. Fake data only. Handback: handbacks/T-16.md with evidence under evidence/T-16/.
- Handback: handbacks/T-16.md (pass, 5 minor findings)
- Skills loaded (reported): -

### T-17 Test T-05 links.ts
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`. Exercise src/core/links.ts with fake Vietnamese names through a throwaway script outside the repo: links with folder, #heading, |alias; NFC vs NFD names (same person typed both ways must match); renameLinks keeps alias/heading/folder; text without links unchanged except NFC; odd input (empty, `[[]]`, `[[ Name ]]`, unclosed `[[`). Report anything odd. Fake data only. Handback: handbacks/T-17.md with evidence under evidence/T-17/.
- Handback: handbacks/T-17.md (pass, 7 minor findings)
- Skills loaded (reported): -

### T-18 Fix note.ts (T-14 must-fix 1-3)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: fix
- Fix of: T-03
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-14.md. Make `evidence/T-14/mustfix.test.ts` pass (copy it into tests/core/ as a real test, adapt imports only) by fixing src/core/note.ts: (1) parseNote must not throw on `ghi_chu: *quan trọng*`; return error BROKEN; (2) a save must not change numbers or flow lists the user did not touch (`sdt: 0912345678`, 20-digit numbers, `[[Lê Thị B]]` unchanged; use the yaml options needed, e.g. flowCollectionPadding false, keep numbers as written); (3) unrecognised data block (BOM at start, space after closing `---`, block never closed) must be read as such or flagged broken and read-only, never get a second block stacked on top. Rule: a note with no data block whose text starts with a `---` line counts as broken and read-only (decided). Also add tests for the optional gaps only if cheap; do not widen scope. Do not touch other src/core files. Finished = mustfix tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(core): note.ts alias crash, number preservation, data-block detection (T-18)"; commit only your files. Handback handbacks/T-18.md.
- Handback: handbacks/T-18.md (done, commit 2422849)
- Skills loaded (reported): -

### T-19 Re-review note.ts after T-18
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-18 commit against handbacks/T-14.md must-fix 1-3: run the mustfix tests, `npm test`, `npx tsc -p .`, and try 5 new odd inputs of your own (CRLF file, empty file, only front matter, key order and comments kept, unchanged note byte-for-byte). Handback: handbacks/T-19.md with proof; verdict pass or changes needed.
- Handback: handbacks/T-19.md (changes needed: 1 must-fix at note.ts:48)
- Skills loaded (reported): -

### T-20 Test T-06 layout.ts
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 4, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`. Exercise src/core/layout.ts through a throwaway script outside the repo: default layout fills 6 cells; move, resize (grow only into empty cells, shrink ok), remove, add, undo/reset helpers if present; overlap and off-grid inputs; unknown indexes; result never overlaps and never leaves the 3x2 grid. Report anything odd. Fake data only. (A Coder may be editing src/core/note.ts at the same time; ignore failures only in note files and say so.) Handback: handbacks/T-20.md with evidence under evidence/T-20/.
- Handback: handbacks/T-20.md (pass, 3 minor findings)
- Skills loaded (reported): -

### T-21 Fix note.ts empty-to-number save (T-19 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6, 7
- Tags: fix
- Fix of: T-18
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-19.md. Make `evidence/T-19/mustfix.test.ts` pass (copy into tests/core/ as a real test, adapt imports only): in src/core/note.ts around line 48, reusing a node's old text when `Number(source) === value` is wrong for empty or blank text and for `0b11`/`0X1F` text; also require that YAML itself reads the old text as a number (e.g. `t.test?.test(node.source)`). Setting `so_con:` to 0 must write 0. Confirm `2.0`, `1.50`, `0912345678`, 20-digit numbers still survive untouched (existing tests). Do not widen scope. Finished = mustfix tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(core): note.ts keep old number text only when YAML reads it as a number (T-21)"; commit only your files. Handback handbacks/T-21.md.
- Handback: handbacks/T-21.md (done, commit 2c4edc0)
- Skills loaded (reported): -

### T-22 Re-check note.ts after T-21
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-check only the T-21 commit against handbacks/T-19.md must-fix: run evidence/T-19/mustfix.test.ts, `npm test`, `npx tsc -p .`, and try 5 new inputs of your own on the number-keeping path (`2.0`, `1.50`, `-0`, `1_000`, blank to 0). Handback handbacks/T-22.md; verdict pass or changes needed.
- Handback: handbacks/T-22.md (pass, 2 optional)
- Skills loaded (reported): -

### T-23 Review T-07 vault store and writer
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit e6f7dcf (T-07; risky.py said RISKY: file writes, rename, unlink, key deletes). Check data loss (never overwrite a broken note or an outside edit; temp-file then rename; crash mid-write; rename that fails halfway leaves links consistent?), path escape outside the vault (`..`, absolute paths, symlinks), untrusted file names and content, the change log, Windows specifics (open file, case-only rename), tests, match to GOAL.md checks 5, 6, 7. Use only a temp folder with fake notes outside OneDrive for any experiment. Handback handbacks/T-23.md with proof for every finding.
- Handback: handbacks/T-23.md (changes needed: 4 must-fix in writer.ts/vault.ts)
- Skills loaded (reported): -

### T-24 Test T-07 vault store and writer
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 7
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`. In a temp folder outside OneDrive with fake notes: load a vault, edit a note through writeNote, check unchanged files stay byte-for-byte, a broken note is never overwritten, an outside edit is refused with note_changed, rename rewrites links and the log lines, bad names refused. Fake data only. Handback handbacks/T-24.md with evidence under evidence/T-24/.
- Handback: handbacks/T-24.md (pass; 36/36 probes; checks 5,6 pass at main-process level only, 7 pass so far)
- Skills loaded (reported): -

### T-25 Fix writer.ts and vault.ts (T-23 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 7
- Tags: fix
- Fix of: T-07
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-23.md and evidence/T-23/ (probes). Fix, each with a real test (turn the failing probes in evidence/T-23/vitest.config.ts files into tests under tests/main/, adapt imports only): (1) rename must not leave dead `[[old]]` links when a backlink was edited outside (check all backlinks BEFORE moving, or make it recoverable/atomic; a retry must work); (2) a non-UTF-8 note must never be rewritten lossy: treat as broken/read-only (also during rename link fixes); (3) renaming `Người/Lê Thị B` must not rewrite `[[Gia đình/Lê Thị B]]` (a link to a different note): only links that resolve to the renamed note change (fix in writer.ts; touch src/core/links.ts only if truly needed and keep it pure); (4) temp file name must not collide with a user file (unique name, never overwrite or remove a user file). Also do, before the IPC bridge exists (optional findings 5-7): writeNote refuses non-.md and anything under `.git/` or `_app/` ; a path that resolves through a junction/symlink outside the vault is refused; no phantom store entry after a refused path; one unreadable file (EBUSY) must not empty the whole load; log lines use the log file's own line ending. Do not widen beyond this. Fake data in a temp folder outside OneDrive only. Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(main): safe rename, no lossy rewrite, unique temp names (T-25)"; commit only your files. Handback handbacks/T-25.md.
- Handback: handbacks/T-25.md (done, commit bd34008; Orchestrator saw npm test 82/82, tsc 0, tree clean)
- Skills loaded (reported): -

### T-26 Re-review vault store after T-25
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-25 commit against handbacks/T-23.md: rerun the T-23 probes (evidence/T-23), `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (NFC/NFD twin names, CRLF notes, a locked file, a crash between steps, a note whose name contains `..`). Use a temp folder outside OneDrive. Handback handbacks/T-26.md; verdict pass or changes needed.
- Handback: handbacks/T-26.md (changes needed: 3 must-fix in writer.ts/vault.ts/links.ts)
- Skills loaded (reported): -

### T-27 Review T-08 fake church generator and writer change
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit 51f6961 (T-08; RISKY: scripts/fake-church.ts writes files; it also changed src/main/writer.ts for the note_changed log line). Check: generator can never write inside OneDrive or outside the given temp folder, refuses an existing church, no real personal data, no network; the writer.ts change keeps all T-25 safety (no overwrite of outside edits, no duplicate log lines, no lost log lines); the speed test is honest (warm, 1,000 people, real files) and match to GOAL.md check 3. Temp folder outside OneDrive for experiments. Handback handbacks/T-27.md with proof for every finding.
- Handback: handbacks/T-27.md (changes needed: 1 must-fix in scripts/fake-church.ts:27-30, 4 optional)
- Skills loaded (reported): -

### T-28 Test T-08 fake church and speed
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 3, 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`, `npx tsx scripts/fake-church.ts <temp folder outside OneDrive>` (check 1,000 notes, a few odd names, duplicates "Name (YYYY)"), then `npx vitest run tests/main/speed.test.ts` three times. Check refusals (OneDrive path, existing folder, bad --people). Remove the temp folder afterwards. Fake data only. Handback handbacks/T-28.md with evidence under evidence/T-28/; judge check 3 as far as it can be judged without the screen.
- Handback: handbacks/T-28.md (pass; check 3 partial: generation and speed test pass, dashboard/people tile need the screen)
- Skills loaded (reported): -

### T-29 Review T-09 folder watcher
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit c3d866b (T-09; risky.py said RISKY, hits only in tests/main/watch.test.ts, but src/main/watch.ts uses fs.watch and calls markOutsideEdits). Check: ignores .git/.obsidian/*.tmp; the app's own writes (writeNote, rename) must not be logged as "Sửa ngoài ứng dụng"; no event lost during a refresh in progress; no duplicate or lost log lines; watcher stops cleanly; errors if the folder vanishes; no network; match to GOAL.md check 5. Temp folder outside OneDrive, fake data. Handback handbacks/T-29.md with proof for every finding.
- Handback: handbacks/T-29.md (changes needed: 2 must-fix, 3 optional)
- Skills loaded (reported): -

### T-30 Test T-09 folder watcher
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`, `npx vitest run tests/main/watch.test.ts` three times. In a temp folder outside OneDrive with fake notes: start a watcher through a throwaway script, add, edit, delete and rename notes from outside, check change seen in under 2 s, one refresh per burst, log lines, own writes not logged as outside edits. Stop everything started; remove temp folder. Handback handbacks/T-30.md with evidence under evidence/T-30/; judge check 5 as far as possible without the screen.
- Handback: handbacks/T-30.md (pass; check 5 holds on watcher side; seen in ~320 ms, 518 ms under steady noise)
- Skills loaded (reported): -

### T-31 Fix rename and NFC rewrite (T-26 must-fix 1-3)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 7
- Tags: fix
- Fix of: T-25
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-26.md and evidence/T-26/ (probe.test.ts, vitest.config.ts). Make the failing probes pass as real tests under tests/ (adapt imports only): (1) writer.ts:106-125 rename must not stop halfway when a linking note cannot be replaced (locked, read-only) or the log cannot be written: check everything first and refuse before moving anything, or roll back, so a retry works and no dead links remain (probes N8a, N3a, N3b); (2) writer.ts:93 with vault.ts:100: a locked or unreadable note must not be skipped silently in a rename; refuse the rename with a plain error code, also on the retry after note_changed (N8b, N8c); (3) links.ts:21: do not NFC-rewrite whole text; a note that needs no change must not be rewritten or logged (N6, N9); keep links.ts pure. Also do optional items 5 and 6 of handbacks/T-26.md if one-line (skip-folder check case-insensitive and trailing dots; keep read-only mark after rename). Do not widen further. New error codes: add to the Handback list, do not invent screens. Fake data in a temp folder outside OneDrive. Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(main): rename atomic check, no silent skip, no NFC rewrite (T-31)"; commit only your files. Handback handbacks/T-31.md.
- Handback: handbacks/T-31.md (done, commit a2aeb03; RISKY: writes/renames; Orchestrator saw npm test, tsc)
- Skills loaded (reported): -

### T-32 Re-review rename fixes after T-31
- Role: reviewer
- Status: done
- Blocked by: T-31
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-31 commit against handbacks/T-26.md: rerun evidence/T-26 probes, T-23 probes, `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (read-only note in a rename, locked note, log file locked, NFD note with no link to change, retry after refusal). Temp folder outside OneDrive. Handback handbacks/T-32.md; verdict pass or changes needed.
- Handback: handbacks/T-32.md (changes needed: 1 must-fix, writer.ts:136 writeNote failure mid-rename)
- Skills loaded (reported): -

### T-33 Fix watcher and own-write window (T-29 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5
- Tags: fix
- Fix of: T-09, T-31
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-29.md and evidence/T-29/ (probe.test.ts, vitest.config.ts). Turn failing probes into real tests under tests/main/ (adapt imports only): (1) watch.ts:21-24 do not call onChange after stop() (P6); (2) writer.ts:134 the 5 s own-write window must not hide an outside edit made soon after the app's own write: compare the remembered mtime/size of the app's own write, not the clock (P8); T-31 just changed writer.ts, build on it and keep all its tests passing; (3) GOAL US3 says changes show within 2 seconds: add a max-wait cap so steady file activity cannot delay the refresh past 2 s (P7); (4) a failed refresh is retried (P9); (5) a failed log write must not drop the line for good (retry on next refresh); (6) ALSO read handbacks/T-32.md and evidence/T-32/: writer.ts rename pre-check (open r+) misses a lock with share mode ReadWrite; wrap the writeNote call at ~line 136 in try/catch, keep going, return and log the notes left unfixed so no rename stops halfway silently (probes R2b, R6a must pass; N3e is obsolete, ignore it); name the locked note in the error if cheap. Do not widen further. Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(main): watcher stop, own-write by mtime, 2 s cap (T-33)"; commit only your files. Handback handbacks/T-33.md with evidence under evidence/T-33/ and a "Not checked or skipped" line.
- Handback: handbacks/T-33.md (done, commit a2fa0ba; RISKY: writes/renames/watch; Orchestrator saw npm test, tsc)
- Skills loaded (reported): -

### T-34 Re-review watcher after T-33
- Role: reviewer
- Status: done
- Blocked by: T-33
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-33 commit against handbacks/T-29.md: rerun evidence/T-29 probes, `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (burst then stop, edit right after own write, folder deleted while watched, two edits to one note, log file locked). Temp folder outside OneDrive. Also confirm T-31 tests still pass. Handback handbacks/T-34.md; verdict pass or changes needed.
- Handback: handbacks/T-34.md (changes needed: 2 must-fix in writer.ts:130-131 and :108, 4 optional)
- Skills loaded (reported): -

### T-35 Fix rename mark and broken linking notes (T-34 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 5, 6, 7
- Tags: fix
- Fix of: T-33
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-34.md and evidence/T-34/ (probe.test.ts, vitest.config.ts). Turn probes W7 and X6 into real tests under tests/main/ (adapt imports only): (1) src/main/writer.ts:130-131 when the move fails (renamed note held), remove the "app is writing" mark for the new name (e.g. catch on the rename, delete the mark, rethrow); (2) src/main/writer.ts:108 a linking note with broken YAML or not-UTF-8 bytes must not be skipped silently: leave it unwritten, log it, and throw `links_not_fixed` naming it (same error as T-33). Keep all T-25/T-31/T-33 tests passing. Do not widen (optional T-34 items stay open). Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(main): clear write mark on failed move, report unfixable linking notes (T-35)"; commit only your files. Handback handbacks/T-35.md with evidence under evidence/T-35/ and a "Not checked or skipped" line.
- Handback: handbacks/T-35.md (done, commit 3e33ce6; RISKY: rename; Orchestrator saw npm test, tsc)
- Skills loaded (reported): -

### T-36 Re-review rename path after T-35
- Role: reviewer
- Status: done
- Blocked by: T-35
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-35 commit against handbacks/T-34.md: rerun evidence/T-34 probes, T-32, T-29, `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (move fails then outside edit, broken-YAML linking note, non-UTF-8 linking note, rename again after links_not_fixed, locked renamed note). Say clearly whether any path still leaves dead links with no error. Handback handbacks/T-36.md; verdict pass or changes needed.
- Handback: handbacks/T-36.md (pass; 3 new optional)
- Skills loaded (reported): -

### T-37 Fix fake-church generator (T-27 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 3
- Tags: fix
- Fix of: T-08
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-27.md and evidence/T-27/ (probe.test.ts, vitest.config.ts). Make the failing probes P1, P2, P2b pass as real tests (adapt imports only): scripts/fake-church.ts lines 27-30: the `name` option must not allow `..` or path separators and the result must stay inside the given folder, never in a folder named OneDrive (PLAN.md rules check 13); refuse a target folder that is a junction/symlink into OneDrive; refuse an absurd `--people` (cap e.g. 5,000 with a plain message). Do not touch writer.ts (optional P4 and P5 stay open). Fake data in a temp folder outside OneDrive. Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(scripts): fake church stays inside its folder (T-37)"; commit only your files. Handback handbacks/T-37.md with evidence under evidence/T-37/ and a "Not checked or skipped" line.
- Handback: handbacks/T-37.md (done, commit 1697d08; Orchestrator saw npm test, tsc). Note: createPackage in package.ts still checks OneDrive by path text only; Windows short name ONEDRI~1 untested.
- Skills loaded (reported): -

### T-38 Re-review fake-church generator after T-37
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-37 commit against handbacks/T-27.md: rerun evidence/T-27 probes (P4 and P5 are optional and out of scope), `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (`name` with `..`, `/`, `\`, drive letter, a junction folder, an existing church, --people 0/-1/abc/5001). Temp folder outside OneDrive. Handback handbacks/T-38.md; verdict pass or changes needed.
- Handback: handbacks/T-38.md (pass; 2 optional: CLI Hub step writes through a hand-made _app junction into OneDrive; name ending in dot/space accepted by generator)
- Skills loaded (reported): -

### T-39 Review T-10 package, Hub and settings
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit cba659b (T-10; risky.py said RISKY: settings.ts writes via temp file and rename). Check: never overwrite or corrupt settings or church.json (crash mid-write, broken JSON, missing file); hub church id cannot escape (`..`, separators, absolute); createPackage refuses OneDrive and existing folders (incl. junction); openPackage with a bad folder; hand-edited `media` path in church.json can point anywhere (judge risk and say what a later Task must limit); ELECTRON_RENDERER_URL only loads for exactly 127.0.0.1 or localhost (try look-alike hosts, userinfo, ports); no network port; tests; match to GOAL.md check 2. Temp folder outside OneDrive, fake data. Handback handbacks/T-39.md with proof for every finding.
- Handback: handbacks/T-39.md (changes needed: 2 must-fix in settings.ts and package.ts, optional 3-6)
- Skills loaded (reported): -

### T-40 Test T-10 package, Hub and settings
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Run `npm test`, `npx tsc -p .`, `npm run build`. Through a throwaway script in a temp folder outside OneDrive: create a church package, open it, refuse an existing folder and an OneDrive path, add churches to the Hub, save and reload the layout, hand-damage settings and church.json and see what happens. If the app can be started with `npm start`, try it, screenshot, and check no port is open; if a command is denied, say so, do not work around it. Stop everything started. Handback handbacks/T-40.md with evidence under evidence/T-40/; judge Done check 2 as far as possible without the screen.
- Handback: handbacks/T-40.md (pass at code level; npm start ran, no port open; screen not checked; 4 minor)
- Skills loaded (reported): -

### T-41 Fix hub list overwrite and package name check (T-39 must-fix)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 2
- Tags: fix
- Fix of: T-10
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-39.md and evidence/T-39/ (findings.test.ts, vitest.config.ts). Copy tests F1, F2, F2b into tests/main/ (adapt imports only) and make them pass: (1) src/main/settings.ts:33-43 a churches.json that exists but is not a list must make hubAddChurch throw (never replace the file; rule 2); (2) src/main/package.ts:24-30 createPackage trims the name then refuses empty, `\ / : * ? " < > |`, control characters and a trailing dot, with an existing plain error code style (`bad_path` or `bad_name`, list it in the Handback). Also (cheap, optional items 3 and 5): refuse a target that resolves through a junction into OneDrive (same real-path check as scripts/fake-church.ts); serialise hubAddChurch calls so ten at once keep all ten. Do not widen (items 4 and 6 stay open). Fake data in a temp folder outside OneDrive. Finished = new tests pass, `npm test` passes, `npx tsc -p .` exit 0, one local git commit "fix(main): hub never overwrites a bad list, package name checked (T-41)"; commit only your files. Handback handbacks/T-41.md with evidence under evidence/T-41/ and a "Not checked or skipped" line.
- Handback: handbacks/T-41.md (done, commit a26d477; new code bad_list; Orchestrator saw npm test, tsc). F2b test loosened to also accept "refused, nothing left": Reviewer T-42 to judge.
- Skills loaded (reported): -

### T-42 Re-review package and Hub after T-41
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Re-review only the T-41 commit against handbacks/T-39.md: rerun evidence/T-39 findings, `npm test`, `npx tsc -p .`, scanners, and try 5 new inputs of your own (names with spaces/dots/Vietnamese/NFD, reserved Windows names like CON, a churches.json that is an object/empty/BOM, ten parallel hubAddChurch, a junction target). Temp folder outside OneDrive. Handback handbacks/T-42.md; verdict pass or changes needed.
- Handback: handbacks/T-42.md (pass; F2b change judged legitimate; 3 optional for T-11)
- Skills loaded (reported): -

### T-43 Plan change: error codes in plain words
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: plan
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Plan change Task: edit PLAN.md (and QUICKSTART.md only if needed), write no app code. Add a table "Error codes and their plain sentences" listing EVERY error code the main process can throw, read from src/main/*.ts and scripts and the Handbacks (not_a_package, exists, onedrive, note_has_error, not_utf8, unreadable, bad_path, bad_name, bad_list, note_changed, note_locked, links_not_fixed, not_found, and any other you find by grep): for each, when it happens, a plain Vietnamese sentence that says what to do next (links_not_fixed = the note WAS renamed but these notes still use the old name, name them; note_locked = nothing changed, close the other program and try again), and whether the screen should offer a retry. Add under Rules check: the screens never show raw error text. Update "Open questions" to `none` and keep "Packages" as is. Finished = PLAN.md has the table, `npm test` still passes, one local git commit "docs: plan change, error codes in plain words (T-43)"; commit only your files. Handback handbacks/T-43.md with "Not checked or skipped".
- Handback: handbacks/T-43.md (done, commit 8b16c5e; Orchestrator read PLAN.md: table, Rules check 14, Open questions none). Vietnamese sentences not proofread.
- Skills loaded (reported): -

### T-44 Review T-11 app shell
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: review
- Fix of: -
- What to do: Read CONSTITUTION.md and PLAN.md first. Review commit f17bfd1 (T-11; risky.py said RISKY: src/shared/errors.ts exec regex on error message, e2e tests write files). Check: window security (contextIsolation true, nodeIntegration false, preload exposes only what PLAN.md lists, no raw error text reaches the screen, error messages cannot inject markup or be forged by a file name containing `cm:`), no port opened, ELECTRON_RENDERER_URL local only, dialogs, layout from disk validated, double-create guard, watcher wired and stopped when the church closes, own writes not shown as outside edits, plain Vietnamese words, keyboard reach and visible focus (rule 5), no media path use, tests; match to GOAL.md checks 1, 3, 4, 5 and user stories. Temp folder outside OneDrive, fake data only. Handback handbacks/T-44.md with proof for every finding.
- Handback: handbacks/T-44.md (pass; 7 optional; optional 1 no navigation/window-open block in index.ts)
- Skills loaded (reported): -

### T-45 Test T-11 app shell on the real screen
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1, 3, 4, 5
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Follow QUICKSTART.md: `npm install` if needed, `npm run build`, `npm test`, `npm run e2e`, and `npm start` (or the e2e launcher if start is denied; say so). With a fake church of 1,000 people made by `npx tsx scripts/fake-church.ts <temp folder outside OneDrive>` and a throwaway Hub/settings folder: judge every Done check you can through the real window: start screen, create/open church, title band with church name, dashboard of 6 cells, people tile showing 1000, edit mode (move, resize, add, remove, Mặc định), layout kept after restart, outside new file shows 1001 within 2 s and logs "Sửa ngoài ứng dụng", Tab reaches every button with visible focus, window sizes, error sentences (open a non-church folder, damaged layout.json), empty and loading states. Screenshots and page text as evidence. No network port open while running. Stop everything started; remove temp folders. Handback handbacks/T-45.md with evidence under evidence/T-45/; for each Done check say pass, fail or not checked, with evidence. Taste is not judged.
- Handback: handbacks/T-45.md (pass with 5 minor; checks 2,3,4,5,7 pass; 1 partly: `npm start` itself not run, built app launched with throwaway data, no port open; 6 partly: on-screen warning for a broken file does not exist)
- Skills loaded (reported): -

### T-46 Fix: block navigation and new windows
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: fix
- Fix of: T-11
- What to do: Read CONSTITUTION.md and PLAN.md first. Read handbacks/T-44.md optional finding 1 and evidence/T-44/ (probe). In src/main/index.ts (~lines 100-116): add `webContents.on('will-navigate')` that blocks any navigation away from the app's own page (allow only the packaged file or the local dev URL already allowed by isLocalUrl), and `setWindowOpenHandler(() => ({ action: 'deny' }))`. Add a test (the T-44 probe idea, or a unit test of the allow rule). Do not widen (T-44 optional items 2-7 stay open). Fake data only. Finished = new test passes, `npm test` passes, `npx tsc -p .` exit 0, `npm run build` passes, `npm run e2e` passes, one local git commit "fix(main): block navigation and extra windows (T-46)"; commit only your files. Handback handbacks/T-46.md with evidence under evidence/T-46/ and a "Not checked or skipped" line.
- Handback: handbacks/T-46.md (done, commit 7e7eb56; Orchestrator saw npm test, tsc; e2e 3 passed)
- Skills loaded (reported): -

### T-47 Show a warning for broken notes on the people tile
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 6
- Tags: fix
- Fix of: T-11
- What to do: Read CONSTITUTION.md and PLAN.md first. GOAL.md Done check 6 says a person file with broken YAML is shown with a warning and never overwritten; handbacks/T-45.md found no screen shows it (the broken file is only counted). Add the smallest warning: on the people tile, when N notes are broken or unreadable, show a plain Vietnamese line (e.g. "N ghi chú đang bị lỗi, ứng dụng không ghi vào chúng"), and a way to see which ones (their names, as plain text, no raw error) if it fits in the tile without a new screen; no extra line when N is 0. Prefer extending the existing count result over adding a new ChurchApi member; if PLAN.md's list must change, update PLAN.md in the same commit and say so (this Task is also a Plan change for that line only). Plain styling. Add a unit/e2e test: add a broken-YAML file from outside, tile shows the warning, file stays byte-identical, N back to 0 after it is fixed. Do not widen (T-45 minor findings stay open). Fake data only. Finished = tests pass, `npm test` passes, `npx tsc -p .` exit 0, `npm run build` passes, `npm run e2e` passes, one local git commit "feat(renderer): warning for broken notes on the people tile (T-47)"; commit only your files. Update README.md/QUICKSTART.md only if something visible changes in how to run. Handback handbacks/T-47.md with evidence under evidence/T-47/ and "Not checked or skipped".
- Handback: handbacks/T-47.md (done, commit 0ebf1e5; Orchestrator saw npm test 150, tsc 0; e2e 4 passed; count now returns { n, broken })
- Skills loaded (reported): -

### T-48 Test broken-note warning on the real screen
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 6
- Tags: -
- Fix of: -
- What to do: Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Re-run only what T-47 touches: `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`. With a fake church (temp folder outside OneDrive, git repo committed) and a throwaway user-data folder (never touch real settings): open the app, add from outside a person file with broken YAML, a file that is not UTF-8, and a CRLF person file; check the tile warning line appears with the right N, the click/Tab+Enter list shows names as plain text (try a name with markup), no warning when N is 0, the broken files stay byte-identical, `git status` shows only your own additions after close, CRLF kept; fix the broken file and see the warning go. Check no network port at run time. Screenshots and page text. Stop everything started; remove temp folders. Handback handbacks/T-48.md with evidence under evidence/T-48/; judge Done check 6 fully (pass, fail or not checked, with evidence).
- Handback: handbacks/T-48.md (pass; check 6 pass on evidence; minor: list cramped at 420 px; port check at direct launch denied, T-45 had 0 sockets on a plain launch)
- Skills loaded (reported): -

### T-49 Final pass (converge check)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass
- Fix of: -
- What to do: Read CONSTITUTION.md, PLAN.md and GOAL.md first. Final pass over the whole Goal. (1) Converge check: for every user story and Done check in GOAL.md, find the code and test that serve it; report each as covered, `missing`, `partial`, `contradicts` or `unrequested` (code nobody asked for). (2) Recheck the open items in BOARD.md Problems log (layout.ts, links.ts, dates.ts, note.ts minors; T-34/T-36/T-39/T-40/T-44/T-45 optional items) and say which could hurt a user with real data and which are only polish. (3) Run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`, scanners. (4) Check the Vietnamese error sentences in PLAN.md for wrong wording (proofread). (5) Check that README.md and QUICKSTART.md steps are right. (6) Run the speed test three times on a quiet machine (nothing else running) and report the numbers. Fake data only, temp folder outside OneDrive. Handback handbacks/T-49.md with verdict pass or changes needed and "converged" yes or no, proof for every finding.
- Handback: handbacks/T-49.md (changes needed: 1 must-fix; converged: no, US1 partial)
- Skills loaded (reported): -

### T-50 Add a way back to the start screen (fix of T-11)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: fix, design
- Fix of: T-11
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md and PLAN.md first. handbacks/T-49.md found a must-fix at src/renderer/App.svelte:12-22: the last church opens straight away on every start and nothing leads back to the start screen, so QUICKSTART's "To make a new church instead: 1. On the start screen ..." cannot be followed (GOAL story US1, Done check 1). Add the smallest fix: a plain button in the top band of the dashboard, label `Đổi Hội Thánh`, that returns to the start screen (set `church = null`) without deleting or changing anything on disk; the Hub list and the church folder stay as they are, and the user can open the same or another church from the start screen again. Keep keyboard focus and Tab+Enter working; keep the band readable at 420 px and desktop width. Add one e2e line/test: open a church, click the button, the start screen shows, open the church again from the list. Do not widen (T-49 minor items stay open). Fake data only, temp folder outside OneDrive. Finished = `npm test`, `npx tsc -p .` exit 0, `npm run build`, `npm run e2e` pass; README.md/QUICKSTART.md steps match what the screen does (fix them in the same commit if not); one local git commit "fix(renderer): button back to the start screen (T-50)"; commit only your files. Handback handbacks/T-50.md with evidence under evidence/T-50/ and "Not checked or skipped".
- Handback: handbacks/T-50.md (done, commit ac06e15; Orchestrator saw npm test 150, tsc 0, risky.py NOT RISKY; band column minmax(0,1fr) in theme.css; second different church not tested; leaving edit mode drops unsaved layout)
- Skills loaded (reported): -

### T-51 Test the way back to the start screen
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 1
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Re-run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`. With fake churches (temp folder outside OneDrive) and a throwaway user-data folder (never touch real settings): follow QUICKSTART.md step by step as a person would: open a church, close and reopen the app (it opens the same church straight away), click `Đổi Hội Thánh`, see the start screen, make a second fake church from it, open it, switch back to the first. Check no file in either church changed (git status clean apart from the app's own log lines), button works with the keyboard, readable at 420 px and desktop width (`audit` and screenshots), no raw error text. Judge Done check 1 and the QUICKSTART steps (pass, fail or not checked, with evidence). Stop everything started; remove temp folders. Handback handbacks/T-51.md with evidence under evidence/T-51/.
- Handback: handbacks/T-51.md (pass; check 1 and QUICKSTART US1 pass incl. second church; minor: 30 px buttons, long name cut, Hub path wraps; run-time port measure refused, source grep only)
- Skills loaded (reported): -

### T-52 Final pass after the way-back fix (converge check)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass, design
- Fix of: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md, PLAN.md and GOAL.md first. Second final pass. (1) Converge check for every user story and Done check in GOAL.md: covered, `missing`, `partial`, `contradicts` or `unrequested`; confirm the T-49 must-fix is gone and nothing new was broken by T-50. (2) Run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`, scanners. (3) Check README.md and QUICKSTART.md steps again. (4) Speed test three times on a quiet machine. Fake data only, temp folder outside OneDrive. Handback handbacks/T-52.md with verdict pass or changes needed and "converged" yes or no, proof for every finding.
- Handback: handbacks/T-52.md (pass; converged yes; 0 must-fix; npm test 150, tsc 0, build 0, e2e 5, scanners 3/3; warm load 129/136/147 ms; watcher 319-328 ms)
- Skills loaded (reported): -

### T-53 Ask before leaving edit mode; replace the word "Vault" on screens (change from user answers)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md, PLAN.md and GOAL.md (Done checks 8 and 9 are new) first. Two changes, nothing else. (A) In `src/renderer` (Frame.svelte, App.svelte, Grid.svelte): when the user clicks `Đổi Hội Thánh` while in `Sửa bố cục` with changes not yet saved with `Xong`, show a plain in-page question `Bỏ thay đổi bố cục?` with two buttons (stay / leave; pick plain Vietnamese labels such as `Ở lại` and `Bỏ và rời đi`), keyboard reachable, focus goes to the safe choice (stay), Escape = stay; leaving drops the unsaved edits and goes to the start screen; staying keeps the edit state. With no unsaved changes (not in edit mode, or edit mode with nothing changed) leave at once. Never use a browser alert/confirm. Nothing is written to disk by the question. (B) Remove the word "Vault" from every text a user sees: `src/shared/errors.ts` (`not_a_package` and any other), the Vietnamese error table in PLAN.md (update it in the same commit; this is a wording change only, not a data-shape change), `scripts/fake-church.ts` text shown to the user, README.md and QUICKSTART.md user-facing text. Screens say "Hub" and "Hội Thánh" (Church). The folder on disk stays named `Vault`; do not rename folders or code identifiers. Where an error must point at the folder, describe it without the word (e.g. the folder that holds the notes inside `Hội Thánh <tên>`). Update the QUICKSTART line about edit mode. Add e2e tests: the question appears and stay/leave work; no question with no change. Fake data only, temp folder outside OneDrive. Do not widen (other open items stay open). Finished = `npm test`, `npx tsc -p .` exit 0, `npm run build`, `npm run e2e` pass; one local git commit "feat(renderer): ask before dropping layout edits, no Vault word on screens (T-53)"; commit only your files. Handback handbacks/T-53.md with evidence under evidence/T-53/ and "Not checked or skipped".
- Handback: handbacks/T-53.md (done, commit dfa26a0; Orchestrator saw npm test 151, tsc 0; risky.py RISKY only because a test file writes churches.json, so Reviewer T-56 added first; QUICKSTART now says "notes folder" for the Vault folder)
- Skills loaded (reported): -

### T-54 Test the question on leaving edit mode and the wording
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first (`audit`). Read CONSTITUTION.md, GOAL.md and QUICKSTART.md first. Re-run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`. With a fake church (temp folder outside OneDrive) and a throwaway user-data folder: Done check 8 as written in GOAL.md (stay, leave, no change = no question, mouse and keyboard, Escape; saved layout unchanged after leaving; nothing on disk changed). Done check 9: read all user-visible text and open the start screen, a church, and the not-a-church error: the word "Vault" must not show anywhere; the folder on disk is still `Vault`; church still opens. Screenshots at 420 px and desktop width. Stop everything started; remove temp folders. Handback handbacks/T-54.md with evidence under evidence/T-54/, judging checks 8 and 9 (pass, fail, not checked).
- Handback: handbacks/T-54.md (pass; checks 8 and 9 pass in the real window; F1 borderline major: question stays open after Xong/Hoàn tác and then says a false "Bạn chưa bấm Xong..."; F2 Escape only with focus inside; buttons look the same)
- Skills loaded (reported): -

### T-55 Final pass after the user's changes (converge check)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: all
- Tags: final-pass, design
- Fix of: -
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md, PLAN.md and GOAL.md first. Third final pass over HEAD (commits dfa26a0 and 561ec95; T-56, T-58, T-59 already passed them). (1) Converge check for every story and Done check 1 to 9: covered, `missing`, `partial`, `contradicts` or `unrequested`; confirm nothing T-53 touched broke checks 1 to 7. (2) Run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`, scanners. (3) README.md and QUICKSTART.md steps. (4) Speed test three times. Fake data only. Handback handbacks/T-55.md with verdict pass or changes needed and "converged" yes or no, proof for every finding.
- Handback: handbacks/T-55.md (pass; converged yes; 0 must-fix; npm test 151, tsc 0, build 0, e2e 8; speed 292/233/225 ms; optional: QUICKSTART:70 app folder name, no suite test for question staying with unsaved change)
- Skills loaded (reported): -

### T-57 Fix: the leave question must follow the edit state (fix of T-53)
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 8
- Tags: fix, design
- Fix of: T-53
- What to do: Design Task. Load impeccable first. Read CONSTITUTION.md, PLAN.md and GOAL.md first. handbacks/T-54.md F1 and F2: (1) while the question `Bỏ thay đổi bố cục?` is open, clicking `Xong` or `Hoàn tác` (or any change to the edit state) leaves the question open, and after `Xong` it says "Bạn chưa bấm Xong..." which is false. Fix: the question closes by itself (or is recomputed) whenever the edit state changes so it never states something untrue; if edits are still unsaved after `Hoàn tác` it may stay with the right text. (2) Escape closes the question (= stay) even when focus is outside it, as long as the question is open. Optional if tiny: make `Ở lại` the visibly stronger button. Add e2e tests for (1) after `Xong` and (2) Escape with focus outside, and one for the mouse click on `Ở lại`. Nothing else. Fake data only. Finished = `npm test`, `npx tsc -p .` exit 0, `npm run build`, `npm run e2e` pass; one local git commit "fix(renderer): leave question follows edit state (T-57)"; commit only your files. Never git push. Handback handbacks/T-57.md with evidence under evidence/T-57/ and "Not checked or skipped".
- Handback: handbacks/T-57.md (done, commit 561ec95; Orchestrator saw npm test 151, tsc 0; risky.py RISKY only on words in evidence/T-57/verify.txt (scanner names), so Reviewer T-59 added first; e2e 8/8)
- Skills loaded (reported): -

### T-58 Re-test the leave question
- Role: tester
- Status: done
- Blocked by: -
- Done checks served: 8
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first (`audit`). Read CONSTITUTION.md, GOAL.md, QUICKSTART.md, handbacks/T-54.md first. Re-run `npm test`, `npx tsc -p .`, `npm run build`, `npm run e2e`. In the real window, with a fake church in a temp folder outside OneDrive and a throwaway user-data folder: replay T-54 F1 (question open, then `Xong` or `Hoàn tác`) and F2 (Escape with focus outside), and Done check 8 as a whole (stay, leave, no change = no question, keyboard and mouse). Nothing on disk changes except the app's own files. Stop everything started; remove temp folders. Handback handbacks/T-58.md with evidence under evidence/T-58/, judging check 8.
- Handback: handbacks/T-58.md (pass; check 8 holds; F1 and F2 fixed; 0 new findings)
- Skills loaded (reported): -

### T-59 Review T-57 (risky.py flagged it)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 8
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first (`critique`). Read CONSTITUTION.md, PLAN.md and GOAL.md first. Review commit 561ec95 only (`git show 561ec95`). risky.py flagged it (matches in evidence/T-57/verify.txt, probably scanner names, not app code: say whether any real risk exists). Check: the question closes after `Xong` and after `Hoàn tác` back to the saved layout, never states something untrue; Escape = stay wherever focus is, and the Escape handler is removed when the question closes (no leak, no stolen Escape elsewhere, e.g. the `Thêm ô` menu); `Ở lại` is the stronger button; nothing is written to disk; nothing outside the Task changed; the new e2e test really proves it. Findings need proof. Never edit code. Handback handbacks/T-59.md with verdict pass or changes needed and "Not checked or skipped".
- Handback: handbacks/T-59.md (pass; 0 must-fix; risky flag was scanner PASS lines only; optional: no test for one-of-two undos, question not modal, focus ring on Ở lại not shown)
- Skills loaded (reported): -

### T-56 Review T-53 (risky.py flagged it)
- Role: reviewer
- Status: done
- Blocked by: -
- Done checks served: 8, 9
- Tags: design
- Fix of: -
- What to do: Design Task. Load impeccable first (`critique`). Read CONSTITUTION.md, PLAN.md and GOAL.md first. Review commit dfa26a0 only (`git show dfa26a0`). risky.py flagged it (a test file line writes `churches.json`). Check: the question `Bỏ thay đổi bố cục?` is in-page, keyboard reachable, Escape = stay, writes nothing to disk, drops edits only on leave, no way to lose a saved layout; no browser alert/confirm; the "Vault" word is gone from every user-visible text (renderer, errors.ts, PLAN.md table, README, QUICKSTART, fake-church output) while the disk folder `Vault` and all code identifiers are unchanged; PLAN.md edit is wording only; nothing outside the Task was changed; tests really prove the behaviour. Findings need proof. Never edit code. Handback handbacks/T-56.md with verdict pass or changes needed and "Not checked or skipped".
- Handback: handbacks/T-56.md (pass; 0 must-fix; optional: Escape only works with focus inside the question; question not modal, can stay open after Xong/Hoàn tác; no test for mouse click on Ở lại or Xong-then-leave)
- Skills loaded (reported): -

