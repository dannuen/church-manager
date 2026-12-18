# BOARD

Goal: see GOAL.md
Team version: 0.2.7

Counts: Tasks created 2 of cap 60 | fix Tasks 0 | blocked 0 | teammates spawned 2

Statuses: `todo`, `in progress`, `blocked`, `done`, `cancelled`. Tasks are never deleted and a `done` Task is never reopened. If this file and the built-in task list disagree, this file wins.

## Tasks

### T-404 Release 0.2.0: version, notes, installer, local tag
- Role: coder
- Status: done
- Blocked by: -
- Done checks served: 1, 2, 3, 4
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md and GOAL.md (the release Goal, checks 1 to 4) and C:/Users/danng/.claude/agent-team/TEAM-RULES.md. Prepare the pre-release 0.2.0 on this PC; do not push, no remotes. (1) Raise version to 0.2.0 in package.json and package-lock.json; grep README.md, QUICKSTART.md, docs/huong-dan-cai-dat-windows.md and docs/huong-dan-cai-dat-mac.md for the old version number or installer file name and fix what is wrong. (2) Write a new top section in CHANGELOG.md, '## Bộ cài 0.2.0 (bản thử)', in plain Vietnamese for a pastor who does not code: one short line per thing, no file names or technical words, what is new since 0.1.1 (read goals/*/REPORT.md dated after 2026-12-07 and CHANGELOG.md for the 8/12 entry: Tài liệu and Biên bản (plan 8), góp ý đợt 1, Lịch sử Hội Thánh, Ảnh & Video, xoá ảnh vào Thùng rác, chọn nhiều ảnh, ảnh .heic, xếp ảnh vào album, and the big fixes), and say plainly what is not tested: ổ mạng, USB, OneDrive, and that the Mac installer is built only on GitHub. Keep the 0.1.1 section below. (3) mem.py first, then run npm run dist:win in the foreground (split or use TaskStop per TEAM-RULES if it passes 3 minutes), then run npm run dist:try -- with the program file inside dist/win-unpacked (the packaged Church Manager.exe) and keep the output as evidence. dist/ stays out of git. (4) One local commit with the Task ID (package.json, package-lock.json, CHANGELOG.md and the docs you fixed only; never docs/gop-y-dung-thu.md, goals/2026-12-07-retro-2-draft/, docs/plans/2026-11-28-vault-app-8-documents-bien-ban.md), then a local annotated tag v0.2.0 on that commit. Never git push. Run npm run check:part1 before the commit (the code did not change; the full 21-part check was green on 694c4ed). Report in the Handback the exact command the pastor types to publish: git push origin v0.2.0, and that GitHub then builds the Windows and Mac installers as a pre-release. Write handbacks/T-404.md.
- Handback: handbacks/T-404.md (commit 1b07e86, tag v0.2.0; risky.py: NOT RISKY)

### T-405 Test release 0.2.0
- Role: tester
- Status: done
- Blocked by: T-404
- Done checks served: 1, 2, 3, 4
- Tags: -
- Fix of: -
- Problem: -
- What to do: Read CONSTITUTION.md, PLAN.md, GOAL.md (checks 1 to 4) and handbacks/T-404.md. Prove each check yourself on the release commit: versions in package.json and package-lock.json; dist/Church-Manager-Setup-0.2.0.exe exists and its size is sane (compare with the 0.1.1 one); run npm run dist:try -- on the packaged program in dist/win-unpacked and keep the output; read the new CHANGELOG.md section as the pastor would: plain Vietnamese, no technical words, true to the plan 9 report, says what was not tested; git tag, git log -1 v0.2.0, git remote -v (nothing pushed), git status (only the three unrelated files named in GOAL.md Edge cases remain). Do not install the Setup file on this PC. Fake data in temp only. Never edit code. Write handbacks/T-405.md.
- Handback: handbacks/T-405.md (verdict pass, minor only)

## Problems log

<!-- banned skill loaded, stuck Task, scanner hits, anything the user should know -->
- T-404: GitHub release page text comes from the two install guides, not CHANGELOG.md. Tell the user.
