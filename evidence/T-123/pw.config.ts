import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: 't123.spec.ts', timeout: 90_000, workers: 1, outputDir: './test-results' })
