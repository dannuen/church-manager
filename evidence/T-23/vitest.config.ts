import { defineConfig } from 'vitest/config'
// Reviewer probes for T-23. Run from the project folder:
//   npx vitest run --config evidence/T-23/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-23/*.test.ts'] } })
