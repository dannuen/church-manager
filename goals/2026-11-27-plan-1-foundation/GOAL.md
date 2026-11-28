# GOAL

Status: approved

Team version: 0.2.0

Task cap: 60 (raised from 50 by the user, 2026-11-28, to fix the missing way back to the start screen)

## OUTCOME

"Redesign the church manager from the ground up on markdown files, one per person, linked like Obsidian. The app compiles all the markdown files and displays them on a dashboard. It must be beautiful and snappy." This Goal builds the FOUNDATION only (plan 1 of 10): the app opens a church package, reads its vault fast, writes safely with a change log, and shows the 3 × 2 modular dashboard with one live tile (people count).

Full design (approved by the user 2026-11-27): `F:\Church Manager Hermes\docs\superpowers\specs\2026-11-27-markdown-vault-redesign-design.md`

Task-by-task build plan (the source of truth for every Task): `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`

## User stories

### US1 (P1) OPEN A CHURCH ON THE DASHBOARD

- Why it matters: "the app is essentially compiling all the markdown files and displaying them on a dashboard."
- Given a Hub folder and a church package, when the pastor starts the app and picks the church, then the dashboard shows the church name, the 3 × 2 grid and a people tile with the right count.
- Given no church yet, when the pastor clicks `Tạo Hội Thánh mới`, then a package `Hội Thánh <tên>/` with `Vault/` and `Ảnh & Video/` is made and opens.

### US2 (P2) ARRANGE THE DASHBOARD

- Why it matters: "very modular, choose what it shows, how big it is; flexibility but not complexity."
- Given the dashboard, when the pastor clicks `Sửa bố cục`, then they can move, resize (only into empty cells), remove and add tiles with buttons, undo, reset to default, and the layout is the same after a restart.

### US3 (P3) FILES STAY SAFE AND GIT-FRIENDLY

- Why it matters: the pastor syncs the vault with GitHub and edits it in Obsidian too; the app must never break or churn files.
- Given a vault, when files change outside the app, then the app updates within 2 seconds and logs "Sửa ngoài ứng dụng"; files the app did not change stay byte-for-byte the same; a broken file is never overwritten.

## Done checks

1. The app starts with one command written in `README.md` and `QUICKSTART.md`.
   - Story: US1
   - How to check: follow `QUICKSTART.md` on a clean clone; a window opens.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-02.md (evidence/T-02/npm-start.txt), handbacks/T-51.md (QUICKSTART US1 followed in the real window), handbacks/T-52.md. Not checked: `npm install` on a clean clone.
2. `Tạo Hội Thánh mới` makes `Hội Thánh <tên>/Vault/` (with the folders of spec §4.2 and `_app/church.json`) and `Hội Thánh <tên>/Ảnh & Video/`, then opens it.
   - Story: US1
   - How to check: create "Thử Nghiệm" in a temp folder; list the folders.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-52.md, handbacks/T-51.md (second church made and opened), tests/main/package.test.ts, e2e test 2.
3. A fake church of 1,000 people (`npx tsx scripts/fake-church.ts <temp folder>`) opens on a dashboard of 6 cells with the church name in the title band and a people tile showing `1000`; the speed test (warm load under 1 s) passes.
   - Story: US1
   - How to check: open the fake church; screenshot; run `npx vitest run tests/main/speed.test.ts`.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-52.md (warm load 129, 136, 147 ms; 6 cells), handbacks/T-45.md (1000 on screen), evidence/T-45/03-dashboard-1000.png.
4. Edit mode: move, resize, remove, add, `Hoàn tác` (undo) and `Mặc định` (reset) work with buttons; a resize into a taken cell is not offered; the layout is the same after closing and reopening the app.
   - Story: US2
   - How to check: click through `Sửa bố cục`, close the app, reopen, compare screenshots.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-45.md (screenshots 04 to 09), e2e test 1 in handbacks/T-52.md.
5. With the app open, adding a person file from outside makes the tile go from `1000` to `1001` within 2 s, and `Vault/_log/YYYY-MM.md` gets a line `Sửa ngoài ứng dụng: [[<tên>]]`; a burst of 200 new files gives one refresh.
   - Story: US3
   - How to check: copy a file into `Người/` in Explorer; read the log; run `npx vitest run tests/main/watch.test.ts`.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-52.md (watcher 319 to 328 ms, burst of 200 gives one refresh), handbacks/T-45.md (1001, log line, evidence/T-45/10-log-file.txt).
