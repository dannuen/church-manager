import { defineConfig } from '@playwright/test'
// T-93 Reviewer window probes. Run (after npm run build): npx playwright test --config evidence/T-93/playwright.config.ts
export default defineConfig({ testDir: '.', testMatch: 't93.spec.ts', timeout: 90_000, workers: 1, reporter: 'list', outputDir: 'test-results-t93' })
