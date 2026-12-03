import { defineConfig } from 'vitest/config'
// T-97 Reviewer: the realistic sweep and the new attack. Run: npx vitest run --config evidence/T-97/vitest.config.ts <file>
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-97/*.test.ts'], testTimeout: 300_000 } })
