// npm run e2e:temp [-- playwright args]: build src/ into a fresh temp folder, run the e2e specs on that build
// through CM_MAIN, then delete the folder. out/ and node_modules are never touched, so this is the way to
// test from an agent or while the app is open. Temp builds live under %TEMP%\agent-team\ (the team's one temp root).
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const run = (cmd, args, env = process.env) => spawnSync(cmd, args, { stdio: 'inherit', shell: true, env }).status ?? 1

const root = join(tmpdir(), 'agent-team')
mkdirSync(root, { recursive: true })
const out = mkdtempSync(join(root, 'e2e-'))
let code = 1
try {
  code = run('npx', ['electron-vite', 'build', '--outDir', `"${out}"`])
  if (code === 0) code = run('npx', ['playwright', 'test', ...process.argv.slice(2)], { ...process.env, CM_MAIN: join(out, 'main', 'index.js') })
} finally {
  rmSync(out, { recursive: true, force: true })
}
process.exit(code)
