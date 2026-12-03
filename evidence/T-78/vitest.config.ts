import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: process.cwd(),
  test: { globals: true, include: ['evidence/T-78/*.test.ts'] }
})
