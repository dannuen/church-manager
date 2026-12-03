// T-67 Reviewer probes. Temp folders only (os.tmpdir()), fake data.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, createNote, writeMany, checkNotePath } from '../../src/main/writer'
import { privatePath, savePrivate, readPrivate, movePrivate } from '../../src/main/private'

const now = new Date(2026, 10, 28, 9, 30)
let dir: string, store: VaultStore
const AN = '---\nho_ten: Nguyễn Văn An\nla: giữ\n---\nThân bài.\n'
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const tree = async (d: string) => (await readdir(d, { recursive: true })).map(String).sort()

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t67-'))
  await mkdir(join(dir, 'Người')); await mkdir(join(dir, '_log')); await mkdir(join(dir, '_app'))
  await writeFile(join(dir, 'Người', 'Nguyễn Văn An.md'), AN)
  await writeFile(join(dir, '_log', '2026-10.md'), '- cũ\n')
  store = new VaultStore(dir); await store.load()
})
afterEach(async () => { for (const f of await tree(dir)) await chmod(join(dir, f), 0o666).catch(() => {}); await rm(dir, { recursive: true, force: true }) })

test('P1 path tricks are all refused and nothing new appears in the vault', async () => {
  const before = await tree(dir)
  const tricks = ['_log./x.md', '_log /x.md', '_LOG/2026-10.md', '_App/x.md', '_app./x.md', './_log/x.md', 'Người/../_log/x.md', 'Người/../../x.md',
    '.git/x.md', '.GIT/x.md', '.obsidian/x.md', '.trash/x.md', 'C:/x.md', 'c:x.md', '//srv/share/x.md', '/x.md', '\\\\srv\\x.md', 'Người\\x.md',
    'Người/x.txt', 'Người/x.md ', 'Người/x.md.', 'Người/x', '', '..', '../x', 'Người/Nguyễn Văn An.md:x.md', 'Người/x.md/', 'Người/x.md/..']
  const got: Record<string, string> = {}
  for (const rel of tricks) got[rel] = await saveNote(store, rel, { ho_ten: 'X' }, '', 'Sửa', now).then(r => 'OK:' + r, e => e.message)
  console.log('P1', JSON.stringify(got, null, 1))
  expect(await tree(dir)).toEqual(before)
  expect(Object.entries(got).filter(([, v]) => v.startsWith('OK'))).toEqual([])
})

test('P2 untrusted data shapes from the renderer never damage an existing note', async () => {
  const got: Record<string, string> = {}
  for (const [k, data] of Object.entries({ null: null, undef: undefined, array: [1, 2], string: 'abc', number: 5 } as Record<string, any>)) {
    got[k] = await saveNote(store, 'Người/Nguyễn Văn An.md', data, 'Thân bài.\n', 'Sửa', now).then(r => 'OK:' + r, e => 'ERR:' + e.message)
    got[k] += ' => ' + JSON.stringify(await read('Người/Nguyễn Văn An.md'))
    await writeFile(join(dir, 'Người', 'Nguyễn Văn An.md'), AN); await store.refresh()
  }
  console.log('P2', JSON.stringify(got, null, 1))
})

test('P3 writeMany part-way: a read-only file in the middle', async () => {
  const rels = ['a', 'b', 'c', 'd'].map(n => `Người/${n}.md`)
  for (const r of rels) await writeFile(join(dir, r), '---\nho_ten: x\n---\n')
  await store.refresh()
  await chmod(join(dir, rels[2]), 0o444)
  const err: any = await writeMany(store, rels.map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' })), 'Đổi', now).then(n => ({ n }), e => e)
  const state = await Promise.all(rels.map(r => read(r).then(t => t.includes('ho_ten: y'))))
  const log = await read('_log/2026-11.md').catch(() => '')
  console.log('P3', err.message ?? err, err.code, err.notes, state, JSON.stringify(log))
  expect(err.message).toBe('note_locked')
  expect(err.notes).toEqual([rels[2], rels[3]])
  expect(state).toEqual([true, true, false, false])
  expect(log.split('\n').filter(Boolean).length).toBe(1)
  await chmod(join(dir, rels[2]), 0o666)
  expect(await writeMany(store, rels.map(rel => ({ rel, data: { ho_ten: 'y' }, body: '' })), 'Đổi', now)).toBe(2)
})

test('P4 duplicate rel in writeMany', async () => {
  const r = await writeMany(store, [1, 2].map(i => ({ rel: 'Người/Nguyễn Văn An.md', data: { ho_ten: 'v' + i, la: 'giữ' }, body: '' })), 'Đổi', now).then(n => n, e => e.message)
  console.log('P4', r, JSON.stringify(await read('Người/Nguyễn Văn An.md')))
})

test('P5 createNote: other letter case and NFD spelling give exists', async () => {
  for (const rel of ['người/nguyễn văn an.md', 'Người/Nguyễn Văn An.md'.normalize('NFD'), 'Người/NGUYỄN VĂN AN.MD'])
    await expect(createNote(store, rel, { ho_ten: 'Khác' }, '', 'Thêm', now), rel).rejects.toThrow('exists')
  expect(await read('Người/Nguyễn Văn An.md')).toBe(AN)
})

test('P6 private: tricks stay inside <hub>/private/<id>; a Hub inside the package', async () => {
  const hub = join(dir, '..', 'hub-' + Date.now()); await mkdir(hub)
  const base = join(hub, 'private', 'c1')
  const out: Record<string, string> = {}
  for (const rel of ['../x.md', '..\\x.md', 'a/../../x.md', '/x.md', 'C:/x.md', 'c:x.md', '_log/x.md', '_app/x.md', 'x', 'x.md/../../../y.md', 'Người./A.md', 'Người/A.md:s.md', '.git/x.md'])
    out[rel] = (() => { try { const p = privatePath(hub, 'c1', rel); return p.startsWith(base) ? 'inside' : 'ESCAPE ' + p } catch (e: any) { return e.message } })()
  console.log('P6', JSON.stringify(out, null, 1))
  expect(Object.values(out).filter(v => v.startsWith('ESCAPE'))).toEqual([])
  await savePrivate(hub, 'c1', 'Người/A.md', 'bí mật\nhai dòng', now)
  expect(await readFile(join(hub, '_log', '2026-11.md'), 'utf8')).not.toMatch(/bí mật|hai dòng/)
  // case-only and NFD rename of the private file
  expect(await movePrivate(hub, 'c1', 'Người/A.md', 'Người/a.md', now)).toBe(true)
  expect(await readPrivate(hub, 'c1', 'Người/a.md')).toBe('bí mật\nhai dòng')
  await rm(hub, { recursive: true, force: true })
})

// MUST-FIX proof (finding 1): a colon in the name is an NTFS "stream" name. The save fails, but a stray file stays in the vault.
test('P7 a name with a colon is refused and leaves nothing in the vault', async () => {
  const before = await tree(dir)
  const r = await createNote(store, 'Người/Mai: chị của An.md', { ho_ten: 'Mai: chị của An' }, '', 'Thêm', now).then(() => 'OK', e => e.message)
  await store.refresh()
  console.log('P7', r, await tree(dir), store.list('Người').map(f => f.rel))
  expect(r).toBe('bad_path')
  expect(await tree(dir)).toEqual(before)
})
