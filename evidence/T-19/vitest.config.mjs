// Runs the T-19 reviewer files only: npx vitest run --config evidence/T-19/vitest.config.mjs
import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { globals: true, include: ['evidence/T-19/*.test.ts'] } })
