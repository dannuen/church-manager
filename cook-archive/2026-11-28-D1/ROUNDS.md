# Cook ledger: Church Manager restyle

Started: 2026-11-28 12:40 UTC
Time: floor none | cap 6h
Bar: palette/type/spacing match ~95% | every screen 9/10 by critic median
Calibration offset: none yet
Usage: 5h window, about 20% per hour, never 100%
Gate: stills approved yes (direction, 13:01) | final: code commit, no render
Best so far: none

## Decisions

- 12:45 Restored the old harness (shoot.mjs, mock.js, px.mjs) from git 305f3a5~1, because it already shoots every screen with mock data.
- 12:45 Fonts Newsreader (variable, opsz) + Be Vietnam Pro via @fontsource, because both are OFL, bundle locally and cover Vietnamese.
- 12:45 People page does not exist yet (plan 3); the People tile carries the library look instead of building a page, because the brief says styling and markup only.

## User feedback inbox

- 12:40 "Use this reference to design my app." | all rounds | direction approved r04
- 13:01 "Yes keep polishig" | r05+ | open (stills approved as direction)

---

## Round 01-02

Time: 12:45 to 12:58 UTC
Focus: whole theme from scratch, because nothing existed.
Changes: theme.css rewrite (paper #f6f0e7, navy #172b3b, terracotta #b55433, pills, 22px cards), Art.svelte (sea, leaf, night, dunes, shore scenes in SVG with rough and grain filters), People tile cover, Start two columns with shore scene and painted church thumbnails, fonts Newsreader + Be Vietnam Pro.
Stills: cook/stills/r02/ | Side by side: cook/compare/r02/
Scores, eyeballed (1 critic, sonnet, judged on downscaled cells): S01 5.5, S02 4.8, S03 6.2, S06 4.5 (mean of 6 dims).
Measured: unit 151/151 pass, e2e smoke 8/8 pass, build ok.
Top gaps: edit controls look like debug UI; leave dialog collides with cards; week card half empty; type looks small (partly from downscaling).
Commit: 44c5344

## Round 03

Focus: S02 and S06, because lowest scores.
Changes: edit controls as one floating pill bar per tile with the active size in terracotta; leave dialog centred with a navy scrim; week rows fill the card.
Stills: cook/stills/r03/
Scores, eyeballed (1 critic, sonnet, full-size stills): S01 6.5, S02 5.5, S03 7.5, S05 5.5, S06 6.

## Round 04

Focus: critic gaps from round 03.
Changes: warm scrim, tracked caps KPI labels, terracotta rule after the date, edit bar 32px buttons with footer room, disabled buttons more legible.
Stills: cook/stills/r04/
Measured: unit 151/151, e2e smoke 8/8, build ok.
Not checked: critic score for r04 (gate first).
Skipped critic asks: painted art in every card, wordmark above the title, event-type pills (decoration not in the brief, or copies the reference wordmark).
Stop check: bar no (critic median ~6.5 vs 9) | stills approved no -> waiting at gate, keep refining after feedback.

## Round 05

Focus: user said "Yes keep polishig"; People tile dead space, small window rail.
Changes: tracked caps caption with terracotta rule under the people count, count 76px, rail 80px under 1100px.
Scores, eyeballed (1 critic, sonnet, full-size): S01 7.5, S02 6, S03 7.5, S05 6.5, S06 6.
Commit: 016a174

## Round 06

Focus: S02 and S06 (lowest).
Changes: lighter warm scrim, dialog 460px, "Bỏ và rời đi" as quiet underlined text, edit pills in full ink, empty days compact, edit bar wraps under 1100px (new still S07-edit-small via cook/harness/edit-small.mjs).
Skipped: 2-column reflow at small widths (the grid is the user's saved layout).
Measured: unit 151/151, e2e smoke 8/8, build ok.
Not checked: critic score for r06.
Known leftover: money chart axis numbers squeeze under the bars when the tile is short (pre-existing, chart scales its text).

## Round 07

Focus: user feedback 13:05 "Maybe the người card shouldnt be the hero, let the Thăm tuần này card be the hero".
Changes: new wide 'bay' scene in Art.svelte with a shaded foot; Thăm tuần này gets it as a full-bleed header with the title in cream serif on it (also in the "Sắp có" sketch state, so the real app shows it too); Người drops its cover and keeps the count with a tracked caption.
Stills: cook/stills/r07/ | Side by side: cook/compare/r07/S01.jpg
Measured: unit 151/151, e2e smoke 8/8, build ok.
Not checked: critic score for r07.
Scores r07, eyeballed (1 critic, sonnet): S01 7, S02 6, S03 8, S05 6.5, S06 6.5, S07 4.5.

## Round 08

Focus: user said "Keep exploring"; lowest score S07 (edit mode, small window).
Changes: in a tile 620px or wider, Thăm tuần này shows the portrait sea painting as a cover column with the title on it and the list beside it (new still S08-hero-wide, mock ?hero); edit mode fades tile content to 22% so the controls lead; money figures shrink in narrow tiles and never wrap.
Bug found and fixed: class "band" on the art collided with the header's `.band { display: contents }`, hiding the painting; renamed hero-band and hero-cover.
Measured: unit 151/151, e2e smoke 8/8, build ok.
Not checked: critic score for r08.

## Round 09

Focus: user feedback 14:02 "All of those cards can be span up to 3 tiles wide and 2 height depends on the user setting".
Harness: cook/harness/matrix.mjs shoots each card alone at 1x1, 2x1, 3x1, 1x2, 2x2, 3x2 (mock ?mod=&w=&h=) into cook/stills/r09/M-<card>.png.
Found: Sunday cut off in 1-tall week cards; money SVG chart stretched bars and labels; people and visits did not grow in big tiles.
Changes: every tile is a size container. Week: short tiles show only days with something on and cap jobs at 2 lines, wide short tiles lay the 7 days out as columns. Money: chart is HTML bars with % heights (no stretching), figures scale with the tile. People: count scales with the tile. Visits: band up to 320px, bigger rows in tall tiles. Big tiles: larger titles and caption.
Measured: unit 151/151, e2e smoke 8/8, build ok.
Not checked: critic score for r09.

## Round 10 (user: "for the tuần này card, if its go up to 3x2 then display a whole month view with arrows to change month" / "all of them should display more info if it changes size")
- Tile size (w, h) now passed to each card as props and as data-w/data-h on the tile.
- Tuần này at 3x2: month grid, Monday first, events per day (max 2 then +n), today in a terracotta circle, Tháng trước / Tháng sau arrows plus Tháng này to return. Checked in the browser: Nov to Dec to Oct.
- Tài chính tall: recent ledger (4 rows at 1x2, 6 otherwise); 2x2 and 3x2 add spending by category.
- Thăm tuần này tall and wide: two columns, Cần thăm and Đã thăm; 1x2 lists up to 12.
- Người wide: status bars beside the count; tall adds newcomers. Count sits top-left in tall wide tiles.
- Fixes: header `.today` class collided with the calendar's today cell (renamed is-today); `.big` margin-top auto pushed the count down.
- Tests: build ok, e2e 8/8, unit 151/151. Critic: not run this round.
- Stills: cook/stills/r10/M-*.png (all 6 sizes per card), S01..S08.

## Round 11 (user: "Keep polishing til score=8")
Critics on r10 (2 fresh sonnet, side by side): S01 7/7, S02 6/5.5, S03 7.5/7.5, S05 6.5/6.5, S06 6/6.
Changes: 22px gap under the Thăm band; week days share the height evenly; empty-day text #8a8378; dialog 500px, navy scrim, ghost-pill secondary; edit fade 0.5 with a soft mask under the bar; start section heads as tracked caps with dividers, 14px support text, disabled primary as sand; people count centred; sun lower in the bay band.
Critics on r11 (2 fresh sonnet): S01 7/7, S02 5.5/5.5, S03 6.5/6.5, S05 6/6.5, S06 5.5/6. Flat: edit fade still reads disabled, scrim muddy, empty days too tall, start art floats.
Measured: build ok, e2e 8/8, unit 151/151.

## Round 12 (982d90a)
Changes: no fade in edit mode; blurred scrim behind the leave question; Sửa bố cục is a terracotta primary; empty days compact; start art anchored left.
Critic median after: S01 7, S02 about 6, S03 7, S05 6.5, S06 6.5.

## Round 13 (f943d0f)
Changes: edit mode keeps full colour, dashed tile edge instead of outline plus cell border; lists show whole rows only (flex wrap into a hidden column); disabled pills outlined; dialog note card.
Critic median: S01 7, S02 6.25, S03 7, S05 6.75, S06 6.75.

## Round 14 (d97f27c)
Changes: week rows sized by content; people caption at the foot; warm light scrim; outlined disabled pills.
Critic median: S01 7, S02 6, S03 7.5, S05 6.5, S06 6.75.

## Round 15 (ae69865)
Changes: compact floating edit bar at the tile foot; header pills aligned to the title; waves under the start cliff.
Critics (Sonnet K, Opus L): S01 7/7, S02 6/6, S03 7/7.5, S05 6.5/7, S06 6/6.5.
Agreed fixes taken into r16: Mặc định looked selected; ✕ touching the bar end; Unicode triangles; scrim grey; start art flat with no grain; week dates not level with titles.

## Round 16 (af9319d)
Changes: header secondaries all ghost pills, gap before Xong; disabled buttons fainter (#a79e93 on #e6ddd1); edit bar uses line chevrons, live sizes in ink 500, dead sizes 35%, ✕ given room; warm scrim rgba(60,42,28,.12) blur 2.5px, leave button terracotta text; grain kept inside the start art shapes; week dates top-aligned; start mark as a navy tile; KPI min 22px.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r16 (Sonnet M, Opus N): S01 7.5/7, S02 6.5/5.5, S03 8/6.5, S05 7.5/6, S06 7/6.5.

## Round 17 (c4cb2dc)
Changes: small people tile shows the three largest groups under the count; tall week rows share the spare height with the date level with the title (wrapped flex line, align-content center); narrow week card caps jobs at 2 plus "+N"; month axis T1..T11; secondary lines 13px #5f6670; terracotta dashes in edit mode; lighter grain on start art.
Critics (Sonnet O, Opus P): S01 8/7, S02 7/6, S03 8/6.5, S05 8/7, S06 7/7. Median S01 7.5, S02 6.5, S03 7.25, S05 7.5, S06 7.

## Round 18
Changes: empty grid slot in edit mode is a clear dashed slot with a faint plus (was a blank card under the blur); empty days shorter and dimmer; dialog leave button neutral outline, light warm veil; start create button waits as a sand pill; start art larger; grain lighter still.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r18 (Sonnet Q, Opus R): S01 7.5/7.5, S02 6.5/7, S03 7.8/8, S05 7.3/7.5, S06 7.4/8. Median S01 7.5, S02 6.75, S03 7.9, S05 7.4, S06 7.7.

## Round 19
Changes: only the current size chip is marked (others plain weight); small people tile leads with caption and rule as an eyebrow; rail 104px with one-line labels on wide windows; tall week list as seven equal steps, content centred, date level with title; start hub button outlined so the waiting create pill reads as waiting.
Critics on r19 (Sonnet S, Opus T): S01 7.5/7.5, S02 6.5/6.5, S03 8/8.5, S05 7.5/7, S06 7/8. Median S01 7.5, S02 6.5, S03 8.25 (bar met), S05 7.25, S06 7.5.

## Round 20
Changes: edit bar sits centred on each card's lower edge (tile overflow visible while arranging, art band keeps its round corners), so cards keep the same content and layout as normal mode; bigger count in the small people tile; chart marks the current month (past months 80%, axis label bold), bars fuller; narrow week card wraps long job lines instead of cutting names.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r20 (Sonnet U, Opus V): S01 7/7.5, S02 6/6.5, S03 8/8.5, S05 7/7, S06 7/7.5. Median S01 7.25, S02 6.25, S03 8.25, S05 7, S06 7.25. Both disliked the bar straddling the card edge and asked for one toolbar at a time.

## Round 21
Changes: arranging now rests calm: each card shows only its size chip in the top-right corner and keeps its content exactly as in normal mode; pointing at a card (or tabbing into its controls) opens the full bar there and darkens that card's dashed edge. Hidden buttons stay in place at opacity 0, so keyboard and tests reach them. Harness: S02 now hovers the Tài chính card before the shot. Dialog title gets the short terracotta rule.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r21 (Sonnet W, Opus X): S01 7.5/7.5, S02 7/7, S03 8/7.5, S05 6.5/7, S06 8/7.5. Median S01 7.5, S02 7, S03 7.75, S05 6.75, S06 7.75.

## Round 22
Changes: tall week list folds empty days to short lines while event days share the height; job lines wrap with text-wrap: pretty (no orphan word); tracked caps at 0.2em; rail labels on one line in small windows (10.5px); start art grain now dark and soft like the thumbnails (was light speckle that read as hatching).
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r22 (Sonnet Y, Opus Z): S01 7/7.5, S02 6.5/7, S03 7.5/7, S05 7/7.5, S06 7/8. Median S01 7.25, S02 6.75, S03 7.25, S05 7.25, S06 7.5.

## Round 23
Changes: start art cliff tapers into the sea and the scene scales to 0.9, so the rock no longer ends in a hard vertical cut; resting size chips in edit mode are quiet outlined pills (terracotta fill only inside the open bar); rail labels a step darker; leave-question title 30px and the leaving button gets a readable edge.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r23 (Sonnet AA, Opus AB): S01 7.5/7, S02 6.5/6.5, S03 7.5/6.5, S05 7/7, S06 7/7. Median S01 7.25, S02 6.5, S03 7, S05 7, S06 7.

## Round 24
Changes: resting size chip is one sand pill on every card (was invisible on paper, a disc on art); inactive toolbar pills darker so they read as resting, not broken; rail marks the current page with a soft tinted tile; narrow week card balances job lines; leave question: stronger blur and warmer veil behind, wider card with deeper shadow, body text 16px with no lone word.
Measured: build ok, e2e 8/8, unit 151/151.
Critics on r24 (Sonnet AC, Opus AD): S01 7.5/7, S02 7/6.5, S03 7.5/7, S05 7/6.5, S06 6.5/7. Median S01 7.25, S02 6.75, S03 7.25, S05 6.75, S06 6.75.

## Stop
User asked to stop after round 24. Bar of 8 not reached: best medians were S03 8.25 (r19, r20); since r21 every shot sits 6.75 to 7.75 with critics contradicting each other round to round. Remaining critic themes: week-list rhythm, People card empty band, edit-mode chrome and toolbar pill styles, start screen composition and art style, dialog scrim strength, 1024x700 density.
