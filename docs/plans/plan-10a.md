# Plan 10a: the roster inside the app (Lịch phục vụ)

Part of `PLAN.md`. Written by T-406 (Plan Task of Goal 10a) on 2026-12-18. Every Task of this Goal reads it. It replaces `docs/plans/2026-11-28-vault-app-10-roster-display.md` (display only), which no Task follows any more.

Sources: `GOAL.md` (10a), `docs/specs/2026-12-18-roster-engine-strategy.md` (section 0 is a hard requirement and wins), `goals/2026-12-18-plan-10b-draft/GOAL.md` (what 10b needs from the files), `design/mockups/roster/index.html` (look only; no code from it).

## Global rules (every Task of plan 10)

1. **Nothing about a particular church in code.** No sitting, service item, role, rule, list or column name is a case in the code. The only church words in code are the suggestion list (`SUGGESTED_ITEMS` below) and its suggested counts. The Reviewer treats a breach as must-fix.
2. **Only what the church has.** The page, the tile and the file show only the services, sittings, items and parts the church made. No empty column, no empty "Lễ 2", no word about an unused role. A sitting prefix (`Lễ 1 · `) shows only when a service has two or more sittings.
3. **Every rule, step and screen starts from a blank page.** No church template.
4. **Fake names only** (CONSTITUTION 13). Test files and import fixtures use made-up names from the start. No agent reads the pastor's real roster files. No v24 engine code in the repo.
5. **The app writes only its own roster files**: files in `Roster/Lịch phục vụ/` that carry the app's marker key `loai` (below). Any other file in `Roster/` is read only when the pastor presses `Nhập`, and is never changed.
6. **Steps not built are not shown** (GOAL Out of scope): no greyed buttons for 10b to 10d.

## Files in the vault

```
Vault/Roster/Lịch phục vụ/Cách đặt lịch.md   the setup: services, sittings, items, lists, rules (frontmatter only)
Vault/Roster/Lịch phục vụ/<năm>.md            one file per year: the tables (body) and the cell record (frontmatter)
```

One roster per church (GOAL Assumptions). The folder name is the app's own and is fixed. Both files are markdown with YAML frontmatter, read and written through `parseNote` / `serializeNote` and the existing write guard (key order, unknown keys, CRLF kept; untouched files never rewritten).

A file in this folder without the right `loai` value is not the app's: the page names it and never writes to it.

### Ids

Every service, sitting, item, part and list has a short `id` (text, `[a-z0-9-]`, 1 to 24 letters, unique in its kind within the file, so across services too (two services never share a sitting, item or part id; `readSetup` gives `ROSTER_BROKEN` for an id used twice in one version); the app makes them as `b1`, `l1`, `t1`, `p1`, `d1`…, never reused after a delete). Names may change; ids never do. Every cross-reference in both files uses ids, so a rename touches one line.

A **column key** names one column of the roster: `<sitting id or *>:<item id>:<part id or *>`. `*` for the sitting means "one column for every sitting of the service" (the 10b choice "cùng người mọi lễ": a name used by every sitting is stored once). `*` for the part means the item is not split.

### `Cách đặt lịch.md` (the setup)

Frontmatter only; the body is free for the pastor's own notes and the app never writes it. Keys in this order when the app creates the file:

