import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
test('src/core imports no node, electron or renderer code', () => {
  const dir = 'src/core'
  for (const f of readdirSync(dir).filter(f => f.endsWith('.ts'))) {
    const text = readFileSync(join(dir, f), 'utf8')
    expect(text).not.toMatch(/from ['"](node:|fs|path|electron|\.\.\/(main|renderer|preload))/)
  }
})
