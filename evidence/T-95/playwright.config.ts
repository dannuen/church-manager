import { defineConfig } from '@playwright/test'
// T-95 Reviewer window probes. Run (after npm run build): npx playwright test --config evidence/T-95/playwright.config.ts
export default defineConfig({ testDir: '.', testMatch: 't95.spec.ts', timeout: 90_000, workers: 1, reporter: 'list', outputDir: 'test-results-t95' })
