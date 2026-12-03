import { defineConfig } from '@playwright/test'
// Copies of tests/e2e/*.ts at 3413091; only the MAIN line (CM_MAIN) and the import depth differ.
export default defineConfig({ testDir: '.', timeout: 60_000, workers: 1, outputDir: './test-results' })
