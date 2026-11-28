import { defineConfig } from '@playwright/test'

export default defineConfig({ testDir: '.', testMatch: 'probe.spec.ts', timeout: 90_000, workers: 1 })
