import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 'start-screen.spec.ts', timeout: 60_000, workers: 1, outputDir: '../../test-results/T-49' })
