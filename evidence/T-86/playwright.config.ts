import { defineConfig } from '@playwright/test'

// T-86 Reviewer probes. Run (after `npm run build`): npx playwright test --config evidence/T-86/playwright.config.ts
export default defineConfig({ testDir: '.', testMatch: 't86.spec.ts', timeout: 90_000, workers: 1, reporter: 'list', outputDir: 'test-results' })
