import { defineConfig } from 'vitest/config'
// T-92 Coder probes and proof re-runs. Run: npx vitest run --config evidence/T-92/vitest.config.ts
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-92/*.test.ts'] } })