- `loai: lich-phuc-vu` (marker, required).
- `phien_ban: 1` (file format version; a higher number is read only, with `ROSTER_NEWER`).
- `phien:` (versions, required, at least one, sorted by `tu`). Each version is the whole setup from its day on: `{ tu: YYYY-MM-DD, buoi: [...] }`. The version that applies to a day is the one with the latest `tu` on or before it; a day before the first `tu` uses the first. **A change "from day D" (US5) adds a version with `tu: D`, a copy of the one before with the change**; days before D keep the old version, so their columns and names stay. A change from the first version's `tu` (or before any year file has a name) changes that version in place. Rules on versions: at most one per day; ids keep their meaning across versions.
  - `buoi:` (services; any number, 0 allowed). Each:
    - `id`, `ten` (text 1–120, required; two services may share a name).
    - `ngay` (when it meets, required), one of:
      - `{ kieu: tuan, thu: [0..6], cach: 1..8, moc?: YYYY-MM-DD }`: weekly on the listed weekdays (0 = Chủ nhật … 6 = Thứ Bảy), every `cach` weeks counted from `moc` (default the version's `tu`).
      - `{ kieu: thang, thu: 0..6, tuan: [1, 2, 3, 4, 5, cuoi] }`: that weekday in the listed weeks of each month (`tuan: [2]` = Thứ Tư tuần thứ 2; `5` = a fifth one when the month has it; `cuoi` = the last one, which is the 4th or the 5th).
      - `{ kieu: hang_ngay, tru: [0..6] }`: every day except the listed weekdays.
      - `{ kieu: rieng, ngay: [YYYY-MM-DD, …] }`: single days (24/12, an outreach day).
    - `le:` (sittings; 1 to 12, all equal, none is the main one): `{ id, ten (text 1–60), gio?: "HH:mm" }`.
    - `tu_nhap_het: true | false` (default false; "Tự nhập hết": the app only draws the table and the dates, asks for no list or count).
    - `giua_cac_le?:` (10b, step 3; absent in 10a): `{ cach: cung | khac | rieng, pham_vi?: tiet_muc | moi_viec, nhom?: [[l1, l2], [l3]] }`. `nhom` applies the choice to groups of sittings only. Absent: one column per sitting and no placement choice yet.
    - `tiet_muc:` (service items, in column order; 0 allowed). Each:
      - `id`, `ten` (text 1–120, from the suggestions or typed).
      - `le?: [l1, l2]` (which sittings have it; absent = every sitting, which is what "Giống hết" writes; "Khác nhau" writes the list per item).
      - `so_nguoi: 1..50` (people per time; default from `SUGGESTED_ITEMS`, else 1). Ignored when the item has parts.
      - `khi` (when it happens; default `{ kieu: moi_tuan }`): `moi_tuan` | `dau_thang` | `tuan_n` with `n: 1..5` | `cuoi_thang` | `dau_quy` | `tru_dau_thang` | `ngay` with `ngay: [YYYY-MM-DD…]`. Counted among the service's own meeting days: "đầu tháng" is the service's first meeting day of the month, `tuan_n` its n-th, `cuoi_thang` its last, `dau_quy` its first in January, April, July and October. For a weekly service this is the weekday's own count, so in a month with five Sundays the 4th and the last differ.
      - `phan?:` (parts, US4): `[{ id, ten (text 1–60), so_nguoi: 1..50, loc?: { gioi_tinh: nam | nữ }, danh_sach: <list id> | danh_sach_le?: { <sitting id>: <list id> } }]`. Absent = not split (one part, key `*`), its list in `danh_sach`. `Nam và nữ` writes two parts with `loc`; `Nhóm tự đặt` writes any number without `loc`. `danh_sach_le` is where a list per sitting lives when each sitting has its own roster (10b `rieng`).
      - `danh_sach?: <list id>` (the list when not split).
      - `cach_chia?:` (10b and 10c; absent = not chosen yet): `{ kieu: xoay_vong | hang_doi | doi_nguon | noi_tiep | moi_thu | mau_lap | tu_nhap, doi?: lan | tuan | thang, n?: 1..52, … }`. 10a writes only `{ kieu: tu_nhap }` (items of a `Tự nhập hết` service and imported columns); other keys belong to 10b/10c and are kept unread.
      - `thu_tu?: 1..999` (10b: the order items are placed; absent = column order).
      - `dau_thang_rieng?: true | false` (10b: first-Sunday own rotation; absent = false).
- `danh_sach:` (lists, not versioned; a list keeps its people across versions). Each `{ id, ten?: text, nguoi: [...] }`. Each person entry:
  - `nguoi?: "[[<note name>]]"` (a person in `Người`; renames follow through `renameNote`, which rewrites links in every note) or none for a free name.
  - `ten` (text 1–120, required): the words put in a cell (default the person's `ten_goi`, else `ho_ten`; for a free name, what was typed: `MSQN`, a guest).
  - `nguon?: "[[<Ban ngành or Ban Chấp sự note>]]"` (where the person was taken from; information only).
  - `nghi?: [{ tu: YYYY-MM-DD, den?: YYYY-MM-DD }]` (on leave from a day; `Cho phục vụ lại` sets `den`; entries are appended, never deleted, like `trang_thai`). Not suggested on a day inside an open leave; cells already filled keep their names.
  - `chi_khi?: { khi: <the khi shapes above> }` (10c: serves only then, e.g. first Sunday).
- `luat:` (10b; `[]` in 10a): `[{ id, tu: YYYY-MM-DD, den?: YYYY-MM-DD, kieu: tranh | gian_cach | duoc_phep, muc: tuyet_doi | chac | nen_tranh | duoc_phep, … }]`. Every rule has its own start day. The other keys of a rule are 10b's; 10a keeps them unread.
- `nhap:` (imports done, US6): `[{ tep: "<vault path>", dau: "<FNV-1a hash of the file text, 8 hex>", ngay: YYYY-MM-DD }]`. The same `tep` and `dau` again: the app says it is already in and asks (GOAL edge case).

### `<năm>.md` (one year)

Frontmatter, keys in this order when the app creates the file:

- `loai: lich-phuc-vu-nam` (marker), `nam: 1900..2100` (the same as the file name; a file whose `nam` is not the year it is read for, such as a copied year file, is `ROSTER_BROKEN` `nam`, read only).
- `bang:` the tables of the body, in body order: `[{ buoi: <id>, tiet_muc?: <id>, tu: YYYY-MM-DD, den: YYYY-MM-DD, cot: [<column key>, …] }]`. `tiet_muc` is set for the own list of a sparse item (below). The header row's text is for reading only: the columns are what `cot` says. A table whose header has another number of cells than `cot` is broken (`ROSTER_TABLE`): the page shows that service read only and names the table.
- `may_xep:` (10b) `{ "<YYYY-MM-DD>|<column key>|<slot 0..>": "<text the machine put>" }`. `{}` in 10a. The import also writes `{}` (every imported name is the pastor's).
- `khong_xep:` (10b) `[{ ngay: YYYY-MM-DD, nguoi: <text or [[link]]>, cot?: <column key> }]`: "do not place this person this day". `[]` in 10a.

Body: for each service with at least one meeting day in the year, in setup order, a `## <service name>` heading, then for each version period of that year a table (a `### từ <dd/mm>` line before it when the year has more than one period for that service), then the own lists of its sparse items, each `### <item name>` and a two-column-or-more table. Rows sorted by day. Nothing else is written by the app; the pastor's own text between tables is kept byte for byte (only changed rows are rewritten).

- **Main table:** first column `Ngày`, then one column per column key of the items whose `khi` is `moi_tuan` or `tru_dau_thang`. A row per meeting day.
- **Sparse item** (`khi` is `dau_thang`, `tuan_n`, `cuoi_thang`, `dau_quy` or `ngay`): its own table `Ngày | <part columns>` with a row per day it happens, written right under the service (GOAL US2). The main table has no column for it; the page writes the item's name in that day's main row (display only, not stored).
- **Daily service:** the same table, one row per day (readable in Obsidian); the page draws it as a month grid.
- **Date cell:** `dd/mm`; a day off: `dd/mm (nghỉ: <lý do>)`. The names on an off row stay in their cells, so `Nhóm lại` brings them back (US3); the page shows only the reason on that row.
- **Cell:** the slots of a column, joined by `, `. Each slot is one of: empty (not filled yet), `-` (empty on purpose, shown `–`), or text. A slot that is the pastor's is written `**…**` (below). Escapes (core `slotToMd` / `mdToSlot`, round trip exact for any text): `\` `|` `*` `_` `~` `=` `[` `]` `` ` `` `#` `,` get a `\` before them; `<` is `&lt;` and `&` is `&amp;` (so `<b>x</b>` stays text in Obsidian and in the app, check 5); a line break is `<br>`; a text that starts with `-`, `+` or a digit followed by `.` gets a `\` first. Reading a hand-made cell also takes `—` as `-`, and unescapes only these.

### Whose cell is it (the lock)

A slot is **the pastor's** (locked) when it is bold in the file, or when its text differs from `may_xep` for that slot, or when `may_xep` has no entry for it. `-` is the pastor's too. So in 10a every filled slot is the pastor's, an edit made in Obsidian (bold or not, app open or closed) is the pastor's, and every imported name is the pastor's. When the app writes a cell, it writes that cell's pastor's slots bold; the other cells of the row keep their bytes (T-437). A `[[link]]` (also `[[a\|b]]`) in a cell is kept as a link, never escaped to plain text (pastor's decision 2026-12-19, GOAL Clarifications). 10a keeps and shows the lock (a small lock mark on the cell, `aria-label` "Ô khoá"); it has effect from 10b. Core: `isLocked(slot, recorded)`.

## Core (`src/core/`, pure: imports only other core files, CONSTITUTION 11)

| File | What | Main exports |
|---|---|---|
| `roster.ts` | the setup: read and check the frontmatter into types, write it back as data, version lookup, add a version from a day, column keys and headers | `RosterSetup`, `readSetup(data) → { setup, problems }`, `setupData(setup)`, `versionOn(setup, day)`, `changeFrom(setup, day, edit)`, `columnsOf(service, version)`, `columnTitle(...)`, `SUGGESTED_ITEMS` |
| `roster-dates.ts` | days of a service in a year, `khi` days, week and quarter maths; date-only strings, UTC arithmetic | `meetingDays(service, version, from, to)`, `itemDays(...)`, `isSparse(khi)`, `weekOfDay` |
| `roster-file.ts` | the year file: build the body from setup and cells, read tables into cells, rewrite only changed rows, the escapes, the lock, cells lost by a change | `readYear(note, setup, year) → { cells, offDays, problems }`, `writeYear(oldNote, setup, year, cells, offDays) → { data, body }`, `slotToMd`, `mdToSlot`, `isLocked`, `lostCells(before, after)`, `droppedRows(oldNote, setup, year) → { where, buoi, row }[]` |
| `roster-import.ts` | markdown tables to a proposed setup plus cells, and the list of problems | `readImport(text, fileName) → { tables, problems }`, `proposeSetup(tables, answers)`, `fnv1a(text)` |
| `roster-week.ts` | what the `Tuần này` tile shows for a day | `weekRoster(setup, years, day)` |

`SUGGESTED_ITEMS` (the only church words in code): `Hướng dẫn chương trình` 1, `Dâng hiến` 2, `Tiệc thánh` 5 (suggested `khi: dau_thang`), `Cầu nguyện` 1, `Chia sẻ` 1, `Ban hát` 1, `Hát dẫn` 1, `Đàn` 1, `Chụp hình` 1. Suggestions only; anything can be typed.

Tests: `tests/core/roster.test.ts`, `roster-dates.test.ts` (53 Sundays, 29/02, five-Sunday months, `cuoi_thang` vs `tuan_n 4`, every `khi`, a service every 2 weeks, two services on one day), `roster-file.test.ts` (escape round trip with `|`, `*`, leading `-`, line breaks, `<b>x</b>`, commas; only changed rows rewritten; CRLF kept; lock rule; header count mismatch), `roster-import.test.ts` (the four fixture shapes). `tests/core-purity.test.ts` covers the new files.

Fixtures: `tests/fixtures/roster/*.md`, four files with made-up names, the shapes of GOAL check 11 and "Hình dạng tệp cũ" (dates `dd/mm` without year, some bold; year from heading or file name; `-` and `—`; `OFF`; `~~tên~~`; `~~tên~~ → tên khác`; `==tên==`; an event in place of names; two days in one row; columns changing by quarter; a separate `Hát Dẫn` table; December to January). A `SOURCE.md` says they are made up.

## Main and bridge

- Reading and writing use what exists: `notes('Roster/Lịch phục vụ')` (records with body and `mtimeMs`), `createNote`, `saveNote` (with `mtimeMs`, so a file changed outside is refused with `note_changed`), `saveMany` (setup and year files changed together, one log line). Person gender asked in US4 is saved with `saveNote` on the person note.
- Import source: `notes('Roster')` lists the `.md` files in `Roster/` and below; the import list leaves out `Roster/Lịch phục vụ/`. Only vault files are offered (no file dialog).
- **One new bridge call** `trashRoster(rels: string[], mode: 'move' | 'copy', logText: string): Promise<void>` in a new `src/main/roster.ts`, wired in `index.ts`, `preload`, `api.ts`: only files in `Roster/Lịch phục vụ/` whose frontmatter has the app's `loai` (else `bad_path`); `move` sends the files to the Windows Recycle Bin (`shell.trashItem`, looked up at call time so e2e can replace it); `copy` writes the current text to `%TEMP%\church-manager\<name> (trước khi đổi <YYYY-MM-DD HHmm>).md` and sends that copy to the Recycle Bin, leaving the file. One log line. Errors `trash_failed`, `no_recycle` (plan 9's drive check).
- **Outside changes:** nothing new. `watchVault` already logs outside edits and sends `onVaultChange`; the page re-reads its notes through `useNotes`, so a name changed in Obsidian shows within 2 s (check 13). A year file with a broken front part comes back with `error`: the page says so (`ROSTER_BROKEN`) and writes nothing to it (the writer already refuses `note_has_error`).
- **Same cell edited in both places (check 13):** a cell save carries the slot's text as the page read it. On `note_changed` the page re-reads the file: if that slot still has the old text, it applies the edit to the new copy and saves again (other cells edited outside are kept); if the slot changed, it asks `Ô này vừa được sửa bên ngoài ứng dụng thành "<chữ mới>". Giữ chữ bạn vừa gõ hay giữ chữ mới?` (`Ask`, safe button `Giữ chữ mới`) and never writes over without that answer.

## Pages, rail and tile

- Rail: `registerPage('roster', 'Lịch phục vụ', 'roster', RosterPage)` right after `care` (`Thăm viếng`) in `registry.ts`; a new `roster` icon in `Icon.svelte`. Arg: none (this quarter of this year), `<năm>`, or `<năm>-Q<1..4>`.
- `roster` page (`pages/RosterPage.svelte`): no roster yet: the blank step 1 with `Thêm buổi nhóm` and `Nhập lịch có sẵn`. Else the roster: the year (`◀ năm ▶`), the quarter track (`Quý 1`…`Quý 4`), the view switch `Theo buổi` / `Theo tuần` (choice kept in the Hub, per-church settings key `roster: { view: 'buoi' | 'tuan' }`), every service on the one page, one table each, sparse items' own lists right under their service, a daily service as month grids, then `Đặt lịch` (opens the setup), `Nhập lịch có sẵn`, `Xoá lịch năm <năm>`. Cells are buttons; Enter or typing opens the cell box with suggestions (the item's list and `Người`, never forced); `Để trống` writes `-`; a date button opens `Nghỉ ngày này` (reason) or `Nhóm lại`; `Hoàn tác` and Ctrl+Z undo the last cell or day change (in-memory stack of 100 per open page; each undo is a save). Wide tables scroll inside their own frame; the page never scrolls sideways.
- `roster-setup` page (`pages/RosterSetupPage.svelte`, rail marks `Lịch phục vụ`; arg = step `1`, `2`, `4`, `7`): the left step list shows only steps 1 `Các buổi nhóm`, 2 `Tiết mục`, 4 `Danh sách`, 7 `Xem trước` (steps 3, 5, 6 are 10b's and are not drawn). Step 2 asks "giống nhau cho mọi lễ hay riêng từng lễ" only when a service has two or more sittings. Step 4 is skipped for a `Tự nhập hết` service. Step 7 shows the real roster page and `Dùng lịch này` (writes the setup, and the year files for this year with empty cells; nothing is written before it, so `Huỷ` loses nothing on disk). After the first use, a change to an item, a count, a sitting or a day asks `Đổi từ ngày nào?` (default the next meeting day) and, when typed slots would go, `Sẽ mất <n> ô đã có tên (<item> từ <ngày>). Tiếp tục?`; then a copy of each changed file goes to the Recycle Bin (`trashRoster(…, 'copy')`) before the write. A save that changes only the lists (step 4) sends a copy of `Cách đặt lịch.md` too (T-446, the pastor's call), and two items of one service may not share a name (one column title each).
- `roster-import` page (`pages/RosterImportPage.svelte`, rail marks `Lịch phục vụ`): pick a file, then a preview: each table as a service with its columns, its days and year, and every place the app does not understand listed one by one (strike, arrow, highlight, `OFF`, event text, a row without a date, a table it cannot read) with what it will do (keep as text; make the day off; leave it out only when the pastor ticks so). A separate table (like `Hát Dẫn`) asks which sitting of which service to merge into (no guess). Two days in one row become two services. Imported columns are items with `cach_chia: { kieu: tu_nhap }`. `Nhập` writes; the source file is never changed.
- Deletes (check 14), all with `Ask`, the sentence naming what goes: `Xoá buổi` (in the setup; copy to the Recycle Bin, then the service leaves every version from the chosen day, or entirely when chosen, with the count of named cells), `Xoá lịch năm <năm>` (the year file to the Recycle Bin, `move`). One log line each.
- Tile: `roster-week` becomes a live tile `modules/RosterWeekTile.svelte` (id kept: saved layouts use it), `see: 'roster'`, `rail: false`. It shows this week's services by day with their people (daily services included), the whole tile opens `roster`; an empty week says `Tuần này chưa có lịch phân công`. Works at 1×1 and 1×2 to 3×2 (the old Placeholder sizes). `Preview.svelte`'s fake roster data is no longer used for this tile.
- `fullscreen.spec.ts` gets: the roster page (2 columns, 12 columns, a 200-letter name), `Theo tuần`, a daily service, each setup step, the import preview, the cell box, the delete question.

