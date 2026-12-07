# CONSTITUTION

<!-- Idea adapted from github/spec-kit's constitution (MIT, copyright GitHub, Inc.). -->

The app's own rules. Every Task follows them. The Reviewer treats breaking a MUST rule as must-fix. Only the Orchestrator edits this file, and only when the user asks.

## STANDING RULES (EVERY APP)

1. **Stays on this computer.** The app MUST serve only on `127.0.0.1`. It MUST NOT send the user's data out of the computer unless a rule below says so.
2. **No surprise data loss.** The app MUST ask before it deletes or overwrites the user's data. Saved data MUST survive a reload and a restart.
3. **Plain words.** Every label, message and error in the app MUST be words a non-coder understands. Errors say what happened and what to do next.
4. **Any language works.** Vietnamese and other accented text MUST type, save, show and sort correctly.
5. **Usable by keyboard and easy to read.** Every action MUST work by keyboard with a visible focus. Text MUST be readable at desktop and phone widths.
6. **Simple to run.** The app MUST start with one command or one double-click, written in `README.md` and `QUICKSTART.md`. The standard library comes first; packages only from the list the user approved for this Goal.
7. **Keys stay with the user.** Keys and passwords the app needs MUST live in a git-ignored `.env` that the user fills in. No agent types them.
8. **One plan.** Every Task MUST follow `PLAN.md`. A change to the stack or the data shape needs a "Plan change" Task first.

## THIS APP'S OWN RULES

9. **Desktop app, no server.** This is an Electron window. It MUST NOT open any network port at all; rule 1 is met by serving nothing. `contextIsolation: true`, `nodeIntegration: false`.
10. **PC only.** Rule 5's phone widths do not apply: the app targets a Windows desktop window (the phone uses Obsidian).
11. **Pure core.** `src/core/` MUST NOT import Node, Electron or renderer code (a later Obsidian plugin shares it).
12. **Git-friendly files.** The app MUST NOT rewrite a file it did not change, MUST keep key order and line endings, and MUST keep caches and previews out of the vault. Every change it makes writes a line to `Vault/_log/YYYY-MM.md`.
13. **Fake data only.** Development and tests MUST use the fake church in a temp folder outside OneDrive, never the user's real vaults or church copies.
14. **Full screen first.** The pastor runs the app maximized on a 4K screen. Every screen MUST look right in a maximized window from 1280 to 3840 CSS pixels wide (4K at 100 %, 125 % and 150 % scaling, and Full HD): it fills the width it is given or sits centred in it, never stuck to one side with the rest empty; text and buttons do not grow past 1.5 times their Full HD size; running text stays under about 100 letters a line; nothing scrolls sideways. `tests/e2e/fullscreen.spec.ts` checks every page at every one of those widths, and every new page MUST be added to it.
15. **No test app left behind.** Every test, probe or script that starts the app MUST end it with `await app.close()`, also when the test fails, and only then delete its temp folder. It MUST NOT use `app.process().kill()`: that can leave the real app running, which then shows error boxes on the pastor's screen. Before its Handback, each Task that started the app MUST check that none of its own test apps still runs and say so; if it could not check or could not end one, the Handback says that first.

## CHANGES

- 2026-11-27: added rules 9–13 for this app (from the approved design session).
- 2026-12-03: added rule 14, full screen first (the pastor asked: his screen is 4K and he always runs the app full screen).
- 2026-12-07: added rule 15, no test app left behind (the pastor kept getting an EPIPE error box from leftover test apps and asked that it not happen again).
