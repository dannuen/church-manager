# Vault App, Plan 1: Foundation + Dashboard Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new Electron + TypeScript app that opens a church package, reads its markdown vault fast (cache + watch), writes notes safely with a change log, and shows the 3 × 2 modular dashboard shell with one live tile (people count).

**Architecture:** `src/core/` holds pure TypeScript with no Node or Electron imports (frontmatter, dates, links, layout), so the later Obsidian plugin can share it. `src/main/` (Electron main process, Node APIs) owns the file system: the package, the vault store, the watcher, the writer, the settings. `src/renderer/` (Svelte 5) is the UI and talks to main only through a typed preload bridge.

**Tech Stack:** Node 26, Electron (latest), electron-vite, TypeScript (strict), Svelte 5, `yaml` (frontmatter), Vitest (unit), `@playwright/test` with `_electron` (one smoke test).

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md`

**This is plan 1 of 10.** Each later plan is written when the one before it ships:
2 People + Lists · 3 Families + Chi phái · 4 Ministries + Ban Chấp sự · 5 Care · 6 Money · 7 Documents + Biên bản · 8 History + Photo Album · 9 Roster display · 10 Handover + `AGENTS.md`/`Vault map.md`. Calendar, the roster engine, the Obsidian setup and AI skills come after these (spec §8).

**App folder (planner's call):** a new git repo at `F:\Church Manager App\`, apart from the old Python app. Paths below are relative to it.

## Global Constraints

- Windows PC app; offline; no server, no account.
- `src/core/**` imports nothing from `node:*`, `electron` or the renderer. A lint test enforces it (Task 1).
- Money is a whole number of dong (integer), never a float. (No money code in this plan; the rule holds for all.)
- Vietnamese text everywhere, UTF-8, NFC. All UI words are Vietnamese.
- Dates are optional, partial (year, or year-month) or unknown (`?`). Editable and removable.
- Every change the app makes writes a line to `Vault/_log/YYYY-MM.md`. Never private text in the log.
- Private notes never go in a church package; they live in the Hub (`<Hub>/private/<church id>/`).
- Git-friendly: the app never rewrites a file it did not change; it keeps key order and line endings; caches and previews stay out of the vault.
- Dashboard: one screen, no page scroll, 3 columns × 2 rows; a tile is 1–3 wide, 1–2 tall; it grows only into empty cells; no dragging (click buttons); undo; "Reset to default"; at most 3 across.
- Speed target: 1,000 person files loaded in under 1 s (warm); checking for changes is incremental (by mtime + size).
- Never use the real church copies or the user's real vaults for development. Use the fake church (Task 7) in a temp folder outside OneDrive.

## Review Focus

1. A file edited outside the app with broken YAML: the app shows it with a warning, never crashes, and refuses to overwrite it. (Tests in Task 2 and Task 6.)
2. Vietnamese file names in NFD form (from git or another OS): lookups and `[[links]]` still match. (Test in Task 4.)
3. A `git pull` that changes hundreds of files at once: the watcher sends one refresh, not hundreds. (Test in Task 8.)
4. A CRLF file: an untouched file stays byte-for-byte the same, and an edited one is written back with CRLF. (Tests in Task 2.)
5. A package path with spaces and Vietnamese letters (`Hội Thánh Tam Dân/Ảnh & Video`): it opens and resolves the media folder. (Test in Task 9.)

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `electron.vite.config.ts`, `vitest.config.ts`, `.gitignore`, `src/main/index.ts`, `src/preload/index.ts`, `src/renderer/index.html`, `src/renderer/main.ts`, `src/renderer/App.svelte`, `tests/core-purity.test.ts`, `README.md`

**Interfaces:**
- Produces: scripts `npm run dev`, `npm run build`, `npm test` (vitest run), `npm run e2e` (playwright).

- [ ] **Step 1:** `git init` in `F:\Church Manager App\`. Scaffold with electron-vite's Svelte + TypeScript template, then trim the demo content. `App.svelte` shows the text `Church Manager`.
- [ ] **Step 2: Write the failing test** `tests/core-purity.test.ts`:

```ts
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
test('src/core imports no node, electron or renderer code', () => {
  const dir = 'src/core'
  for (const f of readdirSync(dir).filter(f => f.endsWith('.ts'))) {
    const text = readFileSync(join(dir, f), 'utf8')
    expect(text).not.toMatch(/from ['"](node:|fs|path|electron|\.\.\/(main|renderer|preload))/)
  }
})
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL (no `src/core` folder). Create `src/core/index.ts` (empty export). Run it again. Expected: PASS.
- [ ] **Step 4:** Run `npm run build`. Expected: exit 0. `npm run dev` opens a window showing `Church Manager`.
- [ ] **Step 5:** `.gitignore`: `node_modules/`, `out/`, `dist/`, `.tmp/`. Commit: `chore: scaffold Electron + TypeScript + Svelte app`.

### Task 2: Frontmatter read and write (`src/core/note.ts`)

**Files:** Create `src/core/note.ts`. Test `tests/core/note.test.ts`.

**Interfaces:**
- Produces:
  - `type Note = { data: Record<string, unknown>; body: string; raw: string; eol: '\n' | '\r\n'; error?: string }`
  - `parseNote(raw: string): Note`. No frontmatter means `data = {}`. Broken YAML means `error` is set (a Vietnamese message), `data = {}`, and the body is everything after the closing `---`.
  - `serializeNote(old: Note | null, data: Record<string, unknown>, body: string): string`. It keeps the old key order, puts new keys after the old ones, and drops keys that are missing from `data`. It uses `old.eol`, or `\n` for a new file. If `data` and `body` deep-equal the old ones, it returns `old.raw` unchanged. It throws if `old.error` is set.

- [ ] **Step 1: Write the failing tests:**

```ts
test('untouched note returns raw byte-for-byte', () => {
  const raw = '---\r\nten: "Lê Văn An"\r\nb: 1\r\n---\r\nGhi chú\r\n'
  const n = parseNote(raw)
  expect(serializeNote(n, n.data, n.body)).toBe(raw)
})
test('edit keeps key order and CRLF, new key goes last', () => {
  const n = parseNote('---\r\nb: 1\r\na: 2\r\n---\r\nx\r\n')
  const out = serializeNote(n, { b: 1, a: 3, c: 4 }, n.body)
  expect(out).toBe('---\r\nb: 1\r\na: 3\r\nc: 4\r\n---\r\nx\r\n')
})
test('broken yaml sets error and refuses write', () => {
  const n = parseNote('---\nten: [oops\n---\nbody\n')
  expect(n.error).toBeTruthy()
  expect(n.body).toBe('body\n')
  expect(() => serializeNote(n, {}, 'x')).toThrow()
})
test('no frontmatter', () => {
  expect(parseNote('chỉ chữ\n')).toMatchObject({ data: {}, body: 'chỉ chữ\n' })
})
```

- [ ] **Step 2:** Run `npx vitest run tests/core/note.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement with `yaml`'s `parseDocument` (keeps the order). Edit the document in place so untouched keys keep their formatting.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): parse and write note frontmatter safely`.

### Task 3: Partial dates, age, school grade (`src/core/dates.ts`)

**Files:** Create `src/core/dates.ts`. Test `tests/core/dates.test.ts`.

**Interfaces:**
- Produces:
  - `type PartialDate = { y: number; m?: number; d?: number } | 'unknown'`
  - `parsePartialDate(s: string | null | undefined): PartialDate | { error: string }`. It accepts `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, `?`, empty or null (→ `'unknown'`), and dates with a slash (`12/05/1985`, `05/1985`). It rejects impossible dates (`2026-02-31`).
  - `formatPartialDate(p: PartialDate): string`. Gives `"1985"`, `"1985-05"`, `"1985-05-12"` or `"?"`.
  - `ageOn(birth: PartialDate, today: Date): number | null`. With a year only, it uses the year difference. With no day, it counts the birthday as the 1st of the month.
  - `type Grade = { kind: 'mamnon' } | { kind: 'grade'; n: number } | { kind: 'done' } | { kind: 'stopped'; n: number } | { kind: 'text'; text: string }`
  - `type GradeOverride = { shift: number } | { stopped: number } | { text: string }`
  - `schoolGrade(birthYear: number, today: Date, override?: GradeOverride): Grade | null`. It returns null if the age is 18 or more. The school-year start is the current year from September, otherwise last year. `n = start − birthYear − 5 + (shift ?? 0)`. `n < 1` gives `mamnon`, `n > 12` gives `done`, `stopped` gives `{kind:'stopped', n}`, and `text` passes through.
  - `gradeLabel(g: Grade): string`. Gives `"Mầm non"`, `"Lớp 7"`, `"Đã xong lớp 12"`, `"Nghỉ học (lớp 7)"`, or the text.

- [ ] **Step 1: Write the failing tests** (`today = new Date(2026, 10, 27)`):

```ts
expect(parsePartialDate('1985')).toEqual({ y: 1985 })
expect(parsePartialDate('12/05/1985')).toEqual({ y: 1985, m: 5, d: 12 })
expect(parsePartialDate('?')).toBe('unknown')
expect(parsePartialDate('2026-02-31')).toHaveProperty('error')
expect(ageOn({ y: 1985, m: 12, d: 1 }, today)).toBe(40)
expect(ageOn({ y: 1985 }, today)).toBe(41)
expect(gradeLabel(schoolGrade(2020, today)!)).toBe('Lớp 1')
expect(gradeLabel(schoolGrade(2014, today)!)).toBe('Lớp 7')
expect(gradeLabel(schoolGrade(2014, new Date(2026, 7, 31))!)).toBe('Lớp 6') // before September
expect(gradeLabel(schoolGrade(2022, today)!)).toBe('Mầm non')
expect(gradeLabel(schoolGrade(2009, today)!)).toBe('Đã xong lớp 12')
expect(gradeLabel(schoolGrade(2014, today, { shift: -1 })!)).toBe('Lớp 6')
expect(schoolGrade(2000, today)).toBeNull()
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the functions in `src/core/dates.ts`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): partial dates, age and Vietnamese school grade`.

### Task 4: Links and names (`src/core/links.ts`)

**Files:** Create `src/core/links.ts`. Test `tests/core/links.test.ts`.

**Interfaces:**
- Produces:
  - `nfc(s: string): string`, which is `s.normalize('NFC')`.
  - `noteName(relPath: string): string`. Gives the file name without `.md` and without folders, in NFC.
  - `extractLinks(text: string): string[]`. Gives the NFC target names of `[[Name]]`, `[[Name|alias]]` and `[[Folder/Name#h]]` (the name part only).
  - `renameLinks(text: string, oldName: string, newName: string): string`. It replaces the target in every form above and keeps aliases and headings. It matches in NFC.

- [ ] **Step 1: Write the failing tests:**

```ts
const nfd = 'Nguyễn Văn An'.normalize('NFD')
expect(noteName(`Người/${nfd}.md`)).toBe('Nguyễn Văn An')
expect(extractLinks(`cha: "[[${nfd}]]" và [[Lê Thị B|chị B]] [[Gia đình/Nhà An#Ghi chú]]`))
  .toEqual(['Nguyễn Văn An', 'Lê Thị B', 'Nhà An'])
expect(renameLinks('[[Lê Thị B|chị B]] [[Lê Thị B]]', 'Lê Thị B', 'Lê Thị Bình'))
  .toBe('[[Lê Thị Bình|chị B]] [[Lê Thị Bình]]')
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement with one regex over `\[\[([^\]|#]+)(#[^\]|]*)?(\|[^\]]*)?\]\]`, normalizing the text to NFC first.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): wikilink extract and rename, NFC-safe`.

### Task 5: Dashboard layout rules (`src/core/layout.ts`)

**Files:** Create `src/core/layout.ts`. Test `tests/core/layout.test.ts`.

**Interfaces:**
- Produces:
  - `type Tile = { module: string; col: 0 | 1 | 2; row: 0 | 1; w: 1 | 2 | 3; h: 1 | 2 }`
  - `type Layout = { tiles: Tile[] }`
  - `fits(layout: Layout, t: Tile, ignore?: number): boolean`. It checks that `col + w <= 3`, that `row + h <= 2`, and that the tile doesn't overlap any other tile except `ignore`.
  - `moveTile(l: Layout, i: number, dCol: -1 | 0 | 1, dRow: -1 | 0 | 1): Layout | null`
  - `resizeTile(l: Layout, i: number, w: Tile['w'], h: Tile['h']): Layout | null`. It grows only into empty cells.
  - `addTile(l: Layout, module: string): Layout | null`. Puts a 1 × 1 tile in the first empty cell, row by row.
  - `removeTile(l: Layout, i: number): Layout`
  - `DEFAULT_LAYOUT: Layout` = Người (col 0,row 0, 1×1), Thăm tuần này (col 1,row 0, 1×1), Tuần này (col 2,row 0, 1×2), Tài chính (col 0,row 1, 2×1). The module ids are `people`, `care-week`, `roster-week`, `money`.
  - All functions are pure and return a new layout, or null if the change is not allowed.

- [ ] **Step 1: Write the failing tests:**
  - `resizeTile(DEFAULT_LAYOUT, 0, 2, 1)` gives null, because the cell to the right is taken.
  - Remove tile 1, then `resizeTile(l, 0, 2, 1)` is not null.
  - `moveTile(DEFAULT_LAYOUT, 2, 1, 0)` gives null (it would go off the grid).
  - `addTile` on a full grid gives null.
  - `fits` rejects `w: 3` at `col: 1`.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the functions.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): dashboard grid layout rules`.

### Task 6: Vault store and safe writer (`src/main/vault.ts`, `src/main/writer.ts`)

**Files:** Create `src/main/vault.ts`, `src/main/writer.ts`. Test `tests/main/vault.test.ts`, `tests/main/writer.test.ts` (each uses a fresh `fs.mkdtemp` folder under `os.tmpdir()`).

**Interfaces:**
- Consumes: `parseNote`, `serializeNote` (Task 2); `nfc`, `noteName`, `renameLinks` (Task 4).
- Produces:
  - `type VaultFile = { rel: string /* posix, NFC */; mtimeMs: number; size: number; note: Note | null /* null for non-.md */ }`
  - `class VaultStore`:
    - `constructor(vaultDir: string)`
    - `load(): Promise<void>`. Walks the folder and skips `.obsidian/`, `.git/` and `.trash/`. Reads `.md` files with up to 32 at a time.
    - `refresh(): Promise<{ added: string[]; changed: string[]; removed: string[] }>`. Uses `stat` on every file and re-reads only files whose mtime or size changed.
    - `get(rel: string): VaultFile | undefined`. NFC lookup.
    - `list(folder: string): VaultFile[]`
    - `byName(name: string): VaultFile[]`. All notes with that name (there can be more than one).
    - `backlinks(name: string): string[]`. The rel paths that link to the name.
  - `writeNote(store: VaultStore, rel: string, data: Record<string, unknown>, body: string, logText: string, now?: Date): Promise<'written' | 'unchanged'>`:
    - It throws `Error('note_has_error')` if the existing note has `error`.
    - It writes to `rel + '.tmp'` and then renames, so the write is atomic.
    - It appends `- YYYY-MM-DD HH:mm · <logText>\n` to `_log/YYYY-MM.md`, creating the file if needed.
    - It updates the store.
  - `renameNote(store: VaultStore, oldRel: string, newRel: string, now?: Date): Promise<string[]>`. Renames the file, rewrites the links in every note that links to the old name (with `writeNote` and the log text `Đổi tên <old> → <new>`), and returns the changed rel paths.
  - `markOutsideEdits(store, changed: string[], now?: Date): Promise<void>`. Appends `- … · Sửa ngoài ứng dụng: [[name]]` for each changed `.md` that the app did not write itself in the last 5 s.

- [ ] **Step 1: Write the failing tests:**
  - `load` finds `Người/Lê Văn An.md` and skips `.obsidian/x.md`.
  - `refresh` after one file changes reports `changed: ['Người/Lê Văn An.md']` only, and re-reads only that file. Spy on the read function and expect 1 call.
  - A file saved with an NFD name is found by `get` with the NFC name.
  - `writeNote` on a broken-YAML note rejects with `note_has_error` and leaves the file byte-for-byte the same.
  - `writeNote` with the same data returns `'unchanged'`, and the file's mtime does not change.
  - `writeNote` adds a line matching `/^- 2026-11-27 14:05 · Thêm Lê Văn An$/m` to `_log/2026-11.md` (with `now = new Date(2026,10,27,14,5)`).
  - `renameNote` from `Người/Lê Thị B.md` to `Người/Lê Thị Bình.md` updates `[[Lê Thị B]]` in `Gia đình/Nhà B.md`.
- [ ] **Step 2:** Run `npx vitest run tests/main`. Expected: FAIL.
- [ ] **Step 3:** Implement the code.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(main): vault store with incremental refresh and safe writer with change log`.

