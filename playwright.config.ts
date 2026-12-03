import { defineConfig } from '@playwright/test'

// @fullscreen (CONSTITUTION 14) runs only with `npm run e2e:fullscreen` until design step DF fixes today's screens;
// DF then deletes grepInvert so the plain `npm run e2e` runs it too.
const fullscreenOnly = process.argv.includes('@fullscreen')

export default defineConfig({ testDir: 'tests/e2e', timeout: 60_000, workers: 1, grepInvert: fullscreenOnly ? undefined : /@fullscreen/ })
