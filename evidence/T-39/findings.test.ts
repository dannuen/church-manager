// T-39 Reviewer: one failing test per finding. Each test states what SHOULD happen; it fails on commit cba659b.
// Run from the project folder: npx vitest run --config evidence/T-39/vitest.config.ts findings
// Fake data only, in a temp folder outside OneDrive.
import { mkdtemp, mkdir, rm, readFile, writeFile, readdir, symlink, realpath } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve, dirname, basename } from 'node:path'
import { createPackage, openPackage } from '../../src/main/package'
import { hubAddChurch, loadSettings } from '../../src/main/settings'

let tmp: string
beforeEach(async () => { tmp = await mkdtemp(join(tmpdir(), 'cm-t39f ')); expect(/onedrive/i.test(await realpath(tmp))).toBe(false) })
afterEach(() => rm(tmp, { recursive: true, force: true }))

// Finding 1 (must-fix): src/main/settings.ts:33-36 and 39-43
test('F1 hubAddChurch must not replace a churches.json it cannot understand', async () => {
  const hub = join(tmp, 'Hub'); await mkdir(join(hub, '_app'), { recursive: true })
  const file = join(hub, '_app', 'churches.json')
  const before = '{"churches":[{"id":"old-1","name":"Tam D\u00E2n","dir":"D:/x","archived":false},{"id":"old-2","name":"An B\u00ECnh","dir":"D:/y","archived":false}]}'
  await writeFile(file, before)
  await hubAddChurch(hub, { id: 'new', name: 'M\u1EDBi', dir: 'D:/z', archived: false }).catch(() => {})
  expect(await readFile(file, 'utf8')).toBe(before) // fails: the two old churches are gone, only "new" is left
})

// Finding 2 (must-fix): src/main/package.ts:23-24, 30
test.each([
  ['trailing space', 'Tam D\u00E2n '],
  ['trailing dot', 'Tam D\u00E2n.'],
  ['empty', ''],
  ['backslash path', '..\\..\\..\\tho\u00E1t'],
  ['slash path', 'a/b']
])('F2 createPackage must refuse a bad name or make exactly <parent>/H\u1ED9i Th\u00E1nh <name>: %s', async (_label, name) => {
  const parent = join(tmp, 'p1', 'p2'); await mkdir(parent, { recursive: true })
  const dir = await createPackage(parent, name).catch(() => null)
  if (dir === null) { expect(await readdir(parent)).toEqual([]); return } // refused and left nothing: fine
  expect(dirname(dir)).toBe(resolve(parent))                       // fails for the path names: lands outside <parent>
  expect(basename(dir)).toBe(basename(dir).trim())                 // fails: folder name ends in a space
  expect(basename(dir)).not.toMatch(/[. ]$/)                       // fails: Windows tools cannot open such a folder
  expect(basename(dir)).not.toBe('H\u1ED9i Th\u00E1nh')
})

test('F2b a package that createPackage just made must open', async () => {
  const dir = await createPackage(tmp, '')
  await expect(openPackage(dir)).resolves.toBeTruthy() // fails: not_a_package, because the saved name is empty
})

// Observation only (it passes): I expected cmd.exe not to see a folder whose name ends in a space. It does see it.
// So "Windows programs cannot open it" is NOT proven here; Explorer and Obsidian were not checked.
test('OBSERVATION cmd.exe can see a package folder whose name ends in a space', async () => {
  const dir = await createPackage(tmp, 'Tam D\u00E2n ')
  const seen = execFileSync('cmd', ['/c', `if exist "${join(dir, 'Vault')}" (echo yes) else (echo no)`], { encoding: 'utf8', windowsVerbatimArguments: true }).trim()
  expect(seen).toBe('yes')
})

// Finding 3 (optional): src/main/package.ts:25
test('F3 createPackage should refuse a parent folder that is a junction into OneDrive', async () => {
  const real = join(tmp, 'OneDrive', 'Docs'); await mkdir(real, { recursive: true })
  const link = join(tmp, 'link'); await symlink(real, link, 'junction')
  await expect(createPackage(link, 'Qua Junction')).rejects.toThrow('onedrive') // fails: it is created
  expect(await readdir(real)).toEqual([])
})

// Finding 4 (optional): src/main/settings.ts:24-27
test('F4 loadSettings should not report "no settings" when the file is there but cannot be read', async () => {
  const f = join(tmp, 'settings.json'); await mkdir(f) // stands in for any read error that is not "file missing"
  await expect(loadSettings(f)).rejects.toThrow() // fails: returns the defaults, so the next save replaces the real file
})

// Finding 5 (optional): src/main/settings.ts:39-43
test('F5 ten churches added at once should all be in the list', async () => {
  const hub = join(tmp, 'Hub')
  await Promise.allSettled(Array.from({ length: 10 }, (_, i) => hubAddChurch(hub, { id: 'c' + i, name: 'N' + i, dir: 'D' + i, archived: false })))
  expect(JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))).toHaveLength(10) // fails: 1
})
