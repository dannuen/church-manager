// npm run test:timing: the speed limits (tests/timing.ts) as real failures. Run alone on a quiet PC.
import { spawnSync } from 'node:child_process'

const env = { ...process.env, CM_TIMING: '1' }
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit', shell: true, env }).status ?? 1

const unit = run('npx', ['vitest', 'run', 'tests/main/speed.test.ts', 'tests/main/watch-fixes.test.ts', 'tests/main/photos.test.ts', 'tests/main/photos-speed.test.ts'])
const e2e = run('node', ['scripts/e2e-temp.mjs', 'tests/e2e/families.spec.ts', 'tests/e2e/people.spec.ts', 'tests/e2e/lists.spec.ts', 'tests/e2e/photos-big.spec.ts'])
process.exit(unit || e2e)
