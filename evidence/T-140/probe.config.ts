import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 'probe*.spec.ts', testIgnore: ['**/e2e-copy/**'], timeout: 180_000, workers: 1, outputDir: './test-results/probe' })
