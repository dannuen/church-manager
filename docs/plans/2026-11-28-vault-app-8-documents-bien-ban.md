# VAULT APP, PLAN 8: DOCUMENTS / TÀI LIỆU + BIÊN BẢN IMPLEMENTATION PLAN

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The `Tài liệu/` folder in Card view and Table view (search, sort, open in its normal program, drag files in), and Biên bản: photos joined into one PDF, a month-by-month carousel with a year strip and the companion note beside the PDF, the "Quyết định lớn" page, and removal only with a strong confirmation.

**Architecture:** A read-only `church-file://` protocol in main serves files from the vault and the media folder to the screens (also used by later plans for photos and video). Previews are made with Electron's `nativeImage.createThumbnailFromPath` and cached in the Hub, never in the vault. A PDF from photos is printed by a hidden window with `webContents.printToPDF`. Biên bản note rules are pure in `src/core/bienban.ts`.

**Tech Stack:** as plan 3. No new package (Electron's own thumbnail, PDF viewer and print-to-PDF).

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§6.9). Builds on plans 3, 5 and 6: `NoteRec`, `useNotes`, `createNote`, `saveNote`, `registerModule`, `registerPage`, `go`, `settingsStore`.

**Style:** coding only, styled later by design step D4 (`docs/plans/2026-11-28-design-steps.md`); plain markup and `theme.css` variables only.

## GLOBAL CONSTRAINTS

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- Documents are just files; a subfolder of `Tài liệu/` is a group; no extra metadata is stored.
- Previews (thumbnails) are cached in `<Hub>/cache/<church id>/thumbs/`, never in the vault.
- Biên bản files: `Tài liệu/Biên bản/YYYY-MM Biên bản họp BCS.pdf` and a note with the same name `.md` (summary, Quyết định, Việc cần làm). Kept forever; no normal delete.
- `church-file://` is read-only and serves only paths inside the vault or the media folder (real path checked).
- The app opens no network connection.

## REVIEW FOCUS

1. A path trick in a request (`church-file://vault/../../Windows/win.ini`, an NTFS junction inside `Tài liệu/` pointing outside): refused with 404. (Test in Task 1.)
2. Dragging in a file whose name already exists: copied as `<name> (2).<ext>`, the original untouched. (Test in Task 2.)
3. A file the OS cannot thumbnail (a `.docx`, a damaged PDF): the card shows a type icon, no crash, no retry loop. (Test in Task 2.)
4. A biên bản PDF with no note, or a note with no PDF: both still show in the carousel; the missing half shows "Chưa có ghi chú" / "Chưa có bản PDF" with a button to add it. (Test in Task 4.)
5. Photos taken sideways on a phone: the joined PDF shows them upright (EXIF orientation applied). (Test in Task 3.)

---

### TASK 1: THE `church-file://` PROTOCOL AND FILE LISTING

**Files:**

- Create: `src/main/files.ts`
- Modify: `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`
- Test: `tests/main/files.test.ts`

**Interfaces:**

- Produces:
  - `resolveChurchFile(pkg: ChurchPackage, url: string): Promise<string | null>` — `church-file://vault/<rel>` or `church-file://media/<rel>` → real absolute path inside that root, else `null`.
  - Protocol `church-file` registered as standard + secure + supports fetch + stream (`protocol.registerSchemesAsPrivileged` before ready, `protocol.handle` after), GET only; 404 for `null`.
  - `fileUrl(root: 'vault' | 'media', rel: string): string` in `src/shared/api.ts` (encodes each path part).
  - Bridge: `files(folder: string): Promise<{ rel: string; name: string; ext: string; group: string; size: number; mtimeMs: number }[]>` (non-hidden files under a vault folder, from the store; `group` = first subfolder or `''`); `openFile(root, rel): Promise<void>` (`shell.openPath`); `thumb(root, rel): Promise<string | null>` (a `church-file://cache/<hash>.png` URL or `null`).
  - Window `webPreferences.plugins: true` (the built-in PDF viewer).

- [ ] **Step 1: Write the failing tests:** `resolveChurchFile` for `vault/Tài liệu/a.pdf` → path inside the vault; for `vault/../x`, `vault/%2e%2e/x`, `media/../../x` → null; a junction `Tài liệu/link → C:\Windows` → null; Vietnamese and space names round-trip through `fileUrl` → `resolveChurchFile`.
- [ ] **Step 2:** Run `npx vitest run tests/main/files.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Thumbnails: `nativeImage.createThumbnailFromPath(abs, { width: 320, height: 420 })`, saved as PNG at `<Hub>/cache/<id>/thumbs/<sha1(rel + mtimeMs + size)>.png`; failures are remembered for the session (no retry loop) and return `null`. The `cache` root of the protocol serves only that folder.
- [ ] **Step 3b:** Plan 3's person page now shows the `anh` photo through `fileUrl('media', anh)` (initials when missing).
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat(main): read-only church-file protocol, file list, cached thumbnails`.

### TASK 2: DOCUMENTS PAGE (CARD VIEW, TABLE VIEW, SEARCH, OPEN, DRAG IN)

**Files:**

- Create: `src/renderer/pages/DocumentsPage.svelte`
- Modify: `src/main/files.ts` (`copyIn`), `src/preload/index.ts` (`pathForFile` via `webUtils.getPathForFile`), `src/shared/api.ts`, `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/main/copy-in.test.ts`, `tests/e2e/documents.spec.ts`

