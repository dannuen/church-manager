# Brief: DF, full-screen pass

Target: every screen built so far (dashboard, People, Person, Lists, Families, Family, Chi phái list, Chi phái page, the forms) looks right in a maximized window from 1280 to 3840 CSS px wide (CONSTITUTION 14): fills the width or sits centred, nothing past 1.5x its Full HD size, running text under about 100 letters a line, no side scroll.
Step source: docs/plans/2026-11-28-design-steps.md, section DF.
References: the D1/D2 look as shipped (cook-archive/2026-11-29-D2/refs). design/references/ glass set not used (clashes with D1; glowing orbs banned).
Bar: `npm run e2e:fullscreen` passes (measured). Stills at 1920, 2560, 3072, 3840 eyeballed for balance. Then delete `grepInvert` in playwright.config.ts.
Rules: design-step may-touch rules (theme.css, Art.svelte, design/, cook/, look-only markup/classes). No logic, no src/core, src/main, src/shared, no tests except the planned grepInvert removal. New sizes become variables, listed in design/STYLE.md.
Logic needs (more table columns etc.) go to plan 5 as a Task in the hand-over notes.
Time: hard cap 3h. Started 2026-12-03 06:38 UTC, cap 09:38 UTC.
Test: `npm run e2e:temp` (app may be open). `npm run check` runs on every commit.
Deliverable: restyled renderer, STYLE.md, stills; npm test and npm run e2e pass with @fullscreen included. One local commit per round, no push.
