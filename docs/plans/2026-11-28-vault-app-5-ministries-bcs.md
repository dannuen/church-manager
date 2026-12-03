# Vault App, Plan 5: Ministries (Ban ngành) + Ban Chấp sự Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Age and functional ministries with stored membership, roles, an age-based suggestion and a new-year "out of range" alert with Move; and Ban Chấp sự terms with positions, "New term", the "Nhiệm kỳ sắp hết" reminder, the deacon mark everywhere, and "Các đời Chấp sự".

**Architecture:** Pure rules in `src/core/ministries.ts` and `src/core/bcs.ts`. Ministry membership is stored on the person (`ban_nganh`, dated), as spec §6.5 says; the ministry note holds only its own settings. Deacon terms are notes in `Ban Chấp sự/`. The `PersonName` component (plan 3) gains the deacon mark.

**Tech Stack:** as plan 3. No new package.

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§6.5, §6.6). Builds on plans 3–4: `NoteRec`, `useNotes`, `saveNote`, `saveMany`, `createNote`, `parsePerson`, `ageAndGrade`, `isInside`, `PersonName`, `go`, `registerModule`.

**Style:** coding only, styled later by design step D3 (`docs/plans/2026-11-28-design-steps.md`); plain markup with `theme.css` variables only.

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- Ministry membership and roles keep start/end dates; Move closes the old entry and opens a new one. Nothing is deleted.
- Age-ministry roles: Trưởng ban, Phó ban, Thư ký, Thủ quỹ, Ủy viên; no role = Ban viên. Functional ministries: only an optional Trưởng ban.
- Ban Chấp sự is not a status. A term (nhiệm kỳ) is 2 years by default, editable per term.
- BCS positions: always Thư ký, Thủ quỹ; optional Phó thư ký, Phó thủ quỹ, Phó thư ký 2, Phó thủ quỹ 2; everyone else Ủy viên. No Trưởng or Phó ban.
- The reminder shows from 1 month before a term's end date.

## Review Focus

1. A person of unknown age (`ngay_sinh: ?`): no suggestion, never in the out-of-range alert; can be added by hand. (Test in Task 1.)
2. Two age ministries with overlapping ranges (an edit): the suggestion lists both, the alert does not flag a member who fits their own ministry. (Test in Task 1.)
3. A term note missing Thư ký or Thủ quỹ: the BCS page shows "Chưa có Thư ký" / "Chưa có Thủ quỹ"; nothing breaks. (Test in Task 3.)
4. Two terms whose dates overlap (an edit): the current term is the one with the latest start that contains today; the page warns about the overlap. (Test in Task 3.)
5. The deacon mark on 1,000 names: the people table still renders under 200 ms. (Test in Task 4.)

---

### Task 1: Ministry rules

**Files:**
- Create: `src/core/ministries.ts`
- Test: `tests/core/ministries.test.ts`

**Interfaces:**
- Produces:
  - Ministry file `Ban ngành/<ten>.md`: `ten`, `loai` (`tuoi` | `chuc_nang`), `tuoi_tu`, `tuoi_den` (integers, age type only). Body = notes.
  - Person key `ban_nganh: [{ ten: '[[Ban Thanh niên]]', vai?, tu?, den? }]` (added after `chuc_vu` when the app writes it).
  - `ROLES_AGE = ['Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên']`; `ROLES_FUNCTIONAL = ['Trưởng ban']`; `DEFAULT_ROLE = 'Ban viên'`.
  - `type Ministry = { rec: NoteRec; name: string; kind: 'tuoi' | 'chuc_nang'; from?: number; to?: number }`.
  - `membersOf(m: Ministry, people: Person[]): { person: Person; role: string; since?: string }[]` (current entries).
  - `suggest(age: number | null, ministries: Ministry[]): Ministry[]` (age ministries whose range contains age; `[]` for null).
  - `outOfRange(m, people, today): Person[]` (current members of an age ministry whose age is known and outside `from..to`).
  - `joinMinistry(data, ministry, role, since)`, `leaveMinistry(data, ministry, until)`, `moveMinistry(data, from, to, date)`, `setRole(data, ministry, role, since)` → new data.

- [ ] **Step 1: Write the failing tests:** ministries Thiếu nhi 6–11, Thiếu niên 12–17, Thanh niên 18–35 (and Trung niên 30–55 for the overlap case): `suggest(16)` → [Thiếu niên]; `suggest(32)` → [Thanh niên, Trung niên]; `suggest(null)` → []. A member aged 18 in Thiếu niên → in `outOfRange`; a member with `ngay_sinh: ?` → not. `moveMinistry(…, 'Thiếu niên', 'Thanh niên', '2027-01')` → old entry `den: '2027-01'`, new entry `tu: '2027-01'`, the role reset to Ban viên.
- [ ] **Step 2:** Run `npx vitest run tests/core/ministries.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement (pure).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): ministry membership, suggestion and age alert`.

### Task 2: Ministry pages

**Files:**
- Create: `src/renderer/pages/MinistriesPage.svelte`, `src/renderer/pages/MinistryPage.svelte`
- Modify: `src/renderer/modules/registry.ts`, `src/renderer/pages/PersonPage.svelte`, `scripts/fake-church.ts`
- Test: `tests/e2e/ministries.spec.ts`