**Interfaces:**

- Produces: bridge `copyIn(paths: string[], group: string): Promise<string[]>` (copies into `Tài liệu/<group>/`, never overwrites: `<name> (2).<ext>`; refuses folders; logs `Thêm tài liệu: <names>`); `pathForFile(f: File): string`. Page id `documents` (`Tài liệu`).

- [ ] **Step 1: Write the failing tests:** `copyIn` of `a.pdf` twice → `a.pdf`, `a (2).pdf`, original bytes unchanged; e2e: Card view shows a preview, name and date for each file; Table view columns Tên, Loại, Nhóm, Dung lượng, Ngày sửa, each sortable (click header twice reverses); search `bien ban` (no accents) filters by name; group chips per subfolder plus `Tất cả`; double-click opens the file (stub `shell.openPath` in the test build and assert the call); the view choice is remembered (`settingsStore` key `documents.view`); a `.docx` card shows its type icon.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Drop zone over the whole page; the target group is the current chip (`Tất cả` → root). Fake church: 25 files in 3 groups (`Thư gửi`, `Giấy tờ`, `Mẫu đơn`): small PDFs (the script runs under plain Node, so it writes one tiny valid one-page PDF from a byte constant), PNGs, and one `.docx`.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: documents page with card and table views`.

### TASK 3: BIÊN BẢN RULES AND "THÊM BIÊN BẢN TỪ ẢNH"

**Files:**

- Create: `src/core/bienban.ts`, `src/main/pdf.ts`
- Modify: `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`
- Test: `tests/core/bienban.test.ts`, `tests/main/pdf.test.ts` (runs under Electron via Playwright `_electron`, since it needs `BrowserWindow`)

**Interfaces:**

- Produces:
  - `bienban.ts`: `BB_DIR = 'Tài liệu/Biên bản'`; `bbBase(month: string /* YYYY-MM */): string` → `2026-03 Biên bản họp BCS`; `type BBItem = { month: string; pdf?: string; note?: NoteRec }`; `listBienBan(files: { rel: string }[], notes: NoteRec[]): BBItem[]` (by month, oldest first; ignores names not starting `YYYY-MM `); `parseBBNote(body): { summary: string; decisions: string[]; todo: { text: string; done: boolean }[] }` from headings `## Tóm tắt`, `## Quyết định` (list items), `## Việc cần làm` (`- [ ]` / `- [x]`); `newBBNote(month): { data: { thang: month }; body }` with the 3 empty headings.
  - `pdf.ts`: `photosToPdf(images: string[], outAbs: string): Promise<void>` — a hidden `BrowserWindow` (no node, `contextIsolation`), loads a generated page with one image per A4 page (`object-fit: contain`, `image-orientation: from-image`), `printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'none' } })`, writes atomically; refuses when `outAbs` exists.
  - Bridge: `pickPhotos(): Promise<string[]>` (open dialog, images only); `makeBienBan(month, photos: string[]): Promise<void>` (PDF + empty note if none; error `exists` when that month's PDF exists; log `Thêm biên bản <YYYY-MM>`).

- [ ] **Step 1: Write the failing tests:** `listBienBan` pairs `2026-03 … .pdf` with `2026-03 … .md`, keeps a PDF-only month and a note-only month; `parseBBNote` reads 2 decisions and a todo with `done true`; `photosToPdf` of 3 fixture JPEGs (one with EXIF orientation 6) gives a PDF with 3 pages (count `/Type /Page` objects) whose page 2 is portrait (`/MediaBox` A4 portrait; the rotated image fits the page height); calling it again on the same path → `exists`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: biên bản rules and PDF from photos`.

### TASK 4: BIÊN BẢN VIEWER, QUYẾT ĐỊNH LỚN, STRONG DELETE

**Files:**

- Create: `src/renderer/pages/BienBanPage.svelte`, `src/renderer/pages/DecisionsPage.svelte`
- Modify: `src/main/files.ts` (`trashBienBan`), `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/e2e/bienban.spec.ts`

**Interfaces:**

- Produces: page ids `bienban` (arg = `YYYY-MM`, default newest) and `decisions` (`Quyết định lớn`); bridge `trashBienBan(month, confirm: string): Promise<void>` (requires `confirm === month`; moves both files to the OS recycle bin with `shell.trashItem`; logs `Xoá biên bản <YYYY-MM>`).

- [ ] **Step 1: Write the failing e2e test:**
  - Carousel: the PDF (built-in viewer in an `<iframe src=church-file://…>`) and the note side by side; `◀` / `▶` and the `←` / `→` keys go to the previous/next month that exists; the year strip lists every year, clicking `2024` jumps to its newest month; the note's three sections are editable in place and saved with `saveNote`.
  - `Thêm biên bản` asks the month (default this month) and the photos (reorderable with ▲▼), then shows the new month.
  - Quyết định lớn lists every decision with its month, oldest first, each linking to its biên bản; a search box filters them.
  - `Xoá biên bản` is inside a `Khác` menu; it asks to type the month (`2026-03`) and keeps the button disabled until it matches; afterwards the files are gone from the vault and the log has one line.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Fake church: biên bản for 2024-01 … 2026-11 (35 months, a few missing), notes with 1–3 decisions and todos.
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: biên bản carousel, Quyết định lớn, guarded delete`.
