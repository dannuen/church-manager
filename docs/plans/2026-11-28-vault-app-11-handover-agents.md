# Vault App, Plan 11: Handover (Bàn giao) + `AGENTS.md` / `Vault map.md` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every vault carries an `AGENTS.md` and a `Vault map.md` generated from one schema, so any AI pointed at the folder knows the rules and file shapes; and a "Bàn giao" button copies the whole church package for the next pastor, checks that no Hub private text is inside, and keeps a read-only snapshot in the outgoing pastor's Hub.

**Architecture:** `src/core/schema.ts` is the single description of every folder and file shape built in plans 3–10; `src/core/agents.ts` turns it into the two markdown files. The handover runs in main (`src/main/handover.ts`): copy, scan, archive. A church opened from the archive is read-only: every write handler refuses.

**Tech Stack:** as plan 3. No new package.

**Spec:** `docs/specs/2026-11-27-markdown-vault-redesign-design.md` (§4.1, §4.3, §5 Handover, §7 AI). Builds on plans 1, 3–10 (file shapes), plan 1 `HubChurch`, `hubChurches`, `hubAddChurch`, `openPackage`, `refuseOneDrive`; plan 3 private notes; plan 6 Settings page.

**Style:** coding only, styled later by design step D5 (`docs/plans/2026-11-28-design-steps.md`); plain markup and `theme.css` variables.

## Global Constraints

- Full screen first (CONSTITUTION 14, added 2026-12-03): every new page and tile is built for a maximized window from 1280 to 3840 wide; it fills the width or sits centred, never stuck to the left. Each Task that adds a page adds it to `tests/e2e/fullscreen.spec.ts` in the same commit, and the Goal's test Done check includes that spec.
- Plan 1 and plan 3 Global Constraints hold.
- Handover = give the whole package (`Vault/` and `Ảnh & Video/`). It keeps `_log/`, the default layout (`_app/layout.json`) and `.obsidian/`.
- Private notes never reach a church folder or a handover. The handover stops if any private text is found in the copy.
- The outgoing pastor's archive is a snapshot copy listed in their Hub as "đã bàn giao" and opened read-only.
- `AGENTS.md` tells any AI: never open the Hub or its `private/` folder; follow the file shapes in `Vault map.md`; dates are partial; money is whole dong; write the change-log line; never edit `_app/` files.

## Review Focus

1. A private note sentence that the pastor also pasted into a person's shared notes: the scan finds it and stops, listing the file and the matching private note (by file name only, not the text). (Test in Task 3.)
2. A destination folder inside the package itself, inside OneDrive, or one that already exists: refused with a plain message before anything is copied. (Test in Task 3.)
3. A 5 GB media folder: progress is shown, the window stays responsive, and `Huỷ` stops and removes the half copy. (Test in Task 3.)
4. Any write attempted while an archive is open (save, create, rename, copy in, make biên bản, private note): refused with `read_only` and the plain message "Đây là bản lưu đã bàn giao, chỉ xem được." (Test in Task 4.)
5. `Vault map.md` edited by hand: "Cập nhật Vault map" shows that the file differs and replaces it only after a confirm; `AGENTS.md` likewise. (Test in Task 2.)

---

### Task 1: The schema (`src/core/schema.ts`)

**Files:**
- Create: `src/core/schema.ts`
- Test: `tests/core/schema.test.ts`

**Interfaces:**
- Produces: `type FieldSpec = { key: string; meaning: string; example: string }`; `type FileShape = { folder: string; name: string /* pattern */; purpose: string; fields: FieldSpec[]; body: string }`; `SCHEMA: FileShape[]` covering, with the exact keys the earlier plans fixed: person (`Người/<Họ tên>.md`), family, Chi phái, ministry, BCS term, visit, money year, money report, biên bản note, History version, roster file, the 4 list files; plus `FOLDERS: { folder: string; holds: string }[]` (spec §4.2) and `LOG_LINE = '- YYYY-MM-DD HH:mm · <what>'`.

- [ ] **Step 1: Write the failing test:** every key that `parsePerson`, `parseFamily`, `gatherChiPhai`, the ministry and BCS readers, `lastVisits`, `parseYear`, `parseBBNote`, `versions` and `parseRoster` read is listed in `SCHEMA` for its file (collect them by running each reader on the fake church and recording the keys it touched through a `Proxy` over `data`); every `FOLDERS` entry exists in a freshly created package.
- [ ] **Step 2:** Run `npx vitest run tests/core/schema.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Write `SCHEMA` (Vietnamese `meaning` text, a real-looking `example` per field).
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): one schema for every vault file shape`.

### Task 2: `AGENTS.md` and `Vault map.md`

**Files:**
- Create: `src/core/agents.ts`
- Modify: `src/main/package.ts` (`createPackage` writes both), `scripts/fake-church.ts`, `src/renderer/pages/SettingsPage.svelte`, `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`
- Test: `tests/core/agents.test.ts`, `tests/e2e/agents-files.spec.ts`

