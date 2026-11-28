# Brief: Church Manager look

Target: give the Church Manager app (Electron + Svelte 5) the look of the references, in CSS and Svelte markup, keeping the app layout (rail left, band on top, tile grid). Stack: src/renderer/theme.css + Svelte components.
References: cook/refs/R01 to R05 (1.jpg zentra overview, 2.png iconly members card, 3.png dark mountain dashboard, 4.jpg zixo glass finance, 5.webp training tracker). Light frosted glass leads (R01 layout and cards, R04 glass and sidebar, R02 gradient chart and soft shadow). R03 and R05 give accent ideas only. Close match in material, light, type, chart style; no copied logos or text.
Bar: composition 9, light 9, color 9, materials 9, detail 9 (out of 10, references about 8.5). Zero-context critic median decides.
Calibration offset: none yet.
Rules: CSS and inline SVG only, no new dependencies, no external images except the user's own files in design/. Vietnamese text renders well. Slop ban list (no purple gradients, eyebrow labels, monospace uppercase, em dashes, glowing orbs, decorative particles). No app logic changes; no fake data shown as real.
Mode: light only.
Screens: dashboard (frame, rail, band, tiles, edit mode) and Start screen.
Time: about 5h run time (user). Started: 2026-11-28 17:09 +07.
Usage: 5h window, about 20% per hour, never 100%.
Hardware: local Windows PC, headless Chrome for stills.
Deliverable: updated theme.css and Svelte markup, committed on branch `design/glass-theme`. Stills after each round. No merge to main without approval.
Permissions: download no, push no, publish no. Local commits only.
User's words: "I want to design the app to manage my church using css, follow the app layout and match my reference images style." Then: "Defaults with 5 hours run time".
