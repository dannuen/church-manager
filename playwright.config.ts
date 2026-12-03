import { defineConfig } from '@playwright/test'

// @fullscreen (CONSTITUTION 14) runs with every `npm run e2e` since design step DF; `npm run e2e:fullscreen` runs it alone.
export default defineConfig({ testDir: 'tests/e2e', timeout: 60_000, workers: 1 })
