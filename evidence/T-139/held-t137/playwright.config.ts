import { defineConfig } from '@playwright/test'
// Copy of evidence/T-137/probe.spec.ts: import depth; edit forms expect the new sentence in the form alert; group 3 also asserts the OLD sentence.
export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', timeout: 120_000, workers: 1, outputDir: './test-results' })
