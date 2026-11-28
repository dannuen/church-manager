import { mkdtemp, mkdir, rm, stat, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { openPackage, createPackage } from '../../src/main/package'
import { loadSettings, saveSettings, hubChurches, hubAddChurch, hubLayout, hubSaveLayout } from '../../src/main/settings'
import { DEFAULT_LAYOUT } from '../../src/core/layout'

let tmp: string
beforeEach(async () => { tmp = await mkdtemp(join(tmpdir(), 'cm-pkg ')) }) // a space in the path on purpose
afterEach(() => rm(tmp, { recursive: true, force: true }))

test('createPackage then openPackage resolves the media folder (spaces and Vietnamese letters)', async () => {
  const dir = await createPackage(tmp, 'Tam Dân')
  expect(dir).toBe(join(resolve(tmp), 'Hội Thánh Tam Dân'))
  const p = await openPackage(dir)
  expect(p.mediaDir).toBe(resolve(tmp, 'Hội Thánh Tam Dân', 'Ảnh & Video'))
  expect(p.mediaDir.endsWith(join('Hội Thánh Tam Dân', 'Ảnh & Video'))).toBe(true)
  expect((await stat(p.mediaDir)).isDirectory()).toBe(true)
  expect(p.vaultDir).toBe(join(dir, 'Vault'))
  expect(p.info.name).toBe('Tam Dân')
  expect(p.info.media).toBe('../Ảnh & Video')
  expect(p.info.id).toMatch(/^[0-9a-f-]{36}$/)
  for (const f of ['Người', 'Tài liệu/Biên bản', '_log', '_app']) expect((await stat(join(dir, 'Vault', f))).isDirectory()).toBe(true)
})

test('createPackage refuses a folder that already exists', async () => {
  await createPackage(tmp, 'Tam Dân')
  await expect(createPackage(tmp, 'Tam Dân')).rejects.toThrow('exists')
})

test('openPackage on a plain folder rejects with not_a_package', async () => {
  await expect(openPackage(tmp)).rejects.toThrow('not_a_package')
})

test('openPackage rejects a church.json without id or name', async () => {
  await mkdir(join(tmp, 'Vault', '_app'), { recursive: true })
  await writeFile(join(tmp, 'Vault', '_app', 'church.json'), '{"name": "x"}')
  await expect(openPackage(tmp)).rejects.toThrow('not_a_package')
  await writeFile(join(tmp, 'Vault', '_app', 'church.json'), '{ broken')
  await expect(openPackage(tmp)).rejects.toThrow('not_a_package')
})

test('createPackage under a OneDrive path rejects with onedrive', async () => {
  await expect(createPackage(join(tmp, 'OneDrive', 'x'), 'Tam Dân')).rejects.toThrow('onedrive')
  await expect(stat(join(tmp, 'OneDrive'))).rejects.toThrow()
})

test('Hub round trip: church list and layout', async () => {
  const hub = join(tmp, 'Hub')
  expect(await hubChurches(hub)).toEqual([])
  const entry = { id: '11111111-2222-3333-4444-555555555555', name: 'Tam Dân', dir: join(tmp, 'Hội Thánh Tam Dân'), archived: false }
  await hubAddChurch(hub, entry)
  expect(await hubChurches(hub)).toEqual([entry])
  await hubAddChurch(hub, { ...entry, name: 'Tam Dân 2' }) // same id: replaced, not doubled
  expect(await hubChurches(hub)).toEqual([{ ...entry, name: 'Tam Dân 2' }])
  expect((await stat(join(hub, 'private'))).isDirectory()).toBe(true)
  expect(await hubLayout(hub, entry.id)).toBeNull()
  await hubSaveLayout(hub, entry.id, DEFAULT_LAYOUT)
  expect(await hubLayout(hub, entry.id)).toEqual(DEFAULT_LAYOUT)
  expect(JSON.parse(await readFile(join(hub, '_app', 'layouts', `${entry.id}.json`), 'utf8'))).toEqual(DEFAULT_LAYOUT)
})

test('Hub layout refuses an id that is not a plain name', async () => {
  await expect(hubSaveLayout(tmp, '../x', DEFAULT_LAYOUT)).rejects.toThrow('bad_path')
  await expect(hubLayout(tmp, '..\\x')).rejects.toThrow('bad_path')
})

test('settings: defaults when missing, round trip after save', async () => {
  const file = join(tmp, 'settings.json')
  expect(await loadSettings(file)).toEqual({ hubDir: null, lastChurch: null })
  await saveSettings(file, { hubDir: join(tmp, 'Hub'), lastChurch: 'abc' })
  expect(await loadSettings(file)).toEqual({ hubDir: join(tmp, 'Hub'), lastChurch: 'abc' })
})

test('createPackage writes the 4 list files with the defaults (plan 3 Task 4)', async () => {
  const dir = await createPackage(tmp, 'Tam Dân')
  const st = await readFile(join(dir, 'Vault', 'Danh sách', 'Trạng thái.md'), 'utf8')
  expect(st).toContain('trong:\n    - Tân tín hữu\n    - Tín hữu')
  for (const f of ['Chức vụ', 'Vai trò gia đình', 'Loại thăm']) expect(await readFile(join(dir, 'Vault', 'Danh sách', `${f}.md`), 'utf8')).toMatch(/^---\nmuc:\n/)
  expect(await readFile(join(dir, 'Vault', 'Danh sách', 'Chức vụ.md'), 'utf8')).toContain('- Trưởng lão')
})
