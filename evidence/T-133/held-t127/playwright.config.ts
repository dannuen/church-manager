import { defineConfig } from '@playwright/test'
// Copy of evidence/T-127/probe.spec.ts (only the import depth changed), so its screenshots land here and not over T-127's.
export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', timeout: 120_000, workers: 1, outputDir: './test-results' })
