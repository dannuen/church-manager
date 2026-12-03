import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'
// Tester probes only (T-68). Run: npx vitest run --config evidence/T-68/vitest.config.ts
export default defineConfig({ root: resolve(__dirname, '../..'), test: { globals: true, include: ['evidence/T-68/*.test.ts'], testTimeout: 60000 } })
