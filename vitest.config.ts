import { defineConfig } from 'vitest/config'

export default defineConfig({
  // T-261: the 1,000-person fake church is built once per run, not once per test file.
  // testTimeout 20 s, not 5: the commit hook runs beside other programs, and file-heavy tests then pass 5 s.
  test: { globals: true, testTimeout: 20_000, include: ['tests/**/*.test.ts'], globalSetup: ['tests/fake-church-setup.ts'] }
})
