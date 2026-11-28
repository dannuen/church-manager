import { defineConfig } from 'vitest/config'
// Reviewer probes only (T-27). Run: npx vitest run --config evidence/T-27/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-27/*.test.ts'] } })
