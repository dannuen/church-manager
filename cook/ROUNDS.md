# Cook ledger: Church Manager look

Started: 2026-11-28 17:09 +07
Time: floor none | cap about 5h (to about 22:10)
Bar: composition 9 | light 9 | color 9 | materials 9 | detail 9 (out of 10)
Calibration offset: none yet
Usage: 5h window, about 20% per hour, never 100%
Gate: stills approved no | final: commit on branch
Best so far: none

## Decisions

- 17:12 Light frosted glass leads, R03/R05 accents only, because intake default 1.
- 17:12 Placeholder tiles (care-week, roster-week, money) get a designed empty state, not fake charts, because they have no data yet and fake numbers would mislead the pastor.
- 17:12 Rail widens to show module titles under icons (R04 sidebar), icons as inline SVG mapped by module id, because letters do not match the references.

## User feedback inbox

- 17:10 "Defaults with 5 hours run time" | open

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
