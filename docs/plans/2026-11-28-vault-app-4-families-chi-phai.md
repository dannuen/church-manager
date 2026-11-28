# Vault App, Plan 4: Families + Chi phái Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Families (one household note with address, a dated Chi phái, members with roles and dates, shared notes, a Hub private note) and Chi phái (a note with a dated Trưởng Chi phái; families and people gathered by the app), each with their pages, and the person page showing current and past families.

**Architecture:** Pure rules in `src/core/families.ts` and `src/core/chiphai.ts` read `NoteRec`s from `Gia đình/`, `Chi phái/` and `Người/`. Links are stored once (a family points to its Chi phái and to its members); every reverse view is computed. Writes go through plan 3's bridge (`createNote`, `saveNote`, `saveMany`).

**Tech Stack:** as plan 3. No new package.

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§5 Membership history, §6.3, §6.4). Builds on plan 3 (`2026-11-28-vault-app-3-people-lists.md`): `NoteRec`, `str`, `arr`, `linkName`, `linkTo`, `useNotes`, `go`, `PersonName`, `PrivateNote`, `parsePerson`, `ageAndGrade`, `isInside`, `readList`.

**Style:** coding only, styled later by design step D3 (`docs/plans/2026-11-28-design-steps.md`); plain markup with `theme.css` variables only.

## Global Constraints

- Plan 1 and plan 3 Global Constraints hold.
- A family's Chi phái is REQUIRED: a family cannot be saved without one.
- Past links are kept with start and end dates, never overwritten or deleted: family membership (`tu`/`den`), a family's Chi phái, Trưởng Chi phái.
- No family photo. A family private note lives in the Hub (`PrivateNote` with rel `Gia đình/<tên>.md`).
- Family roles come from `Danh sách/Vai trò gia đình.md` (plan 3).

## Review Focus

1. A person who is a current member of two families (an Obsidian edit): both family pages show them, and the person page shows a warning "Đang ở 2 gia đình" with both links. (Test in Task 1.)
2. A family file whose Chi phái link points to a Chi phái note that doesn't exist: the family shows "Chi phái chưa có ghi chú" and is counted under that name, never dropped. (Test in Task 1.)
3. Renaming a family or Chi phái from the app: every `[[link]]` follows (plan 1 `renameNote`). (Test in Task 3.)
4. A family with every member ended (`den` set): it shows under `Gia đình cũ`, not in the count. (Test in Task 1.)
5. A church person living alone with no family: listed under "Chưa có gia đình" with a one-click one-person family. (Test in Task 3.)

---

### Task 1: Family and Chi phái rules

**Files:**
- Create: `src/core/families.ts`, `src/core/chiphai.ts`
- Test: `tests/core/families.test.ts`, `tests/core/chiphai.test.ts`

