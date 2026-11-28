import { defineConfig } from 'vitest/config'
// Reviewer probes only (T-38). Run: npx vitest run --config evidence/T-38/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-38/*.test.ts'], testTimeout: 120000 } })
