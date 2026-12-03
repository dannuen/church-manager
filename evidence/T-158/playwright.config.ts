import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: __dirname, testMatch: 'probe.spec.ts', timeout: 90_000, workers: 1, outputDir: __dirname + '/test-results' })
