# Style step (plan 2): decisions so far

> 2026-11-28: the style step is now split into design steps D1–D5, separate from the coding plans.
> Order and rules: `docs/plans/2026-11-28-design-steps.md`. The theme decisions below still hold.

Working notes from the 2026-11-28 brainstorm. They feed the prompt for the design session (Fable 5.2).
The full design stays in `2026-11-27-markdown-vault-redesign-design.md` §8.

## How the design work is split

- Design the system now, not every page: the base look, the shared parts, and one mockup per page type
  (dashboard, list with search and filters, detail page with timeline, form/edit panel).
- Pages that do not exist yet (People, Person) are static mockups with fake data. Plans 3–11 build to them.
- A later plan that needs a new part adds it in the same style. The Calendar keeps its own pass (step 2).

## Themes, like Obsidian

- Layers, each overriding the one before: base `theme.css` → chosen theme → Appearance settings
  (accent color, fonts, font size) → CSS snippets (each toggled on or off).
- Base mode: Light, Dark, Follow system.
- A theme is `themes/<Name>/theme.css` + `manifest.json` (name, author, version, modes it supports).
- Every part uses only theme variables, never a raw color, font or size. `STYLE.md` lists every
  variable: this list is the theme contract and must stay open to new themes.
- The style step ships the default theme (light + dark) and one extra theme that proves a theme can
  restyle everything. The Appearance page, the loader and snippets are a later coder task.

## Where themes live: the Hub only

- Themes and snippets live in the Hub, never in a church folder. A look is the pastor's own taste and
  does not travel with a handover.
- Kept apart from Obsidian:
  - Proposal: a dot folder, for example `<Hub>/.church-app/themes/` and `.church-app/snippets/`.
    Obsidian skips dot folders, so it never lists or indexes them.
  - Never read or write `.obsidian/`. Obsidian themes cannot be reused: they target Obsidian's own
    class names.
  - Proposal: every app variable has its own prefix (for example `--cm-`), so CSS pasted from
    Obsidian never matches by accident.
- Security: lock image and font sources to local files with a Content-Security-Policy, so a theme
  cannot load remote URLs.
