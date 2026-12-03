import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: '.', testMatch: process.env.SPEC ?? 'families.spec.ts', timeout: 120_000, workers: 1, outputDir: './test-results' })
