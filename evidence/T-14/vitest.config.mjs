// Runs the reviewer's proof tests: npx vitest run --config evidence/T-14/vitest.config.mjs
import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { globals: true, include: ['evidence/T-14/*.test.ts'] } })
