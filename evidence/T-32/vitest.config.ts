import { defineConfig } from 'vitest/config'
// Reviewer probes for T-32. Run from the project folder:
//   npx vitest run --config evidence/T-32/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-32/*.test.ts'], testTimeout: 30000 } })
