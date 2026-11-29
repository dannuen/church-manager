# Brief: Church Manager restyle

Target: restyle the Church Manager desktop app in the visual language of the reference board. Stack: Electron + Svelte 5 + plain CSS (`src/renderer`).
References: cook/refs/R01-board.png (original file: 10.webp, the "Chapter One" reading-app board), crops R02 hero, R03 continue reading, R04 library, R05 notes. Take the visual language (cream paper, navy high-contrast serif headings, terracotta accent, pill filters and buttons, soft rounded cards, list rows with painted thumbnails, thin progress bars, sparse wide-tracked small caps, painted sea and cliff art) and lay it out for a desktop window. Do not copy the mobile layout or the "CHAPTER / ONE" wordmark.
Bar: about 95% match to the reference palette, type and spacing; every screen at 9/10 by fresh critics on side-by-side images.
Calibration offset: none yet.
Rules: zero external images; art is code-made SVG. Fonts: one serif for headings (Newsreader) and one sans for body text (Be Vietnam Pro), bundled locally from OFL @fontsource packages, both with Vietnamese diacritics. Initials stay as person avatars. The reference's cream ground, serif and tracked caps are allowed because the references win over the default ban list; the rest of the ban list holds (no purple gradients, no glowing orbs, no decorative particles, no 01/02/03 counters, no monospace uppercase, no em dashes in copy).
Must keep: all Vietnamese copy and all behaviour. Styling and markup only. Unit and e2e tests still pass.
Screens: Start screen, dashboard (rail plus tiles, normal and editing), and a People list. The People page does not exist yet (plan 3), so the People tile carries the library look.
Time: hard cap 6h. Started: 2026-11-28 12:40 UTC.
Usage: 5h window, about 20% per hour, never 100%.
Hardware: Windows laptop; realtime UI, keep it cheap (no heavy filters animating).
Deliverable: restyled `src/renderer`, approved stills, tests passing. No video.
Permissions: download OFL fonts only; one local git commit per round on the current branch; no push, no publish.
User's words: "Use this reference to design my app."
