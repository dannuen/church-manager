# PLAN

<!-- Idea adapted from github/spec-kit's plan (MIT, copyright GitHub, Inc.). Pre-filled from the approved design session; the Plan Task (T-01) checked it against the build plan and wrote QUICKSTART.md. -->

Goal: see GOAL.md

Plan Task: T-01

Last changed: 2026-11-28 (T-53 no "Vault" word on screens)

The detailed build plan, with file names, interfaces and tests for every Task, is

`F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`. This page is the short version. If the two disagree, the build plan wins.

## IN PLAIN WORDS (FOR THE USER)

Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, which you can also open in Obsidian. Nothing leaves your computer, and the app opens no internet connection. You start it with one command (later, a double-click).

## STACK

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

## FOLDERS AND FILES

- `src/core/`: pure TypeScript (`note.ts` frontmatter, `dates.ts`, `links.ts`, `layout.ts`). No Node or Electron.
- `src/main/`: the Electron main process (`vault.ts` store, `writer.ts`, `watch.ts`, `package.ts`, `settings.ts`, `index.ts`).
- `src/preload/`: the bridge between the screens and the main process.
- `src/shared/api.ts`: the bridge types (`ChurchApi`, exposed as `window.church`).
- `src/renderer/`: the Svelte screens (`Start`, `Frame`, `Grid`, `modules/` with the tile registry, `theme.css`).
- `scripts/fake-church.ts`: makes a fake church for tests and demos.
- `tests/core/`, `tests/main/`, `tests/core-purity.test.ts` (vitest) and `tests/e2e/` (playwright).

## DATA: WHAT IS STORED WHERE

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

## RULES CHECK

1. Stays on this computer: no network code at all; the app opens no port (rule 9). Only `npm run dev` runs a developer reload server, pinned to `127.0.0.1`.
2. No surprise data loss: atomic writes (tmp + rename); a broken file is never overwritten; untouched files are never rewritten. This Goal has no delete in the screens; removing a tile or `Mặc định` changes only the layout, can be undone with `Hoàn tác`, and is saved only on `Xong`.
3. Plain words: every label and message is in plain Vietnamese; every error code is shown as a plain sentence that says what to do next (see "Error codes and their plain sentences").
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
14. No raw error text: the screens never show an error's own text, an error code or a stack. Each code maps to its sentence in the table below; any error not in the table shows the "any other error" line.

## ERROR CODES AND THEIR PLAIN SENTENCES

Read from `src/main/*.ts` and `scripts/fake-church.ts` on 2026-11-28 (T-43). `{notes}` means: list the note names from the error's `notes` field, without `.md`, joined with ", ". Retry = the screen offers a `Thử lại` button that runs the same action again.