**Interfaces:**
- Produces: page ids `ministries`, `ministry` (arg = name).

- [ ] **Step 1: Write the failing e2e test:**
  - Ministries page lists age ministries (with range) and functional ones, each with its member count; `Thêm ban` asks name, kind, and the range for age kind.
  - Ministry page: member table (Họ tên, Vai trò, Tuổi); `Thêm người`; per row `Đổi vai trò`, `Rời ban`; the range is editable (`Sửa độ tuổi`).
  - On an age ministry with an 18-year-old in Thiếu niên: the alert "1 người không còn trong độ tuổi" lists them with a `Chuyển` button that moves them to the suggested ministry (or asks which, when 2 match) and writes one log line `Chuyển [[<người>]] từ [[Thiếu niên]] sang [[Thanh niên]]`.
  - Person page: section `Ban ngành` with current memberships and roles; when the person has an age but no age ministry, the line "Gợi ý: <ban>" with a `Thêm vào ban` button.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. The fake church gets 5 age ministries (Thiếu nhi 6–11, Thiếu niên 12–17, Thanh niên 18–35, Trung niên 36–59, Cao niên 60–120), 2 functional ones (Ban Âm nhạc, Ban Tiếp tân), memberships for 80 % of Inside people with a known age, and 3 deliberately out-of-range members.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat: ministry pages with suggestion and Move`.

### Task 3: Ban Chấp sự rules and pages

**Files:**
- Create: `src/core/bcs.ts`, `src/renderer/pages/BcsPage.svelte`, `src/renderer/pages/BcsHistoryPage.svelte`, `src/renderer/modules/BcsTile.svelte`
- Modify: `src/renderer/modules/registry.ts`, `scripts/fake-church.ts`
- Test: `tests/core/bcs.test.ts`, `tests/e2e/bcs.spec.ts`

**Interfaces:**
- Produces:
  - Term file `Ban Chấp sự/Nhiệm kỳ <YYYY>-<YYYY>.md`: `ten`, `tu` (`YYYY-MM`), `den` (`YYYY-MM`), `thanh_vien: [{ nguoi: '[[…]]', vi_tri }]`. Body = notes.
  - `POSITIONS_REQUIRED = ['Thư ký', 'Thủ quỹ']`; `POSITIONS_OPTIONAL = ['Phó thư ký', 'Phó thủ quỹ', 'Phó thư ký 2', 'Phó thủ quỹ 2']`; default `Ủy viên`.
  - `type Term = { rec: NoteRec; name: string; from: string; to: string; members: { person: string; position: string }[] }`.
  - `currentTerm(terms, today): { term: Term | null; overlap: boolean }`.
  - `endingSoon(term, today): boolean` (today ≥ `to` − 1 month and today < `to`).
  - `missingPositions(term): string[]`.
  - `nextTerm(term, years = 2): { name: string; data: Record<string, unknown> }` (same members and positions, `tu` = old `to`, `den` = `tu` + years).
  - `deaconSets(terms, today): { current: Set<string>; former: Set<string> }` (names; former = in a past term and not current).
  - `deaconHistory(terms): { person: string; terms: string[] }[]` (Các đời Chấp sự, newest term first).
  - Module `bcs` (title `Ban Chấp sự`): tile = current term name, members by position, the reminder line when `endingSoon`.

- [ ] **Step 1: Write the failing tests:** term `2025-01`–`2027-01`: `endingSoon` false on 2026-11-28, true on 2026-12-15, false on 2027-01-02; `nextTerm` → name `Nhiệm kỳ 2027-2029`, `tu '2027-01'`, `den '2029-01'`, same members; a term with no Thủ quỹ → `missingPositions` `['Thủ quỹ']`; overlapping terms → `overlap true`. E2E: `Nhiệm kỳ mới` creates the next term file and the page switches to it after its start date (simulate with a term that started last month); `Các đời Chấp sự` lists every person once with their terms.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Fake church: 3 terms (2021–2023, 2023–2025, 2025–2027) with 9–11 deacons each, some changing between terms.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: Ban Chấp sự terms, reminder and history`.

### Task 4: Deacon mark everywhere

**Files:**
- Create: `src/renderer/deacons.svelte.ts`
- Modify: `src/renderer/components/PersonName.svelte`, `src/renderer/pages/PersonPage.svelte`
- Test: `tests/e2e/deacon-mark.spec.ts`

**Interfaces:**
- Produces: `deacons.svelte.ts`: `deacons(): { current: Set<string>; former: Set<string> }` (derived from `useNotes('Ban Chấp sự')` and today; one shared derived value). `PersonName` adds class `deacon` + `title="Chấp sự"` for current deacons; the person page shows "Chấp sự (<term>)" for current, and a small "Từng là Chấp sự" line for former ones.

- [ ] **Step 1: Write the failing e2e test:** a current deacon's name has class `deacon` in the People table, a family member table and the Chi phái person view; a former deacon's page shows "Từng là Chấp sự" and their name has no `deacon` class in lists; filtering the 1,000-person People table still takes under 200 ms.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. The mark's look is a CSS hook only (`.deacon` with a `theme.css` variable); design step D3 styles it.
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): current deacons marked everywhere`.
