# Vault App, Plan 9: History (Lịch sử Hội Thánh) + Photo Album Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The History page (the newest version as a full-markdown article with its video on top, "Viết bản mới", "Các bản cũ") and the Photo Album over `Ảnh & Video/` (grouped by year, then by subfolder or day, album covers, photo grid, full view with arrows).

**Architecture:** Markdown is rendered by `marked` with raw HTML escaped, wrapped in `src/renderer/markdown.ts` so every page renders the same way. Photos are scanned in main from the media folder (not the vault store); dates come from a pure EXIF reader in `src/core/exif.ts`; the scan result and thumbnails are cached in the Hub. Files reach the screen through plan 8's `church-file://`.

**Tech Stack:** as plan 3, plus ONE new package: `marked` (markdown to HTML, no dependencies). **The pastor must approve it before Task 1** (Claudian Team: the Orchestrator asks once).

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§6.10, §6.11). Builds on plans 3 and 8: `useNotes`, `createNote`, `saveNote`, `registerPage`, `go`, `fileUrl`, `thumb`, `church-file://`.

**Style:** coding only, styled later by design step D4 (`docs/plans/2026-11-28-design-steps.md`); plain markup with `theme.css` variables. The History article and album need a strong look; leave clear CSS hooks (`.article`, `.album-cover`, `.photo-grid`, `.viewer`) for design step D4.

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- Photos and the History video live in `Ảnh & Video/` next to the vault, never inside it.
- Preview images and the photo scan cache live in `<Hub>/cache/<church id>/`, never in the vault.
- One History file per version: `Lịch sử/Lịch sử - đến <năm>.md`, frontmatter `up_to: <năm>`, `video: <link or path in Ảnh & Video>`. Old versions are kept.
- The app fetches nothing from the internet. A web video link is shown as a button that opens the pastor's browser (`shell.openExternal`, http/https only).
- Raw HTML inside markdown is shown as text, never run.

## Review Focus

1. A History note containing `<script>` or `<img onerror=…>`: shown as text; nothing runs. (Test in Task 1.)
2. A media folder of 20,000 photos: the album opens from the cache in under 1 s on the second launch; the first scan shows progress and never blocks the window. (Test in Task 3.)
3. A photo with no EXIF date (a screenshot, a WhatsApp copy): it uses the file's modified date. HEIC files: counted and listed as "Chưa xem được loại ảnh này", not dropped silently. (Test in Task 2.)
4. A `video:` value that is a path outside the media folder (`../../x.mp4`) or a `javascript:` link: refused with a plain message. (Test in Task 4.)
5. "Viết bản mới" when the file for that year exists: it asks for another year; nothing is overwritten. (Test in Task 4.)

---

### Task 1: Safe markdown rendering

**Files:**
- Create: `src/renderer/markdown.ts`
- Modify: `package.json` (add `marked` after approval)
- Test: `tests/renderer/markdown.test.ts`

**Interfaces:**
- Produces: `renderMarkdown(text: string, opts: { resolveLink(name: string): string | null; resolveImage(path: string): string | null }): string` — GitHub-flavoured markdown; raw HTML escaped; `[[Tên]]` and `[[Tên|chữ]]` become `<a data-note="Tên">chữ</a>` (pages turn clicks into `go('person' | …)`); `![[ảnh.jpg]]` and `![](path)` resolve through `resolveImage` (media files via `fileUrl('media', …)`), unknown → plain text; external links get `data-external` (click → `shell.openExternal` through a bridge `openExternal(url)` allowing only http/https).

- [ ] **Step 1: Write the failing tests:** `# Tiêu đề` → `<h1>`; `<script>alert(1)</script>` → contains `&lt;script&gt;` and no `<script`; `<img src=x onerror=alert(1)>` → escaped; `[[Nguyễn Văn An|anh An]]` → `<a data-note="Nguyễn Văn An">anh An</a>`; `[x](javascript:alert(1))` → no `href="javascript:`; a table and a task list render.
- [ ] **Step 2:** Run `npx vitest run tests/renderer/markdown.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement with `marked` (custom `renderer.html` that escapes; custom extension for wikilinks; link renderer that drops non-http(s), non-anchor URLs).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): safe markdown rendering with wikilinks`.

### Task 2: EXIF date reader (`src/core/exif.ts`)

**Files:**
- Create: `src/core/exif.ts`, `tests/fixtures/photos/` (4 tiny JPEGs: EXIF date, no EXIF, orientation 6, broken header; 1 PNG)
- Test: `tests/core/exif.test.ts`

**Interfaces:**
- Produces: `exifDate(head: Uint8Array): string | null` — reads `DateTimeOriginal` (else `DateTime`) from a JPEG's APP1 Exif block within the first 128 KB, returns `YYYY-MM-DDTHH:mm:ss`; `null` for PNG, missing or broken data; never throws.

