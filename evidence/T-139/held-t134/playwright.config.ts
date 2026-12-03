import { defineConfig } from '@playwright/test'
// Copy of evidence/T-134/probe.spec.ts: import depth, the new sentence, and the person alert read inside the form.
export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', timeout: 120_000, workers: 1, outputDir: './test-results' })
