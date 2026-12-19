import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve, dirname, relative, isAbsolute } from 'node:path'

// CONSTITUTION rule 11: src/core imports only its own files and these packages.
const ALLOWED_PACKAGES = ['yaml']
const CORE = resolve('src/core')

// Every import target: `from '...'`, bare `import '...'`, `require('...')`, `import('...')`.
const TARGET = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]/g

function violations(text: string, file: string): string[] {
  const bad: string[] = []
  for (const [, spec] of text.matchAll(TARGET)) {
    if (spec.startsWith('.')) {
      const rel = relative(CORE, resolve(dirname(file), spec))
      if (rel.startsWith('..') || isAbsolute(rel)) bad.push(spec)
    } else if (!ALLOWED_PACKAGES.includes(spec)) bad.push(spec)
  }
  return bad
}

test('purity check catches every forbidden import (self-check)', () => {
  const inCore = join(CORE, 'sub', 'x.ts')
  for (const line of [
    "import { readFileSync } from 'node:fs'",
    "import { join } from 'path'",
    "import os from 'os'",
    "import { execSync } from 'child_process'",
    "import { randomUUID } from 'crypto'",
    "import 'node:fs'",
    "const fs = require('fs')",
    "const fs = await import('node:fs')",
    "import { mount } from 'svelte'",
    "import { app } from 'electron'",
    "import x from '../../src/main/vault'",
    "export { watch } from '../../main/watch'",
    "import t from '../../renderer/x'",
    "import type { ChurchApi } from '../../shared/api'"
  ]) expect(violations(line, inCore), line).not.toEqual([])
  // allowed: own files (also from a sub-folder) and the yaml package
  expect(violations("import { a } from './dates'\nimport { b } from '../links'\nimport { parseDocument } from 'yaml'", inCore)).toEqual([])
})

test('src/core imports no node, electron or renderer code (all sub-folders)', () => {
  const files = readdirSync(CORE, { recursive: true, encoding: 'utf8' }).filter(f => /\.(ts|js|mjs|cjs|svelte)$/.test(f))
  expect(files.length).toBeGreaterThan(0)
  expect(files).toEqual(expect.arrayContaining(['roster.ts', 'roster-dates.ts', 'roster-file.ts', 'roster-import.ts', 'roster-week.ts'])) // plan 10a core (T-407, T-408, T-414, T-416)
  const found: Record<string, string[]> = {}
  for (const f of files) {
    const path = join(CORE, f)
    const bad = violations(readFileSync(path, 'utf8'), path)
    if (bad.length) found[f] = bad
  }
  expect(found).toEqual({})
})
