import { defineConfig } from 'vitest/config'
// Reviewer probes for T-42. Run from the project folder: npx vitest run --config evidence/T-42/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-42/*.test.ts'], testTimeout: 60000, fileParallelism: false } })
