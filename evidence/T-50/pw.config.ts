import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 'shots.spec.ts', timeout: 60_000, workers: 1, outputDir: '../../test-results/T-50' })
