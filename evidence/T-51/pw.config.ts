import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 'flow.spec.ts', timeout: 180_000, workers: 1, outputDir: '../../test-results/T-51' })
