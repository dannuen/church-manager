# Shots

Harness: cook/harness (vite + mock window.church, real App.svelte). Viewport 1440x900, DPR 1. Run: `npx vite --config cook/harness/vite.config.mjs`, then `node cook/harness/shoot.mjs rNN`.

- S01 Dashboard, default layout (people 1x1, care-week 1x1, roster-week 1x2, money 2x1). Compare with R01 (whole-screen composition: big title top left, pill controls top right, white cards radius about 24, soft shadow, light grey ground, near-black big numbers) and R04 (frosted grey glass shell, left sidebar of rounded tiles, dark active tile).
- S02 Dashboard in edit mode (toolbar of pill buttons, dashed cells, tile controls). Compare with R01 toolbar pills.
- S03 Start screen (hub folder, church list, new church form). Compare with R02 (single frosted card on soft grey, greeting heading, pill controls, round + button).
- S04 Dashboard with broken-note warning. S05 Dashboard at 1024x700.

Take from:
- R01: card material (white about #f7f7f8 on #e6e6e6 ground, 1px white inner edge, radii 24 to 28px), typography (large light-weight titles, big numbers 48 to 64px weight 400), round "..." buttons on cards, dark pill for the active item.
- R02: soft drop shadow (large blur, low alpha), segmented pill control, gradient area chart (coral to blue), round + button.
- R04: frosted shell inset in a lighter page, sidebar tiles with icon above label, active tile dark #3d3d3d with white text, thin line icons.
- R03: one warm accent (orange) used sparingly.
- R05: soft layered hill silhouettes as an accent behind a tile bottom.
