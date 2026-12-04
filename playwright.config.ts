import { defineConfig } from '@playwright/test'

// Every launched app gets display scale 1 (src/main/index.ts reads it), whatever Windows scaling this PC has.
// care-week.spec.ts still checks 125 to 200 % on purpose by passing its own --force-device-scale-factor.
process.env.CM_E2E_SCALE ??= '1'

// @fullscreen (CONSTITUTION 14) runs with every `npm run e2e` since design step DF; `npm run e2e:fullscreen` runs it alone.
export default defineConfig({ testDir: 'tests/e2e', timeout: 60_000, workers: 1 })
