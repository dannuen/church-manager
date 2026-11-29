# PLAN

<!-- Idea adapted from github/spec-kit's plan (MIT, copyright GitHub, Inc.). First written in plan 1's Plan Task (T-01); T-60 updated it for plan 3 (People + Lists) and checked it against the code plan 1 built. -->

Goal: see GOAL.md

Plan Task: T-60 (plan 3). Earlier: T-01 (plan 1).

Last changed: 2026-11-28 (T-60 plan 3: People + Lists)

The detailed build plan, with file names, interfaces and tests for every Task, is

`F:\Church Manager App\docs\plans\2026-11-28-vault-app-3-people-lists.md` (design: `docs/specs/2026-11-27-markdown-vault-redesign-design.md` §5, §6.2). This page is the short version. If the two disagree, the build plan wins, except where "Decisions for plan 3" below settles a gap or a mismatch with the code plan 1 built.

Plan 1's build plan (done): `F:\Church Manager Hermes\docs\superpowers\plans\2026-11-27-vault-app-1-foundation.md`.

## IN PLAIN WORDS (FOR THE USER)

Church Manager is a program on your PC that opens one church folder and shows it on a dashboard. Everything about the church is kept as plain text files inside that folder, one file per person, which you can also open in Obsidian. In this step you get a People page (find, add and edit people, see each person's history), a page for each person, and a page to edit the lists (statuses, chức vụ, family roles, visit kinds). Your private notes about a person are kept only in your own Hub folder, never in the church folder. Nothing leaves your computer, and the app opens no internet connection. You start it with one command.

## STACK

- Language and framework: TypeScript (strict) in Electron, with Svelte 5 for the screens, on Node 26 (why: a real PC app window, the same base as Obsidian, so the later Obsidian plugin can share the code).
- Commands:
  - `npm start`: builds the app and opens the window (`electron-vite preview`). This is the one command in README.md and QUICKSTART.md. It opens no port.
  - `npm run dev`: developer mode with live reload. Its reload helper (the Vite dev server) MUST be pinned to `127.0.0.1` in `electron.vite.config.ts`; it is a developer tool, not the app.
  - `npm run build`, `npm test` (vitest run), `npm run e2e` (playwright).
- No address: it's a desktop window, not a web server (CONSTITUTION rule 9).

## PACKAGES

No new package in this Goal (GOAL Clarifications 2026-11-28). The list the user approved in plan 1 stays, and nothing else:

- electron (the app window), electron-vite (builds and runs it), vite and @sveltejs/vite-plugin-svelte (required by electron-vite and Svelte), typescript (the language), @types/node (type checks for file code), svelte (the screens), yaml (reads and writes the data at the top of each file without reordering it), vitest (the tests), @playwright/test (click-through tests of the real app), tsx (runs the fake-church script).
- Nothing from the electron-vite template beyond these (no `@electron-toolkit/*`, no `electron-builder`, no eslint or prettier). Search folding, week maths and the router use only the standard library.

## FOLDERS AND FILES

- `src/core/`: pure TypeScript, no Node or Electron (rule 11). Plan 1: `note.ts`, `dates.ts`, `links.ts`, `layout.ts`. Plan 3 adds `records.ts` (`NoteRec`, `str`, `arr`, `linkName`, `linkTo`), `people.ts` (person rules), `lists.ts` (status groups and lists), `text.ts` (`fold`, `matches`), `week.ts` (`weekOf`).
- `src/main/`: the Electron main process. Plan 1: `vault.ts` (`VaultStore`), `writer.ts` (`writeNote`, `renameNote`, `markOutsideEdits`), `watch.ts`, `package.ts`, `settings.ts`, `local-url.ts`, `index.ts` (the `church:*` handlers). Plan 3 adds `writeMany` to `writer.ts` and creates `private.ts`.
- `src/preload/index.ts`: the bridge between the screens and main (one `call(name)` per `ChurchApi` method).
- `src/shared/api.ts`: the bridge types (`ChurchApi`, exposed as `window.church`); `src/shared/errors.ts`: error codes to plain sentences.
- `src/renderer/`: the Svelte screens. Plan 1: `App`, `Start`, `Frame` (band and rail), `Grid`, `Icon`, `Art`, `modules/` (tile registry, `PeopleTile`, `Placeholder`, `Preview`), `theme.css`. Plan 3 adds `nav.svelte.ts` (router), `data.svelte.ts` (note cache), `Page.svelte`, `pages/` (`PeoplePage`, `PersonPage`, `ListsPage`), `components/` (`PersonName`, `PersonForm`, `Timeline`, `PrivateNote`).
- `scripts/fake-church.ts`: makes a fake church for tests and demos (plan 3: also the 4 list files and people statuses).
- `tests/core/`, `tests/main/`, `tests/shared/`, `tests/core-purity.test.ts` (vitest) and `tests/e2e/` (playwright: `smoke`, plan 3 adds `nav`, `people`, `person`, `lists`).

## DATA: WHAT IS STORED WHERE

- **Church package** in `Hội Thánh <tên>/`: `Vault/` (the markdown vault) and `Ảnh & Video/` (media, next to the vault).
- **Vault folders** (spec §4.2): `Người/`, `Gia đình/`, `Chi phái/`, `Ban ngành/`, `Ban Chấp sự/`, `Thăm viếng/`, `Tài chính/`, `Tài liệu/Biên bản/`, `Lịch sử/`, `Roster/`, `Danh sách/`, `_log/`, `_app/`. The app skips `.obsidian/`, `.git/` and `.trash/` when it reads.
- **Church info** in `Vault/_app/church.json`: `id` (uuid, required), `name` (text, required), `media` (path relative to `Vault/`, default `../Ảnh & Video`). A folder without this file is not a package.
- **Default layout** in `Vault/_app/layout.json`, and the **personal layout** in `<Hub>/_app/layouts/<church id>.json`. Both `{ tiles: [{ module, col 0–2, row 0–1, w 1–3, h 1–2 }] }`. Tile module ids: `people`, `care-week`, `roster-week`, `money`. The app reads the Hub layout, else `_app/layout.json`, else the built-in default.
- **Church list** in `<Hub>/_app/churches.json`: `[{ id, name, dir, archived }]`.
- **App settings** in Electron `userData/settings.json`: `hubDir` (path or null), `lastChurch` (church id or null).
- **Person** in `Vault/Người/<Họ tên>.md` (spec §6.2). Frontmatter keys, in this order when the app creates a file (an existing file keeps its own order and its unknown keys):
  - `ho_ten` (text, required), `danh_xung` (text), `ten_goi` (text), `gioi_tinh` (`nam` | `nữ`), `ngay_sinh` (partial date `YYYY`, `YYYY-MM`, `YYYY-MM-DD` or `?`), `anh` (path relative to the media folder, e.g. `Người/Nguyễn Văn An.jpg`)
  - `dien_thoai: [{ nhan, so }]`, `email: [text]`, `dia_chi`, `zalo`, `facebook`, `cong_ty`, `chuc_danh`, `phong_ban` (text)
  - `ngay_rieng: [{ ten, ngay }]` (custom dates, `ngay` a partial date)
  - `trang_thai: [{ ten, tu, den? }]` (status history; `ten` from the status list, `tu`/`den` partial dates; the entry with no `den` (or `den: null`) and the latest `tu` is the current one; entries are never deleted)
  - `moc: [{ loai, ngay?, tu?, den?, noi?, boi? }]` (milestones; `loai` one of `Tin Chúa`, `Báp-têm`, `Thành viên chính thức`, `Kết hôn`, `Kỷ luật`, or free text; `Kỷ luật` has only `tu`/`den`, its reason goes in the private note)
  - `chuc_vu` (text, from the Chức vụ list), `nguoi_phu_trach`, `nguoi_cham_soc` (link strings `"[[Tên]]"`), `cach_gap` (text)
  - `lop` (grade override): `{ lech: n }` (shift by n years), `{ nghi: yyyy }` (stopped school), `{ ghi: text }` (free text)
  - Body: the shared notes.
  - File name: `Họ tên`, else `Họ tên (YYYY)` for a second person with the same name, else the app asks for a short tag; never overwrites. A new person starts with `trang_thai: [{ ten: Khách, tu: <this YYYY-MM> }]`.
- **Lists** in `Vault/Danh sách/` (made by `createPackage` and the fake church with the defaults; a missing file means the defaults):
  - `Trạng thái.md`: `nhom: { ngoai: [Liên hệ, Thân hữu], dang_den: [Khách], trong: [Tân tín hữu, Tín hữu], ket_thuc: [Nghỉ nhóm, Chuyển Hội Thánh, Dứt phép thông công, Về với Chúa] }`, `an: [names hidden from pickers]`. The 4 groups are fixed; a name moves only within its group; a group keeps at least one visible name.
  - `Chức vụ.md` (`muc: [Mục sư, Truyền đạo, Trưởng lão]`), `Vai trò gia đình.md` (`muc: [Chủ hộ, Vợ, Chồng, Con, Cha, Mẹ, Ông, Bà, Cháu, Khác]`), `Loại thăm.md` (`muc: [Tại nhà, Bệnh viện, Điện thoại, Tin nhắn, Khác]`), each with `an: []`.
  - Renaming an item rewrites the list file and every person file that uses the old name in one `saveMany`, with one log line `Đổi tên trạng thái <cũ> → <mới>` (or `chức vụ`, `vai trò gia đình`, `loại thăm`). Hidden items stay valid on old records.
- **Change log** in `Vault/_log/YYYY-MM.md`: one line per change, `- YYYY-MM-DD HH:mm · <what>`. Never private text.
- **Private notes** in `<Hub>/private/<church id>/<rel>`, where `<rel>` is the vault path of the note it belongs to (e.g. `<Hub>/private/<id>/Người/Nguyễn Văn An.md`). The file is plain UTF-8 text, exactly what the pastor typed (no frontmatter). Saving empty text writes an empty file (nothing is deleted). Never in the church package, never in a handover.
- **Hub log** in `<Hub>/_log/YYYY-MM.md`: `- YYYY-MM-DD HH:mm · Sửa ghi chú riêng: <rel>` for each private save. The note text never goes in it.
- **Note cache**: main keeps the vault in memory (`VaultStore`); the screens keep one shared list per folder (`useNotes(folder)`), in memory only. Nothing extra is written into the vault except the note itself and its log line.

## BRIDGE AND PAGES (PLAN 3)

- `NoteRec = { rel, name, data, body, error?, mtimeMs }` (`name` = `noteName(rel)`; `error` = the note's error mark, e.g. broken YAML, `not_utf8`, `unreadable`).
- New `ChurchApi` calls (next to plan 1's `settings`, `pickHub`, `listChurches`, `createChurch`, `openChurch`, `layout`, `saveLayout`, `resetLayout`, `count`, `onVaultChange`, which all stay):
  - `notes(folder): Promise<NoteRec[]>` (the `.md` files under the folder, sorted by `name` with `localeCompare(…, 'vi')`)
  - `saveNote(rel, data, body, logText, mtimeMs): Promise<'written' | 'unchanged'>` (calls `writeNote`; `mtimeMs` is the `NoteRec.mtimeMs` of the copy the screen changed, `null` when it saw no file; a file in main with another `mtimeMs` is refused with `note_changed`)
  - `createNote(rel, data, body, logText): Promise<void>` (error `exists` if the file is there; nothing changes)
  - `saveMany(items: { rel, data, body, mtimeMs }[], logText): Promise<number>` (calls `writeMany`; each `mtimeMs` as in `saveNote`, checked before the batch and again right before that file is written)
  - `renameNote(oldRel, newRel): Promise<string[]>` (calls `renameNote`; every `[[link]]` follows)
  - `backlinks(name): Promise<string[]>` (`store.backlinks`)
  - `readPrivate(rel): Promise<string>` ('' when there is none), `savePrivate(rel, text, before): Promise<void>` (`before` = the text `readPrivate` gave; a file that differs is refused with `note_changed`)
  - `mediaDir(): Promise<string>` (the open church's media folder)
- Page router (`nav.svelte.ts`): `nav = { page, arg? }` starting at `{ page: 'home' }` (the dashboard `Grid`); `go(page, arg?)`, `back()` (history stack; `Alt+←` and a `Quay lại` button). Pages: `home`, `people`, `person` (arg = note name), `lists`. An unknown page shows "Chưa có trang này" and `Về trang chủ`.
- Rail (`Frame.svelte`): one `<button>` per module with `rail !== false`, `aria-label` = title, `aria-current="page"` when active, visible focus.

## DECISIONS FOR PLAN 3 (CHECKED AGAINST THE CODE PLAN 1 BUILT)

Checked on 2026-11-28 against `src/core`, `src/main`, `src/shared/api.ts`, `src/shared/errors.ts`, `src/preload/index.ts`, `src/renderer/modules/registry.ts`, `Frame.svelte`, `Grid.svelte`. Everything the build plan "consumes" exists with the same name and shape (`VaultStore.list/get/byName/backlinks`, `writeNote`, `renameNote`, `parsePartialDate`, `ageOn`, `schoolGrade`, `gradeLabel`, `GradeOverride`, `noteName`, `nfc`, `Danh sách` in both folder lists), except these, settled here:

1. **Path check for the new note calls.** `writer.ts` `checkName` gives `bad_name` (not `bad_path`) for `Người/a.txt` and does not refuse `_log/`. So `saveNote`, `createNote` and `saveMany` first run one main-side check `checkNotePath(rel)`: `posix.normalize(nfc(rel))`; refuse with `bad_path` when it starts with `..` or `/`, has `\`, starts with `_log/` or `_app/` (letter case ignored, as Windows does), or does not end `.md`. `writeNote`'s own checks stay behind it (`bad_name` for `[ ] # | ^`).
2. **`bad_path` and `exists` already exist** in `errors.ts`. `bad_path` keeps its sentence. For `exists` there are now three wordings: new church and rename keep theirs; a new note (from `createNote`) uses the build plan's: "Đã có một ghi chú tên này. Hãy thêm năm sinh hoặc một chữ ngắn để phân biệt." `plainError` gets a third kind, `'create'`, for that.
3. **Grade override names.** The file says `lop: { lech | nghi | ghi }`; core's `GradeOverride` is `{ shift } | { stopped } | { text }`. `parsePerson`/`ageAndGrade` map `lech→shift`, `nghi→stopped`, `ghi→text`. Naming only; `dates.ts` does not change.
4. **Bad dates.** A `ngay_sinh` that `parsePartialDate` cannot read counts as unknown (`'unknown'`: no age, no grade, no crash); the form shows the text as it is.
5. **Pages without a tile.** `Module.tile` becomes optional; `Module` gains `page?` and `rail?` (default true); `registerPage(id, title, icon, page)` registers a page with no tile. `Grid`'s `Thêm ô` offers only modules that have a tile, and `moduleById` keeps its `Placeholder` fallback for tiles. `Icon.svelte` gets an icon for `lists`.
6. **`saveMany` part-way failure.** `writeMany` checks every target before writing any: one broken (`note_has_error`), refused by the write guard (`note_unsafe`, naming every refused note) or changed outside the app (`note_changed`) target stops it with 0 files written. If a write fails part-way (a file held by another program), the files already written stay written (each write is atomic), the one log line is still written, and the error `note_locked` names the rest. Running the same rename again finishes it, because written files come back `unchanged`.
7. **Renaming a person moves the private note.** The `renameNote` handler also moves `<Hub>/private/<id>/<oldRel>` to `<newRel>` when it exists, with a Hub log line `Đổi tên ghi chú riêng: <cũ> → <mới>`. If a private file is already at the new place, nothing is moved or overwritten.
8. **Editing the name.** `PersonPage` saves `ho_ten` with `saveNote`, then calls `renameNote` to the new file name (from `personFileName`; a taken name asks for a tag). That writes two `_log` lines.
9. **Private path.** `privatePath(hubDir, churchId, rel)` uses the same `checkNotePath` rules (so `../x` and absolute paths are `bad_path`) and the church id check `settings.ts` already uses for layouts.
10. **People tile.** It switches from `count('Người')` to `useNotes('Người')` (Inside count, `Thân hữu: N`, birthdays this week, the broken-file line). `count` stays in the bridge. The cook harness's `tilePreview` hook is not part of `ChurchApi` and is left alone.
11. **Spec vs build plan.** Spec §5 says a new person starts "since:?"; the build plan and GOAL Done check 2 say status `Khách` since this month, so that wins. Spec §6.2's family link and "address only if not in a family" wait for plan 4 (Families); until then `dia_chi` is always offered.

## RULES CHECK

1. Stays on this computer: no network code at all; the app opens no port (rule 9). Only `npm run dev` runs a developer reload server, pinned to `127.0.0.1`.
2. No surprise data loss: atomic writes (tmp + rename); a broken file is never overwritten; untouched files are never rewritten; a same-name person never overwrites another (`(YYYY)` or a tag); status history is closed, never deleted; `saveMany` checks every target before writing; there is no delete in the screens.
3. Plain words: every label and message is in plain Vietnamese; every error code shows as a plain sentence that says what to do next (table below).
4. Any language works: NFC everywhere; search folds accents (`fold`, `đ`→`d`) so `nguyen van` finds `Nguyễn Văn`; NFD file names and links still match; sorting uses `localeCompare(…, 'vi')`.
5. Keyboard and readable: every rail item, tile button, filter chip and form control is a real button or input reachable with Tab, with a visible focus; `Alt+←` goes back. Desktop window only (rule 10).
6. Simple to run: `npm install` once, then `npm start`, in README.md and QUICKSTART.md. No new package (see Packages).
7. Keys stay with the user: no keys needed.
8. One plan: this file plus the build plan it links.
9. Desktop app, no server: Electron window, `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; the screens reach main only through `window.church`; no port.
10. PC only: pages are sized for a Windows desktop window; phone widths are not built or tested.
11. Pure core: `src/core/` (including `records`, `people`, `lists`, `text`, `week`) imports no Node, Electron or renderer code; `tests/core-purity.test.ts` enforces it. The renderer imports core directly.
12. Git-friendly files: `serializeNote` returns the old text when nothing changed and keeps key order, unknown keys and CRLF; a list rename touches only the files that use the name; caches stay in memory; private notes and the personal layout stay in the Hub; every vault write appends a line to `Vault/_log/YYYY-MM.md`.
13. Fake data only: tests and demos use `scripts/fake-church.ts` in a temp folder (`os.tmpdir()`); the script and `createPackage` refuse any path containing `OneDrive`.
14. No raw error text: the screens never show an error's own text, code or stack. Each code maps to its sentence in the table below; any other error shows the "any other error" line.

## ERROR CODES AND THEIR PLAIN SENTENCES

Read from `src/main/*.ts` and `scripts/fake-church.ts` on 2026-11-28 (T-43); T-60 added the plan 3 rows and causes. `{notes}` means: list the note names from the error's `notes` field, without `.md`, joined with ", ". Retry = the screen offers a `Thử lại` button that runs the same action again.

| Code | Thrown by | When it happens | Plain sentence on the screen | Retry |
|---|---|---|---|---|
| `not_a_package` | `package.ts` openPackage | The picked folder has no `Vault/_app/church.json`, or it has no `id` or `name` | Thư mục này không phải là một Hội Thánh. Hãy chọn đúng thư mục `Hội Thánh <tên>` mà ứng dụng đã tạo, không chọn thư mục bên trong nó. | no (pick another folder) |
| `exists` (new church) | `package.ts` createPackage, `fake-church.ts` | A folder `Hội Thánh <tên>` is already there | Đã có thư mục Hội Thánh với tên này. Hãy đặt tên khác hoặc chọn thư mục khác. Không có gì bị ghi đè. | no |
| `exists` (rename) | `writer.ts` renameNote | A note with the new name is already there | Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi. | no |
| `exists` (new note, plan 3) | `createNote` handler | The note file is already there | Đã có một ghi chú tên này. Hãy thêm năm sinh hoặc một chữ ngắn để phân biệt. | no |
| `onedrive` | `package.ts` createPackage, `fake-church.ts` | The folder path contains `OneDrive` | Không thể tạo Hội Thánh trong OneDrive. Hãy chọn một thư mục ngoài OneDrive, ví dụ trong ổ `C:` hoặc `D:`. | no |
| `bad_name` (new church) | `package.ts` createPackage, `fake-church.ts` | The church name is empty, ends with `.`, or has `\ / : * ? " < > \|` | Tên Hội Thánh không được trống, không kết thúc bằng dấu chấm và không có các ký tự `\ / : * ? " < > \|`. Hãy sửa tên rồi thử lại. | no (fix the name) |
| `bad_name` (note) | `writer.ts` checkName | The note name is empty, or has `[ ] # \| ^`; anywhere in the path (file or folder): `< > " ? *`, `\`, tab or a control character (T-73) | Tên ghi chú không được trống và không có các ký tự `[ ] # \| ^ < > " ? * \`, dấu Tab hay ký tự ẩn khác. Hãy sửa tên rồi thử lại. | no (fix the name) |
| `bad_name` (person name, T-87) | core `people.ts` personNameError: the `Thêm người` form, the person page name edit, `personFileName`, and `createNote` for a `Người/` file | The name (or `name (tag)`) has `: * ? " < > \| [ ] # ^`, a tab or a control character, ends with `.` or a space, is only dots (`.`, `..`), or is a Windows device name (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, also before a dot). A name with `/` or `\` keeps its own sentence: Họ tên và chữ phân biệt không được có dấu / hoặc \. Hãy sửa rồi bấm Lưu lại. | Họ tên và chữ phân biệt không được có các ký tự `: * ? " < > \| [ ] # ^`, không được kết thúc bằng dấu chấm, không được chỉ có dấu chấm và không được là tên Windows giữ riêng như CON, PRN, AUX, NUL, COM1, LPT1. Hãy sửa rồi bấm Lưu lại. | no (fix the name) |
| `too_long` (person name, T-87) | the same places as the row above | The name (or `name (tag)`) is longer than 120 characters | Họ tên quá dài. Họ tên (cùng chữ phân biệt) chỉ được dài tối đa 120 chữ cái. Hãy rút ngắn rồi bấm Lưu lại. | no (shorten the name) |
| `bad_path` | `vault.ts` abs/realAbs, `writer.ts` checkName, `settings.ts` layout file, plan 3 `checkNotePath` and `private.ts` privatePath | The path leaves the vault (or the Hub private folder), points into `_app`, `_log` or a skipped folder (`.obsidian`, `.git`, `.trash`), does not end `.md` (plan 3 note calls), a folder name ends with `.` or a space, or a church id is not plain letters, digits, `_` or `-` | Không thể lưu ở chỗ này trong Hội Thánh. Hãy chọn thư mục khác. Không có gì thay đổi. | no |
| `bad_list` | `settings.ts` church list | `<Hub>/_app/churches.json` is not a list (broken or edited by hand) | Không đọc được danh sách Hội Thánh trong thư mục Hub, nên ứng dụng không ghi đè lên nó. Hãy mở tệp `_app\churches.json` trong thư mục Hub để sửa, hoặc chọn thư mục Hub khác. | yes (after the file is fixed) |
| `note_has_error` | `writer.ts` writeNote, plan 3 writeMany | The note (or, for writeMany, any target) has broken frontmatter or is not UTF-8, so it is read-only | Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại. | yes (after the repair) |
| `note_unsafe` (T-96) | core `serializeNote` (the write guard), `writer.ts` writeNote and writeMany | The note is fine, but the write guard refuses the new text: an untouched field, list item, comment or blank line would not keep its exact text, a field would be added, lost, doubled or moved, or the values would not read back exactly (in practice: a value shared with `&x` / `*x` by a field the pastor did not touch). `notes`: every refused note, the first one first | Chưa lưu gì. Ứng dụng không lưu được ghi chú <tên> một cách an toàn, vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa ghi chú này trong Obsidian. (A batch with k > 1 refused: … không lưu được k ghi chú một cách an toàn (ghi chú đầu tiên là <tên>), … hãy sửa các ghi chú này trong Obsidian.) | no |
| `note_changed` | `writer.ts` writeNote, renameNote, plan 3 writeMany | A note was changed outside the app since it was read; the app read it again and logged the edit | Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại. For a writeMany that stopped part-way (main then names the changed note first, then the ones not reached), the screen says instead: Đã lưu một phần. Ghi chú {first note} vừa được sửa bên ngoài ứng dụng nên ứng dụng dừng lại. Các tệp đã lưu vẫn được giữ. Hãy xem lại rồi bấm Thử lại để làm nốt. | yes |
| `note_locked` | `writer.ts` renameNote, plan 3 writeMany | Another program holds a note (or the log file) or it is read-only; with `notes` it names them | Chưa có gì thay đổi. Một chương trình khác đang mở {notes}. Hãy đóng chương trình đó rồi thử lại. (Without `notes`: "Một chương trình khác đang mở một ghi chú trong Hội Thánh.") For a writeMany that stopped part-way, the screen says instead: Đã lưu một phần. Một chương trình khác đang mở {notes}. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt. | yes |
| `links_not_fixed` | `writer.ts` renameNote | The note WAS renamed, but some notes that link to it could not be written, or are broken. `notes`: those notes; `unsafe` (T-98): notes the write guard refused, sent as `?<path>` | Ghi chú đã được đổi tên. Nhưng các ghi chú này vẫn dùng tên cũ: {notes}. Hãy đóng chương trình đang mở chúng (hoặc sửa ghi chú bị lỗi trong Obsidian) rồi bấm Thử lại. For `unsafe` notes (after the first sentence with "Ngoài ra, ", or alone after "Ghi chú đã được đổi tên. Nhưng "): ứng dụng không sửa được liên kết trong {unsafe} một cách an toàn, vì muốn sửa thì phải đổi cả những phần khác của ghi chú, nên ghi chú vẫn dùng tên cũ. Hãy mở và sửa tên cũ thành tên mới trong Obsidian. | yes, unless every note left is `unsafe` (then no Thử lại) |
| part-way rename (person page, T-85) | `errors.ts` plainRenameError, after `ho_ten` was saved and `renameNote` was refused | `note_locked` | Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ, vì một chương trình khác đang mở {notes}. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt. (Without `notes`: "một ghi chú trong Hội Thánh".) | yes |
| part-way rename (person page, T-85) | as above | `note_changed` | Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ, vì một ghi chú vừa được sửa bên ngoài ứng dụng. Hãy xem lại rồi bấm Thử lại để làm nốt. | yes |
| part-way rename (person page, T-85) | as above | `exists` (the new file name was taken meanwhile) | Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ, vì đã có một ghi chú mang tên mới. Hãy sửa họ tên (hoặc thêm một chữ ngắn để phân biệt) rồi bấm Lưu. | no (change the name, then Lưu) |
| part-way rename (person page, T-85) | as above | any other error (`links_not_fixed` keeps its own sentence from its row) | Đã lưu một phần. Họ tên mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ. Hãy bấm Thử lại để làm nốt; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng. | yes |
| `not_found` | `writer.ts` renameNote | The note to rename is no longer there (moved or deleted outside the app) | Không tìm thấy ghi chú này nữa, có thể nó đã bị chuyển hoặc xoá bên ngoài ứng dụng. Danh sách đã được làm mới. | no |
| `too_many` | `fake-church.ts` only (command line, not a screen) | `--people` is above the limit | Số người quá lớn cho Hội Thánh thử. Hãy chọn số nhỏ hơn. | no |
| `usage` | `fake-church.ts` only (command line, not a screen) | No folder given, or `--people` is not a whole number 0 or more | Cách dùng: `npx tsx scripts/fake-church.ts <thư mục> [--people <số>]`. | no |
| any other error | Node or Electron (for example a full disk, no permission) | Anything not in this table | Không làm được việc này. Không có gì bị mất. Hãy thử lại; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng. | yes |

Note marks (not thrown, shown on a note in the list): `not_utf8` (the note is not UTF-8; shown read-only) uses the `note_has_error` sentence, and `unreadable` (another program holds the file) shows: Không đọc được ghi chú này vì một chương trình khác đang mở nó. Hãy đóng chương trình đó rồi thử lại. A broken person page shows: Ghi chú này có lỗi, hãy sửa trong Obsidian (and no `Lưu` button).

## OPEN QUESTIONS

- none

## PLAN CHANGES

- 2026-11-27: pre-filled from the approved design session.
- 2026-11-27 (T-01): checked against the build plan. Added rules check lines 9–13, the vault folder list, the extra required packages (vite, @sveltejs/vite-plugin-svelte, @types/node; pending approval), `npm start` as the one start command (no port; `npm run dev` pinned to `127.0.0.1`), and one decision for build-plan Task 7: the fake-church CLI also registers the church in `<folder>/_app/churches.json` and makes `<folder>/private/`, so `<folder>` works as the Hub and the fake church shows on the start screen.
- 2026-11-28 (T-43): added the table "Error codes and their plain sentences" (every code in `src/main/*.ts` and `scripts/fake-church.ts`, with retry or not) and Rules check line 14: the screens never show raw error text.
- 2026-11-28 (T-53): wording only, no data-shape change. The `not_a_package` sentence no longer says "Vault" (the user chose: screens say "Hub" and "Hội Thánh"; the folder on disk stays `Vault`).
- 2026-11-28 (T-60): plan 3 (People + Lists). Points at the new build plan. Adds the full person keys (spec §6.2), the 4 `Danh sách/` list files, private notes `<Hub>/private/<church id>/<rel>` and the Hub log, the new bridge calls and the page router, the Packages section (no new package), and "Decisions for plan 3" (11 points from checking the build plan against the plan 1 code: the `bad_path` note-path check, a third `exists` wording, `lop` key names, bad dates, pages without a tile, `saveMany` part-way failure, the private note following a rename, name edits, the private path check, the People tile data, spec vs build plan on a new person's status). Error table: new `exists` row and plan 3 causes for `bad_path`, `note_has_error`, `note_changed`, `note_locked`.
- 2026-11-29 (T-64): error table wording only, no data-shape change. The `bad_name` (note) row and its sentence in `src/shared/errors.ts` now name every character `checkName` refuses since T-73 (`< > " ? *`, `\`, tab and control characters), so a pastor who types `?` is told which characters are not allowed.
- 2026-11-29 (T-77): bridge shape only. `saveNote` and each `saveMany` item carry the `mtimeMs` of the copy the screen holds, and `savePrivate` carries the text the screen read, so a save never writes over an edit made in Obsidian after the screen read the note (`note_changed`). Nothing else changed.
- 2026-11-29 (T-82): error table wording only, no data-shape change. The `note_changed` row gets a part-way sentence: when an outside edit stops a `saveMany` after some files were written, `writeMany` names the notes left (`notes`) and the screen says some files were saved and stay saved, and `Thử lại` finishes it.
- 2026-11-29 (T-87): error table rows only, no data-shape change. New rows `bad_name` (person name) and `too_long` for the person-name rules in core `personNameError` (colon and other Windows characters, dot-only and Windows device names, a dot or space at the end, more than 120 characters), checked on the page, in core and in `createNote` for `Người/`; and rows for T-85's part-way rename sentences (`plainRenameError`). The `bad_name` (note) and `bad_path` rows are unchanged.
- 2026-11-29 (T-94): no data-shape change. A write guard (`writeGuard` in `src/core/note.ts`, run inside `serializeNote`, so every person, list and rename save goes through it) checks the new text before anything is written: every untouched top-level key keeps its own lines byte for byte (quotes, leading 0s, comments, anchors, aliases), the keys and their order are exactly the intended ones, the values read back exactly, and the body, BOM and line ending stay. A refusal is `note_has_error` with its existing sentence (no new code); `writeMany` builds and checks every file before writing the first. A rename reads each fixed note again and names any note that still links to the old name as not fixed (`links_not_fixed`), never as fixed.
- 2026-11-29 (T-96): no data-shape change. `serializeNote` now builds the new top part from the old file's own lines: every untouched key, every untouched item of a changed list or map, every comment and blank line, and the `---` lines are copied byte for byte (line endings included); the YAML library's text is used only for changed and new keys and items, moved to the old items' indent. The write guard is unchanged in purpose and now also checks the line endings of untouched lines and every comment and blank line outside the keys. A guard refusal has its own code `note_unsafe` (new error-table row, not retryable) naming every refused note; `note_has_error` is again only for a broken or not-UTF-8 note.
- 2026-11-29 (T-98): no data-shape change. A save whose data did not change keeps the old top part byte for byte, also when it has no field (`---` then `---`, only comments or blank lines, JSON). Error-table row `links_not_fixed` changed: notes the write guard refused after a rename are named apart (`unsafe`), with an Obsidian sentence and no Thử lại when only they are left.
- 2026-11-29 (T-100): no data-shape change. The save path's file calls (read, realpath, write, rename, stat) are sync, and `writeMany` hands the main loop back every 25 notes: each awaited file call cost the Electron main loop a round trip, so a 751-file rename took 13 to 21 s in the window. `writeMany` writes the text it already built and guard-checked in its first pass, and reuses that pass's parse, while the file is still that exact text (the same checks, run once). The rename now takes 2.3 to 3.0 s in the window (was 11.8 to 20.6 s). A typed body takes the file's own line ending (CONSTITUTION 12).
