import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: process.cwd(),
  test: { globals: true, include: ['evidence/T-86/*.test.ts'] }
})
