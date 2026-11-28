# Prompt for the style session (Fable 5.2): base theme mockups

Copy everything below the line into a new session opened in `F:\Church Manager App`.

---

You are designing the look of a desktop church manager app (Electron + Svelte 5, Vietnamese UI). This
session makes **mockups only**, so the pastor can see and pick a direction before anything is built.
Do not change anything in `src/` in this session.

## Read first

1. `docs/specs/2026-11-27-markdown-vault-redesign-design.md`: §6.1 Dashboard, §6.2 People, §8 Build
   order (the style step and the looks the pastor asked for).
2. `docs/specs/2026-11-28-style-step-notes.md`: decisions already made (how the design work is split,
   the Obsidian-style theme system, themes live in the Hub only).
3. `src/renderer/theme.css`, `Frame.svelte`, `Grid.svelte`, `Start.svelte`, `modules/registry.ts`: the
   real skeleton your design must fit (left icon rail, top title band, 3 × 2 tile grid, one screen,
   no page scroll).
4. The 11 reference images in `design/references/`. Look at every one.

Load the `frontend-design` skill and the `ui-ux-pro-max:ui-ux-pro-max` skill before you design, and
follow them.

## What the pastor wants

- **Very modern.** Transparency: glass and frosted glass. Gradients: mesh gradients, abstract blurred
  gradients, soft glows.
- **Lively, not plain.** Cards must not be flat blocks of color. Dashboard tiles carry photos or rich
  gradient art, and every module has an icon.
- **Graphs sit on a gradient** behind them, never on a plain card. `11-glass-charts-dashboard.jpg` is the
  graph inspiration: glass panels, gradient fills under lines, soft rings and bars.
- The references are **inspiration, not layouts to copy.** Find the shared language and make one design
  of your own that fits this app. What they show:
  - `01`, `02`: frosted glass cards over a warm, blurred photo scene; an elegant serif headline; pill
    buttons; icon chips.
  - `03`, `09`, `10`: glossy glass controls (toggles, sliders) with depth, inner light and glow.
  - `04`, `07`, `08`: grainy, blurred gradient blobs and orbs: background art and tile art.
  - `05`: a warm palette (clay, peach, ivory, ink) and soft raised components.
  - `06`: dark cards with glowing accent shapes.
  - `11`: glass data panels and gradient charts.

## Hard limits

- **Readable first.** The pastor uses this every day. Body text meets WCAG AA contrast on top of the
  glass in every mockup. Glass and blur must never make text hard to read.
- **Vietnamese text.** Every font must render Vietnamese diacritics well (test with "Hội Thánh",
  "Người", "Thăm viếng tuần này", "Tân tín hữu"). Fonts are bundled locally, never loaded from the web.
- **No remote URLs.** Photos, fonts and icons are local files. Put them in `design/mockups/assets/`.
  Photos: use free-license stock (for example Unsplash or Pexels license) and list each file's source
  and license in `design/mockups/assets/SOURCES.md`. Fitting subjects: warm light, nature, a church
  interior, hands, a gathering. Abstract gradient art can be CSS or SVG.
- **Icons:** one consistent icon set (for example Lucide), saved locally as SVG.
- **Themes must stay possible.** Write every color, font, size, radius, blur and shadow as a CSS
  variable with the `--cm-` prefix. Dark and light are both required. A later theme must be able to
  change the whole look by setting variables only.
- **One screen, no page scroll** on the dashboard, at 1366 × 768 and at 1920 × 1080.
- Keep motion quiet and respect `prefers-reduced-motion`.

## What to make

Make **3 distinct directions** for the base theme. For example: one warm (clay and peach light over
a photo scene), one cool (teal or blue glass over a mesh gradient), one dark with glow. Choose your own
three, but make them clearly different from each other.

For each direction, build static HTML + CSS mockups in `design/mockups/<direction-name>/`, using fake
Vietnamese church data:

1. **Dashboard**: left icon rail, title band with a big headline ("Hội Thánh Bình An"), and the 3 × 2
   grid with these tiles: Người (people count and a few faces), Thăm tuần này (visits this week),
   Tuần này (this week's roster), Tài chính (money, with a gradient-backed chart). Leave one or two
   cells empty so the background shows through.
2. **People list**: search box, filter chips (Trong, Ngoài, Đang đến, Đã kết thúc, Tất cả), a table
   with photo, name, age, status badge and phone.
3. **Person page**: the details, and a timeline of statuses and milestones (Tin Chúa, Báp-têm,
   Tân tín hữu → Tín hữu).
4. **Parts sheet**: buttons (main, plain, danger), input, search, filter chip, segmented toggle,
   status badges for all four status groups, a warning box, a dialog, a tile with a chart.

Show each screen in both light and dark (a toggle on the page is fine).

Also make `design/mockups/index.html`: one page that links all three directions side by side, with a
few lines per direction on its idea, its palette and its fonts.

## When you are done

Open `design/mockups/index.html` in the browser and check every screen at both sizes, in light and
dark. Fix anything that overflows, scrolls or is hard to read. Then stop and report: the three
directions in a few lines each, which one you'd pick and why, and anything you could not do. The
pastor picks one direction (or mixes parts), and a later session turns it into `design/STYLE.md`,
the theme variable list and the real `theme.css`.
