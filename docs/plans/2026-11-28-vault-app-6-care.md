# Vault App, Plan 6: Care / Thăm viếng Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visit log (one file per visit), a "Cần thăm" flag with a reason, a weekly rotation set in Settings (how many, people or families), the live "Thăm tuần này" dashboard tile, and visits shown on person and family pages.

**Architecture:** Pure rules in `src/core/care.ts` (pool, order, week plan). Visits are notes in `Thăm viếng/`; the flag sits on the person or family note. The rotation settings and the week's skips are per-church app settings kept in the Hub (they are the pastor's working state, not church records). This plan adds the Settings page (`Cài đặt`) that later plans extend.

**Tech Stack:** as plan 3. No new package.

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5 Week, §6.7). Builds on plans 3–4: `NoteRec`, `useNotes`, `createNote`, `saveNote`, `PrivateNote`, `PersonName`, `parsePerson`, `isInside`, `groupOf`, `parseFamily`, `familiesOf`, `readList` (`Loại thăm`), `registerModule`, `registerPage`.

**Style:** coding only, styled later by design step D3 (`docs/plans/2026-11-28-design-steps.md`); plain markup with `theme.css` variables only. The tile must fill whatever box it gets.

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- The week is Monday to Sunday; "this week" includes the coming Sunday.
- The pool is the Inside group plus Thân hữu. In family mode, a Thân hữu with no family counts as one.
- Order: flagged first, then whoever has gone longest since a visit; never visited comes before any visited.
- Logging a visit clears the flag unless the pastor ticks "Giữ đánh dấu". A logged visit moves them to the end of the line.
- The visit's shared note is short and goes in the vault; anything private goes in the Hub (`PrivateNote`).
- Visit kinds come from `Danh sách/Loại thăm.md`.

## Review Focus

1. A family visit in person mode: it counts as a visit for each current member; a person visit in family mode counts for their current family. (Test in Task 1.)
2. Rotation count larger than the pool (e.g. 5 per week, 3 people): shows 3, never repeats. (Test in Task 1.)
3. A visit file dated in the future or with a bad date: it's listed with a warning and ignored by the rotation. (Test in Task 1.)
4. Two visits on the same day to the same person: file names stay unique (`… (2).md`). (Test in Task 3.)
5. The week rolls over on Monday 00:00 while the app is open: the tile recomputes without a restart. (Test in Task 4.)

---

### Task 1: Care rules (`src/core/care.ts`)

**Files:**
- Create: `src/core/care.ts` (uses `weekOf` from `src/core/week.ts`, made in plan 3)
- Test: `tests/core/care.test.ts`

**Interfaces:**
- Produces:
  - Visit file `Thăm viếng/<YYYY-MM-DD> <tên>.md`: `ngay`, `tham` (`"[[person or family]]"`), `nguoi_di: ["[[…]]"]`, `loai`. Body = short shared note.
  - Flag on a person or family note: `can_tham: { ly_do: string, tu: 'YYYY-MM-DD' }` (absent = not flagged).
  - `type CareSettings = { perWeek: number; mode: 'nguoi' | 'gia_dinh'; skipped: Record<string, string> /* name → week key */ }`; `DEFAULT_CARE: CareSettings = { perWeek: 2, mode: 'nguoi', skipped: {} }`.
  - `type CareItem = { name: string; kind: 'nguoi' | 'gia_dinh'; flag?: { reason: string; since: string }; lastVisit: string | null }`.
  - `pool(people: Person[], families: Family[], mode): CareItem[]`.
  - `lastVisits(visits: NoteRec[], families: Family[], mode, today): { map: Map<string, string>; bad: string[] }` (bad = future or unparseable dates).
  - `order(items: CareItem[]): CareItem[]`.
  - `weekPlan(items, visits, settings, today): { suggestions: CareItem[]; done: string[]; target: number }` — `done` = items visited this week; `suggestions` = the first `target − done.length` of the ordered rest, skipping names whose `skipped` key equals this week's key.
  - `logVisitChanges(input: { date: string; target: string; with: string[]; kind: string; note: string; keepFlag: boolean }, targetRec: NoteRec): { visit: { rel, data, body }; target?: { rel, data, body } }` (target change = flag removed unless `keepFlag`).

- [ ] **Step 1: Write the failing tests:**
  - `order`: flagged B (since 2026-11-20) and flagged A (since 2026-11-25) come first as B, A; then never-visited C; then D (last 2026-05-01) before E (last 2026-10-01).
  - `weekPlan` with `perWeek 2`, one item visited on 2026-11-24 → `done.length 1`, `suggestions.length 1`; with `perWeek 5` and a pool of 3 → `suggestions.length` ≤ 3 − done, no duplicates.
  - Person mode: a visit to `[[Gia đình Trần Văn Hùng]]` sets `lastVisit` for both current members; family mode: a visit to `[[Trần Văn Hùng]]` sets it for his family.
  - A Thân hữu with no family appears as a `nguoi` item in family mode.
  - A visit dated `2027-01-01` (future) → in `bad`, ignored.
  - `logVisitChanges` with `keepFlag false` on a flagged person → target data without `can_tham`; with `true` → no target change.