6. Opening and closing the app on a vault that is a git repo leaves `git status` clean; a person file with broken YAML is shown with a warning and never overwritten; CRLF files keep CRLF.
   - Story: US3
   - How to check: `git init` + commit the fake vault, open and close the app, run `git status`; run `npx vitest run tests/core/note.test.ts tests/main/writer.test.ts`.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-48.md (warning shown, files byte-identical, CRLF kept), handbacks/T-51.md (git status empty in two churches).
7. `npm test` passes, including the core purity test (`src/core` imports no Node or Electron code).
   - Story: US3
   - How to check: run `npm test`.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: fresh run by the Orchestrator 2026-11-28: 22 files, 150 of 150 tests, tsc exit 0, build exit 0; handbacks/T-52.md.

8. Clicking `Đổi Hội Thánh` while in `Sửa bố cục` with changes not yet saved with `Xong` asks first (`Bỏ thay đổi bố cục?`, with a choice to stay and a choice to leave); with no unsaved changes it leaves at once.
   - Story: US2
   - How to check: open a church, `Sửa bố cục`, move a tile, click `Đổi Hội Thánh`: the question shows; stay keeps the edit; leave goes to the start screen and the saved layout is unchanged; with no change made, no question.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-54.md and T-58.md (real window: question shows, stay and leave work, no question without a change, Escape, keyboard and mouse, saved layout untouched), T-56.md, T-59.md, T-55.md.
9. No screen or error sentence shows the word "Vault"; screens say "Hub" and "Hội Thánh" (Church) instead. The folder on disk stays named `Vault`.
   - Story: US1
   - How to check: read all text in `src/renderer` and `src/shared/errors.ts` and the Vietnamese error table in `PLAN.md`; open the start screen, a church and the not-a-church error; the word "Vault" is not shown.
   - Status: pass
   - Date: 2026-11-28
   - Evidence: handbacks/T-54.md (no "Vault" on any screen, folder still `Vault` on disk), T-55.md (grep of all user-visible text, 0 hits), T-56.md.

## EDGE CASES

- Vietnamese file names in NFD form (from git or another OS) still match by name and `[[link]]`.
- Paths with spaces and Vietnamese letters (`Hội Thánh Tam Dân/Ảnh & Video`).
- A `git pull` changing hundreds of files at once.
- A folder that is not a package: plain message, no crash.
- A path inside OneDrive: refused with a plain message.
- An empty vault: people tile shows `0`.

## ASSUMPTIONS

- The new app lives in `F:\Church Manager App\` (this folder), apart from the old Python app.
- Styling stays plain in this Goal; the look comes later.

## OUT OF SCOPE

- Every module beyond the people count (People pages, Families, Care, Money,... are plans 2–10).
- Calendar, roster engine, Obsidian setup, AI skills, the phone plugin, sync.

## CONSTRAINTS

- See CONSTITUTION.md for the rules every Task follows.
- Follow the build plan file above task by task; it fixes file names, interfaces and tests.
- Stack: Electron + TypeScript + Svelte 5 (user decided 2026-11-27).
- Never use the user's real church copies or real vaults. Use the fake church in a temp folder outside OneDrive.

## CLARIFICATIONS

### 2026-11-28

- Q: Ask before dropping unsaved layout changes on `Đổi Hội Thánh`? -> A: Yes.
- Q: Hide empty tiles and the left rail? -> A: No, keep them.
- Q: Keep "Hub" and "Vault" as English words? -> A: Hub and Church (no "Vault"). Q: rename the folder on disk too? -> A: No, screens only.

### 2026-11-27

- Q: Grill again? -> A: No. Every decision is in the approved design doc and the build plan; read them instead of asking.
- Q: Anything special for this app? -> A: Yes, see "This app's own rules" in CONSTITUTION.md (desktop app, no server).
- Q: Packages? -> A: The stack is Electron + TypeScript (user decided). Packages: electron, electron-vite, typescript, svelte, yaml, vitest, @playwright/test, tsx. The Orchestrator still confirms this list once with the user, as its rules say.

## CHANGES

- 2026-11-27: GOAL, CONSTITUTION, PLAN and BOARD pre-written from the approved design session, so the Orchestrator resumes instead of grilling.
- 2026-11-28: Goal was reached (REPORT.md). User answered the final-pass questions: (1) yes, ask before dropping unsaved layout changes; (2) keep the empty tiles and the left rail as they are; (3) screens say "Hub" and "Church", never "Vault"; user chose screens only, the folder on disk stays `Vault` (Orchestrator asked). Added Done checks 8 and 9. Checks 1 to 7 keep their pass. Task cap stays 60.
