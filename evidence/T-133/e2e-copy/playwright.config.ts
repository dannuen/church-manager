import { defineConfig } from '@playwright/test'
// Copies of tests/e2e/*.spec.ts at cb0a8ae; only the MAIN line (CM_MAIN) and the import depth differ.
export default defineConfig({ testDir: '.', timeout: 60_000, workers: 1, outputDir: './test-results' })
