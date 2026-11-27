// T-25: the T-23 Reviewer probes, kept as tests. Each test states the SAFE behaviour.
// Temp folder under os.tmpdir() only (rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, symlink, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, renameNote } from '../../src/main/writer'

const now = new Date(2026, 10, 27, 14, 5)
let dir: string, outside: string
let store: VaultStore
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFile(p(rel), 'utf8')
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const B = '---\nho_ten: Lê Thị B\n---\n'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t25-'))
  outside = await mkdtemp(join(tmpdir(), 'cm-t25-out-'))
  await mkdir(p('Người')); await mkdir(p('Gia đình'))
  await writeFile(p('Người/Lê Thị B.md'), B)
  store = new VaultStore(dir)
})
afterEach(async () => { await rm(dir, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) })

test('P1 rename that hits an outside-edited backlink leaves no dangling links', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), 'Có [[Lê Thị B]].\n')
  await writeFile(p('Gia đình/Nhà 2.md'), 'Có [[Lê Thị B]].\n')
  await writeFile(p('Gia đình/Nhà 3.md'), 'Có [[Lê Thị B]].\n')
  await store.load()
  await writeFile(p('Gia đình/Nhà 2.md'), 'Có [[Lê Thị B]]. Sửa trong Obsidian.\n') // outside edit, store not refreshed yet
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now).catch(() => {})
  const moved = await exists(p('Người/Lê Thị Bình.md'))
  const texts = await Promise.all(['Nhà 1', 'Nhà 2', 'Nhà 3'].map(n => read(`Gia đình/${n}.md`)))
  const dangling = texts.filter(t => t.includes(moved ? '[[Lê Thị B]]' : '[[Lê Thị Bình]]')).length
  expect({ moved, dangling }).toEqual({ moved, dangling: 0 })
})

test('P2 rename does not corrupt a backlink file that is not valid UTF-8', async () => {
  const before = Buffer.concat([Buffer.from('ghi ch'), Buffer.from([0xfa]), Buffer.from(' [[Lê Thị B]]\n')]) // 0xFA = "ú" in Windows-1258/latin1
  await writeFile(p('Gia đình/Cũ.md'), before)
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now).catch(() => {})
  const after = await readFile(p('Gia đình/Cũ.md'))
  expect(after.includes(Buffer.from([0xfa]))).toBe(true) // the original byte must survive
})

test('P3 a note saved with a UTF-8 BOM keeps one data block after a write', async () => {
  await writeFile(p('Người/Bom.md'), '\uFEFF---\nho_ten: Bom\n---\nthân\n')
  await store.load()
  const n = store.get('Người/Bom.md')!.note!
  await writeNote(store, 'Người/Bom.md', { ...n.data, gioi_tinh: 'Nam' }, n.body, 'Sửa Bom', now).catch(() => {})
  const out = await read('Người/Bom.md')
  expect(out).toBe('﻿---\nho_ten: Bom\ngioi_tinh: Nam\n---\nthân\n')
})

test('P4 a junction inside the vault is not a way to write outside the vault', async () => {
  await symlink(outside, p('Liên kết'), 'junction')
  await writeFile(join(outside, 'Ngoài.md'), 'ngoài\n')
  await store.load()
  expect(store.get('Liên kết/Ngoài.md')).toBeUndefined() // read side: not walked
  await writeNote(store, 'Liên kết/Mới.md', { ho_ten: 'Mới' }, '', 'Thêm', now).catch(() => {})
  expect(await exists(join(outside, 'Mới.md'))).toBe(false)
})

test('P5 writeNote refuses skipped folders and non-.md files', async () => {
  await mkdir(p('.git/hooks'), { recursive: true })
  await store.load()
  await writeNote(store, '.git/hooks/pre-commit', {}, '#!/bin/sh\necho pwned\n', 'x', now).catch(() => {})
  expect(await exists(p('.git/hooks/pre-commit'))).toBe(false)
})

test('P6 renameNote refuses a name Windows cannot hold (colon) and keeps the note', async () => {
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê: B.md', now).catch(() => {})
  expect(await readdir(p('Người'))).toEqual(['Lê Thị B.md'])
  expect(await read('Người/Lê Thị B.md')).toBe(B)
})

test('P7 case-only rename works and fixes links', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), 'Có [[Lê Thị B]].\n')
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê thị b.md', now)
  expect(await readdir(p('Người'))).toEqual(['Lê thị b.md'])
  expect(await read('Gia đình/Nhà 1.md')).toBe('Có [[Lê thị b]].\n')
  expect(await store.refresh()).toEqual({ added: [], changed: [], removed: [] })
})

test('P8 rename changes only the link in a CRLF backlink (comment, key order, CRLF kept)', async () => {
  const before = '---\r\n# ghi chú\r\nvo: "[[Lê Thị B]]"\r\nsdt: 0912345678\r\ncon:\r\n  - "[[Lê Thị B|mẹ]]"\r\n---\r\nCó [[Lê Thị B]].\r\n'
  await writeFile(p('Gia đình/Nhà 1.md'), before)
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)
  expect(await read('Gia đình/Nhà 1.md')).toBe(before.replaceAll('[[Lê Thị B', '[[Lê Thị Bình'))
})

test('P9 the change log keeps CRLF when the log file is CRLF', async () => {
  await mkdir(p('_log'))
  await writeFile(p('_log/2026-11.md'), '- 2026-11-01 08:00 · Cũ\r\n')
  await store.load()
  await writeNote(store, 'Người/Mới.md', { ho_ten: 'Mới' }, '', 'Thêm Mới', now)
  expect(/[^\r]\n/.test(await read('_log/2026-11.md'))).toBe(false)
})

