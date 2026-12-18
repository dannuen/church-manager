# REPORT

1. **Verdict:** Goal reached. Release 0.2.0 (pre-release) is ready on this PC. It is **not yet on GitHub**: you push one tag to publish it.

2. **How to open the app:** the new Windows installer is `dist/Church-Manager-Setup-0.2.0.exe` (114 MB, not signed, double-click to install). Or from the project folder: `npm run build`, then `npm start`. Step-by-step use: `QUICKSTART.md`.
   - **What it is made of (from PLAN.md, in plain words):** the same app as plan 9: History page, Photo Album (view, delete to the Recycle Bin, choose many, iPhone .heic photos, move photos into albums), plus everything built earlier. This release only changes the version number and the update notes.

3. **Done checks**
   - 1. Version 0.2.0 and Windows installer: pass. Evidence: `handbacks/T-404.md`, `T-405.md`
   - 2. Packaged app opens: pass. Evidence: `handbacks/T-405.md` (the Tester ran it, exit 0)
   - 3. Update notes in plain Vietnamese: pass. Evidence: `handbacks/T-405.md`, top section of `CHANGELOG.md`
   - 4. Tag on this PC, nothing pushed: pass. Evidence: `handbacks/T-405.md`

4. **Needs your look:** publish it yourself. In PowerShell, in `F:\Church Manager App`, type:

   ```
   git push origin v0.2.0
   ```

   GitHub then builds the Windows and Mac installers and publishes them as a pre-release called "Church Manager 0.2.0 (bản thử)". Pushing only the tag does not move your `main` branch on GitHub; whether to push `main` too is your choice.
   - The GitHub release page text comes from the two install guides, not from the new update notes in `CHANGELOG.md`. The notes will not show on that page unless the team changes the workflow. Ask if you want it.

5. **Safety note:** this Goal changed no app code. The safety note of the plan 9 Goal still holds (`goals/2026-12-18-plan-9-history-photos/REPORT.md`, point 5). The scanners passed on the release commit: secrets, dependency audit, localhost-only.

6. **Not checked or skipped:**
   - The Mac installer: needs a Mac, GitHub builds it; not tried by the team.
   - The Setup `.exe` itself was not installed on this PC; the packaged program inside `dist/win-unpacked` was started and tried instead.
   - The full 21-part check was not re-run: only the version and the notes changed since it was green on `694c4ed`. Part 1 and the commit check were green on the release commit.
   - Whether anything is already on GitHub was not asked (local refs only).
   - The Tester's tiny wording notes: the notes say "đuôi .heic" for iPhone photos; "không có nút xoá bản" for old History versions.

7. **Problems and blocks that happened:** none.

8. **Counts:** Tasks 2 | fix Tasks 0 | blocks 0. Usage not measured by the team; check the Claude usage view.

9. **Where the files are:** `F:\Church Manager App`; release commit `1b07e86` with tag `v0.2.0`; this Goal: `goals/2026-12-18-release-0-2-0/`; `handbacks/T-404.md`, `T-405.md`; evidence in `evidence/T-404/` and `evidence/T-405/`.
