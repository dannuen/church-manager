// T-83 Reviewer probe tests (main side) for the calls the person page makes. Fake data in the temp folder only.
// Run: npx vitest run --config evidence/T-83/vitest.config.ts
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote, saveNote, listNotes } from '../../src/main/writer'
import { savePrivate, readPrivate, movePrivate, privatePath } from '../../src/main/private'

const now = new Date(2026, 10, 29, 9, 30)
const nfd = (s: string) => s.normalize('NFD')
let dir: string, hub: string, store: VaultStore
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const put = async (rel: string, text: string) => { await mkdir(join(dir, rel, '..'), { recursive: true }); await writeFile(join(dir, rel), text) }
const all = async (root: string) => { let s = ''; for (const f of await readdir(root, { recursive: true, withFileTypes: true })) if (f.isFile()) s += await readFile(join(f.parentPath, f.name), 'utf8'); return s }

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t83-'))
  hub = await mkdtemp(join(tmpdir(), 'cm-t83-hub-'))
})
afterEach(async () => { await rm(dir, { recursive: true, force: true }); await rm(hub, { recursive: true, force: true }) })

test('R1: a rename updates every form of [[link]] and leaves a longer name alone', async () => {
  await put('Người/Lê Thị Mai.md', '---\nho_ten: Lê Thị Mai\n---\nTôi là [[Lê Thị Mai]].\n')
  await put('Người/Lê Thị Mai Lan.md', '---\nho_ten: Lê Thị Mai Lan\nnguoi_cham_soc: "[[Lê Thị Mai|chị Mai]]"\n---\n')
  await put(nfd('Người/Đỗ Văn Liên.md'), [
    '---', 'ho_ten: Đỗ Văn Liên', `nguoi_phu_trach: "${nfd('[[Lê Thị Mai]]')}"`, 'ban:', '  - "[[Lê Thị Mai]]"', '  - "[[Lê Thị Mai Lan]]"', 'gia_dinh:', '  me: "[[Người/Lê Thị Mai|mẹ]]"', '---',
    `A ${nfd('[[Lê Thị Mai]]')} B [[Lê Thị Mai#Ghi chú|xem]] C ![[Lê Thị Mai]] D [[Người/Lê Thị Mai]] E [[Lê Thị Mai Lan]] F [[Lê Thị Mai Lan|Lan]] G [[Lê Thị Mai|Mai]][[Lê Thị Mai]]`, ''
  ].join('\n'))
  await put('Thăm viếng/2026-11-01.md', '---\nnguoi: "[[Lê Thị Mai]]"\n---\nThăm [[Lê Thị Mai]] và [[Lê Thị Mai Lan]].\n')
  store = new VaultStore(dir); await store.load()
  await renameNote(store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Hoa.md', now)
  const text = (await Promise.all(['Người/Lê Thị Mai Hoa.md', 'Người/Lê Thị Mai Lan.md', nfd('Người/Đỗ Văn Liên.md'), 'Thăm viếng/2026-11-01.md'].map(read))).join('').normalize('NFC')
  const left = text.match(/\[\[(Người\/)?Lê Thị Mai([#|\]])/g)
  console.log('R1 links left on the old name:', left)
  console.log('R1 Liên after:\n' + (await read(nfd('Người/Đỗ Văn Liên.md'))).normalize('NFC'))
  expect(left).toBeNull()
  expect(text.split('[[Lê Thị Mai Lan').length - 1).toBe(4) // the longer name is untouched
  expect(text).not.toContain('Mai Hoa Lan')
  expect(text).toContain('[[Lê Thị Mai Hoa|chị Mai]]')
  expect(text).toContain('[[Lê Thị Mai Hoa#Ghi chú|xem]]')
  expect(text).toContain('![[Lê Thị Mai Hoa]]')
  expect(text).toContain('[[Người/Lê Thị Mai Hoa|mẹ]]')
})

test('R2: a link typed in another letter case (Obsidian follows it) is updated too', async () => {
  await put('Người/Lê Thị Mai.md', '---\nho_ten: Lê Thị Mai\n---\n')
  await put('Người/Bạn.md', '---\nho_ten: Bạn\n---\nGặp [[lê thị mai]].\n')
  store = new VaultStore(dir); await store.load()
  await renameNote(store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Hoa.md', now)
  const t = await read('Người/Bạn.md')
  console.log('R2 after:', t.split('\n')[3])
  expect(t.toLowerCase()).toContain('[[lê thị mai hoa]]')
})

test('R3: the private note moves, is never overwritten, and bad paths are refused', async () => {
  const id = 'church-1'
  await savePrivate(hub, id, 'Người/A.md', 'riêng của A', now, '')
  await savePrivate(hub, id, 'Người/B.md', 'riêng của B', now, '')
  expect(await movePrivate(hub, id, 'Người/A.md', 'Người/B.md', now)).toBe(false) // something is there: nothing moves
  expect(await readPrivate(hub, id, 'Người/A.md')).toBe('riêng của A')
  expect(await readPrivate(hub, id, 'Người/B.md')).toBe('riêng của B')
  expect(await movePrivate(hub, id, 'Người/A.md', 'Người/C.md', now)).toBe(true)
  expect(await readPrivate(hub, id, 'Người/C.md')).toBe('riêng của A')
  expect(await readPrivate(hub, id, 'Người/A.md')).toBe('')
  const log = await all(join(hub, '_log'))
  expect(log).not.toContain('riêng của')
  for (const bad of ['../x.md', '../../x.md', 'Người/../../x.md', '..\\x.md', '/x.md', 'C:/x.md', 'Người/x', '_log/x.md', '_app/x.md', nfd('Người/../../x.md'), 'Người/x.md:s.md', '.git/x.md'])
    expect(() => privatePath(hub, id, bad), bad).toThrow(/bad_path|bad_name/)
  for (const badId of ['..', '../x', 'a/b', 'a\\b', '', 'a b']) expect(() => privatePath(hub, badId, 'Người/A.md'), badId).toThrow('bad_path')
  await expect(savePrivate(hub, id, 'Người/C.md', 'mới', now, 'sai')).rejects.toThrow('note_changed')
  expect(await readPrivate(hub, id, 'Người/C.md')).toBe('riêng của A')
  const tree = (await readdir(hub, { recursive: true })).map(String).map(s => s.replace(/\\/g, '/')).sort()
  console.log('R3 Hub tree:', tree.join(' | '))
  expect(tree.every(p => p.startsWith('private/church-1') || p.startsWith('_log') || p === 'private')).toBe(true)
})

test('R4: a person save with the screen copy: unknown keys keep their place; an older copy is refused', async () => {
  await put('Người/An.md', '---\nho_ten: An\n# ghi chú tay\nla: giữ\ndia_chi: cũ\nxyz:\n  - 1\n---\nThân bài.\n')
  store = new VaultStore(dir); await store.load()
  const rec = listNotes(store, 'Người')[0]
  expect(await saveNote(store, rec.rel, { ...rec.data, dia_chi: 'mới' }, rec.body, 'Sửa người An', rec.mtimeMs, now)).toBe('written')
  expect(await read('Người/An.md')).toBe('---\nho_ten: An\n# ghi chú tay\nla: giữ\ndia_chi: mới\nxyz:\n  - 1\n---\nThân bài.\n')
  await expect(saveNote(store, rec.rel, { ...rec.data, dia_chi: 'đè' }, rec.body, 'Sửa người An', rec.mtimeMs, now)).rejects.toThrow('note_changed')
  expect(await read('Người/An.md')).toContain('dia_chi: mới')
})
