import { defineConfig } from '@playwright/test'

// T-88: runs the T-83 Reviewer probes with output under evidence/T-88.
export default defineConfig({ testDir: '../T-83', testMatch: 't83.spec.ts', timeout: 60_000, workers: 1, reporter: 'list', outputDir: 'test-results-t83' })
