import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'
// Reviewer probes only (T-67). Run: npx vitest run --config evidence/T-67/vitest.config.ts
export default defineConfig({ root: resolve(__dirname, '../..'), test: { globals: true, include: ['evidence/T-67/*.test.ts'] } })
