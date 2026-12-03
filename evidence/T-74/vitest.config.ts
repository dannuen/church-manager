import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: 'F:/Church Manager App',
  test: { globals: true, include: ['evidence/T-74/break.test.ts'] }
})