## Log lines (word for word)

`Tạo lịch phục vụ`, `Sửa cách đặt lịch` (plus ` từ <dd/mm/yyyy>` when a version is added), `Sửa lịch phục vụ <dd/mm/yyyy>: <service> · <column>` (one per cell save or undo), `Nghỉ <dd/mm/yyyy>: <service>`, `Nhóm lại <dd/mm/yyyy>: <service>`, `Thêm năm <năm> vào lịch phục vụ`, `Nhập lịch: [[<source note>]]`, `Xoá buổi <service>`, `Xoá lịch phục vụ năm <năm>`, and for the copy `Lưu bản cũ vào Thùng rác: <file>`. A person's gender asked in US4: `Sửa giới tính [[<người>]]: <nam|nữ>`. Never a private text.

## New error codes (rows to add to `error-codes.md` by the Task that adds them)

- `ROSTER_BROKEN`: "Đầu tệp <tệp> (phần giữa hai dòng ---) bị lỗi nên ứng dụng chỉ đọc, không ghi. Hãy mở trong Obsidian và sửa."
- `ROSTER_TABLE`: "Bảng <buổi> trong <tệp> có số cột khác với cách đặt lịch, nên ứng dụng chỉ đọc bảng này. Hãy sửa dòng tiêu đề bảng trong Obsidian."
- `ROSTER_NEWER`: "Tệp lịch này do một bản ứng dụng mới hơn tạo. Hãy cập nhật ứng dụng."
- `ROSTER_NOT_OURS`: "Tệp <tệp> trong thư mục Lịch phục vụ không do ứng dụng tạo nên ứng dụng không ghi vào. Hãy chuyển nó ra chỗ khác."
- `ROSTER_IMPORTED`: "Tệp này đã được nhập ngày <ngày>. Nhập lại sẽ thêm một lần nữa." (question, not an error)
- `ROSTER_NO_TABLE`: "Không thấy bảng có cột ngày trong tệp này. Hãy chọn tệp khác."
- `ROSTER_COUNT`: "Số người phải từ 1 đến 50." / `ROSTER_SITTINGS`: "Số lễ phải từ 1 đến 12." / `ROSTER_NAME`: "Tên phải có từ 1 đến 120 chữ."
- `ROSTER_DAY`: the plan 3 `badDate` sentence with example `2027-04-01`.

