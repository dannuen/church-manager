// T-117 Reviewer probes for T-106 (commit aec8c90). Run:
//   npx vitest run --config evidence/T-117/vitest.config.ts
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { createNote, listNotes, renameNote } from '../../src/main/writer'
import { parseFamily, withoutFamily, addMember, moveChiPhai } from '../../src/core/families'
import { gatherChiPhai } from '../../src/core/chiphai'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const FAM = '---\nten: Gia đình Trần Văn Hùng\ndia_chi: 12 Lê Lợi\nchi_phai:\n  - ten: "[[Chi phái 1]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[Trần Văn Hùng]]"\n    vai: Chủ hộ\n---\n'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t117-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái']) await mkdir(join(dir, f))
  await writeFile(join(dir, 'Người', 'Trần Văn Hùng.md'), '---\nho_ten: Trần Văn Hùng\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2010\n---\n')
  await writeFile(join(dir, 'Chi phái', 'Chi phái 1.md'), '---\nten: Chi phái 1\ntruong: []\n---\n')
  await writeFile(join(dir, 'Gia đình', 'Gia đình Trần Văn Hùng.md'), FAM)
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const mk = (rel: string) => createNote(store, rel, { ten: 'x' }, '', 'Lập', now)

describe('createNote name check (brief list)', () => {
  test('path escape, NFD folder, upper-case folder, device names, too long: refused, nothing left', async () => {
    const before = await tree()
    await expect(mk('Gia đình/../x.md')).rejects.toThrow('bad_path')
    await expect(mk('Gia đình/../../x.md')).rejects.toThrow('bad_path')
    await expect(mk('Gia đình/./x.md')).rejects.toThrow('bad_path')
    await expect(mk('Gia đình/a:b.md')).rejects.toThrow(/bad_(path|name)/)
    await expect(mk('Gia đình/CON.md'.normalize('NFD'))).rejects.toThrow('bad_name')
    await expect(mk('GIA ĐÌNH/con.md')).rejects.toThrow('bad_name')
    await expect(mk('CHI PHÁI/NUL.txt.md'.normalize('NFD'))).rejects.toThrow('bad_name')
    await expect(mk('Chi phái/a?.md')).rejects.toThrow('bad_name')
    await expect(mk('Gia đình/x .md')).rejects.toThrow('bad_name')
    await expect(mk('Gia đình/.md')).rejects.toThrow('bad_name')
    await expect(mk(`Chi phái/${'ắ'.normalize('NFD').repeat(121)}.md`)).rejects.toThrow('too_long')
    expect(await tree()).toEqual(before)
  })

  test('120 NFD letters are counted as 120 (NFC) and saved', async () => {
    const name = 'ắ'.repeat(120)
    await createNote(store, `Chi phái/${name.normalize('NFD')}.md`, { ten: name }, '', 'Thêm', now)
    expect((await tree()).some(f => f.normalize('NFC').endsWith(`${name}.md`))).toBe(true)
  })

  test('a taken name is not overwritten: same, other letter case, NFD request', async () => {
    for (const rel of ['Gia đình/Gia đình Trần Văn Hùng.md', 'Gia đình/GIA ĐÌNH TRẦN VĂN HÙNG.md', 'Gia đình/Gia đình Trần Văn Hùng.md'.normalize('NFD')])
      await expect(createNote(store, rel, { ten: 'Khác' }, 'đè', 'Lập', now), rel).rejects.toThrow('exists')
    expect(await read('Gia đình/Gia đình Trần Văn Hùng.md')).toBe(FAM)
  })

  test('a file that is on disk under an NFD name is not doubled by an NFC create', async () => {
    const nfd = 'Gia đình Lê Thị Mai.md'.normalize('NFD')
    await writeFile(join(dir, 'Gia đình', nfd), '---\nten: Gia đình Lê Thị Mai\n---\ncũ\n')
    await store.load()
    await expect(createNote(store, 'Gia đình/Gia đình Lê Thị Mai.md', { ten: 'Gia đình Lê Thị Mai' }, 'mới', 'Lập', now)).rejects.toThrow('exists')
    expect((await readdir(join(dir, 'Gia đình'))).filter(f => f.normalize('NFC') === nfd.normalize('NFC')).length).toBe(1)
  })

  test('a file made outside the app after the store read it is not overwritten', async () => {
    await writeFile(join(dir, 'Gia đình', 'Mới.md'), 'viết ngoài\n')
    await expect(createNote(store, 'Gia đình/Mới.md', { ten: 'Mới' }, '', 'Lập', now)).rejects.toThrow()
    expect(await read('Gia đình/Mới.md')).toBe('viết ngoài\n')
  })
})

