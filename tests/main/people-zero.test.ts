// T-112 proof: an empty fake church (--people 0, a value the CLI accepts) must still be made. Fake data in os.tmpdir() only.
import { mkdtemp, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

test('makeFakeChurch with 0 people does not crash and still makes 8 Chi phái notes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cm-t112-'))
  try {
    const pkg = await makeFakeChurch(dir, { people: 0 })
    expect((await readdir(join(pkg, 'Vault', 'Chi phái'))).length).toBe(8)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
