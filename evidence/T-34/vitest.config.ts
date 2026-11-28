import { defineConfig } from 'vitest/config'
// Reviewer probes for T-34. Run from the project folder:
//   npx vitest run --config evidence/T-34/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-34/*.test.ts'], testTimeout: 60000, fileParallelism: false } })
