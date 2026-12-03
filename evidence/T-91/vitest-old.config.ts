import { defineConfig } from 'vitest/config'
// T-91: T-86 and T-83 core and main probes, run again.
export default defineConfig({ root: process.cwd(), test: { globals: true, include: ['evidence/T-86/*.test.ts', 'evidence/T-83/*.test.ts'] } })
