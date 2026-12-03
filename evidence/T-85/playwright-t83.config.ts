import { defineConfig } from '@playwright/test'

// Runs the T-83 Reviewer probes with output under evidence/T-85 (the Reviewer's own folder is left alone).
export default defineConfig({ testDir: '../T-83', testMatch: 't83.spec.ts', timeout: 60_000, workers: 1, reporter: 'list', outputDir: 'test-results-t83' })
