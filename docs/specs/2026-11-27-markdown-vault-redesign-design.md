# CHURCH MANAGER, MARKDOWN VAULT REDESIGN: DESIGN

Date: 2026-11-27. Status: APPROVED by the pastor (2026-11-27).

## 1. INTENT AND WHY

The pastor (one senior pastor, not a coder) runs one church at a time and moves between churches over

the years. The old app (Python, SQLite) feels clunky and like a black box: building it felt like "roll the

dice". The new design puts the data in plain markdown files that the pastor can read, and a separate

app shows them in a beautiful, fast dashboard.

Goals:

- Each church is a folder of markdown files (one file per person, family, visit,...), linked with
  Obsidian-style `[[wikilinks]]`.
- Two ways in to the same folder: the custom app (FIRST priority) and Obsidian (second, manual tools).
- A personal Hub that lists every church the pastor serves or has served.
- Handover: the whole church package goes to the next pastor so they can start easily.
- A modular dashboard: flexibility, not complexity. Beautiful and snappy.

Non-goals (now): tasks, a full roster engine, a phone app, a Hermes command door, detailed money

items, lunar birthdays.

Anti-goals: the pastor never has to edit markdown in Notepad; the app must never feel clunky or slow;

private notes must never reach a church folder or a handover.

## 2. CONSTRAINTS

