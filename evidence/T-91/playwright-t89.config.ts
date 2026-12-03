import { defineConfig } from '@playwright/test'
// T-91: runs the T-89 window probes with output under evidence/T-91.
export default defineConfig({ testDir: '../T-89', testMatch: 't89.spec.ts', timeout: 90_000, workers: 1, reporter: 'list', outputDir: 'test-results-t89' })
