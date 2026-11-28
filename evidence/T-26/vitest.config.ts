import { defineConfig } from 'vitest/config'
// Reviewer probes for T-26. Run from the project folder:
//   npx vitest run --config evidence/T-26/vitest.config.ts
export default defineConfig({ test: { globals: true, include: ['evidence/T-26/*.test.ts'], testTimeout: 30000 } })
