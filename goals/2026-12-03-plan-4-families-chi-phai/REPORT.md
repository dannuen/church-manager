# REPORT

1. **Verdict:** Goal reached (plan 4 of 11: Families + Chi phái + photo picker). 11 of 11 Done checks pass with evidence. Check 10 closed by your by-hand try and your "ok" on 2026-12-03 (no details were given, so what you saw is not recorded beyond that).

2. **How to open the app:** open PowerShell in `F:\Church Manager App\` and run `npm start` (first time only: `npm install`). A desktop window titled Church Manager opens. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, one file per person, which you can also open in Obsidian. Plan 3 gave you the People page, a page for each person and the Lists page. In this step you get one note per household (address, Chi phái, who lives there and in what role, since when, and shared notes), one note per Chi phái (who leads it, and since when), a page for each, and on every person's page the families they are in now and were in before. Nothing in the past is ever thrown away: when someone leaves a family or a family moves to another Chi phái, the old entry stays with its dates. Your private note about a family is kept only in your own Hub folder. The photo box on a person gets a `Chọn ảnh…` button that opens the church's photo folder. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

3. **Done checks** (full evidence links are in `GOAL.md`)
   - 1. Family and Chi phái rules: pass. Evidence: `handbacks/T-111.md`, `handbacks/T-135.md`.
   - 2. Fake church with families (8 Chi phái, 281 families, 1,000 people, `createPackage` makes `Chi phái 1`): pass. Evidence: `handbacks/T-113.md`, `handbacks/T-135.md`.
   - 3. Families page (count, search, `Lập gia đình mới`, 200 ms bound): pass. Search on 1,000 people took 8.4 ms. Evidence: `handbacks/T-118.md`, `handbacks/T-120.md`.
   - 4. Family page (table, `Chưa tin Chúa`, add, leave, change Chi phái, no-note Chi phái): pass. Evidence: `handbacks/T-122.md`.
   - 5. Person page (`Gia đình`, `Gia đình trước đây`, "Đang ở 2 gia đình", family address): pass. Evidence: `handbacks/T-124.md`, `handbacks/T-140.md`.
   - 6. `Chưa có gia đình` and `Lập gia đình một người`: pass. Evidence: `handbacks/T-118.md`.
   - 7. Chi phái pages (list, two views, sort, `Đổi Trưởng`, `Thêm Chi phái`, `Tạo ghi chú`): pass. Evidence: `handbacks/T-127.md`, `handbacks/T-131.md`.
   - 8. Rename, log lines, private note only in the Hub: pass. A Chi phái rename updated 36 of 36 family files. Evidence: `handbacks/T-122.md`, `handbacks/T-127.md`.
   - 9. Safe saves (unknown fields and history kept, broken note read-only, an Obsidian edit never lost): pass. Evidence: `handbacks/T-127.md`, `T-131.md`, `T-133.md`, `T-137.md`, `T-139.md`, `T-140.md`.
   - 10. Photo picker: pass. You tried the real Windows window and answered "ok" (2026-12-03). The picture itself shows on screen only from plan 8. Evidence: `handbacks/T-110.md`, `T-128.md`, `T-129.md`.
   - 11. Tests, type check, git clean: pass. I ran `npm test` (402 of 402) and the type check (no errors) myself on 2026-12-03. The Reviewer ran 56 of 56 end-to-end tests and the clean-git check on a 1,000-person church. Evidence: `handbacks/T-135.md`.

4. **Needs your look:**
   - **Decision:** after the outside-edit warning, a second `Lưu` replaces the other text in the same box, and the app now says so in the warning. Do you also want the other text shown next to the box first? I recommend leaving it for now.

5. **Safety note (from the Reviewer, word for word)**
   - Stores: one plain text file per person, family and Chi phái inside the church folder, plus a line in that folder's monthly log for each change; your private notes in your own Hub folder; and a small settings file that remembers the Hub and the last church.
   - Deletes: nothing. There is no delete button. Old family, Chi phái and Trưởng entries are kept with their dates. A rename moves the file to its new name. A photo you pick is only pointed to, never copied, moved or removed.
   - Sends out of the computer: nothing. The app has no internet code and opens no connection (checked by reading and searching the code and by the scanner; I could not measure the running app's ports).
   - Safe with real data: yes, with normal care: keep a backup (or git) of the church folder, and click `Chọn ảnh…` once by hand first. The known rough edges are the points in section 7; none of them loses data silently.

6. **Not checked or skipped:**
   - Details of the real Windows `Chọn ảnh…` window: you said "ok" only. Not recorded: which folder it opened in, whether only pictures showed, Cancel, and what a Windows shortcut or junction pick returns.
   - Listening ports of the running app (the check was refused; "no port" rests on code search, the scanner and the page policy).
   - Screen reader, other display scales, real Obsidian or a sync tool (outside edits were made as file writes).
   - A person who left a family and rejoined it; `Thử lại` pressed while a form is open.
   - `svelte-check` (old errors from before this Goal; the type check covers `.ts` files only). End-to-end tests cover the screens by use.
   - Reviewers read 34 of 36 handbacks through a digest, not word for word.
   - The plan 1 and plan 3 code beyond what this Goal touched.

7. **Problems and blocks that happened:**
   - **Fixed during the run:**
     - A hand-written single Trưởng or member in Obsidian (not a list) was overwritten by the app. Fixed (T-130).
     - A rename could leave a wrong name or an empty name. Fixed (T-125).
     - A family note edited in Obsidian while its form was open was silently overwritten on `Lưu`. Fixed on the family, Chi phái and person pages (T-132, T-136, T-138) in 3 rounds. The person page change reaches back into plan 3 code, because the same standing rule applies.
     - A broken family note was counted as ended. Fixed (T-119).
   - **Known and not fixed (my advice in brackets):**
     - Dates are not sanity-checked: 2099 and 0000 are accepted, and a future leave date moves a member to `Thành viên cũ` at once (fix later).
     - `Huỷ` or Escape in the family and Chi phái forms throws away typed text without asking; the person form asks (fix later).
     - A link typed in Obsidian in another letter case counts as a second name (known limit since plan 3, fix later).
     - A short list written by hand like `truong: ["[[A]]"]` does not show that entry; nothing is lost from the file (fix later).
     - A rename also rewrites the old name in old log lines, and a refused rename can leave log lines for a change that did not happen; the log is not a perfect history of names (fix later).
     - A photo path typed by hand is saved as typed, even one outside the photo folder, and a photo stored with the other accent form may not be found (fix in the plan that shows photos).
     - The family and Chi phái forms and the "Đang ở 2 gia đình" alert are plain and cramped; styling is design step D3.
   - **Open paperwork:** a Plan change Task (T-141) is writing the new wording and the two fonts from your design session into `PLAN.md`; it is finished (commit 8aa0c9f). One note: a new family or Chi phái name is refused when another note has the same name in any letter case, but `Trần` and `Tran` still count as two names.
   - **Two lost sessions:** the first Coder of T-130 disappeared with no report after a session break; I restarted that Task from its saved files.
   - **Left in your Temp folder (fake data and build files only; deletes were denied to the agents):** `t129`, `t134-out`, `t137-out`, `t139-out`, `cm-t111-LEbtWz`, about 30 older `cm-*` folders, `t100-red`, `t100prof`. You can delete them.

8. **Counts:** Tasks 38 of cap 60 | fix Tasks 8 | blocks 0 (one Tester blocked on the Windows window part of T-129, accepted as "not checked"). Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App\` with `GOAL.md`, `BOARD.md`, `PLAN.md`, `QUICKSTART.md`, `handbacks/`, `evidence/`. Plan 3's Goal is in `goals/2026-11-29-plan-3-people-lists/`; this Goal (plan 4) is in `goals/2026-12-03-plan-4-families-chi-phai/`.

**Next:** this Goal is filed in `goals/2026-12-03-plan-4-families-chi-phai/`. Options: (a) start plan 5 (recommended); (b) start a small follow-up Goal for the known problems in section 7 first.