test('P10 a user file named <note>.md.tmp is not destroyed by a write', async () => {
  await writeFile(p('Người/Lê Thị B.md.tmp'), 'bản nháp của tôi\n')
  await store.load()
  await writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Lê Thị B', gioi_tinh: 'Nữ' }, '', 'Sửa', now)
  expect(await read('Người/Lê Thị B.md.tmp').catch(() => 'GONE')).toBe('bản nháp của tôi\n')
})

test('P11 one unreadable file does not stop the whole vault from loading', async () => {
  await writeFile(p('Người/Khoá.md'), 'x\n')
  const real = store.read.bind(store)
  store.read = async abs => { if (abs.endsWith('Khoá.md')) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return real(abs) }
  await store.load().catch(() => {})
  expect(store.get('Người/Lê Thị B.md')).toBeDefined()
})

test('P12 rename leaves a path link to another note with the same name alone', async () => {
  await writeFile(p('Gia đình/Lê Thị B.md'), 'gia đình\n')
  await writeFile(p('Gia đình/Nhà 1.md'), 'Xem [[Gia đình/Lê Thị B]].\n')
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)
  expect(await read('Gia đình/Nhà 1.md')).toBe('Xem [[Gia đình/Lê Thị B]].\n')
})

test('P13 a refused write with a ".." path leaves no phantom entry in the store', async () => {
  await store.load()
  await writeNote(store, 'x/../Người/Lê Thị B.md', { ho_ten: 'Z' }, '', 'Sửa', now).catch(() => {})
  expect(store.list('x')).toEqual([])
  expect(await read('Người/Lê Thị B.md')).toBe(B)
})

test('P14 abs() refuses absolute and parent paths', async () => {
  await store.load()
  for (const rel of ['../x.md', 'Người/../../x.md', 'C:/x.md', '/x.md', outside.replace(/\\/g, '/') + '/x.md', 'Người\\..\\..\\x.md', ''])
    expect(() => store.abs(rel), rel).toThrow('bad_path')
})

// T-25 extra checks around the fixes.

test('P1b after a refused rename, a retry works and fixes every link', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), 'Có [[Lê Thị B]].\n')
  await writeFile(p('Gia đình/Nhà 2.md'), 'Có [[Lê Thị B]].\n')
  await store.load()
  await writeFile(p('Gia đình/Nhà 2.md'), 'Có [[Lê Thị B]]. Sửa trong Obsidian.\n')
  await expect(renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)).rejects.toThrow('note_changed')
  expect(await exists(p('Người/Lê Thị B.md'))).toBe(true)
  expect((await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)).sort()).toEqual(['Gia đình/Nhà 1.md', 'Gia đình/Nhà 2.md'])
  expect(await read('Gia đình/Nhà 2.md')).toBe('Có [[Lê Thị Bình]]. Sửa trong Obsidian.\n')
})

test('P2b writeNote refuses a note that is not valid UTF-8 and leaves its bytes', async () => {
  const before = Buffer.concat([Buffer.from('---\nho_ten: Cũ\n---\nghi ch'), Buffer.from([0xfa]), Buffer.from('\n')])
  await writeFile(p('Người/Cũ.md'), before)
  await store.load()
  expect(store.get('Người/Cũ.md')!.note!.error).toBeTruthy()
  await expect(writeNote(store, 'Người/Cũ.md', { ho_ten: 'Cũ' }, 'x\n', 'Sửa', now)).rejects.toThrow('note_has_error')
  expect((await readFile(p('Người/Cũ.md'))).equals(before)).toBe(true)
})

test('P10b a write leaves no temp file behind', async () => {
  await store.load()
  await writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Lê Thị B', gioi_tinh: 'Nữ' }, '', 'Sửa', now)
  expect(await readdir(p('Người'))).toEqual(['Lê Thị B.md'])
})

test('P11b an unreadable file is read-only now and read again on the next refresh', async () => {
  await writeFile(p('Người/Khoá.md'), '---\nho_ten: Khoá\n---\n')
  const real = store.read.bind(store)
  let busy = true
  store.read = async abs => { if (busy && abs.endsWith('Khoá.md')) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return real(abs) }
  await store.load()
  expect(store.get('Người/Khoá.md')!.note!.error).toBeTruthy()
  busy = false
  await store.refresh()
  expect(store.get('Người/Khoá.md')!.note!.data).toEqual({ ho_ten: 'Khoá' })
})

test('P12b rename rewrites a path link that points to the renamed note', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), 'Xem [[Người/Lê Thị B|chị B]] và [[Gia đình/Lê Thị B]].\n')
  await store.load()
  await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now)
  expect(await read('Gia đình/Nhà 1.md')).toBe('Xem [[Người/Lê Thị Bình|chị B]] và [[Gia đình/Lê Thị B]].\n')
})

test('P14b a note name that starts with ".." is a normal name', async () => {
  await store.load()
  expect(await writeNote(store, 'Người/..ghi chú.md', { ho_ten: 'x' }, '', 'Thêm', now)).toBe('written')
  expect(() => store.abs('Người/./Lê Thị B.md')).toThrow('bad_path')
})

test('P5b writeNote refuses _app/ and a non-.md file', async () => {
  await store.load()
  await expect(writeNote(store, '_app/church.json', {}, '{}', 'x', now)).rejects.toThrow()
  await expect(writeNote(store, '_app/x.md', {}, '', 'x', now)).rejects.toThrow()
  await expect(writeNote(store, 'Người/x.txt', {}, '', 'x', now)).rejects.toThrow()
  expect(await exists(p('_app'))).toBe(false)
})
