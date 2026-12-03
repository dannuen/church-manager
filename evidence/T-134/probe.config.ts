import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 'probe2.spec.ts', timeout: 120_000, workers: 1, outputDir: './test-results-probe' })
