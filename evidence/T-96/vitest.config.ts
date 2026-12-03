import { defineConfig } from 'vitest/config'
// T-96 Coder: the T-95 realistic sweep, writing its table into evidence/T-96. Run: npx vitest run --config evidence/T-96/vitest.config.ts
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-96/*.test.ts'], testTimeout: 300_000 } })
