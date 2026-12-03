import { defineConfig } from '@playwright/test'

// Reviewer probes only; not part of the app's e2e run. Uses the build already in out/ (built 15:46 for commit 3861696).
export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', timeout: 90_000, workers: 1, outputDir: './test-results' })