**Interfaces:**
- Produces: `agentsMd(churchName: string): string`; `vaultMapMd(): string` (from `FOLDERS` and `SCHEMA`: one section per folder, then each file shape with a key table `Khóa | Ý nghĩa | Ví dụ` and a full example file in a code block); bridge `agentFiles(): Promise<{ agents: 'same' | 'differs' | 'missing'; map: 'same' | 'differs' | 'missing' }>` and `writeAgentFiles(which: ('agents' | 'map')[]): Promise<void>` (log `Cập nhật AGENTS.md` / `Cập nhật Vault map.md`). Settings section `Hướng dẫn cho AI` shows the two states and `Cập nhật`.

- [ ] **Step 1: Write the failing tests:** `agentsMd('Tam Dân')` contains the lines about never opening the Hub or `private/`, partial dates, whole dong, the log line format, and `Vault map.md`; `vaultMapMd()` has a heading per `FOLDERS` entry and the key `ho_ten`; a new package has both files; e2e: edit `Vault map.md` by hand → Settings shows `Khác với bản của ứng dụng`; `Cập nhật` asks to confirm, then the file equals `vaultMapMd()`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Both files are plain Vietnamese with English key names in code font. A short English summary paragraph at the top of `AGENTS.md` helps non-Vietnamese AIs.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: AGENTS.md and Vault map.md from the schema`.

### Task 3: Bàn giao (copy, check, archive)

**Files:**
- Create: `src/main/handover.ts`, `src/renderer/pages/HandoverPage.svelte`
- Modify: `src/main/index.ts`, `src/preload/index.ts`, `src/shared/api.ts`, `src/main/settings.ts`, `src/renderer/modules/registry.ts`
- Test: `tests/main/handover.test.ts`, `tests/e2e/handover.spec.ts`

**Interfaces:**
- Produces:
  - `privateSnippets(hubDir, churchId): Promise<{ file: string; snippets: string[] }[]>` — every paragraph or line of 20+ characters from the church's private notes (NFC, whitespace collapsed).
  - `scanForPrivate(dir: string, snippets): Promise<{ file: string; privateFile: string }[]>` — searches every text file (`.md`, `.json`, `.txt`, `.canvas`) in the copy.
  - `handover(pkg: ChurchPackage, dest: string, hubDir: string, onProgress: (done: number, total: number) => void, signal: AbortSignal): Promise<{ copy: string; archive: string }>` — refuses `dest` inside the package, inside OneDrive (`refuseOneDrive`), or an existing `dest/<package name>`; copies the package with `fs.cp` (recursive, `errorOnExist`, excluding `.git/`); scans the copy (any hit → removes the copy, throws `private_found` with the hits); makes the snapshot `<Hub>/archive/<package name> - <YYYY-MM-DD>/` the same way; marks the Hub entry `archived: true, handedOver: '<date>', dir: <archive path>`; writes a log line `Bàn giao Hội Thánh` into the copy's `_log` before scanning.
  - `HubChurch` gains optional `handedOver?: string`.
  - Bridge `handover(dest)` with `church:handover-progress` events and `cancelHandover()`; page id `handover` (`Bàn giao`), also linked from Settings.

- [ ] **Step 1: Write the failing tests:** handover of the fake church → the copy has `Vault/_log/`, `Vault/_app/layout.json`, `Vault/.obsidian/` (make one in the fixture), `Ảnh & Video/`, no `.git/`; a private note text pasted into a person's body → `private_found` naming that person file and the private file, and no copy left at `dest`; `dest` inside the package → `bad_dest`; existing target → `exists`; abort halfway → no copy left; the Hub list shows the church as archived with `handedOver`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Plain messages: `private_found` → "Có nội dung riêng tư trong <tệp>. Hãy xoá đoạn đó khỏi ghi chú chung rồi bàn giao lại."; `bad_dest` → "Hãy chọn một thư mục nằm ngoài Hội Thánh này." The page explains in 3 short lines what is copied, that private notes stay with the pastor, and where the snapshot goes; then `Chọn nơi bàn giao`, progress, `Huỷ`.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: Bàn giao with private-text check and Hub snapshot`.

### Task 4: Read-only archive

**Files:**
- Modify: `src/main/index.ts` (one `assertWritable()` guard used by every write handler), `src/shared/errors.ts`, `src/renderer/Start.svelte`, `src/renderer/Frame.svelte`
- Test: `tests/main/read-only.test.ts`, `tests/e2e/archive.spec.ts`

**Interfaces:**
- Produces: `openChurch` returns `{ info, readOnly: boolean }` (true for `archived` entries); `read_only` error with the plain sentence from the Review Focus; the start screen groups churches into `Đang quản nhiệm` and `Đã bàn giao`; the title band shows `Bản lưu — chỉ xem` for an archive and hides every edit button (`Sửa`, `Thêm …`, `Sửa bố cục`, `Lưu`).

- [ ] **Step 1: Write the failing tests:** with an archive open, each write handler (`saveNote`, `createNote`, `saveMany`, `renameNote`, `savePrivate`, `copyIn`, `makeBienBan`, `trashBienBan`, `saveChurchSettings`, `writeAgentFiles`, `handover`) rejects with `read_only` and the archive folder's file list and bytes are unchanged; the watcher still updates the view (read-only means the app does not write, not that it ignores changes); e2e: no edit buttons are visible on any page of an archive.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. `markOutsideEdits` (plan 1) is also skipped for archives (it writes the log).
- [ ] **Step 4:** Run them and `npm test`, `npm run e2e`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: handed-over churches open read-only`.
