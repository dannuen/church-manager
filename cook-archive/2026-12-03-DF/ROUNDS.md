# DF rounds

## Decisions
- Archived the shipped D2 run to cook-archive/2026-11-29-D2/.
- Bar is the fullscreen spec, not critic scores: the step is about fit at the pastor's screen, not taste.

## Round 0 (baseline, 06:38 UTC)
Measured with `npm run e2e:temp -- --grep @fullscreen`: 24 problems. Dashboard big number 150.7px at 3072 and 160px at 3840 (83px at 1920). People, Families, Chi phái list and Chi phái page stuck left at every width above 1280 (Chi phái pages also at 1280). Families member column past 100 letters from 1920. Stills: cook/stills/r00/.

## Round 1
Changes (theme.css DF block, markup classes only):
- `--page-max: 1760px`: every page lives in one column, Full HD fills it, wider windows centre it (`.page` padding-inline).
- People page drops its 1240px cap.
- One shared table look `.data-table` (was `.people-table` in CSS); added to the People, Gia đình, Chi phái, family members and Theo người tables. Tables fill the column.
- Families table: name 24%, members 36% so member lines wrap under 100 letters.
- Family and Chi phái names are serif links like person names; families and Chi phái bars and counts reuse the People toolbar look.
- One Chi phái: families flow as cards (auto-fit, 260px min).
- `--big-max: 120px` caps every people-tile big number clamp.
- Visits placeholder in a wide tile: the sketch sits beside the cover painting, not under it.
Measured: @fullscreen passes, every page at 1280, 1920, 2560, 3072, 3840; left and right gaps within 1–172px of each other at every width (FS_DEBUG). Stills: cook/stills/r01/, cook/compare/r01/grid.jpg.
Then grepInvert removed from playwright.config.ts.
Not scored by critics: the bar is the measured spec; the look of plan 4 pages stays for D3.
