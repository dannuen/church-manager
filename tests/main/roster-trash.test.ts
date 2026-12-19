// Plan 10a "Main and bridge" (T-413): trashRoster. Only the app's own roster files (Roster/Lịch phục vụ/, with its `loai`);
// `move` sends the file to the Recycle Bin, `copy` sends a dated copy and leaves the file; the drive check (no_recycle) runs
// before anything; one log line. Fake files in a temp folder only (CONSTITUTION 13); the "Recycle Bin" moves into a folder.
import { mkdtemp, mkdir, writeFile, rm, readdir, rename, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { trashRoster } from '../../src/main/roster'

let root: string, vault: string, bin: string, tmp: string, store: VaultStore
const DIR = 'Roster/Lịch phục vụ'
const SETUP = `---\nloai: lich-phuc-vu\nphien_ban: 1\n---\nghi chú\n`
const YEAR = `---\nloai: lich-phuc-vu-nam\nnam: 2027\n---\n## Chúa nhật\n`
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-roster-trash-'))
  vault = join(root, 'Vault'); bin = join(root, 'bin'); tmp = join(root, 'tmp')
  await mkdir(join(vault, ...DIR.split('/')), { recursive: true }); await mkdir(bin); await mkdir(join(vault, '_log'))
  await writeFile(join(vault, ...DIR.split('/'), 'Cách đặt lịch.md'), SETUP)
  await writeFile(join(vault, ...DIR.split('/'), '2027.md'), YEAR)
  await writeFile(join(vault, ...DIR.split('/'), 'ghi chú.md'), '---\nloai: khac\n---\n')
  await writeFile(join(vault, 'Roster', 'cũ.md'), '---\nloai: lich-phuc-vu-nam\n---\n')
  store = new VaultStore(vault)
  await store.load()
})
afterEach(async () => { await rm(root, { recursive: true, force: true }) })

const binned: string[] = []
const deps = (drive: number | null = 3, fail = false) => ({
  trash: async (abs: string) => { if (fail) throw new Error('EBUSY'); binned.push(basename(abs).normalize('NFC')); await rename(abs, join(bin, basename(abs))) },
  driveType: async () => drive,
  tmp,
  now: new Date(2027, 3, 1, 9, 5),
})
const logText = async () => {
  const dir = join(vault, '_log')
  const fs = await readdir(dir)
  return (await Promise.all(fs.map(f => readFile(join(dir, f), 'utf8')))).join('')
}
beforeEach(() => { binned.length = 0 })

test('move: the year file goes to the Recycle Bin, one log line', async () => {
  await trashRoster(store, [`${DIR}/2027.md`], 'move', 'Xoá lịch phục vụ năm 2027', deps())
  expect(existsSync(join(vault, ...DIR.split('/'), '2027.md'))).toBe(false)
  expect(binned).toEqual(['2027.md'])
  const log = await logText()
  expect(log.match(/Xoá lịch phục vụ năm 2027/g)).toHaveLength(1)
})

test('copy: a dated copy goes to the Recycle Bin and the file stays byte for byte', async () => {
  await trashRoster(store, [`${DIR}/Cách đặt lịch.md`, `${DIR}/2027.md`], 'copy', 'Lưu bản cũ vào Thùng rác: Cách đặt lịch.md, 2027.md', deps())
  expect(await readFile(join(vault, ...DIR.split('/'), 'Cách đặt lịch.md'), 'utf8')).toBe(SETUP)
  expect(await readFile(join(vault, ...DIR.split('/'), '2027.md'), 'utf8')).toBe(YEAR)
  expect(binned).toEqual(['Cách đặt lịch (trước khi đổi 2027-04-01 0905).md', '2027 (trước khi đổi 2027-04-01 0905).md'])
  expect(await readFile(join(bin, '2027 (trước khi đổi 2027-04-01 0905).md'), 'utf8')).toBe(YEAR)
  expect((await logText()).match(/Lưu bản cũ vào Thùng rác/g)).toHaveLength(1)
})

test.each([
  ['a file of the folder without the app loai', [`${DIR}/ghi chú.md`]],
  ['a file outside Lịch phục vụ, even with the loai', ['Roster/cũ.md']],
  ['a path that climbs out', [`${DIR}/../cũ.md`]],
  ['a file that is not there', [`${DIR}/2030.md`]],
  ['no file', []],
  ['not a list', 'x'],
])('bad_path for %s, nothing touched, no log', async (_, rels) => {
  await expect(trashRoster(store, rels as string[], 'move', 'x', deps())).rejects.toThrow('bad_path')
  expect(binned).toEqual([])
  expect(await logText()).toBe('')
})

test('bad_path for an unknown mode', async () => {
  await expect(trashRoster(store, [`${DIR}/2027.md`], 'delete' as 'move', 'x', deps())).rejects.toThrow('bad_path')
})

test.each([[null], [4], [2]])('no_recycle when the drive type is %s: nothing touched, no log', async drive => {
  await expect(trashRoster(store, [`${DIR}/2027.md`], 'move', 'x', deps(drive))).rejects.toThrow('no_recycle')
  await expect(trashRoster(store, [`${DIR}/2027.md`], 'copy', 'x', deps(drive))).rejects.toThrow('no_recycle')
  expect(existsSync(join(vault, ...DIR.split('/'), '2027.md'))).toBe(true)
  expect(binned).toEqual([])
  expect(await logText()).toBe('')
})

test('trash_failed when the Recycle Bin refuses: the file stays, no log', async () => {
  await expect(trashRoster(store, [`${DIR}/2027.md`], 'move', 'x', deps(3, true))).rejects.toThrow('trash_failed')
  expect(await readFile(join(vault, ...DIR.split('/'), '2027.md'), 'utf8')).toBe(YEAR)
  expect(await logText()).toBe('')
})

test('bad_path for loai as a one-item list (T-446)', async () => {
  await writeFile(join(vault, ...DIR.split('/'), '2028.md'), '---\nloai: [lich-phuc-vu-nam]\n---\n')
  await store.load()
  for (const mode of ['move', 'copy'] as const) await expect(trashRoster(store, [`${DIR}/2028.md`], mode, 'x', deps())).rejects.toThrow('bad_path')
  expect(binned).toEqual([])
})

test('a copy the Recycle Bin refuses is not left in the temp folder (T-446)', async () => {
  await expect(trashRoster(store, [`${DIR}/2027.md`], 'copy', 'x', deps(3, true))).rejects.toThrow('trash_failed')
  expect(await readdir(tmp)).toEqual([])
  expect(await logText()).toBe('')
})

test.each(['move', 'copy'] as const)('%s: a file edited outside since main read it is not sent: note_changed, nothing touched, the cache reads the edit (T-454)', async mode => {
  const f = join(vault, ...DIR.split('/'), '2027.md'), edited = YEAR + '| 03/01 | Đàn Ngoài Một |\n'
  await writeFile(f, edited) // as Obsidian would, before the watcher tells main
  await expect(trashRoster(store, [`${DIR}/Cách đặt lịch.md`, `${DIR}/2027.md`], mode, 'x', deps())).rejects.toThrow('note_changed')
  expect(binned).toEqual([])
  expect(await readFile(f, 'utf8')).toBe(edited)
  expect(store.get(`${DIR}/2027.md`)?.note?.raw).toBe(edited) // the next question counts the edit
  await trashRoster(store, [`${DIR}/2027.md`], mode, 'x', deps()) // asked again and answered: it goes
  expect(binned).toHaveLength(1)
})
