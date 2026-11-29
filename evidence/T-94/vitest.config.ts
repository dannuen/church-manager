import { defineConfig } from 'vitest/config'
// T-94. Run: npx vitest run --config evidence/T-94/vitest.config.ts --silent=false --reporter=verbose
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-94/*.test.ts'] } })
