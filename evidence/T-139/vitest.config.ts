import { defineConfig } from 'vitest/config'

// Reviewer probes only; not part of the app's test run.
export default defineConfig({
  test: { globals: true, include: ['evidence/T-139/errors.test.ts'], testTimeout: 120000 }
})