## Decisions

1. One rules file and one file per year (GOAL Assumptions), in their own folder, so the app never mixes them with the old exports in `Roster/`.
2. Versions are whole snapshots with a start day. It is the one shape that covers every "from day D" change (items, counts, sittings, days, rules' order) and keeps every earlier day as it was, without a dated history on every field.
3. Lists are outside versions; leave and "only when" are dated per person; rules carry their own `tu`. This is where 10b to 10d data lives, so their Tasks add only keys already named here (`giua_cac_le`, `cach_chia`, `thu_tu`, `dau_thang_rieng`, `phan`, `danh_sach_le`, `chi_khi`, `luat`, `may_xep`, `khong_xep`), never a new shape.
4. The table body is the truth for cell text; the frontmatter only says which column is which and what the machine put. Then an Obsidian edit is just an edit of the text, and the lock rule needs no extra mark.
5. Off days live in the date cell, so no name is moved or copied.
6. Sparse items get their own table in the file too: the file reads like the page, and the main table has no near-empty column.
7. No `.roster` import (pastor, 2026-12-18). `Hát Dẫn` and every other item is an ordinary item.
8. No new package. Dates use plain UTC arithmetic on `YYYY-MM-DD` text; the hash is a few lines of FNV-1a.
9. Ids are unique in their kind across the whole file, services included, so a column key or a `may_xep` key (which carry no service id) never points at two services.

## Suggested Task order (the Orchestrator decides)

1. Core: `roster.ts`, `roster-dates.ts`, `roster-file.ts` with their tests (no screen).
2. Setup steps 1, 2, 7 and the roster page (US1, US2; checks 1, 2, 3, 4, 7).
3. Cell editing, `Để trống`, day off, undo, outside edits and the conflict question (US3; checks 5, 6, 13).
4. Lists, `Nam và nữ`, groups, `Nghỉ` (US4; checks 8, 9).
5. Changes from a day and the lost-cell question, deletes, `trashRoster` (US5; checks 10, 14).
6. Import: `roster-import.ts`, fixtures, the import page (US6; check 11).
7. The `Tuần này` tile (US7; check 15), then fullscreen and keyboard (check 16) and the screenshots (check 17).

## Open questions

None. GOAL.md settles every choice the pastor sees; this file settles the shapes.

## Plan changes (plan 10a)

- 2026-12-18 T-406: written.
- 2026-12-19 T-420: text only, no shape change. Ids unique across services (Ids, decision 9); `readYear` takes the year and refuses a file whose `nam` differs; a change from a day writes `moc` (the old version's `tu`) on an every-N-weeks service without one, so its days do not move.
- 2026-12-19 T-422: text only, no shape change. `moc` is written only when `cach` > 1. A table whose columns change keeps the pastor's unread rows that fit its new header and still sit under the same columns (T-424); the rows any save would drop are listed by the new `droppedRows`, and the page asks about them as it does for `lostCells`.
- 2026-12-19 T-410: text only. The `ROSTER_BROKEN` sentence reworded (T-426 finding 3: a pastor may not know "phần đầu").
- 2026-12-19 T-413: text only, no shape change. After first use the setup page edits a working copy of the LAST version; `Lưu thay đổi` adds a version from the day picked (on or after the last version's `tu`, default the next meeting day), a split (`phan`) included, so earlier days keep their columns, names and old list (a list an earlier version still points at stays). A rename from a day starts a new table period in the year file (`yearTables` groups by columns and their titles), so the days before keep the old title. The loss question names which columns lose names and from which day (`Sẽ mất <n> ô đã có tên (<buổi> · <cột> từ <dd/mm>) trong tệp <năm>.md`).
