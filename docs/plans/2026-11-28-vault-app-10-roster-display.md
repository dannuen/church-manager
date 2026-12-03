# Vault App, Plan 10: Roster display Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read every exported roster file in `Roster/` (markdown tables from the Church Roster tool), place each row in its week, and show it in a live "Tuần này" dashboard tile and a Roster page (week by week, or the whole file).

**Architecture:** A pure parser in `src/core/roster.ts` turns a roster note into sections, tables and dated rows; the week grouping reuses `weekOf` from plan 6. Display only: no editing, no engine (the rule-block engine comes later with the Calendar).

**Tech Stack:** as plan 3. No new package. Inline `**bold**` and `~~strike~~` are rendered by a tiny inline formatter (no full markdown).

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§6.12). Builds on plans 3 and 6: `NoteRec`, `useNotes`, `registerModule`, `go`, `weekOf` (plan 3), the `window.__today` test hook (plan 6).

**Style:** coding only, styled later by design step D5 (`docs/plans/2026-11-28-design-steps.md`); plain markup and `theme.css` variables. The tile fills whatever box it is given.

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- The year comes from frontmatter `year: 2026`. When the month goes backwards inside one file (12 → 01), the year goes up by 1.
- Any cell that looks like a date (`04/10`, `**04/10**`) puts its row in that week; the first date in the row wins.
- The nearest heading above a table is its section (LỄ 1, LỄ 2).
- Bold and strikethrough are shown as written; names are plain text.
- The app never writes into `Roster/` in this plan.
- The real samples in `D:\Obsidian\dannuenobsidianvault\Church Roster\` are read only. They contain real names: tests use anonymised copies (Task 1).

## Review Focus

1. A file with no `year:` (all 4 samples today): the year is taken from a 4-digit year in the file name; with none, the file shows "Thêm `year: 2026` vào đầu tệp này" and its rows are left out, never guessed. (Test in Task 2.)
2. A row whose first date cell is empty (`|  |  | 03/01 | …`): the next date cell in the row places it. (Test in Task 2.)
3. Callouts (`> [!AI] …`), Obsidian comments (`%% … %%`) and tables without any date: ignored for weeks, still shown in the whole-file view. (Test in Task 2.)
4. A table with a different column set in each quarter (`Organ` in Q1, `Keyboard` in Q2): each table keeps its own headers. (Test in Task 2.)
5. A new export overwrites a roster file while the app is open: the tile updates within 2 s. (Test in Task 4.)

---

### Task 1: Anonymised roster fixtures

**Files:**
- Create: `scripts/roster-fixtures.ts`, `tests/fixtures/roster/*.md`
- Modify: `scripts/fake-church.ts`

- [ ] **Step 1:** Write `scripts/roster-fixtures.ts <source folder> <out folder>`: for each `.md` it keeps frontmatter, headings, callouts, comments, table shapes, date cells, `**`/`~~` markers and `-` cells, and replaces every other non-empty cell with a fake name from a seeded list (same real name → same fake name within a file; `CS. ` prefix kept). It refuses an out folder inside the source folder.
- [ ] **Step 2:** Run it once: `npx tsx scripts/roster-fixtures.ts "D:\Obsidian\dannuenobsidianvault\Church Roster" tests/fixtures/roster`. Check by eye that no real name is left (grep 5 names from the source; expected: no match). Add `year: 2026` to the frontmatter of 2 fixtures and leave the others without it (both cases are needed).
- [ ] **Step 3:** The fake church copies `tests/fixtures/roster/*.md` into `Roster/`.
- [ ] **Step 4:** Commit `test: anonymised roster fixtures`.

### Task 2: Roster parser (`src/core/roster.ts`)

**Files:**
- Create: `src/core/roster.ts`, `src/core/inline.ts`
- Test: `tests/core/roster.test.ts`, `tests/core/inline.test.ts`

**Interfaces:**
- Produces:
  - `type RosterTable = { section: string; headers: string[]; rows: RosterRow[] }`; `type RosterRow = { cells: string[]; date: string | null /* YYYY-MM-DD */ }`.
  - `type Roster = { rec: NoteRec; title: string; year: number | null; yearFrom: 'frontmatter' | 'name' | null; tables: RosterTable[]; extra: string /* text outside tables, for the whole-file view */ }`.
  - `parseRoster(rec: NoteRec): Roster` — tables are GitHub pipe tables; `section` = the nearest heading text above (with its parent heading when the nearest is a level-2 under a level-1: `QUÍ 1/2026 › THÁNG 1`); a date cell matches `^\**~*(\d{1,2})/(\d{1,2})~*\**$`; rollover counts month decreases across the whole file in reading order.
  - `rowsInWeek(rosters: Roster[], week: { start: string; end: string }): { roster: Roster; table: RosterTable; row: RosterRow }[]`.
  - `inline.ts`: `inlineHtml(cell: string): string` — escapes HTML, then `**x**` → `<strong>`, `~~x~~` → `<s>`; nothing else.

- [ ] **Step 1: Write the failing tests** on the fixtures: the HDCT Quý 4 fixture with `year: 2026` → its `04/10` row dated `2026-10-04`, section `LỄ 1`; a file with rows `20/12`, `27/12`, `03/01` → `2026-12-20`, `2026-12-27`, `2027-01-03`; the 2027 fixture's first row (empty Thursday) dated `2027-01-03`; the band file's Q1 headers include `Organ`, Q2 headers include `Keyboard`; a file named without a year and no frontmatter → `year null`, every `date null`; `rowsInWeek` for 2026-11-23…29 returns the `29/11` row; `inlineHtml('**A** <b>')` → `<strong>A</strong> &lt;b&gt;`.
- [ ] **Step 2:** Run `npx vitest run tests/core/roster.test.ts tests/core/inline.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement (pure).
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): roster table reader with week placement`.

### Task 3: Roster page

**Files:**
- Create: `src/renderer/pages/RosterPage.svelte`
- Modify: `src/renderer/modules/registry.ts`
- Test: `tests/e2e/roster.spec.ts`

**Interfaces:**
- Produces: page id `roster` (arg = file name for the whole-file view; none = week view).

- [ ] **Step 1: Write the failing e2e test:** the week view shows `Tuần 23/11 – 29/11/2026` with `◀ ▶` and `Tuần này`; under it, each roster file that has rows that week, then each section, then a small table with that table's headers and the matching rows (bold/strike kept); a file with no year shows the plain fix message; `Xem cả tệp` shows every table and the text outside tables of one file, in order.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): roster page by week and whole file`.

### Task 4: The "Tuần này" tile

**Files:**
- Create: `src/renderer/modules/RosterWeekTile.svelte`
- Modify: `src/renderer/modules/registry.ts` (`roster-week` uses it; page `roster`)
- Test: `tests/e2e/roster-week.spec.ts`

- [ ] **Step 1: Write the failing e2e test:** with `window.__today = 2026-11-28`, the tile shows this week's rows grouped by section (Sunday rows first, then the others by date), each as `role: name` pairs from the headers; when nothing is planned it says "Tuần này chưa có lịch phân công"; overwriting a roster file from outside updates the tile within 2 s.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. When the rows do not fit the tile's box, show the first ones and `Xem tất cả`.
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): live Tuần này roster tile`.