### Task 7: Fake church + speed check (`scripts/fake-church.ts`)

**Files:** Create `scripts/fake-church.ts`. Test `tests/main/speed.test.ts`.

**Interfaces:**
- Consumes: `VaultStore` (Task 6).
- Produces:
  - `makeFakeChurch(dir: string, opts?: { people?: number; name?: string }): Promise<string>`. It makes a package and returns its path:
    - `<dir>/Hội Thánh <name>/Vault/` with the folders from spec §4.2 (`Người/`, `Gia đình/`, `Chi phái/`, `Ban ngành/`, `Ban Chấp sự/`, `Thăm viếng/`, `Tài chính/`, `Tài liệu/Biên bản/`, `Lịch sử/`, `Roster/`, `Danh sách/`, `_log/`, `_app/`)
    - `_app/church.json` (`{ "id": <uuid>, "name": <name>, "media": "../Ảnh & Video" }`, the `ChurchInfo` shape of Task 9) and `_app/layout.json` (`DEFAULT_LAYOUT` from Task 5)
    - `<dir>/Hội Thánh <name>/Ảnh & Video/`
    - `people` person files (default 1000) with Vietnamese names, frontmatter `ho_ten`, `gioi_tinh`, `ngay_sinh` (a mix of full dates, year-only and `?`). Duplicate names get ` (YYYY)`. It is seeded, so the output is the same every run.
  - The CLI is `npx tsx scripts/fake-church.ts <folder> [--people N]`. It refuses a folder whose path contains `OneDrive`.