test('PLAN decision 9: a colon in a family name gives bad_name (PLAN says "not bad_path")', async () => {
  await expect(mk('Gia đình/Gia đình: An.md')).rejects.toThrow('bad_name')
})

test('a family file in a subfolder skips the name check (device name, over-long)', async () => {
  const before = await tree()
  const got: string[] = []
  for (const rel of ['Gia đình/Cũ/CON.md', `Gia đình/Cũ/${'a'.repeat(200)}.md`])
    got.push(await mk(rel).then(() => 'created', e => String(e.message)))
  const after = await tree()
  // What a Reviewer wants: both refused and nothing left.
  expect({ got, added: after.filter(f => !before.includes(f)) }).toEqual({ got: ['bad_name', 'too_long'], added: [] })
})

test('the keys of a new family are ten, dia_chi, chi_phai, thanh_vien, in that order (as FamilyForm builds them)', async () => {
  const data = addMember(moveChiPhai({ ten: 'Gia đình Mới', dia_chi: '' }, 'Chi phái 1', '2026-11'), 'Trần Văn Hùng', 'Chủ hộ', '2026-11')
  await createNote(store, 'Gia đình/Gia đình Mới.md', data, '', 'Lập gia đình: [[Gia đình Mới]]', now)
  const text = await read('Gia đình/Gia đình Mới.md')
  expect(text.match(/^[a-z_]+(?=:)/gm)).toEqual(['ten', 'dia_chi', 'chi_phai', 'thanh_vien'])
  expect(text).toContain('tu: 2026-11')
  expect(await read('_log/2026-11.md')).toBe('- 2026-11-29 09:30 · Lập gia đình: [[Gia đình Mới]]\n')
})

test('a family note with broken YAML must not be shown as an ended family, and its members must not be listed as having no family', async () => {
  // The pastor breaks one line in Obsidian (a quote left open).
  await writeFile(join(dir, 'Gia đình', 'Gia đình Trần Văn Hùng.md'), FAM.replace('12 Lê Lợi', '"12 Lê Lợi'))
  await store.load()
  const recs = listNotes(store, 'Gia đình')
  expect(recs[0].error).toBeTruthy() // the note is marked broken
  // The same lines FamiliesPage.svelte runs (lines 17-23).
  const all = recs.map(parseFamily)
  const old = all.filter(f => f.ended)
  const alone = withoutFamily(listNotes(store, 'Người').map(r => parsePerson(r, readStatusLists(undefined))), all)
  expect({ old: old.map(f => f.name), alone: alone.map(p => p.rec.name) }).toEqual({ old: [], alone: [] })
})

test('a family named like a Chi phái: renaming the family must not move other families out of that Chi phái', async () => {
  await createNote(store, 'Gia đình/Chi phái 1.md', addMember(moveChiPhai({ ten: 'Chi phái 1', dia_chi: '' }, 'Chi phái 1', '2026-11'), 'Trần Văn Hùng', 'Con', '2026-11'), '', 'Lập gia đình: [[Chi phái 1]]', now)
  const fams = () => listNotes(store, 'Gia đình').map(parseFamily)
  expect(gatherChiPhai(listNotes(store, 'Chi phái'), fams()).map(g => [g.cp.name, g.families.length])).toEqual([['Chi phái 1', 2]])
  await renameNote(store, 'Gia đình/Chi phái 1.md', 'Gia đình/Gia đình Hùng em.md', now).catch(() => {})
  expect(await read('Gia đình/Gia đình Trần Văn Hùng.md')).toBe(FAM)
})
