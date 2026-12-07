import { defineConfig } from '@playwright/test'

// Every launched app gets display scale 1 (src/main/index.ts reads it), whatever Windows scaling this PC has.
// care-week.spec.ts still checks 125 to 200 % on purpose by passing its own --force-device-scale-factor.
process.env.CM_E2E_SCALE ??= '1'
// The app window stays off the screen and never takes the focus (src/main/index.ts). To watch a run: CM_E2E_OFFSCREEN=0.
process.env.CM_E2E_OFFSCREEN ??= '1'

// @fullscreen (CONSTITUTION 14) runs with every `npm run e2e` since design step DF; `npm run e2e:fullscreen` runs it alone.
// expect waits 15 s, not 5: on a busy PC a tile takes up to 4.3 s to show (T-262). A passing check never waits longer.
// fullyParallel with one worker: tests still run one by one, but --shard (check:part2 and up) splits by test, not by file.
export default defineConfig({ testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 15_000 }, workers: 1, fullyParallel: true })
