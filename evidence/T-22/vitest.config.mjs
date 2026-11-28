// Runs the T-22 reviewer files only: npx vitest run --config evidence/T-22/vitest.config.mjs
import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { globals: true, include: ['evidence/T-22/*.test.ts'] } })
