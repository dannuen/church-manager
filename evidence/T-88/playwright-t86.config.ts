import { defineConfig } from '@playwright/test'

// T-88: runs the T-86 Reviewer probes with output under evidence/T-88.
export default defineConfig({ testDir: '../T-86', testMatch: 't86.spec.ts', timeout: 90_000, workers: 1, reporter: 'list', outputDir: 'test-results-t86' })
