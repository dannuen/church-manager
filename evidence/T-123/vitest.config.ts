import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { globals: true, include: ['evidence/T-123/*.test.ts'] } })
