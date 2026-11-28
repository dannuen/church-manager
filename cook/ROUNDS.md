# Cook ledger: Church Manager look

Started: 2026-11-28 17:09 +07
Time: floor none | cap about 5h (to about 22:10)
Bar: composition 9 | light 9 | color 9 | materials 9 | detail 9 (out of 10)
Calibration offset: none yet
Usage: 5h window, about 20% per hour, never 100%
Gate: stills approved yes (r10, user: "Approve round 10") | final: commits on design/glass-theme
Best so far: r10, cook/stills/r10/ (approved)

## Decisions

- 17:12 Light frosted glass leads, R03/R05 accents only, because intake default 1.
- 17:12 Placeholder tiles (care-week, roster-week, money) get a designed empty state, not fake charts, because they have no data yet and fake numbers would mislead the pastor.
- 17:12 Rail widens to show module titles under icons (R04 sidebar), icons as inline SVG mapped by module id, because letters do not match the references.

## User feedback inbox

- 17:10 "Defaults with 5 hours run time" | done
- after r08 "Keep refining" (stills not approved) | done, r09 to r10

---

## Round 01

Time: 17:09 to 17:20 | elapsed 0.2h
Focus: first pass of the whole look (shell, rail, band, tiles, start card).

Changes:
- theme.css rewritten: glass shell inset on a grey ground, pill buttons, dark active pill, tiles radius 26 with rim and soft shadow, big numbers 76px.
- Frame: rail tiles with line icons (Icon.svelte) and labels, date under the title. Band, body and dash use display: contents so the toolbar sits on the title row.
- Placeholder tiles: "Sắp có" pill and a grey sketch of future content.
- Start: one glass card, church rows with avatar letter.

Stills: cook/stills/r01c/ | Side by side: cook/compare/r01/

Scores, eyeballed: critic medians (3 critics, sonnet, zero context)

| Shot | Comp | Light | Color | Materials | Detail |
|---|---|---|---|---|---|
| S01 vs R01 | 6 | 5 | 4 | 5 | 5 |
| S01 vs R04 | 6 | 5 | 6 | 5 | 5 |
| S03 vs R02 | 5 | 5 | 4 | 5 | 5 |

Measured: vitest 151 passed; npm run build ok. Ref colours (px.mjs): R01 ground #cccccc, shell #f2f2f2, cards #f8f8f8; R04 active tile #414141.
Not checked: e2e (needs Electron run), Electron itself.

Top gaps: 1 color: everything grey-white, no chromatic accent (R01 gradient hero card, R02 coral-blue). 2 materials: tiles read as paper, no pearly backdrop for glass. 3 detail: empty voids in tiles, no header icon chips.
Stop check: bar no -> next round
Next focus: color and glass (hero gradient people tile, tinted backdrop, icon chips).

## Rounds 02 to 05

Time: 17:20 to 17:27
Changes:
- r02: tinted page backdrop (peach top left, sky bottom right), translucent shell with backdrop blur, people tile as the coloured hero card (orange light top right, deep blue below), header icon chips, varied avatar hues.
- r03: stronger layered tile shadow (--lift), white tile fill, skeleton contrast up, start sections as white cards, chevrons on church rows.
- r04: soft layered hills at the foot of empty tiles (peach for visits, sage for roster), rail in a recessed well, icon stroke 1.75, start brand mark and airy backdrop.
- r05: sketches aligned to the top, bordered "Sắp có" pill, money sketch gets 3 KPI blocks and a capped chart, hero glare softened, title weight 500.

Scores, eyeballed: critic medians (3 critics per round, sonnet; r04 one opus)

| Round | Comp | Light | Color | Materials | Detail |
|---|---|---|---|---|---|
| r02 dashboard | 6 | 4.5 | 5.5 | 4.5 | 5 |
| r02 start | 5 | 4 | 5 | 5 | 5 |
| r03 dashboard | 6 | 5 | 6 | 5 | 5 |
| r03 start | 5 | 5 | 4 | 5 | 5 |
| r04 dashboard | 6 | 5 | 6 | 5 | 5 |

