// Every e2e spec must import from tests/e2e/app.ts, which adds the broken-text guard ("[object …]", "undefined",
// "NaN") to every test. A spec importing '@playwright/test' directly would skip it without anyone noticing.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(__dirname, '..', 'e2e')

test('every e2e spec imports test and _electron from ./app, not from @playwright/test', () => {
  const direct = readdirSync(dir).filter(f => f.endsWith('.spec.ts'))
    .filter(f => /from ['"]@playwright\/test['"]/.test(readFileSync(join(dir, f), 'utf8')))
  expect(direct).toEqual([])
})
