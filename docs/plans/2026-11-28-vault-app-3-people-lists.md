# Vault App, Plan 3: People + Lists Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The pastor can list, search, add and edit people (all spec §6.2 fields), see each person's status + milestone timeline, convert a Thân hữu with "Tin Chúa", keep a private note per person in the Hub, and edit the lists (statuses, chức vụ, roles, visit kinds).

**Architecture:** This plan also lays the shared ground every later plan uses: a generic note bridge (`notes`, `saveNote`, `createNote`, `saveMany`, `renameNote`), private notes in the Hub, a page router with rail navigation, a renderer note cache, and a `PersonName` component. Domain rules live in pure `src/core/people.ts` and `src/core/lists.ts` (the renderer imports core directly); main only reads and writes files.

**Tech Stack:** as plan 1 (Electron, TypeScript strict, Svelte 5, `yaml`, Vitest, Playwright `_electron`). No new package.

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5, §6.2). Plan 1: `2026-11-27-vault-app-1-foundation.md`.

**Plan order (renumbered 2026-11-28):** 1 Foundation (done) · 2 Style (in progress, separate) · **3 People + Lists** · 4 Families + Chi phái · 5 Ministries + Ban Chấp sự · 6 Care · 7 Money · 8 Documents + Biên bản · 9 History + Photo Album · 10 Roster display · 11 Handover + `AGENTS.md`/`Vault map.md`.

**Style:** coding only; design step D2 (`docs/plans/2026-11-28-design-steps.md`, a separate cook session) styles these screens after this plan. Build every screen with plain markup and the CSS variables already in `src/renderer/theme.css`; no colors or fonts hard-coded in components. Tiles must not assume their size: a design step may change how the dashboard places tiles. A tile component gets `{ title }` and fills whatever box it is given.

## Global Constraints

