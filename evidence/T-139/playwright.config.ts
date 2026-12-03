import { defineConfig } from '@playwright/test'

// Reviewer probes only; not part of the app's e2e run. Set CM_MAIN to the built main file of the commit under review.
export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', testIgnore: ['**/held-*/**', '**/e2e-copy/**'], timeout: 120_000, workers: 1, outputDir: './test-results' })