| Code | Thrown by | When it happens | Plain sentence on the screen | Retry |
|---|---|---|---|---|
| `not_a_package` | `package.ts` openPackage | The picked folder has no `Vault/_app/church.json`, or it has no `id` or `name` | Thư mục này không phải là một Hội Thánh. Hãy chọn đúng thư mục `Hội Thánh <tên>` mà ứng dụng đã tạo, không chọn thư mục bên trong nó. | no (pick another folder) |
| `exists` (new church) | `package.ts` createPackage, `fake-church.ts` | A folder `Hội Thánh <tên>` is already there | Đã có thư mục Hội Thánh với tên này. Hãy đặt tên khác hoặc chọn thư mục khác. Không có gì bị ghi đè. | no |
| `exists` (rename) | `writer.ts` renameNote | A note with the new name is already there | Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi. | no |
| `onedrive` | `package.ts` createPackage, `fake-church.ts` | The folder path contains `OneDrive` | Không thể tạo Hội Thánh trong OneDrive. Hãy chọn một thư mục ngoài OneDrive, ví dụ trong ổ `C:` hoặc `D:`. | no |
| `bad_name` (new church) | `package.ts` createPackage, `fake-church.ts` | The church name is empty, ends with `.`, or has `\ / : * ? " < > \|` | Tên Hội Thánh không được trống, không kết thúc bằng dấu chấm và không có các ký tự `\ / : * ? " < > \|`. Hãy sửa tên rồi thử lại. | no (fix the name) |
| `bad_name` (note) | `writer.ts` checkName | The note name is empty, is not `.md`, or has `[ ] # \| ^` | Tên ghi chú không được trống và không có các ký tự `[ ] # \| ^`. Hãy sửa tên rồi thử lại. | no (fix the name) |
| `bad_path` | `vault.ts` abs/realAbs, `writer.ts` checkName, `settings.ts` layout file | The path leaves the vault, points into `_app` or a skipped folder (`.obsidian`, `.git`, `.trash`), a folder name ends with `.` or a space, or a church id is not plain letters, digits, `_` or `-` | Không thể lưu ở chỗ này trong Hội Thánh. Hãy chọn thư mục khác. Không có gì thay đổi. | no |
| `bad_list` | `settings.ts` church list | `<Hub>/_app/churches.json` is not a list (broken or edited by hand) | Không đọc được danh sách Hội Thánh trong thư mục Hub, nên ứng dụng không ghi đè lên nó. Hãy mở tệp `_app\churches.json` trong thư mục Hub để sửa, hoặc chọn thư mục Hub khác. | yes (after the file is fixed) |
| `note_has_error` | `writer.ts` writeNote | The note has broken frontmatter or is not UTF-8, so it is read-only | Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại. | yes (after the repair) |
| `note_changed` | `writer.ts` writeNote, renameNote | A note was changed outside the app since it was read; the app read it again and logged the edit | Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. | yes |
| `note_locked` | `writer.ts` renameNote | Another program holds a note (or the log file) or it is read-only; with `notes` it names them | Chưa có gì thay đổi. Một chương trình khác đang mở {notes}. Hãy đóng chương trình đó rồi thử lại. (Without `notes`: "Một chương trình khác đang mở một ghi chú trong Hội Thánh.") | yes |
| `links_not_fixed` | `writer.ts` renameNote | The note WAS renamed, but some notes that link to it could not be written, or are broken | Ghi chú đã được đổi tên. Nhưng các ghi chú này vẫn dùng tên cũ: {notes}. Hãy đóng chương trình đang mở chúng (hoặc sửa ghi chú bị lỗi trong Obsidian) rồi bấm Thử lại. | yes (the same rename finishes the links) |
| `not_found` | `writer.ts` renameNote | The note to rename is no longer there (moved or deleted outside the app) | Không tìm thấy ghi chú này nữa, có thể nó đã bị chuyển hoặc xoá bên ngoài ứng dụng. Danh sách đã được làm mới. | no |
| `too_many` | `fake-church.ts` only (command line, not a screen) | `--people` is above the limit | Số người quá lớn cho Hội Thánh thử. Hãy chọn số nhỏ hơn. | no |
| `usage` | `fake-church.ts` only (command line, not a screen) | No folder given, or `--people` is not a whole number 0 or more | Cách dùng: `npx tsx scripts/fake-church.ts <thư mục> [--people <số>]`. | no |
| any other error | Node or Electron (for example a full disk, no permission) | Anything not in this table | Không làm được việc này. Không có gì bị mất. Hãy thử lại; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng. | yes |

Note marks (not thrown, shown on a note in the list): `not_utf8` (the note is not UTF-8; shown read-only) uses the `note_has_error` sentence, and `unreadable` (another program holds the file) shows: Không đọc được ghi chú này vì một chương trình khác đang mở nó. Hãy đóng chương trình đó rồi thử lại.

## OPEN QUESTIONS

- none

## PLAN CHANGES

- 2026-11-27: pre-filled from the approved design session.
- 2026-11-27 (T-01): checked against the build plan. Added rules check lines 9–13, the vault folder list, the extra required packages (vite, @sveltejs/vite-plugin-svelte, @types/node; pending approval), `npm start` as the one start command (no port; `npm run dev` pinned to `127.0.0.1`), and one decision for build-plan Task 7: the fake-church CLI also registers the church in `<folder>/_app/churches.json` and makes `<folder>/private/`, so `<folder>` works as the Hub and the fake church shows on the start screen.
- 2026-11-28 (T-43): added the table "Error codes and their plain sentences" (every code in `src/main/*.ts` and `scripts/fake-church.ts`, with retry or not) and Rules check line 14: the screens never show raw error text.
- 2026-11-28 (T-53): wording only, no data-shape change. The `not_a_package` sentence no longer says "Vault" (the user chose: screens say "Hub" and "Hội Thánh"; the folder on disk stays `Vault`).
