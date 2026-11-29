// T-119: fixes of the T-117 review of T-106 (probes moved from evidence/T-117/probe.test.ts).
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { createNote, listNotes } from '../../src/main/writer'
import { familyGroups, addMember, moveChiPhai } from '../../src/core/families'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const FAM = '---\nten: Gia đình Trần Văn Hùng\ndia_chi: 12 Lê Lợi\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[Trần Văn Hùng]]"\n    vai: Chủ hộ\n---\n'
const OTHER = '---\nten: Gia đình Lê Văn Bình\ndia_chi: ""\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: 2021\nthanh_vien:\n  - nguoi: "[[Lê Văn Bình]]"\n    vai: Chủ hộ\n---\n'
const person = (n: string) => `---\nho_ten: ${n}\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2010\n---\n`

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t119-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái']) await mkdir(join(dir, f))
  await writeFile(join(dir, 'Người', 'Trần Văn Hùng.md'), person('Trần Văn Hùng'))
  await writeFile(join(dir, 'Người', 'Lê Văn Bình.md'), person('Lê Văn Bình'))
  await writeFile(join(dir, 'Chi phái', 'Chi phái 1.md'), '---\nten: Chi phái 1\ntruong: []\n---\n')
  await writeFile(join(dir, 'Gia đình', 'Gia đình Trần Văn Hùng.md'), FAM)
  await writeFile(join(dir, 'Gia đình', 'Gia đình Lê Văn Bình.md'), OTHER)
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const groups = () => familyGroups(listNotes(store, 'Gia đình'), listNotes(store, 'Người').map(r => parsePerson(r, readStatusLists(undefined))))

test('a family note with broken YAML is not an ended family, and nobody is offered as having no family', async () => {
  // The pastor breaks one line in Obsidian (a quote left open).
  await writeFile(join(dir, 'Gia đình', 'Gia đình Trần Văn Hùng.md'), FAM.replace('12 Lê Lợi', '"12 Lê Lợi'))
  await store.load()
  const g = groups()
  expect({ current: g.current.map(f => f.name), old: g.old.map(f => f.name), alone: g.alone.map(p => p.rec.name) })
    .toEqual({ current: ['Gia đình Lê Văn Bình'], old: [], alone: [] })
  expect(g.broken.map(r => r.name)).toEqual(['Gia đình Trần Văn Hùng'])
})

test('with no broken family note: current, old and alone as before', async () => {
  await rm(join(dir, 'Gia đình', 'Gia đình Lê Văn Bình.md'))
  await store.load()
  const g = groups()
  expect({ broken: g.broken, current: g.current.map(f => f.name), old: g.old, alone: g.alone.map(p => p.rec.name) })
    .toEqual({ broken: [], current: ['Gia đình Trần Văn Hùng'], old: [], alone: ['Lê Văn Bình'] })
})

test('a new family or Chi phái named like a note in another folder gives exists and writes nothing', async () => {
  const before = await tree(), fam = await read('Gia đình/Gia đình Lê Văn Bình.md')
  const data = addMember(moveChiPhai({ ten: 'Chi phái 1', dia_chi: '' }, 'Chi phái 1', '2026-11'), 'Trần Văn Hùng', 'Con', '2026-11')
  for (const rel of ['Gia đình/Chi phái 1.md', 'Gia đình/CHI PHÁI 1.md', 'Gia đình/Chi phái 1.md'.normalize('NFD'), 'Gia đình/Trần Văn Hùng.md', 'Chi phái/Gia đình Lê Văn Bình.md', 'Chi phái/Lê Văn Bình.md'])
    await expect(createNote(store, rel, data, '', 'Lập', now), rel).rejects.toThrow('exists')
  expect(await tree()).toEqual(before)
  expect(await read('Gia đình/Gia đình Lê Văn Bình.md')).toBe(fam)
  // A name no note uses is still made.
  await createNote(store, 'Chi phái/Chi phái 2.md', { ten: 'Chi phái 2', truong: [] }, '', 'Thêm Chi phái: [[Chi phái 2]]', now)
  expect(await read('Chi phái/Chi phái 2.md')).toContain('ten: Chi phái 2')
})
