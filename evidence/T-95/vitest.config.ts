import { defineConfig } from 'vitest/config'
// T-95 Reviewer probes. Run: npx vitest run --config evidence/T-95/vitest.config.ts <file> --silent=false --reporter=verbose
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-95/*.test.ts'], testTimeout: 300_000 } })
