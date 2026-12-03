import { defineConfig } from 'vitest/config'

// T-128 review probes only. Run from the project folder:
//   npx vitest run --config evidence/T-128/vitest.config.ts
export default defineConfig({
  test: { globals: true, root: process.cwd(), include: ['evidence/T-128/*.test.ts'] }
})