- [ ] **Step 2:** Run `npx vitest run tests/core/care.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement (pure).
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): care pool, order and week plan`.

### Task 2: Per-church settings and the Settings page

**Files:**
- Modify: `src/main/settings.ts`, `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`
- Create: `src/renderer/pages/SettingsPage.svelte`, `src/renderer/churchSettings.svelte.ts`
- Test: `tests/main/church-settings.test.ts`, `tests/e2e/settings.spec.ts`

**Interfaces:**
- Produces:
  - Hub file `<Hub>/_app/settings/<church id>.json`.
  - `hubChurchSettings(hubDir, id): Promise<Record<string, unknown>>` (missing or broken → `{}`; broken file is never overwritten silently: it is renamed to `<id>.broken-<timestamp>.json` first and the page says so).
  - `hubSaveChurchSettings(hubDir, id, patch: Record<string, unknown>): Promise<void>` (shallow merge, atomic via `writeJson`).
  - Bridge: `churchSettings(): Promise<Record<string, unknown>>`, `saveChurchSettings(patch): Promise<void>`.
  - `churchSettings.svelte.ts`: `settingsStore` with `get<T>(key, fallback: T): T` and `set(key, value)`.
  - Page id `settings` (`Cài đặt`), section `Thăm viếng`: `Số lần thăm mỗi tuần` (1–20), `Tính theo` (`Người` / `Gia đình`). Later plans add sections here.

- [ ] **Step 1: Write the failing tests:** save `{ care: { perWeek: 3, mode: 'gia_dinh' } }` then read → same; a broken JSON file is moved aside, not overwritten; e2e: change `Số lần thăm mỗi tuần` to 3, restart the app, the field shows 3.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: per-church settings in the Hub, Settings page`.

### Task 3: Visit log, flag, and person/family sections

**Files:**
- Create: `src/renderer/pages/CarePage.svelte`, `src/renderer/components/VisitForm.svelte`, `src/renderer/components/VisitList.svelte`, `src/renderer/components/CareFlag.svelte`
- Modify: `src/renderer/pages/PersonPage.svelte`, `src/renderer/pages/FamilyPage.svelte`, `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/e2e/care.spec.ts`

**Interfaces:**
- Produces: page id `care` (`Thăm viếng`); `VisitForm` props `{ target?: string; onDone(): void }` (date defaults to today; target picker searches people and families; `Đi cùng` multi-pick; kind picker; short note; `Giữ đánh dấu` shown only when the target is flagged; a `PrivateNote` for the visit after it is saved); `VisitList` props `{ target: string }` (newest first); `CareFlag` props `{ rel: string }` (`Đánh dấu cần thăm` with reasons `Bệnh`, `Mới đến`, `Ngưng nhóm`, or free text; `Bỏ đánh dấu`).

- [ ] **Step 1: Write the failing e2e test:**
  - Flag `Nguyễn Văn An` with reason `Bệnh` → the file has `can_tham.ly_do 'Bệnh'`; the Care page `Cần thăm` list shows him with the reason.
  - `Ghi lần thăm` for him today, kind `Bệnh viện`, note `Cầu nguyện chung` → `Thăm viếng/2026-11-28 Nguyễn Văn An.md` created; his flag is gone; his page `Các lần thăm` shows it first; a second visit the same day creates `… (2).md`.
  - The family page shows visits to the family and to its members, newest first.
  - Log line `Ghi lần thăm [[Nguyễn Văn An]]`; the private visit note never appears in the vault.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Fake church: 300 visits spread over 2 years and 12 flags.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat: visit log and Cần thăm flag`.

### Task 4: The "Thăm tuần này" tile

**Files:**
- Create: `src/renderer/modules/CareWeekTile.svelte`
- Modify: `src/renderer/modules/registry.ts` (`care-week` uses it; page `care`)
- Test: `tests/e2e/care-week.spec.ts`

**Interfaces:**
- Consumes: `weekPlan`, `settingsStore.get('care', DEFAULT_CARE)`, `VisitForm`.

- [ ] **Step 1: Write the failing e2e test:** with `perWeek 2`, the tile shows progress `0/2` and two names (flagged first, with the reason); `Ghi lần thăm` beside a name opens `VisitForm` with that target; after saving, progress is `1/2` and that name leaves the list; `Để tuần sau` on a name replaces it with the next one and stores the skip for this week only; a clock moved to next Monday (inject `today` through a test hook `window.__today`) resets progress to `0/2` without restarting.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. The tile recomputes on vault change and every minute (cheap; one `weekPlan` call).
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): live Thăm tuần này tile`.