Top recurring gap: density. The references are full of data; three of four app tiles have no data yet, so critics keep asking for real charts and numbers. Decision 17:27: do not invent data; the bar of 9 cannot be met on composition and detail until real modules exist. Log, tell the user.

## Rounds 06 to 08

- r06: edit mode and leave question styled (dark "Ở lại", glass control bars on the hero). E2E in real Electron: 8 passed (49.3s).
- r07: deeper shell shadow, coloured glow under the hero, rail icons 24px.
- r08: sketches take their tile hue, muted text darker (#5b6070), stronger active rail shadow, larger start mark.

Scores, eyeballed: r07 panel (3 critics: 2 sonnet, 1 opus; one sheet of all three shots): comp 7 | light 6 | color 6.5 | materials 6 | detail 6.5 (medians).
Measured: vitest 151 passed, build ok, e2e 8 passed (r04 code; r05 to r08 are CSS plus Placeholder markup, e2e not rerun).
Stop check: bar 9 not met. Stopped at about 6.5 median: critics' remaining gaps are mostly "empty tiles, add real data", which needs the care, roster and money modules. Waiting on user approval of stills.
Best so far: r08, cook/stills/r08/.

## Rounds 09 to 10 (after "Keep refining")

- r09: tiles translucent with backdrop blur, soft colour washes inside the shell so the glass shows them, grid lines in the money sketch, taller sage hills.
- r10: white 1px rim on tiles, hero streak blurred away with a soft white highlight top left, money chart clearer with a blue area fill, edit controls as a glass bar (a floating version covered the 248 number, reverted).

Scores, eyeballed: medians of 3 critics (2 sonnet, 1 opus), same sheet format as r07.

| Round | Comp | Light | Color | Materials | Detail |
|---|---|---|---|---|---|
| r07 | 7 | 6 | 6.5 | 6 | 6.5 |
| r09 | 6.5 | 5.5 | 6 | 5.5 | 6 |
| r10 | 6.5 | 6 | 6.5 | 6 | 5.5 |

Measured: vitest 151 passed, build ok, e2e 8 passed (16.8s) on r10 code.
Note: r09 and r10 critics mostly ask for things already in place (backdrop blur, inset rim, layered shadow); they judge a downscaled sheet. Scores have been flat within noise (about 0.5) since r07. Next gains need user direction or real tile data.

## Shipped

User approved r10 stills. Deliverable: commits on branch design/glass-theme (theme.css, Icon.svelte, Frame, Grid, Start, PeopleTile, Placeholder). Not merged, not pushed.

## Reopened

- after ship "can we keep refining?" | open. Decision: critics now get full-size stills (one shot per critic) instead of the downscaled sheet, since r09/r10 critics could not see the detail.

## Rounds 11 to 15 (after "can we keep refining?" and "keep going")

Critics now get one full-size still each: opus S01 vs R01, sonnet S01 vs R04, sonnet S03 vs R02.

- r11: compact edit chips, wider rail, frosted disabled button, grain on the shell.
- r12: hero cleanup, roster sketch spacing.
- r13: tinted start card, rows at 60% white, top-left scrim on the hero so the title reads, roster rows spread.
- r14: wave footers cut from 34% to 13-17% of tile height and fainter; hero peach centre removed (it went grey where it met the blue); 248 at 92px; title 44px; start sections translucent with one rim, smaller avatars, deeper card shadow.
- r15: card bodies near-neutral white (tints only at the foot); roster as a list at 58px pitch with hairline dividers and two-line rows; sketch bars and chart grid stronger; start inner panels at 46% white.

Scores, eyeballed: per-critic (R01 / R04 / R02), median.

| Round | Comp | Light | Color | Materials | Detail |
|---|---|---|---|---|---|
| r13 | 6 / 7 / 6 | 6 / 6 / 6 | 6 / 6 / 6 | 7 / 6 / 5 | 6 / 6 / 6 |
| r14 | 6 / 7 / 7 | 6 / 6 / 6 | 5 / 6 / 6 | 6 / 5 / 6 | 6 / 6 / 6 |
| r15 | 7 / 7 / 7 | 7 / 6 / 6 | 7 / 6 / 6 | 7 / 5 / 6 | 6 / 6 / 6 |
| r15 median | 7 | 6 | 6 | 6 | 6 |

Measured: vitest 151 passed (r13 code); build ok and e2e 8 passed (24.3s) on r14 code. r15 changes are CSS only.
Note: critics conflict. R01 asks for neutral near-opaque white cards; R04 asks for 55-65% translucent cards. Rail size, hero saturation and title size get opposite asks too. The R01 critic (opus) rose to 7/7/7/7/6 on r15. The remaining gap is mostly empty placeholder tiles, which stay empty until real modules exist.
Bar 9 not met. Best so far: r15.

## Rounds 16 to 17 (user direction)

- User: "Make the sidebar into icons only, shows description on hover. And can we have these glassy pills for the top pills" (R06, frosted toggle). Then: "use these gradients for the cards." (R07, blurred orb covers).
- r16: rail 56px icon tiles (rail width 116 to 84px); the name shows in a dark pill to the right on hover (label stays in the DOM for screen readers; title attributes removed so no double tooltip). Top pills are frosted glass with a bright rim and inner glow; the main action (Xong) is lit orange glass.
- r17: hills removed. Each card holds one blurred orb with a coloured halo: people orange to red to violet with a violet pocket and magenta rim (fills the card), care pale blue with a pink halo, roster yellow to orange with a green halo, money blue to lilac with a violet halo. Fix: hover style no longer whitens the orange pill.

Measured: vitest 151 passed, build ok, e2e 8 passed (16.6s) on r17 code. Critics not run on r16 or r17 (user-directed changes).

## Round 18 ("keep refining", then a new rail reference)

- r17 critics (full size): S01 vs R01 6/6/6/7/6; orbs vs R07 light 4, color 6, materials 3, detail 3 ("cropped blobs, no circle silhouette, no halo"); pills vs R06 light 5, materials 4, detail 4.
- User mid-round: "Try this for the side bar buttons, aim to match it as close as possible" (a black capsule sidebar that grows out of the screen edge, round dark buttons with coloured rings). The image came only in chat, not as a file, so it is not in cook/refs.
- r18: orbs rebuilt as whole spheres inside each card: a defined edge (3px blur), light leaking at the rim (inset glow), a thin coloured ring and a two-layer halo. The people card is now light with dark 248 and one warm orb at the right. Smaller orbs on short windows.
- Rail: a black capsule flush with the shell's left edge, with concave fillets top and bottom. 50px round dark buttons, each with a coloured ring (people orange, care green, roster yellow, money blue; the current page white). The name shows on hover. Rings are full circles: partial arcs would show progress the app does not have. There is no settings button, since there is no settings feature.
- Pills: specular streak on top, layered directional shadow.

Measured: see commit; critics not run on r18 yet.

- r19: user "Bring back the colour": people card back to the full orange-red-violet orb fill with white type; it keeps that size on short windows. vitest 151 passed, build ok, e2e 8 passed.

r19 critics (full size): S01 vs R01 6/6/6/6/5; orbs vs R07 light 6, color 6, materials 4, detail 4 (up from 4/6/3/3 on r17); rail and pills light 5, materials 4, detail 5. Main asks: wide soft chromatic halo per orb, remove the hard white streak on the blue orb, a deep dark core per orb, thicker bright rim and inner glow on the pills, subtle rim light on the black rail.

## Rounds 20 to 21 (user: "Yes, fix them")

- r20: orbs with a dark core, a two-hue chromatic fringe and a wide tinted halo. People card with a glass sheen and a lit top edge, its orb widened so no pale fringe shows. Pills with a 2.5px bright rim, milky body and inner glow; the orange pill lit from inside. Rail with a dark gradient and a faint rim light; ring buttons with a coloured inner and outer glow.
- r21: orb bodies crisper (blur 6px to 2.5px); money orb moved under the chart line so it no longer crosses the stat tiles; hover label dark (#111) with a hairline border.

Scores (critic medians, eyeballed):
| Shot | r19 | r20 | r21 |
|---|---|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 6/6/6/6/5 | 6/6/6/6/5 | not run |
| Orbs vs R07 (light/color/mat/detail) | 6/6/4/4 | 5/5/4/4 | 5/5/4/4 |
| Rail and pills (light/mat/detail) | 5/4/5 | 6/5/6 | not run |

Measured: vitest 151 passed and e2e 8 passed on r20; build ok and e2e 8 passed on r21.
Note: the orb critics keep asking for the people card to be a sphere on a light card; the user chose the full colour card ("Bring back the colour"), so that ask stays open by design. Hook finding "side-tab" on the rail rim light suppressed for theme.css (a 1px highlight on the user's black capsule, not an accent bar).

## Rounds 22 to 27 (user: "keep refining until reach the score", then "only 1 card should be the hero with a color background")

- r22-r24: orbs as a layered component, cooler frame, whiter cards, glass rims on pills and rail.
- r25: per the user, orbs removed from every card except the people hero. Other cards are plain white with neutral grey sketches. Orb.svelte deleted.
- r26: roster rows fill the card, care rows spread with dividers, taller chart, 38px chips, glass shard on the hero, orange halo on the main pill, deeper lift.
- r27: white cards turn translucent with a lit top rim, a faint sheen and a two-layer cool shadow. The hero shard now has a curved lens edge with a bloom. More air above the title row. The money stat strip is an inner glass tier with a clearer chart. Tuần này gets a spine through the day chips. Rail fillets are now 38px. Pill rims are bright on top and darker at the foot, and the orange pill glows from the bottom.

Scores (critic medians, eyeballed):
| Shot | r26 |
|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 7/6/7/6/6 |
| S01 vs R04 | 7/5/6/5/6 |
| Rail and pills (light/mat/detail) | 5/4/5 |

Measured: vitest 151 passed, build ok and e2e 8 passed on r26 (commit 22b9400).
- r28: neutral pearl-grey frame and backdrop (peach and lavender washes removed), near-opaque white cards, darker sketch bars, solid light chart grid, title weight 500.

| Shot | r26 | r27 | r28 |
|---|---|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 7/6/7/6/6 | 6/5/6/5/4 | 6/6/6/5/4 |
| S01 vs R04 | 7/5/6/5/6 | 7/5/6/5/6 | 6/5/7/4/5 |
| Rail and pills (light/mat/detail) | 5/4/5 | 6/5/6 | not run |

Measured: vitest 151 passed, build ok and e2e 8 passed on r28 (commit 82ef4db).
Note: plateau. Scores have stayed at 5-6 since r19, and the critics now contradict each other between rounds: r27 asked for translucent cards, r28 asks for more lift and opacity. Detail is held down mostly by empty "coming soon" tiles, which critics read as bare.

## Rounds 29 to 30 (user: "Show real tile data", then chose "Sample data in stills only")

- The care, roster and money features are later plans and have no data yet. Their finished tile looks are now built in `src/renderer/modules/Preview.svelte`:
  - Tài chính: this month's Thu, Chi and Số dư, plus Thu and Chi bars per month with two average lines.
  - Thăm tuần này: progress (1/3) and this week's suggestions, each with a "Cần thăm" reason chip.
  - Tuần này: the week's days with events and jobs; empty days fold small.
- The sample data lives only in `cook/harness/mock.js` (`tilePreview`). The app has no tilePreview, so it keeps the grey "Sắp có" sketch until each feature lands. `?sketch` in the harness shows the sketches.
- r30: lighter graphite chart, light-weight figures, empty days folded, visit rows spread down the card.

| Shot | r28 | r29 | r30 |
|---|---|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 6/6/6/5/4 | 6/5/6/5/5 | not run |
| S01 vs R04 | 6/5/7/4/5 | 6/5/7/4/5 | not run |

Measured: vitest 151 passed, build ok and e2e 8 passed on r30. svelte-check shows one error that was already there (the `./theme.css` side-effect import type in App.svelte); it was not touched.
Open asks from r29: a frame floating on a darker backdrop, inset rather than full-window; recessed money stat wells; a lighter material on the cards.

- r31: user: "this button looks too popped out, change it design to something more subtle" (the orange Xong pill, with R08 smoked-glass toggle as the look). Xong is now dark smoked glass: graphite body, a thin rim brightest at the foot, a soft inner shade on top, no glow or halo. R08 saved to cook/refs.

Decision (user, after r31): "Keep it filling the window". The frame stays full-window; critics are told not to ask for a floating inset frame.
- r32: money figures sit in sunken wells; white cards get a softer glass face and a wide faint shadow; empty-day chips sunken too.

| Shot | r29 | r32 |
|---|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 6/5/6/5/5 | 6/5/6/5/6 |
| S01 vs R04 | 6/5/7/4/5 | 6/5/7/4/6 |

Measured: build ok and e2e 8 passed on r32.
Both critics agree on next focus: uneven gaps in Tuần này (rows should size to content, empty days compact), and the slate chart that reads dull next to the hero.

## Rounds 33 to 34 (user: "Try this design for the cards", design/glass-card)

- r33: the white cards take the glass card from design/glass-card. They are clear glass with a faint white wash, a bright 1.25px inner rim, a hairline outline, a soft shadow and a 36px corner. The stat wells, day chips, avatars and "Sắp có" tag are smaller glass chips. Header icons and the Sunday chip sit in copper discs. A faint scene is painted behind the grid so the glass has something to blur.
- r34: both critics found the scene too flat, so the cards read as grey paper. The scene is now warm (peach and beige light, a soft orange glow under the money card, a light shaft). The cards get a crisper rim, a warm hairline, a warm lift and a top-left sheen. The chips get a white edge and a backdrop blur.

| Shot | r32 | r33 |
|---|---|---|
| S01 vs R01 (comp/light/color/mat/detail) | 6/5/6/5/6 | 6/5/5/5/5 |
| Cards vs design/glass-card (light/mat/detail/overall) | not run | 4/4/5/4 |

Measured: vitest 151, build ok and e2e 8 passed on r33; build and e2e rerun on r34. r34 has not been scored by critics.

Decision (user, after r34): "Keep warm light, match the top button with the card style too."
- r35: top pills take the glass card's chip material (light glass, white rim, warm hairline, soft warm shadow). Xong is the card's quiet copper button: a matte gradient with no glow, which keeps the earlier "more subtle" ask.

Decision (user, after r35): "The sidebar look out of place with this design, change it to fit." The black capsule is replaced by a glass capsule in the card material.
- r36: the rail is now a floating glass capsule in the card material, with no black and no edge fillets. Buttons are glass discs with dark ink icons. The current page sits in the copper disc. Module hues stay only as a small dot under each disc. The hover label is a light glass pill.

## Rounds 36 to 39 (user: "keep refining")

- r36: the rail becomes a glass capsule (logged above).
- r37: the chart and the progress bar take the card's copper. Chi bars are pale glass. Week rows share the spare height.
- r38: the ground turns warm cream-to-sand. Greys turn ink-brown. Số dư is copper, not green. The chart gets a Thu/Chi/Trung bình legend. Free days fold small.
- r39: stronger warm light behind clearer glass, with a deeper rim and a warm lift. Week rows sit at their own height with a fixed gap. The stat wells are see-through. Bars are 14px wide. A finished visit shows a copper check instead of a strikethrough.

| Shot | r37 | r38 |
|---|---|---|
| S01 vs R01 + card (comp/light/color/mat/detail) | 7/4/6/5/6 | 6/5/7/5/6 |
| S01 vs R04 + card | 6/4/7/4/6 | 6/5/7/4/6 |

Measured: vitest 151, build ok and e2e 8 passed on r39. r39 has not been scored by critics.
Still open: the hero's empty middle (critics say leave it rather than invent data), and the y-axis labels on the chart.
