# DESIGN STEPS (SEPARATE FROM THE CODING PLANS)

Decided by the pastor 2026-11-28: design work and coding work never share a plan. Coding plans

(1, 3–11) build working screens with plain markup. Design steps (D1–D5) give those screens their

look, each one a separate `/cook` session run by the pastor. A coding Goal never waits for a design

step, and a design step never adds features.

## ORDER

| When | Step | Kind |
|---|---|---|
| done | Plan 1: skeleton | coding |
| done (stopped r24, bar 8 not reached) | **D1** (was "plan 2"): dashboard, start screen, leave dialog | design |
| done | Plan 3: People + Lists | coding |
| done | **D2**: design system + list, detail and form pages | design |
| done | Plan 4: Families + Chi phái | coding |
| done | **DF**: full-screen pass on every screen built so far | design |
| done | Plans 5–7: Ministries + BCS, Care, Money | coding |
| not run yet (holds nothing up) | **D3**: family, ministry, care and money screens; charts | design |
| next | Plans 8–9: Documents + Biên bản, History + Photos | coding |
| after plan 9 | **D4**: documents, History article, album, photo viewer | design |
| | Plans 10–11: Roster display, Handover + AGENTS.md | coding |
| after plan 11 | **D5**: whole-app pass, dark mode, the extra theme | design |
| after D5 | Themes + Appearance page (loader, Hub themes, snippets) | coding, plan of its own |
| build step 2 | Calendar design pass | design |

A design step may run later than listed; the coding plans after it do not wait for it.

## RULES FOR CODING PLANS (WHAT MAKES THE LATER DESIGN STEP POSSIBLE)

- Plain markup and `theme.css` variables only. No raw color, font, size or shadow in a component.
- Give every visible part a plain class hook named after what it is (`.person-list`, `.timeline`,
  `.filter-pills`, `.warning-note`). Reuse a hook that already exists before making a new one.
- A new colour need (for example `--thu`, `--chi`) is added to `theme.css` as a variable with a
  neutral value. The design step sets the real value.
- The Tester checks that things work, not how they look. No design Done checks in a coding Goal.
- Tiles never assume their size; a tile fills whatever box it gets.
- Full screen first (CONSTITUTION 14): no page width is fixed in a coding plan. A page fills the
  width it gets (wide tables use every column it can, cards flow into more columns) or sits centred.
  Every new page goes into `tests/e2e/fullscreen.spec.ts`; that spec is the one look check a coding
  Goal does have, because it is about use at the pastor's real screen, not taste.

## RULES FOR DESIGN STEPS (WHAT A COOK SESSION MAY TOUCH)

- May edit: `src/renderer/theme.css`, `src/renderer/Art.svelte`, `design/`, `cook/`, font files, and
  markup and classes in `.svelte` files where only the look changes.
- Must not edit: `src/core/`, `src/main/`, `src/shared/`, tests, or any script, store, event or data
  logic in a `.svelte` file. A design need that requires logic goes to the next coding Goal as a
  Task.
- Fake data only (the cook harness mock or `scripts/fake-church.ts`).
- Ends with: `npm test` and `npm run e2e` still pass, `design/STYLE.md` updated with every variable
  and part added, and one commit per round.
- Every new colour, font, size, radius or shadow becomes a variable in `theme.css`; parts use only
  variables, so a theme can restyle everything.
- Every round is judged in a maximized window at 1920, 2560, 3072 (the pastor's 4K at 125 %) and
  3840 wide, not only at one size, and ends with `npm run e2e:fullscreen` passing.

## D1: DASHBOARD, START SCREEN, LEAVE DIALOG (DONE)

Ran 24 cook rounds (`cook/`). Result: paper, navy and terracotta theme; code-drawn painted art.

Left open by the critics: week-list rhythm, People card empty band, edit-mode chrome, start screen

composition, dialog scrim, 1024x700 density. D2 may touch these again only where the system work

needs it.

## D2: DESIGN SYSTEM + LIST, DETAIL AND FORM PAGES (AFTER PLAN 3)

Screens: People page, Person page (timeline, private note, broken-file warning), Lists page, the add

and edit forms, plus the D1 screens for consistency.

- Write `design/STYLE.md`: every variable (the theme contract) and every shared part.
- Add tokens: type scale, radius, spacing, warning / error / success colours.
- Move the raw colours in `theme.css` and `Art.svelte` into variables.
- Shared parts: table and list rows, search field, filter pills, `select`, `textarea`, tabs,
  timeline, warning note, empty state, form layout.
- Replace one-card rules (`.tile[data-module=...]`) with shared parts where possible.

## DF: FULL-SCREEN PASS (DONE)

Result (2026-12-03, `cook/ROUNDS.md`): one centred page column (`--page-max`), the shared `.data-table`, Chi phái families as cards,

`--big-max` for the dashboard number. `@fullscreen` passes and now runs in every `npm run e2e`. Layout rule for new pages: `design/STYLE.md`, Rules.

Asked by the pastor 2026-12-03: his screen is 4K and he always runs the app maximized. Today some

screens sit in the left part of the window with the rest empty, and some parts grow too big.

Screens: every screen built so far (dashboard, People, Person, Lists, Families, Family, Chi phái list,

Chi phái page, the forms).

- Bar: `npm run e2e:fullscreen` passes (CONSTITUTION 14). Then delete `grepInvert` in
  `playwright.config.ts` so the plain `npm run e2e` runs it from then on.
- What the first run found (2026-12-03, at 1920 to 3840 wide): People, Families, Chi phái list and
  Chi phái pages stuck to the left (up to 2,450 of 3,736 px empty on the right); the dashboard's big
  number grows to 150–160 px at 3072 and 3840 (83 px at Full HD); the Thăm tuần này art fills only
  the left part of its tile; the family member list runs past 100 letters a line.
- Screenshots of every page at every width: `test-results/fullscreen/` after a run.
- Same may-touch rules as every design step. A fix that needs logic (for example more table columns)
  goes to plan 5 as a Task.

## D3: FAMILY, MINISTRY, CARE AND MONEY SCREENS (AFTER PLAN 7)

Screens from plans 4–7: family and Chi phái pages, ministries and Ban Chấp sự (`.deacon` mark),

care tiles and pages, money pages and charts (`--thu`, `--chi`). Charts sit on a gradient, never on

a plain card.

## D4: DOCUMENTS AND HISTORY (AFTER PLAN 9)

Screens from plans 8–9: documents and Biên bản, the History article (`.article`), album covers

(`.album-cover`), photo grid (`.photo-grid`) and viewer (`.viewer`). These need a strong look of

their own.

## D5: WHOLE APP, DARK MODE, EXTRA THEME (AFTER PLAN 11)

Roster tile and handover screens from plans 10–11, then the whole app at once: consistency sweep,

dark mode for every screen, and one extra theme that proves a theme can restyle everything

(spec notes: `docs/specs/2026-11-28-style-step-notes.md`).

## STARTING A DESIGN STEP

Open a new session in `F:\Church Manager App` and type `/cook`. Point it at this file and the step

(for example "D2 from docs/plans/2026-11-28-design-steps.md"), the reference images in

`design/references/`, and the screens listed for that step.
