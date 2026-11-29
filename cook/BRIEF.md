# Brief: D2, design system + list, detail and form pages

Target: give the plan 3 pages (People list, Person page with timeline, private note and broken-file warning, Lists page, add and edit forms) the D1 look, and turn the D1 theme into a documented system: tokens (type scale, radius, spacing, warning / error / success colours), raw colours moved into variables, shared parts (list rows, search, filter pills, select, textarea, tabs, timeline, warning note, empty state, form layout), `design/STYLE.md` as the theme contract.
Step source: docs/plans/2026-11-28-design-steps.md, section D2.
References: the D1 board (cook/refs/R01-board.png, crops R02 to R05). The glass set in design/references/ is not used (clashes with D1, glowing orbs are banned).
Bar: 8/10 critic median per shot. Calibration offset: none.
Rules: design-step rules from the plan (theme.css, Art.svelte, design/, cook/, markup and classes only; no logic, no src/core, src/main, src/shared, tests). D1 ban list holds. All Vietnamese copy stays.
D1 leftovers: touched only where the shared parts need it.
Time: hard cap 2h. Started 2026-11-29 06:45 UTC, cap 08:45 UTC.
Usage: keep under the window; two critics per round.
Deliverable: restyled renderer, design/STYLE.md, stills. npm test and npm run e2e pass. One local commit per round, no push.
User's words: "Default 2 hours".