- Sync is out of scope: the pastor syncs with GitHub and handles it. The app only has to be git-friendly:
  it notices files changed from outside (a pull) and reloads them, and it writes stable text (same key
  order, no rewrite of files it didn't change) so diffs stay small. Caches and previews stay out of the vault.
- One editor: the pastor. No shared editing; a handover is a one-time copy.
- Windows PC app. On the phone the pastor uses Obsidian (a small dashboard plugin comes later).
- Offline. No server, no account.
- Stack: **Electron + TypeScript** (decided). Code that reads and writes the vault (parsing, dates, ages,
  grades, rotation) is kept free of Electron so a later Obsidian plugin can share it.
- Money is a whole number of dong (integer), never a float.
- Vietnamese text everywhere (UTF-8, NFC). The app's words are Vietnamese.
- Size target: a church of 1,000+ people. Benchmark: 1,000 files read and parsed in about 60 ms,
  10,000 in about 0.7 s once warm; checking for changes takes about 4 ms per 1,000 files. The first read
  of new files can be slow (antivirus), so the app reads once, caches, and re-reads only changed files.
- The real church copies are never used for development. Build and test on a fake church.

## 3. APPROACHES CONSIDERED

**Data base:**

- A. Markdown vault per church (chosen): readable, Obsidian works on it, handover = copy a folder.
- B. Keep SQLite with a markdown export: fast, but still a black box, and Obsidian is read-only.
- C. One big markdown or JSON file per church: simple, but Obsidian is useless and merges are hard.

**App stack:**

- Electron + TypeScript (chosen): a real app window, folder watching, the same base as Obsidian, shared
  code with the later plugin, reliable for AI builders. The download is large (about 100 MB).
- Tauri + TypeScript: small and fast, but adds Rust underneath, so there's more that can break.
- Python in a browser (the old way): reuses the old setup, but shares no code with Obsidian and feels
  less like an app.

**Dashboard layout** (decided by an LLM council): preset sizes on a snap grid, chosen over a fixed

layout, free border dragging, and free placement.

**Roster:** rebuild as flexible rule blocks LATER. For now, read and display the exported files

(chosen), not reuse the old tool inside the app, and not custom code per church.

## 4. FOLDERS

### 4.1 CHURCH PACKAGE (APPROVED)

```
Hội Thánh <Tên>/
├─ Vault/            ← the Obsidian vault (all markdown + documents)
└─ Ảnh & Video/      ← photos + the History video, NOT inside the vault
```

- The vault stores the media folder as a relative path (`../Ảnh & Video`), so it works on another PC.
- Handover = give the whole package. Private notes are never inside it (they live in the Hub).
- The pastor keeps a read-only archive of a past church in their Hub.

### 4.2 INSIDE `Vault/` (PROPOSED NAMES, BUILDER MAY ADJUST AFTER THE PASTOR CHECKS)

```
Người/          one file per person
Gia đình/       one file per family
Chi phái/       one file per Chi phái
Ban ngành/      one file per ministry (age group or functional)
Ban Chấp sự/    one file per term (nhiệm kỳ)
Thăm viếng/     one file per visit
Tài chính/      one file per year (+ year reports)
Tài liệu/       any files; subfolders = groups; Biên bản/ is special
Lịch sử/        one file per History version
Roster/         exported roster files
Danh sách/      the editable lists (statuses, chức vụ, roles, visit kinds)
_log/           change log, YYYY-MM.md
_app/           app settings for this church (default dashboard layout)
AGENTS.md       rules for any AI that works on this folder
Vault map.md    what each folder holds and what each file looks like
```

### 4.3 THE HUB (A VAULT OF THE PASTOR'S OWN)

- The list of churches (paths to their packages), current and archived.
- `private/<church>/...`: private notes (people, families, discipline reasons, visits). Changes to
  private notes are logged in the Hub, not in the church `_log/`.
- The personal dashboard layout per church, and the photo previews cache location.
- The Hub will grow later (personal things); design it later.

## 5. SHARED RULES

- **Files and names:** a person file is named after the person (`Nguyễn Văn An.md`). Duplicate names get
  a short tag such as the birth year (`Nguyễn Văn An (1985).md`). When the app renames a file, it
  updates every `[[link]]` to it.
- **Data at the top:** each file keeps its fields in YAML frontmatter; free notes go in the body.
- **Dates:** optional, partial (year only, or year and month) or unknown. Editable and removable. A new
  person starts as "since:?". The app checks only for typos (a 31 February, say).
- **Change log:** every change made in the app is written to `_log/YYYY-MM.md` (who/what/when, never
  private text). If a file changes outside the app (Obsidian, an AI), the app notes it as "edited
  outside the app".
- **Lists page:** the pastor can add, rename or hide items in the lists (statuses, chức vụ, roles, visit
  kinds), within the fixed groups where those exist.
- **Age and grade:** age updates every year from the birth date or the birth year. Under 18 shows the
  Vietnamese school grade: grade = school-year start year − birth year − 5, and it moves up each
  September. Under 6 = Mầm non. After grade 12 = "Đã xong lớp 12". Manual overrides: held back or
  ahead (keeps moving up from there), Nghỉ học (stops), or free text.
- **Church people:** only the Inside status group appears in church lists, birthdays, rosters and head
  counts.

- **Week:** Monday to Sunday (designer's call). "This week" includes the coming Sunday.
- **Membership history (designer's call):** family membership (joined, left, role) and a family's Chi
  phái keep optional start/end dates, the same way status does, so a person's page shows their past
  families.
- **Handover (designer's call):** an app button "Bàn giao" copies the whole package to a folder the
  pastor picks. It keeps `_log/`, the default layout and `.obsidian/`, and checks that no Hub private
  text is inside. The outgoing pastor's read-only archive is a snapshot copy listed in their Hub as
  "đã bàn giao" (handed over); the app opens it read-only.

## 6. MODULES AND SECTIONS

### 6.1 DASHBOARD (APPROVED)

- One screen, no page scroll. A 3 × 2 grid (6 cells).
- A module tile is 1–3 cells wide and 1–2 rows tall. It grows only into empty cells and can be moved.
  There's no dragging: edit mode uses click buttons. Undo and "Reset to default".
- Content fits inside its cell, with a "see all" link to the module page.
- A frame layer sits outside the cells: background art, a left icon rail, a top title band. Empty cells
  are see-through to the background. The theme sets column widths, gaps and insets. At most 3 cards
  across, always on the grid.
- The church folder holds the default layout. The pastor's own layout is kept in the Hub.

### 6.2 PEOPLE (APPROVED)

- **Fields:** photo, prefix/title, full name (one field), nickname, gender, company, job title,
  department, phones (several, labeled), email (one, can add more), address (only if not in a family),
  social (Zalo, Facebook), birthday, custom dates, notes, status with dates, family link.
- **Skipped fields:** suffix, phonetic name, maiden name, pronouns, website, ringtone, lunar birthday.
- **Status:** one at a time, with a dated history, in 4 fixed groups:
  - Outside: Liên hệ, Thân hữu
  - Coming: Khách
  - Inside: Tân tín hữu, Tín hữu
  - Ended: Nghỉ nhóm, Chuyển Hội Thánh, Dứt phép thông công, Về với Chúa
  - The pastor can add, rename or hide statuses inside the groups.
- **People related to the church but not in it** (local officials, partners) use the Outside group and
  never appear in church lists.
- **Milestones**, dated: Tin Chúa; Báp-têm (a tick, date, place, by whom); Thành viên chính thức; Kết hôn;
  Kỷ luật (start and end); custom. Status and milestones show together as one timeline.
- **Thân hữu** (a non-believer the church is reaching): a Người phụ trách (responsible person) and "how
  we met". A "Tin Chúa" button converts them, and the responsible person becomes their người chăm sóc.
- Discipline reasons go to Hub private notes.
- **Chức vụ list** for ordained offices (Mục sư, Truyền đạo, Trưởng lão). Deacons are handled by Ban
  Chấp sự, not here.

### 6.3 FAMILIES (APPROVED)

- A household under one roof, in one simple note: address, Chi phái (REQUIRED), members with roles,
  shared notes (the family's situation). A private note goes in the Hub. No family photo.
- The page shows:
  - a member table: name, role, age, grade, status
  - the names of members who don't believe yet
  - a "Lập gia đình mới" (new family) button
  - a family count
- A church person living alone automatically gets a one-person family.

### 6.4 CHI PHÁI (APPROVED)

- A note with: name, Trưởng Chi phái (dated), notes. Families point to their Chi phái; the app gathers
  the list (it isn't stored twice).
- The page shows family and people counts, and two views: a Family view, and a Person view (age,
  birthday, grade, status).

### 6.5 MINISTRIES / BAN NGÀNH (APPROVED)

- **Age ministries:** membership is stored (a person points to their ministry). When a person is added, the app
  suggests the ministry from their age. The age range is
  editable per ministry per church. People of unknown age are added by hand. The app suggests a
  ministry when a person is added.
- **New year:** people who are out of range show as an alert on the ministry page, and the pastor
  presses Move.
- **Roles:** Trưởng ban, Phó ban, Thư ký, Thủ quỹ, Ủy viên. Anyone without a role is Ban viên.
- **Functional ministries** (Ban Âm nhạc,...): members are added by hand. The only role is an optional
  Trưởng ban.

### 6.6 BAN CHẤP SỰ (APPROVED)

- Not a status. It has its own page with terms (nhiệm kỳ), 2 years by default (editable).
- A "New term" button copies the members to the next term.
- A "Nhiệm kỳ sắp hết" (term ending soon) reminder shows 1 month before a term ends.
- **Positions:**
  - always: Thư ký, Thủ quỹ
  - optional: Phó thư ký, Phó thủ quỹ, Phó thư ký 2, Phó thủ quỹ 2
  - everyone else: Ủy viên
  - There's no Trưởng or Phó ban.
- Current deacons' names are highlighted everywhere in the app. Former deacons get a smaller mark on
  their own page.
- "Các đời Chấp sự": a history of every deacon ever.

### 6.7 CARE / THĂM VIẾNG (APPROVED)

- **Visit log:** one file per visit. It holds the date, who was visited (a person or a family), who went
  along, the kind (home, hospital, phone,...), and a short shared note. A private note goes in the Hub.
  Person and family pages show their visits, newest first.
- **"Cần thăm" flag:** marks a person or family with a reason (sick, new, stopped coming, free text).
  Flagged ones jump the queue. Logging a visit clears the flag, unless the pastor keeps it.
- **Weekly rotation, set in Settings:**
  - How many per week (a number).
  - What counts: people or families.
  - The pool: the Inside group plus Thân hữu. In family mode, a Thân hữu with no family counts as one.
  - Order: flagged first, then whoever has gone longest since a visit (never visited first).
  - Skip or snooze pushes someone to next week. A logged visit moves them to the end of the line.
- **Dashboard tile "Thăm tuần này":** this week's suggestions, progress (1/2), and a "Ghi lần thăm"
  (log a visit) button.

### 6.8 MONEY / TÀI CHÍNH (APPROVED)

- Monthly totals only: Thu (income) and Chi (expense), in whole dong. No line items.
- A note for each month.
- One file per year: `Tài chính/2026.md`. The 12 months of numbers sit in the frontmatter, with a
  heading per month for its note in the body.
- **Graph:** Thu and Chi bars per month, plus 2 average lines (average Thu, average Chi). 4 toggles turn
  each of these on or off, and the choice is remembered.
- **Dashboard tile:** this month's Thu, Chi and balance, plus a small graph.
- **Year-end report:**
  - totals and balance
  - the 12-month table and the graph
  - every month's note
  - a comparison with last year, if last year has data
  - It shows as a page and is saved as `Tài chính/Báo cáo 2026.md`.

### 6.9 DOCUMENTS / TÀI LIỆU (APPROVED)

- Just files in `Tài liệu/`. The pastor drops files in, and a subfolder is a group. "Sent documents" are
  ordinary files here too; there's no separate module.
- **Two views:**
  - Card view: a preview (first PDF page, or the image), name, date.
  - Table view: name, type, group, size, date changed; sortable.
- Also: search by name, open a file in its normal program, drag files into the app to copy them in. No
  extra metadata is stored.
- **Biên bản (special, approved):** the minutes of the monthly Ban Chấp sự meeting, kept FOREVER.
  - Files: `Tài liệu/Biên bản/YYYY-MM Biên bản họp BCS.pdf`, plus a note with the same name (`.md`)
    holding a summary, Quyết định (decisions) and Việc cần làm (action items).
  - Adding from photos: the pastor adds photos of the paper pages, and the app joins them into one PDF.
  - Viewer: a carousel with ◀ ▶ to go to the previous or next month, plus a year strip to jump. The
    note shows beside the PDF.
  - The "Quyết định lớn" page gathers the Quyết định part of every note, in date order. Each decision
    links to its biên bản.
  - There's no normal delete. Removing one takes a strong confirmation.

### 6.10 HISTORY / LỊCH SỬ HỘI THÁNH (SECTION, APPROVED)

- A page, not a module. It shows the newest History version as a professional-looking article, with
  full markdown display and a video on top.
- One file per version: `Lịch sử/Lịch sử - đến 2026.md`, with frontmatter `up_to: 2026` and
  `video: <link or file in Ảnh & Video>`.
- "Viết bản mới" copies the newest version into a new file with a new year. Old versions are kept,
  listed under "Các bản cũ".

### 6.11 PHOTO ALBUM / ALBUM ẢNH (SECTION, APPROVED)

- Photos live in `Ảnh & Video/` next to the vault, never inside it. They go with the handover.
- **Grouping:** by date taken (EXIF, or the file date if missing): year, then day or event.
- Phase 1 builds date + subfolder grouping only. Calendar matching comes with the Calendar; AI naming
  comes with the AI skills.
- **Naming the groups:**
  - With AI: AI suggests names, and the pastor confirms.
  - Without AI: a photo date that matches a calendar event takes that event's name.
  - Otherwise: the subfolder name.
  - If nothing else works: all photos, grouped by subfolder.
- **Catalog look:** album covers, then a photo grid, then a full view with arrows.
- Preview images are cached by the app, never in the vault.

### 6.12 ROSTER (NOW: DISPLAY ONLY; FULL ENGINE LATER)

- The pastor keeps making rosters with the current Church Roster tool (engine v24), which exports
  markdown tables into `Roster/`.
- Each roster file has frontmatter `year: 2026`. When the month goes backwards (12 → 01), the year goes
  up by 1.
- Real samples to build and test the reader on: `D:\Obsidian\dannuenobsidianvault\Church Roster\`
  (`Lịch HDCT Quý 4 - 2026.md`, `Lịch HDCT Năm 2026 - Tam Dân.md`, `Lịch Ban Đàn Lễ 2 Trường Xuân - 2026.md`,
  `Lịch Hoạt Động Ban Truyền Thông Trường Xuân 2026.md`). Read only; copy them into the fake church.
- **Reading:** the app reads every table. Any cell that looks like a date (`04/10`) puts its row in that
  week; the first date in the row wins. A heading above a table is its section (LỄ 1, LỄ 2).
  Strikethrough and bold are shown as written. Names are plain text for now.
- **Showing:** a "Tuần này" (this week) dashboard tile, and a Roster page (week by week, or the whole
  file).
- **Later:** a flexible rule-block engine that each church configures (rosters vary a lot). The current
  v24 outputs become the test cases.

### 6.13 CALENDAR (LATER, BUILT WITH THE ROSTER)

- A TickTick-like calendar written as an app component.
  - Views: Month, Week and Day.
  - Click a date to add.
  - Drag to move, drag an edge to change the length.
  - Each item has its own notes.
- It must be VERY beautiful: the pastor will use it a lot.
- Storage: one md file per item (date, time, length, repeat rule in frontmatter; notes = body). Dragging
  rewrites the frontmatter.
- Repeating church events (Sunday service, Sunday school, weekday ministry services) and one-time events.
- Items have a `kind` field. Only `event` is built. Tasks are NOT built, but a `task` kind can be added
  later.

## 7. THE WAYS IN

- **The app (first priority):** everything is shown and edited here, beautifully.
  - Speed: read the vault once into memory, cache it, watch the folder, re-read only changed files.
  - Writes go through one place that also writes the `_log/` entry and updates links.
- **Obsidian (manual tools, set up VERY LAST):**
  - Plugins: Meta Bind, Templater, QuickAdd, and the built-in core plugins.
  - Add-note buttons and templates. Templater has had mobile issues; test on the phone.
  - Plugins travel in `.obsidian/`, so the next pastor must click "Trust author and enable plugins".
- **AI:** no command door.
  - `AGENTS.md` + `Vault map.md` in each vault tell any AI how to work with the folder: the rules,
    folders and file shapes. The AI must never open the Hub's private notes.
  - Later: AI skills (summarize a biên bản + list its action items, name photo groups, more).
- **Later:** a simple Obsidian dashboard plugin for the phone, sharing the app's TypeScript code.

## 8. BUILD ORDER

1. The app with the modules and sections in §6.1–6.12 (Roster display only). Inside this step:
   plan 1 (the skeleton), then plan 2 = the **style step** (decided by the pastor 2026-11-28), then
   plans 3–11 (renumbered 2026-11-28: 3 People + Lists, 4 Families + Chi phái, 5 Ministries + BCS,
   6 Care, 7 Money, 8 Documents + Biên bản, 9 History + Photos, 10 Roster display, 11 Handover +
   AGENTS.md / Vault map; files `docs/superpowers/plans/2026-11-28-vault-app-<N>-*.md`).
   The style step designs the look on the real skeleton (background, glass cards, icon rail,
   fonts, colors, dark and light, the tile look) from the pastor's 6 reference images and the style
   vault `F:\Dannuen Discovery`, and ends in `design/STYLE.md` plus the finished `theme.css`.
   Plans 3–11 are built in that style. The Calendar gets its own extra style pass in step 2.
   **Changed 2026-11-28 (pastor):** design and coding never share a plan. The style step became
   design steps D1–D5, each a separate `/cook` session after the coding plans it styles (D1 done,
   D2 after plan 3, D3 after plan 7, D4 after plan 9, D5 after plan 11, then a coding plan for
   themes + the Appearance page). See `docs/plans/2026-11-28-design-steps.md`.
2. Calendar + the full Roster engine.
3. The Obsidian setup (buttons, templates).
4. AI skills; the Obsidian phone dashboard plugin; the Hub's personal features.

Styling comes after the skeleton works, but the skeleton must not block the looks the pastor showed:

- full-bleed scenic backgrounds
- glass cards
- a left icon rail
- a big headline
- dark and light variants

## 9. LEFT TO THE BUILDER

- Exact frontmatter key names and file shapes (write them into `Vault map.md`).
- The UI framework inside Electron, the cache format, how the folder is watched.
- The PDF-from-photos library, and the EXIF reading.
- How old data is moved from the old SQLite app into the vault (a one-time import), and when.
- Fake church data for tests and demos.
