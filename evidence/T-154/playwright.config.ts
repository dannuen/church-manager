import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: __dirname, testMatch: 'dup.spec.ts', timeout: 60_000, workers: 1, outputDir: __dirname + '/test-results' })
