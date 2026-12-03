# Vault App, Plan 7: Money / Tài chính Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Monthly Thu/Chi totals (whole dong) with a note per month, one file per year, a graph with Thu and Chi bars plus two average lines and 4 remembered toggles, the live money tile, and a year-end report shown as a page and saved as `Tài chính/Báo cáo <năm>.md`.

**Architecture:** Pure rules in `src/core/money.ts` (parse, validate, averages, report text). The graph is one Svelte SVG component used by the page, the tile and the report. Toggles are a personal preference in the per-church Hub settings from plan 6.

**Tech Stack:** as plan 3. No new package (the chart is hand-written SVG).

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§2 money rule, §6.8). Builds on plans 3 and 6: `NoteRec`, `useNotes`, `createNote`, `saveNote`, `settingsStore`, `registerModule`, `go`.

**Style:** coding only, styled later by design step D3 (`docs/plans/2026-11-28-design-steps.md`); plain markup and `theme.css` variables (`--thu`, `--chi` colour hooks are added to `theme.css` with neutral values; design step D3 sets them).

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- Money is a whole number of dong (integer), never a float. Shown as `52.400.000 đ`.
- Monthly totals only; no line items.
- One file per year: `Tài chính/<năm>.md`; the 12 months' numbers in frontmatter; one `## Tháng N` heading per month in the body for its note.
- 4 toggles (Thu, Chi, TB Thu, TB Chi) are remembered.

## Review Focus

1. A number typed in Obsidian as `"52.400.000"` (string) or `52400000.5` (float): the string is read as 52400000; the float is shown with a warning and left out of totals; the app never rewrites it unless the pastor edits that month. (Test in Task 1.)
2. A month with no data: no bar, not counted in the averages (an average over months entered so far, not over 12). (Test in Task 1.)
3. The pastor's own text under a month heading (lists, links, more sub-headings `###`): editing one month's note leaves every other month's text byte-identical. (Test in Task 1.)
4. Typing `52,4tr` or a negative number: refused with "Hãy nhập số tiền bằng đồng, ví dụ 52400000". (Test in Task 2.)
5. A report saved twice: the second save overwrites only `Báo cáo <năm>.md` and logs once; the year file is untouched. (Test in Task 4.)

---

### Task 1: Money rules (`src/core/money.ts`)

**Files:**
- Create: `src/core/money.ts`
- Test: `tests/core/money.test.ts`

**Interfaces:**
- Produces:
  - Year file `Tài chính/<năm>.md`: frontmatter `nam: 2026`, `thang: { '01': { thu: 52400000, chi: 41200000 }, … }` (only months entered). Body: `## Tháng 1` … `## Tháng 12` with the notes.
  - `type MonthRow = { month: number; thu: number | null; chi: number | null; note: string; warn?: string }`.
  - `parseYear(rec: NoteRec): { year: number; rows: MonthRow[] /* 12 */ }`.
  - `parseDong(input: string): number | null` (accepts `52400000`, `52.400.000`, `52 400 000`; rejects decimals, letters, negatives).
  - `formatDong(n: number): string` → `52.400.000 đ`.
  - `averages(rows): { thu: number | null; chi: number | null }` (integer, `Math.round`, over months with a value).
  - `totals(rows): { thu: number; chi: number; balance: number }`.
  - `setMonth(data, body, month, thu: number | null, chi: number | null, note: string): { data; body }` — changes only that month's frontmatter entry and the text under its heading (up to the next `## ` heading; `###` stays inside).
  - `newYear(year): { data; body }` (12 empty headings).
  - `reportMarkdown(year, rows, lastYear: MonthRow[] | null): string` — headings `# Báo cáo tài chính <năm>`, `## Tổng kết` (Tổng thu, Tổng chi, Còn lại), `## Từng tháng` (a markdown table Tháng | Thu | Chi | Còn lại), `## Ghi chú các tháng` (each non-empty note under `### Tháng N`), `## So với năm <năm-1>` (only when last year has data: totals and the difference, in dong and %).

