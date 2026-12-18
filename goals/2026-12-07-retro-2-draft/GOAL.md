# GOAL

Status: closed, never started

Team version: 0.2.6

Task cap: 25

## OUTCOME

"1, 2, 6" (2026-12-06), picked from the retro of the retro-fixes Goal: the team must not start two heavy runs at once, must be able to read the PC's free memory before a heavy run, and `git status` must show only real changes. Nothing the pastor sees changes.

Earlier Goal: `goals/2026-12-06-retro-fixes/` (reached).

## USER STORIES

### US1 (P1) ONE HEAVY RUN AT A TIME

- Why it matters: two heavy runs at once (a commit hook beside end-to-end tests) starved the PC, killed a check for low memory and caused timeouts and a failed test.
- Given a team working on any project, when a Task needs a heavy run (full check, end-to-end tests, build), then the rules say only one such run happens at a time across all roles, and the Orchestrator starts teammates one at a time when their Tasks are heavy.

### US2 (P2) FREE MEMORY CAN BE READ

- Why it matters: the Orchestrator could not read free memory (the permission check refused the command), so it could not tell a memory kill from a code fault.
- Given the Orchestrator or a Coder before a heavy run, when they run one allowed read-only script, then it prints free and total memory in MB and says OK or LOW.

### US3 (P3) QUIET GIT STATUS

- Why it matters: changed logs and screenshots fill `git status` and hide real changes from every agent.
- Given a normal check or end-to-end run on this project, when it ends, then `git status` shows no changed or new files from the run itself, and the old evidence of past Tasks is kept.

## DONE CHECKS

1. The rule is written once: `TEAM-RULES.md` (Tools) says only one heavy run (full check, check:part1, check:part2, end-to-end tests, build) runs at a time across all roles, and the Orchestrator soul says teammates with heavy Tasks start one at a time; the Coder and Tester souls point to the rule, not copy it.
   - Story: US1
   - How to check: read `~/.claude/agent-team/TEAM-RULES.md` and `~/.claude/agents/{orchestrator,coder,tester}.md`.
   - Who checks: team
   - You will see: nothing on screen.
   - Status: not checked
   - Date:
   - Evidence:
2. A free-memory script: `python ~/.claude/agent-team/scripts/mem.py` prints free and total memory in MB and `OK` or `LOW` (limit set in `config.json`), reads only (no process list, no changes), works on Windows without PowerShell, and has a test in `test_team_scripts.py`. TEAM-RULES says to run it before a heavy run and not to start one on `LOW`.
   - Story: US2
   - How to check: run `mem.py`; `python ~/.claude/agent-team/scripts/test_team_scripts.py`; read TEAM-RULES.
   - Who checks: team
   - You will see: nothing on screen; a line like `free 5200 MB of 16100 MB: OK`.
   - Status: not checked
   - Date:
   - Evidence:
3. `git status` is quiet: `cook/harness/*.log` are untracked and git-ignored (files stay on disk); the cause of the old `evidence/**/*.png` files changing on every run is found and stopped (a spec writing into old evidence folders) without deleting any evidence of a past Task; after `npm run build` and one spec run, `git status --short` lists none of those files.
   - Story: US3
   - How to check: run one e2e spec file, then `git status --short`; the Coder's Handback names the cause.
   - Who checks: team
   - You will see: nothing on screen.
   - Status: not checked
   - Date:
   - Evidence:
4. Nothing broke: `test_team_scripts.py` and `test_trace_check.py` green; `npm run check:part1` and `check:part2` green on the final commit; the final Reviewer pass finds no must-fix.
   - Story: US1, US2, US3
   - How to check: the commands, then the final review.
   - Who checks: team
   - You will see: green runs.
   - Status: not checked
   - Date:
   - Evidence:

## EDGE CASES

- `mem.py` cannot read memory (no permission or an unknown system): it prints `unknown` and exits non-zero, never `OK`.
- Another project using the team: the heavy-run rule applies, `mem.py` works the same.
- `.gitignore` must not hide `cook/harness/*.mjs` (real scripts).

## ASSUMPTIONS

- "Heavy run" means full check, check:part1, check:part2, end-to-end tests and build. Unit tests of one file are not heavy.
- The `LOW` limit is 3000 MB free (about what the killed run had: 1800 MB free). Set in `config.json`, changeable.
- The team tools are edited in place (`~/.claude/agent-team/`, `~/.claude/agents/`) with a CHANGELOG line, a ticket `18-heavy-runs.md` in `F:\Claudian Teams\.scratch\agent-team\issues\`, VERSION 0.2.7.
- `git rm --cached` on `cook/harness/*.log` only removes them from git, not from the disk.

## OUT OF SCOPE

- The other retro points (briefs naming one PLAN section, Handback files written before the commit, timing-dependent waits).
- App features.

## CONSTRAINTS

- See CONSTITUTION.md for the rules every Task follows.
- Fake church only, in a temp folder outside OneDrive.
- Agents may edit `~/.claude/agent-team/`, `~/.claude/agents/{orchestrator,coder,tester,reviewer}.md` and `F:\Claudian Teams\.scratch\agent-team\issues\` for this Goal only (your "1, 2, 6").

## CLARIFICATIONS

### 2026-12-06

- Q: Which retro points to fix? -> A: "1,2,6"

## CHANGES

- 2026-12-07: closed before approval. The user had all of it done by hand in a session ("Sửa cả 5"), as team 0.2.7 (ticket 18). Done checks were not judged by the team.
