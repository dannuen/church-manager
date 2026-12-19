import { mkdtemp, mkdir, writeFile, rm, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-vault-'))
  await mkdir(join(dir, 'Người'), { recursive: true })
  await mkdir(join(dir, '.obsidian'), { recursive: true })
  await writeFile(join(dir, 'Người', 'Lê Văn An.md'), '---\nho_ten: Lê Văn An\n---\n')
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  await writeFile(join(dir, '.obsidian', 'x.md'), 'x')
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test('load finds notes and skips .obsidian', async () => {
  const s = new VaultStore(dir)
  await s.load()
  expect(s.get('Người/Lê Văn An.md')?.note?.data.ho_ten).toBe('Lê Văn An')
  expect(s.get('.obsidian/x.md')).toBeUndefined()
  expect(s.list('Người').map(f => f.rel).sort()).toEqual(['Người/Lê Thị B.md', 'Người/Lê Văn An.md'])
})

test('refresh re-reads only the changed file', async () => {
  const s = new VaultStore(dir)
  await s.load()
  const f = join(dir, 'Người', 'Lê Văn An.md')
  await writeFile(f, '---\nho_ten: Lê Văn An\ngioi_tinh: nam\n---\n')
  await utimes(f, new Date(), new Date(Date.now() + 5000))
  const read = vi.spyOn(s, 'read')
  expect(await s.refresh()).toEqual({ added: [], changed: ['Người/Lê Văn An.md'], removed: [] })
  expect(read).toHaveBeenCalledTimes(1)
  expect(s.get('Người/Lê Văn An.md')?.note?.data.gioi_tinh).toBe('nam')
})

test('refresh reports added and removed files', async () => {
  const s = new VaultStore(dir)
  await s.load()
  await rm(join(dir, 'Người', 'Lê Thị B.md'))
  await writeFile(join(dir, 'Người', 'Mới.md'), 'x')
  expect(await s.refresh()).toEqual({ added: ['Người/Mới.md'], changed: [], removed: ['Người/Lê Thị B.md'] })
})

test('a file saved with an NFD name is found by its NFC name', async () => {
  await writeFile(join(dir, 'Người', 'Nguyễn Văn Đức.md'.normalize('NFD')), 'x')
  const s = new VaultStore(dir)
  await s.load()
  expect(s.get('Người/Nguyễn Văn Đức.md')?.rel).toBe('Người/Nguyễn Văn Đức.md')
  expect(s.byName('Nguyễn Văn Đức'.normalize('NFD'))).toHaveLength(1)
})

test('byName finds every note with the name; backlinks finds linking notes', async () => {
  await mkdir(join(dir, 'Gia đình'))
  await writeFile(join(dir, 'Gia đình', 'Nhà B.md'), '---\nvo: "[[Lê Thị B]]"\n---\n')
  await writeFile(join(dir, 'Gia đình', 'Lê Thị B.md'), 'x [[Lê Thị B|chị]]')
  const s = new VaultStore(dir)
  await s.load()
  expect(s.byName('Lê Thị B').map(f => f.rel).sort()).toEqual(['Gia đình/Lê Thị B.md', 'Người/Lê Thị B.md'])
  expect(s.backlinks('Lê Thị B').sort()).toEqual(['Gia đình/Lê Thị B.md', 'Gia đình/Nhà B.md'])
})

test('a path outside the vault is refused', () => {
  const s = new VaultStore(dir)
  expect(() => s.abs('../x.md')).toThrow('bad_path')
  expect(() => s.abs('Người/../../x.md')).toThrow('bad_path')
})

test('T-319: a file the app moved in while a refresh walked the folders is not reported removed', async () => {
  // The watcher's refresh listed the folder, then the app's own rename put the new file in the store (writer.renameNote:
  // drop old, reread new). The refresh must not drop the new file: it vanished from the page for ~300 ms and the focus with it.
  const s = new VaultStore(dir)
  await s.load()
  const walk = (s as any).walk.bind(s)
  ;(s as any).walk = async (rel: string) => {
    const found: string[] = await walk(rel)
    if (rel === '') {
      const { rename } = await import('node:fs/promises')
      await rename(join(dir, 'Người', 'Lê Thị B.md'), join(dir, 'Người', 'Lê Thị C.md'))
      s.drop('Người/Lê Thị B.md')
      await s.reread('Người/Lê Thị C.md')
    }
    return found
  }
  const diff = await s.refresh()
  expect(diff.removed).toEqual([])
  expect(s.get('Người/Lê Thị C.md')?.note?.data.ho_ten).toBe('Lê Thị B')
  expect(s.get('Người/Lê Thị B.md')).toBeUndefined()
})

test('T-322: a note renamed outside the app with only its letter case changed is one note after refresh', async () => {
  // Obsidian: "Lê Thị B" -> "lê thị b". Windows finds the old name too (names ignore case), so the T-319 second look kept it.
  const { rename, readdir } = await import('node:fs/promises')
  const s = new VaultStore(dir)
  await s.load()
  await rename(join(dir, 'Người', 'Lê Thị B.md'), join(dir, 'Người', 'lê thị b.md'))
  const diff = await s.refresh()
  expect(diff.removed).toEqual(['Người/Lê Thị B.md'])
  expect(s.list('Người').map(f => f.rel).sort()).toEqual(['Người/Lê Văn An.md', 'Người/lê thị b.md'])
  expect(await readdir(join(dir, 'Người'))).toContain('lê thị b.md')
})

test('T-322: a case-only rename outside the app of an NFD name (macOS sync) is one note after refresh', async () => {
  // NTFS ignores case but not NFC/NFD, so the second look must compare NFC names without case.
  const { rename, readdir } = await import('node:fs/promises')
  const nfd = 'Lê Thị D.md'.normalize('NFD')
  await writeFile(join(dir, 'Người', nfd), '---\nho_ten: Lê Thị D\n---\n')
  const s = new VaultStore(dir)
  await s.load()
  expect(s.get('Người/Lê Thị D.md')?.note?.data.ho_ten).toBe('Lê Thị D') // stored under its NFC name
  await rename(join(dir, 'Người', nfd), join(dir, 'Người', 'LÊ THỊ D.md'.normalize('NFD'))) // still NFD, other case
  const diff = await s.refresh()
  expect(diff.removed).toEqual(['Người/Lê Thị D.md'])
  expect(diff.added).toEqual(['Người/LÊ THỊ D.md'])
  expect(s.list('Người').map(f => f.rel).sort()).toEqual(['Người/LÊ THỊ D.md', 'Người/Lê Thị B.md', 'Người/Lê Văn An.md'])
  expect(s.abs('Người/LÊ THỊ D.md')).toBe(join(dir, 'Người', 'LÊ THỊ D.md'.normalize('NFD')))
  expect((await readdir(join(dir, 'Người'))).length).toBe(3)
})

test('T-322: a note renamed outside from NFD to NFC (same letters) stays one note and is written under the new spelling', async () => {
  const { rename, readdir } = await import('node:fs/promises')
  const nfd = 'Lê Thị D.md'.normalize('NFD')
  await writeFile(join(dir, 'Người', nfd), '---\nho_ten: Lê Thị D\n---\n')
  const s = new VaultStore(dir)
  await s.load()
  await rename(join(dir, 'Người', nfd), join(dir, 'Người', 'Lê Thị D.md'.normalize('NFC')))
  const diff = await s.refresh()
  expect(diff.removed).toEqual([])
  expect(s.list('Người').length).toBe(3)
  expect(s.abs('Người/Lê Thị D.md')).toBe(join(dir, 'Người', 'Lê Thị D.md'.normalize('NFC')))
  expect((await readdir(join(dir, 'Người'))).length).toBe(3)
})

test.skipIf(process.platform !== 'win32')('T-324: two files whose names differ only in NFC/NFD are one note, and refresh with no change reports nothing', async () => {
  // A Mac sync or Unikey can leave both spellings in one folder; NTFS keeps them apart, the store keys both under one NFC name.
  // Before T-324 each refresh read "the other one" and reported it changed, so the watcher logged and looped without end.
  const nfdName = 'Lê Thị B.md'.normalize('NFD')
  await writeFile(join(dir, 'Người', nfdName), '---\nho_ten: Lê Thị B (bản Mac)\nghi_chu: dài hơn\n---\n')
  await utimes(join(dir, 'Người', nfdName), new Date(), new Date(Date.now() - 60000))
  const s = new VaultStore(dir)
  await s.load()
  expect(s.list('Người').length).toBe(2)
  const first = s.abs('Người/Lê Thị B.md')
  for (let i = 0; i < 4; i++) {
    expect(await s.refresh()).toEqual({ added: [], changed: [], removed: [] })
    expect(s.abs('Người/Lê Thị B.md')).toBe(first) // the same twin every pass, no flip
  }
  expect(first).toBe(join(dir, 'Người', [nfdName, 'Lê Thị B.md'].sort()[0])) // first in sort order wins
})

// T-417 (from T-458): the church has `Roster/lịch phục vụ/` (other letter case). Windows names ignore case, so the app's
// `Roster/Lịch phục vụ/2027.md` is written into that folder and the walk lists it as `Roster/lịch phục vụ/2027.md`. The store
// keyed it under that spelling and dropped the app's, so the next import sent "no file" and was refused as note_changed.
test.skipIf(process.platform !== 'win32')('T-417: the app folder spelled in another letter case keeps the app spelling after its own write and a refresh', async () => {
  await mkdir(join(dir, 'Roster', 'lịch phục vụ'), { recursive: true })
  const s = new VaultStore(dir)
  await s.load()
  const rel = 'Roster/Lịch phục vụ/2027.md'
  await writeFile(join(dir, rel), 'x')
  await s.put(rel, 'x')
  expect(await s.refresh()).toEqual({ added: [], changed: [], removed: [] })
  expect(s.get(rel)?.note?.raw).toBe('x')
  expect(s.list('Roster/Lịch phục vụ').map(f => f.rel)).toEqual([rel])
})

test.skipIf(process.platform !== 'win32')('T-417: after a restart, files in the other-case app folder are found under the app spelling', async () => {
  await mkdir(join(dir, 'Roster', 'lịch phục vụ'), { recursive: true })
  await writeFile(join(dir, 'Roster', 'lịch phục vụ', '2027.md'), 'y')
  const s = new VaultStore(dir)
  await s.load()
  expect(s.get('Roster/Lịch phục vụ/2027.md')?.note?.raw).toBe('y')
  expect(s.abs('Roster/Lịch phục vụ/2027.md')).toBe(join(dir, 'Roster', 'lịch phục vụ', '2027.md'))
  expect(await s.refresh()).toEqual({ added: [], changed: [], removed: [] })
})