- [ ] **Step 1: Write the failing test:** the 5 fixtures → `'2025-12-24T19:30:00'`, `null`, a date, `null`, `null`; both byte orders (`II` and `MM`) covered (make one fixture big-endian).
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement (pure, `DataView` over the bytes; bounds-checked).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): EXIF date reader`.

### Task 3: Photo scan, cache and the album

**Files:**
- Create: `src/main/photos.ts`, `src/core/albums.ts`, `src/renderer/pages/AlbumsPage.svelte`, `src/renderer/pages/AlbumPage.svelte`, `src/renderer/components/PhotoViewer.svelte`
- Modify: `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`, `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/core/albums.test.ts`, `tests/main/photos.test.ts`, `tests/e2e/albums.spec.ts`

**Interfaces:**
- Produces:
  - `type Photo = { rel: string /* in media */; date: string; size: number; mtimeMs: number; kind: 'image' | 'video' | 'unsupported' }`.
  - `scanPhotos(mediaDir, cacheFile, onProgress?: (n: number) => void): Promise<Photo[]>` — walks the media folder (`.jpg .jpeg .png .webp .gif` images, `.mp4 .webm .mov` videos, `.heic .heif` unsupported), reads EXIF only for new or changed files (cache `<Hub>/cache/<id>/photos.json` keyed by rel + mtime + size), date fallback = file mtime.
  - `albums.ts`: `type Album = { key: string; title: string; year: number; date: string; photos: Photo[] }`; `groupAlbums(photos: Photo[]): Album[]` — a photo in a subfolder belongs to the album named after its top subfolder (title = folder name, year = its earliest photo); a photo at the top level belongs to its day (`28/11/2026`); sorted newest first; `albumsByYear(albums): Map<number, Album[]>`.
  - Bridge: `photos(): Promise<Photo[]>` (with `church:photos-progress` events), `rescanPhotos()`.
  - Page ids `albums` (`Ảnh & Video`), `album` (arg = album key).

- [ ] **Step 1: Write the failing tests:** `groupAlbums` puts `Giáng Sinh 2025/a.jpg` and `Giáng Sinh 2025/b.jpg` in one album titled `Giáng Sinh 2025`, two top-level photos of different days in two albums titled by date; the second `scanPhotos` on 2,000 unchanged files reads no file contents (spy on the read function) and finishes under 300 ms; e2e: the albums page shows years, then album covers (first photo's thumbnail, title, count); the album shows a grid; clicking a photo opens the full view with `◀ ▶`, `←/→`, `Esc`; a video plays in the viewer; unsupported files are listed by count with their names.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. The scan runs in main without blocking (await between batches of 200 files). Fake church: 120 small generated images (solid-colour PNGs/JPEGs with EXIF dates written by the script from a byte template) in 4 subfolders plus loose files, and 1 tiny video fixture.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: photo album over Ảnh & Video with cached scan`.

### Task 4: History page

**Files:**
- Create: `src/core/history.ts`, `src/renderer/pages/HistoryPage.svelte`, `src/renderer/components/MarkdownEditor.svelte`
- Modify: `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/core/history.test.ts`, `tests/e2e/history.spec.ts`

**Interfaces:**
- Produces:
  - `history.ts`: `type HistoryVersion = { rec: NoteRec; upTo: number; video: string }`; `versions(notes: NoteRec[]): HistoryVersion[]` (newest `up_to` first; a file without `up_to` uses the year in its name, else goes last); `newVersion(latest: HistoryVersion | null, year: number): { rel: string; data; body }` (copies the newest body and video; `rel` = `Lịch sử/Lịch sử - đến <year>.md`); `videoSource(v: string): { kind: 'file'; rel: string } | { kind: 'web'; url: string } | { kind: 'bad' }` (`file` only for a relative path that stays inside the media folder; `web` only for http/https).
  - `MarkdownEditor` props `{ text: string; onSave(text: string): void; onCancel(): void }` (a text area with a live preview side by side, rendered with `renderMarkdown`).
  - Page id `history` (`Lịch sử Hội Thánh`).

- [ ] **Step 1: Write the failing tests:** `versions` orders `đến 2020`, `đến 2026`, `đến 2023` as 2026, 2023, 2020; `newVersion(…, 2027)` → rel `Lịch sử/Lịch sử - đến 2027.md` with the same body; `videoSource('Lịch sử/phim.mp4')` → file; `('../../x.mp4')` → bad; `('javascript:alert(1)')` → bad; `('https://youtu.be/x')` → web. E2E: the page shows the video (a `<video>` for a file; a `Xem video` button for a web link) above the article; `Sửa` opens the editor and saves; `Viết bản mới` asks the year (default this year), refuses an existing year, creates the copy and shows it; `Các bản cũ` lists older versions and opens one read-only.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Fake church: two versions (`đến 2020`, `đến 2025`) with headings, a photo embed, and a video path.
- [ ] **Step 4:** Run them and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: church history article with versions and video`.