- [ ] **Step 1: Write the failing test:** make 1,000 people in a temp folder, `load()` once (cold), then time a second `new VaultStore(...).load()`. Expect it to be `< 1000` ms and expect `list('Người').length` to be `1000`. Also check that `makeFakeChurch` rejects a path containing `OneDrive`.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the script with a seeded generator (mulberry32).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: fake church generator and 1,000-person speed check`.

### Task 8: Folder watcher (`src/main/watch.ts`)

**Files:** Create `src/main/watch.ts`. Test `tests/main/watch.test.ts`.

**Interfaces:**
- Consumes: `VaultStore.refresh`, `markOutsideEdits` (Task 6).
- Produces: `watchVault(store: VaultStore, onChange: (diff: { added: string[]; changed: string[]; removed: string[] }) => void, debounceMs = 300): () => void`. It uses `fs.watch(dir, { recursive: true })` and ignores `.git/`, `.obsidian/` and `*.tmp`. When events go quiet for `debounceMs`, it runs `refresh` once and calls `onChange` only if the diff is not empty. It returns a stop function.

- [ ] **Step 1: Write the failing test:** start the watcher, write 200 files in one burst, wait 1 s, and expect `onChange` to have been called once, with 200 added.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the watcher.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(main): debounced vault watcher`.

