// T-261: one 1,000-person fake church per `vitest run`, shared by the tests that only read it (inject('fakeChurch')).
// Seven test files each built their own (about 1,600 files, 2 s alone); run side by side they took over 20 s each and
// starved every other test of CPU, so tests timed out at random (evidence/T-261). A test that writes builds its own.
// Fake data in os.tmpdir() only (CONSTITUTION rule 13).
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestProject } from 'vitest/node'
import { makeFakeChurch } from '../scripts/fake-church'

/** The `today` the shared fake church is built with; tests that check dates against today use it too. */
export const FAKE_TODAY = new Date(2026, 11, 3)

declare module 'vitest' {
  export interface ProvidedContext { fakeChurch: string }
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const dir = await mkdtemp(join(tmpdir(), 'cm-shared-'))
  project.provide('fakeChurch', await makeFakeChurch(dir, { people: 1000, today: FAKE_TODAY }))
  return () => rm(dir, { recursive: true, force: true })
}
