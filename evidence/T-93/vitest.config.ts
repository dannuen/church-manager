import { defineConfig } from 'vitest/config'
// T-93 Reviewer probes. Run: npx vitest run --config evidence/T-93/vitest.config.ts --silent=false --reporter=verbose
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-93/*.test.ts'] } })