### Task 9: Package, Hub and settings (`src/main/package.ts`, `src/main/settings.ts`)

**Files:** Create `src/main/package.ts`, `src/main/settings.ts`. Test `tests/main/package.test.ts`.

**Interfaces:**
- Produces:
  - `type ChurchInfo = { id: string; name: string; media: string /* relative to Vault/, default "../Ảnh & Video" */ }` stored in `Vault/_app/church.json`.
  - `openPackage(dir: string): Promise<{ dir: string; vaultDir: string; mediaDir: string; info: ChurchInfo }>`. It throws `Error('not_a_package')` if `Vault/_app/church.json` is missing.
  - `createPackage(parentDir: string, name: string): Promise<string>`. It makes `Hội Thánh <name>/` with the folders from Task 7, a new `crypto.randomUUID()` id, and an empty `Ảnh & Video/`, and returns its path. It throws `Error('exists')` if the folder already exists, and `Error('onedrive')` if the path contains `OneDrive`.
  - `type Settings = { hubDir: string | null; lastChurch: string | null }` stored in `app.getPath('userData')/settings.json`, through `loadSettings(file): Promise<Settings>` and `saveSettings(file, s): Promise<void>`.
  - The Hub folder holds `_app/churches.json`, an array of `{ id: string; name: string; dir: string; archived: boolean }`, and `_app/layouts/<church id>.json`. The functions are `hubChurches(hubDir)`, `hubAddChurch(hubDir, entry)`, `hubLayout(hubDir, id): Promise<Layout | null>` and `hubSaveLayout(hubDir, id, layout)`. The Hub also holds a `private/` folder, created empty.

