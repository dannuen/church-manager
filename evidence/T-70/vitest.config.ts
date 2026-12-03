import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'
// Reviewer probes only (T-70). Run: npx vitest run --config evidence/T-70/vitest.config.ts
export default defineConfig({ root: resolve(__dirname, '../..'), test: { globals: true, include: ['evidence/T-70/*.test.ts'] } })
