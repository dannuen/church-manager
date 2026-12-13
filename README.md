# Church Manager

A Windows desktop app (Electron + TypeScript + Svelte 5, built with electron-vite) that opens one church folder and shows it on a dashboard. It opens no network port.

You need Node 26.

- First time: `npm install`
- Start the app: `npm start`
- Windows installer to send to someone: `npm run dist:win` makes `dist/Church-Manager-Setup-<version>.exe` (one click, no admin rights, not signed). Send `docs/huong-dan-cai-dat-windows.md` with it. Raise `version` in `package.json` before each new one.
- Mac installer: `npm run dist:mac`, only on a Mac (one `.dmg` for Apple and Intel chips, not signed by Apple; guide: `docs/huong-dan-cai-dat-mac.md`).
- Publish both: push a tag `v<version>`. `.github/workflows/release.yml` builds both on GitHub, tries each one (`npm run dist:try -- <program file>`) and makes a GitHub pre-release. Run the workflow by hand to build without publishing.
- Tests: `npm test` (unit), `npm run build; npm run e2e` (click-through of the real window, `tests/e2e/*.spec.ts`: smoke, nav, lists, people, person, families, chiphai, ministries, bcs, care, settings, money, money-tile, money-report, fullscreen and more; fake church in a temp folder)
- Whole check: `npm run check:full` (typecheck, unit tests, the `.md` control-character check, build, every e2e spec). It takes about 10 minutes, so it is also split into parts under 3 minutes each: `npm run check:part1` (check and build), then `check:part2` to `check:part17` (the e2e tests in sixteen shards, using the build from part 1). All green is a green full check. When a part nears 3 minutes, add a shard.
- E2e windows stay off the screen and never take the focus. To watch a run in PowerShell: `$env:CM_E2E_OFFSCREEN='0'; npm run e2e`.
- E2e screenshots go to `test-results/` (git-ignored), never to `evidence/`. Screenshots never go into git: `.gitignore` ignores every picture except the listed app and design files, and the pre-commit hook stops a forced add.
- Developer mode with live reload: `npm run dev` (its reload server listens on `127.0.0.1` only)

See `QUICKSTART.md` for how to use it, and `PLAN.md` for the design.
