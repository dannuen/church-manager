# Church Manager

A Windows desktop app (Electron + TypeScript + Svelte 5, built with electron-vite) that opens one church folder and shows it on a dashboard. It opens no network port.

You need Node 26.

- First time: `npm install`
- Start the app: `npm start`
- Tests: `npm test` (unit), `npm run build; npm run e2e` (click-through of the real window, `tests/e2e/*.spec.ts`: smoke, nav, lists, people, person, families, chiphai, ministries, bcs, care, settings, money, money-tile, money-report, fullscreen and more; fake church in a temp folder)
- Developer mode with live reload: `npm run dev` (its reload server listens on `127.0.0.1` only)

See `QUICKSTART.md` for how to use it, and `PLAN.md` for the design.
