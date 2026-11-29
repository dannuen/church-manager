// T-107 (T-120 review): renaming a family or Chi phái refuses a new name any other note already uses, so a rename
// never merges two notes or moves another family's chi_phai link. Fake vault in the temp folder only (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const fam = (n: string, cp: string) => `---\nten: ${n}\ndia_chi: ""\nchi_phai:\n  - ten: "[[${cp}]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[Trần Văn Hùng]]"\n    vai: Chủ hộ\n---\n`

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t107-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Tài liệu']) await mkdir(join(dir, f))
  await writeFile(join(dir, 'Người', 'Trần Văn Hùng.md'), '---\nho_ten: Trần Văn Hùng\n---\n')
  await writeFile(join(dir, 'Chi phái', 'Chi phái 1.md'), '---\nten: Chi phái 1\ntruong: []\n---\n')
  await writeFile(join(dir, 'Chi phái', 'Chi phái 2.md'), '---\nten: Chi phái 2\ntruong: []\n---\n')
  await writeFile(join(dir, 'Gia đình', 'Gia đình A.md'), fam('Gia đình A', 'Chi phái 1'))
  await writeFile(join(dir, 'Gia đình', 'Gia đình B.md'), fam('Gia đình B', 'Chi phái 2'))
  await writeFile(join(dir, 'Tài liệu', 'Ghi chép.md'), 'Xem [[Gia đình A]] và [[Chi phái 1]].\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test('a family or Chi phái rename to a name another note uses gives exists and changes nothing', async () => {
  const before = await tree(), b = await read('Gia đình/Gia đình B.md'), doc = await read('Tài liệu/Ghi chép.md')
  const cases: [string, string][] = [
    ['Gia đình/Gia đình A.md', 'Gia đình/Chi phái 2.md'], // a Chi phái's name: every [[Chi phái 2]] would move
    ['Gia đình/Gia đình A.md', 'Gia đình/chi phái 2.md'],
    ['Gia đình/Gia đình A.md', 'Gia đình/Trần Văn Hùng.md'.normalize('NFD')], // a person's name, NFD
    ['Gia đình/Gia đình A.md', 'Gia đình/GHI CHÉP.md'], // a note in another folder
    ['Chi phái/Chi phái 1.md', 'Chi phái/Gia đình B.md'],
    ['Chi phái/Chi phái 1.md', 'Chi phái/chi phái 2.md'] // two Chi phái would merge
  ]
  for (const [from, to] of cases) await expect(renameNote(store, from, to, now), to).rejects.toThrow('exists')
  expect(await tree()).toEqual(before)
  expect(await read('Gia đình/Gia đình B.md')).toBe(b)
  expect(await read('Tài liệu/Ghi chép.md')).toBe(doc)
})

test('a free name, or only a change of letter case of its own name, is renamed and the links follow', async () => {
  await renameNote(store, 'Gia đình/Gia đình A.md', 'Gia đình/Gia đình An Lạc.md', now)
  expect(await read('Tài liệu/Ghi chép.md')).toBe('Xem [[Gia đình An Lạc]] và [[Chi phái 1]].\n')
  await renameNote(store, 'Chi phái/Chi phái 1.md', 'Chi phái/chi phái 1.md', now)
  expect(await read('Gia đình/Gia đình An Lạc.md')).toContain('"[[chi phái 1]]"')
})