**Interfaces:**
- Produces:
  - Family file `Gia đình/<ten>.md`, keys in order: `ten` (e.g. `Gia đình Trần Văn Hùng`), `dia_chi`, `chi_phai: [{ ten: '[[Chi phái 3]]', tu, den? }]`, `thanh_vien: [{ nguoi: '[[Trần Văn Hùng]]', vai: 'Chủ hộ', tu?, den? }]`. Body = shared notes (the family's situation).
  - Chi phái file `Chi phái/<ten>.md`: `ten`, `truong: [{ nguoi: '[[…]]', tu, den? }]`. Body = notes.
  - `type Family = { rec: NoteRec; name: string; address: string; chiPhai: string | null; members: Member[]; past: Member[]; ended: boolean }`; `type Member = { person: string; role: string; since?: string; until?: string }`.
  - `parseFamily(rec): Family` (current = entries without `den`; `ended` when no current member).
  - `familiesOf(person: string, families: Family[]): { current: Family[]; past: Family[] }`.
  - `notYetBelievers(f: Family, people: Map<string, Person>): string[]` — members whose group is `ngoai` or `dang_den`.
  - `withoutFamily(people: Person[], families: Family[]): Person[]` — Inside people in no current family.
  - `addMember(data, person, role, since)`, `endMember(data, person, until)`, `moveChiPhai(data, chiPhai, since)` → new data; history kept.
  - `chiphai.ts`: `type ChiPhai = { rec?: NoteRec; name: string; leader: string | null; leaders: { person: string; since?: string; until?: string }[] }`; `gatherChiPhai(cps: NoteRec[], families: Family[]): { cp: ChiPhai; families: Family[]; people: string[] }[]` (includes names that only appear as links, with `rec` undefined); `setLeader(data, person, since)`.

- [ ] **Step 1: Write the failing tests:** a family with members `[A Chủ hộ, B Vợ, C Con den 2025]` → `members` A, B; `past` C. `familiesOf('C')` → current [], past [that family]. Person in two families → `current.length === 2`. A family pointing to `[[Chi phái 9]]` with no file → `gatherChiPhai` has an entry `name 'Chi phái 9'`, `rec undefined`. `moveChiPhai(..., 'Chi phái 2', '2026-11')` closes the old entry with `den: '2026-11'` and appends; length grows by 1. All-ended family → `ended true`.
- [ ] **Step 2:** Run `npx vitest run tests/core/families.test.ts tests/core/chiphai.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement (pure).
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): family and Chi phái rules with dated history`.

### Task 2: Fake church families

**Files:**
- Modify: `scripts/fake-church.ts`, `src/main/package.ts` (`createPackage` makes `Chi phái/Chi phái 1.md` so a first family can be saved)
- Test: `tests/main/fake-families.test.ts`

- [ ] **Step 1: Write the failing test:** a 1,000-person fake church has 8 Chi phái notes (`Chi phái 1` … `Chi phái 8`, each with a `truong`), between 250 and 450 families, every Inside person in exactly one current family, at least 20 families with a past member, every family `chi_phai` non-empty.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement with the existing seeded `mulberry32` (households of 1–6, roles from the role list, shared address).
- [ ] **Step 4:** Run it, plus `tests/main/speed.test.ts` (still under 1 s warm). Expected: PASS.
- [ ] **Step 5:** Commit `feat(scripts): fake families and Chi phái`.

### Task 3: Family pages

**Files:**
- Create: `src/renderer/pages/FamiliesPage.svelte`, `src/renderer/pages/FamilyPage.svelte`, `src/renderer/components/FamilyForm.svelte`
- Modify: `src/renderer/modules/registry.ts`, `src/renderer/pages/PersonPage.svelte`, `src/renderer/components/PersonForm.svelte`
- Test: `tests/e2e/families.spec.ts`

**Interfaces:**
- Produces: page ids `families`, `family` (arg = family note name). `FamilyForm` props `{ data, body, onSave, onCancel }`.

- [ ] **Step 1: Write the failing e2e test:**
  - Families page shows the family count (current families only) and a search box; `Lập gia đình mới` asks name, Chi phái (required: `Lưu` disabled until chosen), address, first member + role → file created with those keys.
  - Family page member table columns: Họ tên, Vai trò, Tuổi, Lớp, Trạng thái; a line "Chưa tin Chúa: <names>" when any; `Thêm thành viên`, `Rời gia đình` (asks a date; the row moves to `Thành viên cũ`), `Đổi Chi phái` (asks a date).
  - Person page shows `Gia đình` with the current family link and `Gia đình trước đây`; when in a family, the person form hides its own address field and shows the family address.
  - "Chưa có gia đình" section lists Inside people with no family; `Lập gia đình một người` creates `Gia đình <Họ tên>` with that person as `Chủ hộ` after a Chi phái is picked.
  - Renaming a family updates links in every note.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Family private note uses `PrivateNote` with `rel = 'Gia đình/<tên>.md'`. Log texts: `Lập gia đình: [[<tên>]]`, `Thêm thành viên [[<người>]] vào [[<gia đình>]]`, `[[<người>]] rời [[<gia đình>]]`, `Đổi Chi phái [[<gia đình>]] → [[<chi phái>]]`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): families pages, membership with dates`.

### Task 4: Chi phái pages

**Files:**
- Create: `src/renderer/pages/ChiPhaiListPage.svelte`, `src/renderer/pages/ChiPhaiPage.svelte`
- Modify: `src/renderer/modules/registry.ts`
- Test: `tests/e2e/chiphai.spec.ts`

**Interfaces:**
- Produces: page ids `chiphai-list`, `chiphai` (arg = name).

- [ ] **Step 1: Write the failing e2e test:** the list shows each Chi phái with its Trưởng, family count and people count (current members only); the Chi phái page has two views, `Theo gia đình` (families with members) and `Theo người` (columns Họ tên, Tuổi, Sinh nhật, Lớp, Trạng thái; sortable by each); `Đổi Trưởng Chi phái` asks person + date and keeps the old one under `Các Trưởng trước`; `Thêm Chi phái` creates a note.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement with `gatherChiPhai`. A Chi phái with no note (only links) shows a `Tạo ghi chú` button.
- [ ] **Step 4:** Run it and `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): Chi phái pages with family and person views`.
