import { defineConfig } from 'vitest/config'

// T-89 Reviewer probes. Run: npx vitest run --config evidence/T-89/vitest.config.ts --silent=false --reporter=verbose
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-89/*.test.ts'] } })