- [ ] **Step 1: Write the failing tests:**
  - `createPackage(tmp, 'Tam Dân')`, then `openPackage`, returns `mediaDir` ending in `Hội Thánh Tam Dân\Ảnh & Video` (`path.resolve`), and that folder exists.
  - `openPackage` on a plain folder rejects with `not_a_package`.
  - `createPackage` under a path containing `OneDrive` rejects with `onedrive`.
  - Hub round trip: add a church, read it back, and save and read a layout.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the code.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(main): church package, Hub and settings`.

### Task 10: App shell: start screen, frame, grid, edit mode, people tile

**Files:**
- Modify: `src/main/index.ts`, `src/preload/index.ts`
- Create: `src/shared/api.ts` (the bridge types), `src/renderer/Start.svelte`, `src/renderer/Frame.svelte`, `src/renderer/Grid.svelte`, `src/renderer/modules/registry.ts`, `src/renderer/modules/PeopleTile.svelte`, `src/renderer/modules/Placeholder.svelte`, `src/renderer/theme.css`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: Tasks 2–9.
- Produces:
  - `window.church: ChurchApi` (in `src/shared/api.ts`):
    - `settings(): Promise<Settings>`
    - `pickHub(): Promise<string | null>`
    - `listChurches(): Promise<HubChurch[]>`
    - `createChurch(name: string): Promise<HubChurch>`. It asks for the parent folder.
    - `openChurch(id: string): Promise<{ info: ChurchInfo }>`
    - `layout(): Promise<Layout>`. The Hub layout, else `_app/layout.json`, else `DEFAULT_LAYOUT`.
    - `saveLayout(l: Layout): Promise<void>`. Saves to the Hub.
    - `resetLayout(): Promise<Layout>`
    - `count(folder: string): Promise<number>`
    - `onVaultChange(cb: (diff) => void): () => void`
  - The module registry is `registerModule({ id, title, tile: Component })`. Plan 1 registers `people` (shows `count('Người')` as a big number with the label `Người`). The other three use `Placeholder` with the title only.
- **Screens:**
  - **Start** (no Hub or no church): the Hub folder picker (`Chọn thư mục Hub`), the list of churches, `Tạo Hội Thánh mới`.
  - **Dashboard:**
    - The frame has a background layer, a left icon rail (Trang chủ + one icon per module, inert for now), and a top title band with the church name.
    - The grid is 3 × 2 CSS grid cells filling the window under the band. It has no scrollbars and the tiles never overflow (`overflow: hidden`).
    - Empty cells are transparent.
    - The theme uses CSS variables for gaps, insets and column widths (`--gap`, `--inset`, `--cols`). The styling stays plain for now.
  - **Edit mode** (button `Sửa bố cục`):
    - Each tile shows ◀ ▶ ▲ ▼ (move) and the size buttons `1×1 2×1 3×1 1×2 2×2 3×2`. Disabled when `fits` says no.
    - Each tile has ✕ (remove).
    - Toolbar: `Thêm ô` (a menu of modules not shown), `Hoàn tác` (undo stack, last 20), `Mặc định` (reset), `Xong` (save).
  - When the vault changes, the people tile updates without a reload.

- [ ] **Step 1: Write the failing e2e test** `tests/e2e/smoke.spec.ts`:
  - It makes a fake church (100 people) and a Hub in a temp folder, writes `settings.json` into a temp `userData`, and starts Electron with `--user-data-dir=<temp>`.
  - It opens the church and expects the text `Hội Thánh` in the title band, 6 grid cells, and a people tile showing `100`.
  - It writes one more person file and expects the tile to show `101` within 2 s.
  - It clicks `Sửa bố cục`, removes a tile, clicks `Hoàn tác`, and expects 4 tiles again.
- [ ] **Step 2:** Run `npm run build && npm run e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement the IPC handlers in main and the bridge in preload, using `contextIsolation: true` and `nodeIntegration: false`. Then build the renderer screens above.
- [ ] **Step 4:** Run `npm test && npm run build && npm run e2e`. Expected: all PASS.
- [ ] **Step 5:** Commit: `feat: app shell with start screen, dashboard grid, edit mode and live people tile`.
