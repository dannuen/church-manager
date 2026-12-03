import { defineConfig } from 'vitest/config'
// T-91: T-89 core and main probes, run again.
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-89/*.test.ts'] } })