- Everything in plan 1's Global Constraints still holds (offline, NFC, git-friendly writes, `_log`, no private text in the vault or log, fake church only, `src/core` pure).
- All UI words are Vietnamese, sentence case, plain verbs.
- Frontmatter keys are lowercase Vietnamese without accents, snake_case, like plan 1's `ho_ten`, `gioi_tinh`, `ngay_sinh`. Links inside frontmatter are strings `"[[Tên]]"` so Obsidian sees them.
- Dates are partial-date strings (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`, `?`) read with `parsePartialDate`.
- Only the Inside status group appears in church lists, birthdays, rosters and head counts (spec §5).
- Status groups are fixed: Ngoài (Liên hệ, Thân hữu), Đang đến (Khách), Trong (Tân tín hữu, Tín hữu), Đã kết thúc (Nghỉ nhóm, Chuyển Hội Thánh, Dứt phép thông công, Về với Chúa).
- Discipline reasons and every private note go to `<Hub>/private/<church id>/`, never the vault.

## Review Focus

1. Two people with the same name: the second file gets ` (YYYY)`; with no birth year, the app asks for a short tag and never overwrites. (Test in Task 3.)
2. A person file edited in Obsidian with a field the app doesn't know (`ghi_chu_khac: ...`): saving from the app keeps that field and its position. (Test in Task 1.)
3. Renaming a status used by 300 people: one change-log line, every file updated, untouched files byte-identical. (Test in Task 4.)
4. Search typed without accents (`nguyen van an`) finds `Nguyễn Văn An`; NFD file names still match. (Test in Task 3.)
5. A broken person file (bad YAML) shows in the list with a warning and its page opens read-only; Save is not offered. (Test in Task 6.)

---

### Task 1: Generic note bridge and private notes

**Files:**
- Modify: `src/main/writer.ts`, `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`, `src/shared/errors.ts`
- Create: `src/core/records.ts`, `src/main/private.ts`
- Test: `tests/main/bridge.test.ts`, `tests/main/private.test.ts`, `tests/core/records.test.ts`

**Interfaces:**
- Consumes: `VaultStore` (`list`, `get`, `byName`, `backlinks`), `writeNote`, `renameNote` (plan 1).
- Produces:
  - `src/core/records.ts`: `type NoteRec = { rel: string; name: string; data: Record<string, unknown>; body: string; error?: string; mtimeMs: number }`; `str(d, key): string` (trimmed, '' if missing); `arr<T>(d, key): T[]`; `linkName(v: unknown): string | null` (`"[[A|b]]"` → `A`, NFC); `linkTo(name): string` (→ `"[[name]]"`).
  - `writer.ts`: `writeMany(store, items: { rel: string; data: Record<string, unknown>; body: string }[], logText: string, now?): Promise<number>` (count written; one log line; stops before writing anything if any target file is broken).
  - Bridge (`ChurchApi`): `notes(folder: string): Promise<NoteRec[]>`; `saveNote(rel, data, body, logText): Promise<'written' | 'unchanged'>`; `createNote(rel, data, body, logText): Promise<void>` (error `exists`); `saveMany(items, logText): Promise<number>`; `renameNote(oldRel, newRel): Promise<string[]>`; `backlinks(name): Promise<string[]>`; `readPrivate(rel): Promise<string>` ('' if none); `savePrivate(rel, text): Promise<void>`; `mediaDir(): Promise<string>`.
  - `src/main/private.ts`: `privatePath(hubDir, churchId, rel): string` (refuses `..` and absolute); `readPrivate(...)`, `savePrivate(...)` (atomic; appends `- YYYY-MM-DD HH:mm · Sửa ghi chú riêng: <rel>` to `<Hub>/_log/YYYY-MM.md`, never the text).

- [ ] **Step 1: Write the failing tests.** `tests/main/bridge.test.ts` (fake church in `os.tmpdir()`):
  - `saveNote` rejects `../x.md`, `_log/2026-11.md`, `_app/layout.json`, `Người/a.txt` with error `bad_path`.
  - `createNote('Người/Nguyễn Văn An.md', …)` on an existing file → error `exists`; file unchanged.
  - Saving a person with `{ ...old.data, ten_goi: 'An' }` keeps an unknown key `ghi_chu_khac` and its position (compare key order).
  - `writeMany` of 300 files → returns 300, `_log/YYYY-MM.md` grows by exactly 1 line; with one broken target → error `note_has_error`, 0 files changed.
  - `private.test.ts`: `savePrivate('Người/Nguyễn Văn An.md', 'bí mật')` writes under `<hub>/private/<id>/Người/`, nothing appears under the package folder, the Hub log line has no `bí mật`; `privatePath(hub, id, '../x')` throws `bad_path`.
- [ ] **Step 2:** Run `npx vitest run tests/main/bridge.test.ts tests/main/private.test.ts tests/core/records.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Path check in main: `posix.normalize(nfc(rel))`, must not start with `..`, `_log/`, `_app/`, must end `.md`. Add `bad_path` and `exists` to `src/shared/errors.ts` with plain Vietnamese sentences (`exists`: "Đã có một ghi chú tên này. Hãy thêm năm sinh hoặc một chữ ngắn để phân biệt."). `notes(folder)` maps `store.list(folder)` `.md` files to `NoteRec` sorted by `name` with `localeCompare(…, 'vi')`.
- [ ] **Step 4:** Run the tests again. Expected: PASS. `npm test` all green.
- [ ] **Step 5:** Commit `feat: generic note bridge, batch writes and Hub private notes`.

### Task 2: Page router, rail navigation and the note cache

**Files:**
- Create: `src/renderer/nav.svelte.ts`, `src/renderer/data.svelte.ts`, `src/renderer/Page.svelte`, `src/renderer/components/PersonName.svelte`
- Modify: `src/renderer/modules/registry.ts`, `src/renderer/Frame.svelte`, `src/renderer/App.svelte`
- Test: `tests/e2e/nav.spec.ts`

**Interfaces:**
- Produces:
  - `nav.svelte.ts`: `nav: { page: string; arg?: string }` ($state, start `{ page: 'home' }`); `go(page: string, arg?: string): void`; `back(): void` (history stack; `Alt+←` and a `Quay lại` button).
  - `registry.ts`: `Module` gains `page?: Component<{ arg?: string }>` and `rail?: boolean` (default true). `registerPage(id, title, icon, page)` for pages with no tile (Danh sách, Cài đặt later).
  - `data.svelte.ts`: `useNotes(folder: string): { readonly list: NoteRec[]; readonly loading: boolean }` — one shared cache per folder, refetched when `onVaultChange` reports a path under that folder or after any save through `save*` helpers re-exported here (`saveNote`, `createNote`, `saveMany`).
  - `PersonName.svelte`: props `{ name: string }`; a button-styled link that calls `go('person', name)`; shows the name text unchanged. Plan 5 adds the deacon mark here.

- [ ] **Step 1: Write the failing e2e test** `tests/e2e/nav.spec.ts`: open the fake church; click rail item `Người` → heading `Người` visible; press `Alt+ArrowLeft` → dashboard grid visible; Tab reaches every rail item and each has a visible focus ring (`outline-style` not `none`).
- [ ] **Step 2:** Run `npm run build && npx playwright test tests/e2e/nav.spec.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Rail items become `<button>` with `aria-label` = title and `aria-current="page"` when active; `home` shows the existing `Grid`. `Page.svelte` renders `moduleById(nav.page).page` with `arg`, else a plain "Chưa có trang này" message with a `Về trang chủ` button. Tiles get a `Xem tất cả` button calling `go(module.id)` when the module has a page.
- [ ] **Step 4:** Run the e2e test again. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): page router, rail navigation, shared note cache`.

### Task 3: Person rules (`src/core/people.ts`)

**Files:**
- Create: `src/core/people.ts`, `src/core/text.ts`
- Test: `tests/core/people.test.ts`, `tests/core/text.test.ts`

**Interfaces:**
- Consumes: `NoteRec`, `str`, `arr`, `linkName` (Task 1); `parsePartialDate`, `ageOn`, `schoolGrade`, `gradeLabel`, `GradeOverride` (plan 1); `StatusLists`, `groupOf` (Task 4 — write Task 4's types first if you build in order; the signature is fixed here).
- Produces:
  - Person file `Người/<ho_ten>.md` keys, in this order when the app creates one: `ho_ten`, `danh_xung`, `ten_goi`, `gioi_tinh` (`nam`|`nữ`), `ngay_sinh`, `anh` (path relative to the media folder, e.g. `Người/Nguyễn Văn An.jpg`), `dien_thoai: [{ nhan, so }]`, `email: [string]`, `dia_chi`, `zalo`, `facebook`, `cong_ty`, `chuc_danh`, `phong_ban`, `ngay_rieng: [{ ten, ngay }]`, `trang_thai: [{ ten, tu, den? }]`, `moc: [{ loai, ngay?, tu?, den?, noi?, boi? }]`, `chuc_vu`, `nguoi_phu_trach`, `cach_gap`, `nguoi_cham_soc`, `lop` (`{ lech: n }` | `{ nghi: yyyy }` | `{ ghi: text }`). Body = shared notes.
  - `type Person = { rec: NoteRec; name: string; prefix: string; nickname: string; gender: 'nam' | 'nữ' | ''; birth: PartialDate; status: string | null; statusSince: string; group: StatusGroup | null; milestones: Milestone[]; carer: string | null; responsible: string | null }`.
  - `type Milestone = { loai: string; ngay?: string; tu?: string; den?: string; noi?: string; boi?: string }`; fixed kinds `MILESTONES = ['Tin Chúa', 'Báp-têm', 'Thành viên chính thức', 'Kết hôn', 'Kỷ luật']` plus free text.
  - `parsePerson(rec: NoteRec, lists: StatusLists): Person` — current status = the `trang_thai` entry with no `den`, latest `tu`; none → `null`.
  - `isInside(p): boolean` (group `trong`).
  - `ageAndGrade(p, today): { age: number | null; grade: string | null }` — grade only under 18, via `schoolGrade` + `gradeLabel`, override from `lop`.
  - `timeline(p): { date: string; text: string }[]` — status entries ("Tín hữu từ 2010") and milestones, newest first, unknown dates last.
  - `setStatus(data, name, since: string, today): Record<string, unknown>` — closes the open entry with `den = since`, appends the new one; never deletes history.
  - `believe(data, date: string): Record<string, unknown>` — adds milestone `Tin Chúa` with `ngay`, status `Tân tín hữu` from `date`, sets `nguoi_cham_soc` = `nguoi_phu_trach` when present.
  - `personFileName(fullName: string, birth: PartialDate, taken: Set<string>): string | null` — `Họ tên`, else `Họ tên (YYYY)`, else `null` (caller asks for a tag).
  - `text.ts`: `fold(s): string` (NFC → NFD, strip marks, `đ`→`d`, lowercase); `matches(query, ...fields): boolean` (every word of the folded query is in some folded field).

- [ ] **Step 1: Write the failing tests** with these exact cases:
  - `parsePerson` of `trang_thai: [{ten: 'Thân hữu', tu: '2019'}, {ten: 'Tín hữu', tu: '2021-05', den: null}]` → `status 'Tín hữu'`, `group 'trong'`.
  - `setStatus` on it with `'Nghỉ nhóm'`, `'2026-11'` → first entries unchanged, old open entry gets `den: '2026-11'`, a new entry appended; array length 3.
  - `believe` on a Thân hữu with `nguoi_phu_trach: '[[Trần Văn Hùng]]'` → milestone `{loai: 'Tin Chúa', ngay: '2026-11-28'}`, current status `Tân tín hữu`, `nguoi_cham_soc: '[[Trần Văn Hùng]]'`.
  - `ageAndGrade` born `2015` on 2026-11-28 → age 11, grade `Lớp 6`; with `lop: {lech: -1}` → `Lớp 5`; born `2023` → `Mầm non`; born `2005` → grade `null` (age 21).
  - `personFileName('Nguyễn Văn An', {y:1985}, new Set(['Nguyễn Văn An']))` → `'Nguyễn Văn An (1985)'`; with birth `'unknown'` → `null`.
  - `matches('nguyen van an', 'Nguyễn Văn An')` true; `matches('an hai', 'Nguyễn Văn An', 'Hải Phòng')` true; NFD input `'Nguye\u0302\u0303n'` folds equal to NFC.
- [ ] **Step 2:** Run `npx vitest run tests/core/people.test.ts tests/core/text.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement as specified. Pure: no Node imports (the purity test covers it).
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): person rules, status history, Tin Chúa, search folding`.

### Task 4: The lists (`Danh sách/`) and the Lists page

**Files:**
- Create: `src/core/lists.ts`, `src/renderer/pages/ListsPage.svelte`
- Modify: `scripts/fake-church.ts`, `src/main/package.ts` (`createPackage` seeds the list files)
- Test: `tests/core/lists.test.ts`, `tests/e2e/lists.spec.ts`

**Interfaces:**
- Produces:
  - Files: `Danh sách/Trạng thái.md` with `nhom: { ngoai: [...], dang_den: [...], trong: [...], ket_thuc: [...] }` and `an: [...]`; `Danh sách/Chức vụ.md`, `Danh sách/Vai trò gia đình.md`, `Danh sách/Loại thăm.md`, each `muc: [...]`, `an: [...]`.
  - Defaults: statuses as in Global Constraints; Chức vụ `Mục sư, Truyền đạo, Trưởng lão`; Vai trò gia đình `Chủ hộ, Vợ, Chồng, Con, Cha, Mẹ, Ông, Bà, Cháu, Khác`; Loại thăm `Tại nhà, Bệnh viện, Điện thoại, Tin nhắn, Khác`.
  - `type StatusGroup = 'ngoai' | 'dang_den' | 'trong' | 'ket_thuc'`; `GROUP_LABEL: Record<StatusGroup, string>` = Ngoài, Đang đến, Trong, Đã kết thúc.
  - `type StatusLists = { groups: Record<StatusGroup, string[]>; hidden: string[] }`; `readStatusLists(rec: NoteRec | undefined): StatusLists` (missing file → defaults); `groupOf(lists, name): StatusGroup | null`.
  - `readList(rec, defaults: string[]): { items: string[]; hidden: string[] }`.
  - `renameItem(...)` is done by the page: it updates the list file AND every person file that uses the old name, in one `saveMany` with log text `Đổi tên trạng thái <cũ> → <mới>` (or `chức vụ`, …).
  - `ListsPage` (`registerPage('lists', 'Danh sách', …)`): one section per list; add, rename, hide/show (hidden items stay valid on old records but are not offered in pickers). Statuses can move only within their group; a group cannot be emptied of visible items.

- [ ] **Step 1: Write the failing tests:** `readStatusLists(undefined).groups.trong` equals `['Tân tín hữu', 'Tín hữu']`; `groupOf(lists, 'Khách')` → `'dang_den'`; unknown name → `null`. E2E: rename `Tín hữu` → `Tín hữu chính thức` on a 1,000-person fake church; the people tile count is unchanged; `_log` gained exactly one line; a person file that had no `Tín hữu` is byte-identical.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. `createPackage` and the fake church write the 4 list files with defaults. The fake church also gives people statuses (70 % Tín hữu since a random year, 8 % Tân tín hữu, 10 % Thân hữu with a `nguoi_phu_trach`, 5 % Khách, 7 % an Ended status), and 30 % of believers a `Báp-têm` milestone.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: editable lists with safe bulk rename`.

### Task 5: People page (list + search + add)

**Files:**
- Create: `src/renderer/pages/PeoplePage.svelte`, `src/renderer/components/PersonForm.svelte`
- Modify: `src/renderer/modules/registry.ts`, `src/renderer/modules/PeopleTile.svelte`
- Test: `tests/e2e/people.spec.ts`

**Interfaces:**
- Consumes: `useNotes('Người')`, `useNotes('Danh sách')`, `parsePerson`, `ageAndGrade`, `matches`, `personFileName`, `createNote`, `PersonName`.
- Produces: page id `people`; `PersonForm` props `{ data: Record<string, unknown>; body: string; onSave(data, body): void; onCancel(): void; readOnly?: boolean }` (reused by Task 6).

- [ ] **Step 1: Write the failing e2e test:** search `nguyen van` filters the table; group filter chips `Trong` (default), `Ngoài`, `Đang đến`, `Đã kết thúc`, `Tất cả`; `Thêm người` with name `Lê Thị Mai`, gender `nữ`, birth `1990` creates `Người/Lê Thị Mai.md` with status `[{ten: 'Khách', tu: '<today YYYY-MM>'}]`, and the table shows her under the `Đang đến` filter; adding a second `Lê Thị Mai` born 1990 asks for a short tag (the `exists`/`null` path) and writes nothing until given.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Table columns: Họ tên (`PersonName`), Tuổi / Lớp, Trạng thái, Điện thoại (first number). Virtualize nothing; 1,000 rows must render under 200 ms (measure in the test with `performance.now()` around the filter change). New person default status: `Khách` since this month; a `Trạng thái` picker in the form offers visible statuses grouped. People tile: count of `isInside` people, with the line `Thân hữu: N` under it, the Inside people whose birthday (day and month known) falls in this week (`Sinh nhật tuần này`, names via `PersonName`), plus the plan-1 broken-file warning. Add `src/core/week.ts` here: `weekOf(d: Date): { start: string; end: string; key: string }` (Monday–Sunday, ISO dates, `key` like `2026-W48`), with a test that `weekOf(new Date('2026-11-28'))` gives `2026-11-23`…`2026-11-29`; plan 6 reuses it.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): people page with search, filters and add`.

### Task 6: Person page (view, edit, timeline, Tin Chúa, private note)

**Files:**
- Create: `src/renderer/pages/PersonPage.svelte`, `src/renderer/components/Timeline.svelte`, `src/renderer/components/PrivateNote.svelte`
- Test: `tests/e2e/person.spec.ts`

**Interfaces:**
- Consumes: `PersonForm`, `parsePerson`, `timeline`, `setStatus`, `believe`, `saveNote`, `renameNote`, `readPrivate`/`savePrivate`, `backlinks`.
- Produces: page id `person` (arg = note name); `PrivateNote` props `{ rel: string }` (reused by families and visits); a "Liên kết đến đây" list (backlinks) at the bottom, which later plans fill naturally.

- [ ] **Step 1: Write the failing e2e test:**
  - Open a Thân hữu → button `Tin Chúa` visible; click, pick date → status shows `Tân tín hữu`, the timeline's top line is `Tin Chúa` with that date; the file has the `Tin Chúa` milestone and `nguoi_cham_soc` equal to the old `nguoi_phu_trach`.
  - `Đổi trạng thái` to `Nghỉ nhóm` → timeline shows both entries; the file keeps the old entry with `den`.
  - Edit the name `Lê Thị Mai` → `Lê Thị Mai Anh` → file renamed, a note linking `[[Lê Thị Mai]]` now links `[[Lê Thị Mai Anh]]`.
  - Type in `Ghi chú riêng` and save → file appears in `<hub>/private/<id>/Người/`; grep of the package folder for that text finds nothing.
  - A broken file opens with the warning "Ghi chú này có lỗi, hãy sửa trong Obsidian" and no `Lưu` button.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Layout of the page (structure only; style comes from design step D2): header (initials in place of the photo for now; plan 8 adds the file protocol that shows `anh`), name, prefix, age/grade, status; sections Liên hệ, Công việc, Ngày đáng nhớ, Dòng thời gian, Ghi chú, Ghi chú riêng (`PrivateNote`, labelled "Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao"). Milestone `Kỷ luật` asks only start/end dates; its reason goes in the private note (hint text says so). Buttons: `Sửa`, `Đổi trạng thái`, `Thêm mốc`, `Tin Chúa` (only for status Thân hữu).
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): person page with timeline, Tin Chúa and private note`.

### Self-check before calling the plan done

- [ ] `npm test` and `npm run e2e` pass; `git status` in a git-initialised fake vault is clean after opening and closing the app without edits.
- [ ] Every spec §6.2 field is editable in `PersonForm` (photo path, prefix, name, nickname, gender, company, job title, department, labelled phones, emails, address, Zalo, Facebook, birthday, custom dates, notes, status with dates). Skipped fields stay skipped.
