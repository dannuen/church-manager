import { defineConfig } from 'vitest/config'
// Reviewer probes for T-29. Run from the project root:
//   npx vitest run --config evidence/T-29/vitest.config.ts
export default defineConfig({
  test: { globals: true, root: '.', include: ['evidence/T-29/*.test.ts'], testTimeout: 30000 }
})
