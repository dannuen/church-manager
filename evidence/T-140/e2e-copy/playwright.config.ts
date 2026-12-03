import { defineConfig } from '@playwright/test'
// Copies of tests/e2e at 7184d75; only MAIN (CM_MAIN), import depth and the screenshot path (T-140) differ.
export default defineConfig({ testDir: '.', timeout: 60_000, workers: 1, outputDir: '../test-results/e2e' })
