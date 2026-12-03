# Brief: People screens design pass (before plan 5)

Target: the person page (view and Sửa form, `PersonPage.svelte`, `PersonForm.svelte`) and the People list. Every label and input on one shared grid at 1280, 1920, 2560, 3072, 3840 wide; fields grouped under clear section headings, most-used first, so the page reads in one pass.
References: the shipped D2/DF look (cook-archive/2026-12-03-DF). No new look; this is order and alignment.
Bar: measured — in every form row the captions share one top and the boxes share one top and one height; every section's columns share the same x edges; no empty holes inside a row. Critics (fresh context, screenshots only) find no misaligned row and no confusing group at 1280 and 3840.
Rules: design-step may-touch rules (theme.css, design/, cook/, look-only markup and classes). The edit guard (`base`, `changed(e)`) and all script logic stay. FIELDS order stays (it is the key order of a new file); display order is a separate look-only list. Fake data (cook harness mock).
Time: hard cap 3h. Started 2026-12-03 06:55 UTC.
Deliverable: restyled screens, STYLE.md updated, before/after stills in cook/stills, `npm run check` and `npm run e2e` pass, one local commit, no push.
