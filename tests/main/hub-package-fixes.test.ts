// T-41: tests F1, F2, F2b, F3, F5 from the T-39 review (evidence/T-39/findings.test.ts), imports adapted.
// F2b: an empty name is now refused, so "refused and left nothing" also counts (same rule as F2).
// Fake data only, in a temp folder outside OneDrive.
import { mkdtemp, mkdir, rm, readFile, writeFile, readdir, symlink, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname, basename } from 'node:path'
import { createPackage, openPackage } from '../../src/main/package'
import { hubAddChurch } from '../../src/main/settings'

let tmp: string
beforeEach(async () => { tmp = await mkdtemp(join(tmpdir(), 'cm-t41 ')); expect(/onedrive/i.test(await realpath(tmp))).toBe(false) })
afterEach(() => rm(tmp, { recursive: true, force: true }))

test('F1 hubAddChurch must not replace a churches.json it cannot understand', async () => {
  const hub = join(tmp, 'Hub'); await mkdir(join(hub, '_app'), { recursive: true })
  const file = join(hub, '_app', 'churches.json')
  const before = '{"churches":[{"id":"old-1","name":"Tam D\u00E2n","dir":"D:/x","archived":false},{"id":"old-2","name":"An B\u00ECnh","dir":"D:/y","archived":false}]}'
  await writeFile(file, before)
  await expect(hubAddChurch(hub, { id: 'new', name: 'M\u1EDBi', dir: 'D:/z', archived: false })).rejects.toThrow()
  expect(await readFile(file, 'utf8')).toBe(before)
})

test.each([
  ['trailing space', 'Tam D\u00E2n '],
  ['trailing dot', 'Tam D\u00E2n.'],
  ['empty', ''],
  ['only spaces', '   '],
  ['backslash path', '..\\..\\..\\tho\u00E1t'],
  ['slash path', 'a/b'],
  ['colon', 'a:b'],
  ['tab', 'a\tb']
])('F2 createPackage must refuse a bad name or make exactly <parent>/H\u1ED9i Th\u00E1nh <name>: %s', async (_label, name) => {
  const parent = join(tmp, 'p1', 'p2'); await mkdir(parent, { recursive: true })
  const dir = await createPackage(parent, name).catch(() => null)
  if (dir === null) { expect(await readdir(parent)).toEqual([]); return }
  expect(dirname(dir)).toBe(resolve(parent))
  expect(basename(dir)).toBe(basename(dir).trim())
  expect(basename(dir)).not.toMatch(/[. ]$/)
  expect(basename(dir)).not.toBe('H\u1ED9i Th\u00E1nh')
})

test('F2 the refusal is the plain code bad_name', async () => {
  for (const n of ['', ' ', 'a/b', 'a\\b', 'x.', 'a?b', 'a\u0001b']) await expect(createPackage(tmp, n)).rejects.toThrow('bad_name')
})

test('F2b a package that createPackage just made must open', async () => {
  const dir = await createPackage(tmp, '').catch(() => null)
  if (dir === null) { expect(await readdir(tmp)).toEqual([]); return }
  await expect(openPackage(dir)).resolves.toBeTruthy()
})

test('F3 createPackage refuses a parent folder that is a junction into OneDrive', async () => {
  const real = join(tmp, 'OneDrive', 'Docs'); await mkdir(real, { recursive: true })
  const link = join(tmp, 'link'); await symlink(real, link, 'junction')
  await expect(createPackage(link, 'Qua Junction')).rejects.toThrow('onedrive')
  expect(await readdir(real)).toEqual([])
})

test('F5 ten churches added at once are all in the list', async () => {
  const hub = join(tmp, 'Hub')
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => hubAddChurch(hub, { id: 'c' + i, name: 'N' + i, dir: 'D' + i, archived: false })))
  expect(r.every(x => x.status === 'fulfilled')).toBe(true)
  expect(JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))).toHaveLength(10)
})
