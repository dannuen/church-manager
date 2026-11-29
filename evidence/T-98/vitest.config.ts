import { defineConfig } from 'vitest/config'
// T-98: run the T-98 copies. npx vitest run --config evidence/T-98/vitest.config.ts <file>
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-98/*.test.ts', 'evidence/T-97/attack.test.ts'], testTimeout: 300_000 } })
