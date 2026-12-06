import { defineConfig } from 'vitest/config'

export default defineConfig({
  // T-261: the 1,000-person fake church is built once per run, not once per test file.
  test: { globals: true, include: ['tests/**/*.test.ts'], globalSetup: ['tests/fake-church-setup.ts'] }
})
