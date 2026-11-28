// T-12 Reviewer probe. Run: node evidence/T-12/purity-gap.mjs
// Applies the exact regex from tests/core-purity.test.ts:7 to lines that break
// CONSTITUTION rule 11, and reports which ones the test would let through.
// Also checks whether the test looks inside sub-folders of src/core.
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const re = /from ['"](node:|fs|path|electron|\.\.\/(main|renderer|preload))/

const breaking = [
  "import { readFileSync } from 'node:fs'", // control: must be caught
  "import { join } from 'path'", // control: must be caught
  "import os from 'os'",
  "import { execSync } from 'child_process'",
  "import { randomUUID } from 'crypto'",
  "import 'node:fs'",
  "const fs = require('fs')",
  "const fs = await import('node:fs')",
  "import { mount } from 'svelte'",
  "import x from '../../src/main/vault'",
  "export { watch } from '../main/watch'" // control: must be caught
]

let missed = 0
for (const line of breaking) {
  const caught = re.test(line)
  if (!caught) missed++
  console.log((caught ? 'CAUGHT  ' : 'MISSED  ') + line)
}

// Sub-folder check: the test lists src/core with readdirSync (not recursive).
const dir = mkdtempSync(join(tmpdir(), 't12-purity-'))
mkdirSync(join(dir, 'sub'))
writeFileSync(join(dir, 'sub', 'bad.ts'), "import { readFileSync } from 'node:fs'\n")
const seen = readdirSync(dir).filter(f => f.endsWith('.ts'))
console.log(`sub-folder file seen by the test's listing: ${seen.length === 0 ? 'NO (MISSED)' : 'yes'}`)
if (seen.length === 0) missed++
rmSync(dir, { recursive: true })

console.log(`\n${missed} rule-11 breaks pass the purity test unnoticed`)
process.exit(missed ? 1 : 0)
