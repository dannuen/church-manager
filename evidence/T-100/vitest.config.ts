import { defineConfig } from 'vitest/config'
// T-100: run the T-100 copy of the realistic sweep. npx vitest run --config evidence/T-100/vitest.config.ts evidence/T-100/realistic.test.ts
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-100/*.test.ts'], testTimeout: 300_000 } })
