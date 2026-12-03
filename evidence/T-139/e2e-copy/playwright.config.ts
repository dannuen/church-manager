import { defineConfig } from '@playwright/test'
// Copies of tests/e2e/*.ts at 7184d75; only the MAIN line (CM_MAIN), the import depth and the screenshot path (T-139, not T-138) differ.
export default defineConfig({ testDir: '.', timeout: 60_000, workers: 1, outputDir: './test-results' })