- [ ] **Step 1: Write the failing tests:**
  - `parseDong('52.400.000')` → 52400000; `parseDong('52,4tr')` → null; `parseDong('-5')` → null; `parseDong('1.5')` → null.
  - Frontmatter `thu: "52.400.000"` → 52400000; `thu: 52400000.5` → `null` with `warn`.
  - Rows with Thu in Jan 50,000,000 and Feb 60,000,000, nothing else → `averages.thu` 55,000,000.
  - `setMonth(…, 3, …)` on a body whose `## Tháng 2` holds `### Chi tiết\n- [[Ban Âm nhạc]]` → every byte outside `## Tháng 3`'s section unchanged.
  - `reportMarkdown(2026, rows, null)` has no `## So với năm 2025`; with last-year rows it has it.
- [ ] **Step 2:** Run `npx vitest run tests/core/money.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement (pure; integers only; no `parseFloat`).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): money rules in whole dong`.

### Task 2: Money page and the chart

**Files:**
- Create: `src/renderer/components/MoneyChart.svelte`, `src/renderer/pages/MoneyPage.svelte`
- Modify: `src/renderer/modules/registry.ts`, `src/renderer/theme.css`, `scripts/fake-church.ts`
- Test: `tests/e2e/money.spec.ts`

**Interfaces:**
- Produces: `MoneyChart` props `{ rows: MonthRow[]; show: { thu: boolean; chi: boolean; avgThu: boolean; avgChi: boolean }; compact?: boolean }` (SVG that fills its box; bars per month, dashed average lines, month labels `T1`…`T12`, a text table fallback for screen readers). Page id `money`.

- [ ] **Step 1: Write the failing e2e test:** year picker (years that have a file, plus `Năm mới`); a 12-row table where each month's Thu and Chi are edited in place (`Lưu` per row) with a note box; bad input shows the plain error and saves nothing; the 4 toggles `Thu`, `Chi`, `TB Thu`, `TB Chi` hide/show their marks and survive an app restart (`settingsStore` key `money.show`); the summary shows Tổng thu, Tổng chi, Còn lại.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Fake church: `Tài chính/2025.md` (12 months) and `Tài chính/2026.md` (Jan–Nov) with notes on 4 months. Log texts: `Sửa tài chính tháng <N>/<năm>`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat: money page with chart and remembered toggles`.

### Task 3: The money tile

**Files:**
- Create: `src/renderer/modules/MoneyTile.svelte`
- Modify: `src/renderer/modules/registry.ts` (`money` uses it)
- Test: `tests/e2e/money-tile.spec.ts`

- [ ] **Step 1: Write the failing e2e test:** in November 2026 (test hook `window.__today`) the tile shows Thu, Chi and Còn lại for Tháng 11 and a compact chart; a month with no data shows "Chưa nhập tháng 11" with a button `Nhập ngay` that opens the money page at that row; editing the year file from outside updates the tile within 2 s.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement with `MoneyChart compact`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): live money tile`.

### Task 4: Year-end report

**Files:**
- Create: `src/renderer/pages/MoneyReportPage.svelte`
- Test: `tests/e2e/money-report.spec.ts`

**Interfaces:**
- Produces: page id `money-report` (arg = year); a `Báo cáo năm` button on the money page.

- [ ] **Step 1: Write the failing e2e test:** the report page shows totals, the 12-month table, the chart (all 4 marks on), every month's note, and the comparison with 2025; `Lưu báo cáo` writes `Tài chính/Báo cáo 2026.md` equal to `reportMarkdown(…)`, with one log line `Lưu báo cáo tài chính 2026`; saving again with no change writes nothing (`unchanged`); the year file's bytes are unchanged.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. The saved file holds the text and table; the page adds the chart (a markdown file cannot hold the live chart; the file says `Xem biểu đồ trong ứng dụng Church Manager.`).
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: year-end money report`.
