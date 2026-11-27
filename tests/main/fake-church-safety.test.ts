// T-37: the fake church stays inside its folder and out of OneDrive (PLAN.md rules check 13).
// Probes P1, P2, P2b from evidence/T-27/probes.test.ts, plus the --people cap. Fake data in os.tmpdir() only.
import { mkdtemp, mkdir, rm, stat, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const exists = (p: string) => stat(p).then(() => true, () => false)
let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t37-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

test('P1 a junction that leads into a OneDrive folder is refused', async () => {
  const target = join(dir, 'OneDrive', 'Church')
  await mkdir(target, { recursive: true })
  const link = join(dir, 'link')
  await symlink(target, link, 'junction')
  await expect(makeFakeChurch(link, { people: 1 })).rejects.toThrow('onedrive')
  await expect(makeFakeChurch(join(link, 'deeper', 'x'), { people: 1 })).rejects.toThrow('onedrive')
  expect(await exists(join(target, 'Hội Thánh Ân Điển'))).toBe(false)
  expect(await exists(join(target, 'deeper'))).toBe(false)
})

test('P2 a name with ".." cannot write outside the given folder', async () => {
  const given = join(dir, 'given')
  await mkdir(given)
  await expect(makeFakeChurch(given, { people: 1, name: 'a/../../escaped' })).rejects.toThrow('bad_name')
  expect(await exists(join(dir, 'escaped'))).toBe(false)
})

test('P2b a name with ".." cannot reach a OneDrive folder next to the given folder', async () => {
  const given = join(dir, 'given')
  await mkdir(given)
  await expect(makeFakeChurch(given, { people: 1, name: 'a/../../OneDrive/x' })).rejects.toThrow('bad_name')
  expect(await exists(join(dir, 'OneDrive'))).toBe(false)
})

test('a name with a slash, a backslash or ".." is refused; a Vietnamese name still works', async () => {
  for (const name of ['a/b', 'a\\b', '..', 'x..y', '']) {
    await expect(makeFakeChurch(dir, { people: 1, name })).rejects.toThrow('bad_name')
  }
  const pkg = await makeFakeChurch(dir, { people: 1, name: 'Bình An' })
  expect(pkg).toBe(join(dir, 'Hội Thánh Bình An'))
})

test('more than 5,000 people is refused before anything is written', async () => {
  await expect(makeFakeChurch(dir, { people: 5001 })).rejects.toThrow('too_many')
  expect(await exists(join(dir, 'Hội Thánh Ân Điển'))).toBe(false)
})
