import { defineConfig } from 'vitest/config'
// T-101 Reviewer probes. Run: npx vitest run --config evidence/T-101/vitest.config.ts --silent=false --reporter=verbose
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-101/*.test.ts'], testTimeout: 120_000 } })
