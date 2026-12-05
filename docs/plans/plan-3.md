# Plan 3: bridge, pages and decisions

Moved word for word from `PLAN.md` by T-223 (2026-12-06). `PLAN.md` is still the one plan; this part holds what belongs to plan 3 only.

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
