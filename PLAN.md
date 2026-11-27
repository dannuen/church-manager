# PLAN

<!-- Idea adapted from github/spec-kit's plan (MIT, copyright GitHub, Inc.). Pre-filled from the approved design session; the Plan Task (T-01) checked it against the build plan and wrote QUICKSTART.md. -->

Goal: see GOAL.md
Plan Task: T-01
Last changed: 2026-11-27 (T-01 check against the build plan)

The detailed build plan, with file names, interfaces and tests for every Task, is
`F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`. This page is the short version. If the two disagree, the build plan wins.

## In plain words (for the user)

Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, which you can also open in Obsidian. Nothing leaves your computer, and the app opens no internet connection. You start it with one command (later, a double-click).

## Stack

- Language and framework: TypeScript (strict) in Electron, with Svelte 5 for the screens, on Node 26 (why: a real PC app window, the same base as Obsidian, so the later Obsidian plugin can share the code).
- Packages (the user's approved list):
  - electron: the app window
  - electron-vite: builds and runs the app
  - typescript: the language
  - svelte: the screens
  - yaml: reads and writes the data at the top of each file without reordering it
  - vitest: the tests
  - @playwright/test: one test that clicks through the real app
  - tsx: runs the fake-church script
- Packages the list above cannot work without (need the user's approval through the Orchestrator before Task 1):
  - vite: electron-vite is built on it (it is a required companion of electron-vite)
  - @sveltejs/vite-plugin-svelte: turns the Svelte screens into code the window can run
  - @types/node: lets TypeScript check the code that reads files
- Nothing from the electron-vite template beyond these (no `@electron-toolkit/*`, no `electron-builder`, no eslint or prettier).
- Commands:
  - `npm start`: builds the app and opens the window (`electron-vite preview`). This is the one command in README.md and QUICKSTART.md. It opens no port.
  - `npm run dev`: developer mode with live reload. Its reload helper (the Vite dev server) MUST be pinned to `127.0.0.1` in `electron.vite.config.ts`; it is a developer tool, not the app.
  - `npm run build`, `npm test` (vitest run), `npm run e2e` (playwright).
- No address: it's a desktop window, not a web server (CONSTITUTION rule 9).

## Folders and files

- `src/core/`: pure TypeScript (`note.ts` frontmatter, `dates.ts`, `links.ts`, `layout.ts`). No Node or Electron.
- `src/main/`: the Electron main process (`vault.ts` store, `writer.ts`, `watch.ts`, `package.ts`, `settings.ts`, `index.ts`).
- `src/preload/`: the bridge between the screens and the main process.
- `src/shared/api.ts`: the bridge types (`ChurchApi`, exposed as `window.church`).
- `src/renderer/`: the Svelte screens (`Start`, `Frame`, `Grid`, `modules/` with the tile registry, `theme.css`).
- `scripts/fake-church.ts`: makes a fake church for tests and demos.
- `tests/core/`, `tests/main/`, `tests/core-purity.test.ts` (vitest) and `tests/e2e/` (playwright).

## Data: what is stored where

- **Church package** in `Hội Thánh <tên>/`: `Vault/` (the markdown vault) and `Ảnh & Video/` (media, next to the vault).
- **Vault folders** (spec §4.2): `Người/`, `Gia đình/`, `Chi phái/`, `Ban ngành/`, `Ban Chấp sự/`, `Thăm viếng/`, `Tài chính/`, `Tài liệu/Biên bản/`, `Lịch sử/`, `Roster/`, `Danh sách/`, `_log/`, `_app/`. The app skips `.obsidian/`, `.git/` and `.trash/` when it reads.
- **Church info** in `Vault/_app/church.json`: `id` (uuid, required), `name` (text, required), `media` (path relative to `Vault/`, default `../Ảnh & Video`). A folder without this file is not a package.
- **Default layout** in `Vault/_app/layout.json`, and the **personal layout** in `<Hub>/_app/layouts/<church id>.json`. Both have the shape `{ tiles: [{ module, col 0–2, row 0–1, w 1–3, h 1–2 }] }`. Module ids: `people`, `care-week`, `roster-week`, `money`. The app reads the Hub layout, else `_app/layout.json`, else the built-in default.
- **Church list** in `<Hub>/_app/churches.json`: `[{ id, name, dir, archived }]` (`dir` is the package folder path).
- **App settings** in Electron `userData/settings.json`: `hubDir` (path or null), `lastChurch` (church id or null).
- **Person** in `Vault/Người/<Họ tên>.md`: frontmatter `ho_ten`, `gioi_tinh`, `ngay_sinh` (partial date: `YYYY`, `YYYY-MM`, `YYYY-MM-DD` or `?`). Two people with the same name: the second file gets ` (YYYY)`. Plan 2 adds the other fields.
- **Change log** in `Vault/_log/YYYY-MM.md`: one line per change, `- YYYY-MM-DD HH:mm · <what>`, for example `· Sửa ngoài ứng dụng: [[<tên>]]` or `· Đổi tên <cũ> → <mới>`. Never private text.
- **Private notes** in `<Hub>/private/<church id>/` only (an empty `<Hub>/private/` folder in this Goal).
- **Cache**: in memory only (the vault store). Nothing extra is written into the vault except the note itself and its log line.

## Rules check

1. Stays on this computer: no network code at all; the app opens no port (rule 9). Only `npm run dev` runs a developer reload server, pinned to `127.0.0.1`.
2. No surprise data loss: atomic writes (tmp + rename); a broken file is never overwritten; untouched files are never rewritten. This Goal has no delete in the screens; removing a tile or `Mặc định` changes only the layout, can be undone with `Hoàn tác`, and is saved only on `Xong`.
3. Plain words: every label and message is in plain Vietnamese; error codes (`not_a_package`, `exists`, `onedrive`, `note_has_error`) are shown as plain sentences that say what to do next.
4. Any language works: NFC everywhere; tests use Vietnamese names and NFD file names; paths with spaces and Vietnamese letters are tested.
5. Keyboard and readable: every button can be reached with Tab and has a visible focus. Desktop window only (rule 10).
6. Simple to run: `npm install` once, then `npm start`, written in README.md and QUICKSTART.md. The packages are the lists above.
7. Keys stay with the user: no keys needed.
8. One plan: this file plus the build plan file it links.
9. Desktop app, no server: Electron window, `contextIsolation: true`, `nodeIntegration: false`, screens talk to main only through `window.church`; no port is opened by the app.
10. PC only: the grid is sized for a Windows desktop window; phone widths are not built or tested.
11. Pure core: `src/core/` imports no Node, Electron or renderer code; `tests/core-purity.test.ts` enforces it in `npm test`.
12. Git-friendly files: `serializeNote` returns the old text unchanged when nothing changed, keeps key order and CRLF; the cache stays in memory and the personal layout in the Hub; every write appends a line to `Vault/_log/YYYY-MM.md`.
13. Fake data only: tests and demos use `scripts/fake-church.ts` in a temp folder (`os.tmpdir()`); the script and `createPackage` refuse any path containing `OneDrive`.

## Open questions

- none

## Plan changes

- 2026-11-27: pre-filled from the approved design session.
- 2026-11-27 (T-01): checked against the build plan. Added rules check lines 9–13, the vault folder list, the extra required packages (vite, @sveltejs/vite-plugin-svelte, @types/node; pending approval), `npm start` as the one start command (no port; `npm run dev` pinned to `127.0.0.1`), and one decision for build-plan Task 7: the fake-church CLI also registers the church in `<folder>/_app/churches.json` and makes `<folder>/private/`, so `<folder>` works as the Hub and the fake church shows on the start screen.
