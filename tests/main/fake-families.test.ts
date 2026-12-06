// Plan 4 Task 2: the fake church has Chi phái notes and families; createPackage makes Chi phái 1. Fake data in os.tmpdir() only.
import { inject } from 'vitest'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { createPackage } from '../../src/main/package'
import { VaultStore } from '../../src/main/vault'
import { parseNote } from '../../src/core/note'
import { parseFamily } from '../../src/core/families'
import { parsePerson, isInside } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import type { NoteRec } from '../../src/core/records'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t105-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const recs = (s: VaultStore, folder: string): NoteRec[] =>
  s.list(folder).filter(f => f.note).map(f => ({ rel: f.rel, name: f.rel.split('/').pop()!.slice(0, -3), data: f.note!.data, body: f.note!.body, error: f.note!.error, mtimeMs: f.mtimeMs }))

test('a 1,000-person fake church has 8 Chi phái, 250-450 families, every Inside person in exactly one current family', async () => {
  const pkg = inject('fakeChurch') // T-261: the run's shared 1,000-person fake church
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()

  const cps = recs(s, 'Chi phái')
  expect(cps.map(r => r.name).sort()).toEqual(['Chi phái 1', 'Chi phái 2', 'Chi phái 3', 'Chi phái 4', 'Chi phái 5', 'Chi phái 6', 'Chi phái 7', 'Chi phái 8'])
  for (const r of cps) {
    expect(Object.keys(r.data)).toEqual(['ten', 'truong'])
    expect(r.data.ten).toBe(r.name)
    expect((r.data.truong as unknown[]).length).toBeGreaterThan(0)
  }

  const famRecs = recs(s, 'Gia đình')
  expect(famRecs.length).toBeGreaterThanOrEqual(250)
  expect(famRecs.length).toBeLessThanOrEqual(450)
  const roles = new Set((parseNote(await readFile(join(pkg, 'Vault', 'Danh sách', 'Vai trò gia đình.md'), 'utf8')).data.muc as string[]))
  const families = famRecs.map(parseFamily)
  for (const f of families) {
    expect(f.rec.error).toBeUndefined()
    expect(Object.keys(f.rec.data).filter(k => k !== 'can_tham')).toEqual(['ten', 'dia_chi', 'chi_phai', 'thanh_vien'])
    expect(f.rec.data.ten).toBe(f.name)
    expect((f.rec.data.chi_phai as unknown[]).length).toBeGreaterThan(0)
    expect(f.chiPhai).toMatch(/^Chi phái [1-8]$/)
    expect(f.address).not.toBe('')
    for (const m of [...f.members, ...f.past]) expect(roles.has(m.role)).toBe(true)
  }
  expect(families.filter(f => f.past.length > 0).length).toBeGreaterThanOrEqual(20)

  const lists = readStatusLists(recs(s, 'Danh sách').find(r => r.name === 'Trạng thái'))
  const people = recs(s, 'Người').map(r => parsePerson(r, lists))
  const names = new Set(people.map(p => p.rec.name))
  const count = new Map<string, number>()
  for (const f of families) for (const m of f.members) { expect(names.has(m.person)).toBe(true); count.set(m.person, (count.get(m.person) ?? 0) + 1) }
  for (const p of people.filter(isInside)) expect(count.get(p.rec.name)).toBe(1)
  for (const n of count.values()) expect(n).toBe(1) // nobody in two current families
}, 60_000)

test('createPackage makes Chi phái/Chi phái 1.md so a first family can be saved', async () => {
  const pkg = await createPackage(dir, 'Thử Nghiệm')
  const { data, body } = parseNote(await readFile(join(pkg, 'Vault', 'Chi phái', 'Chi phái 1.md'), 'utf8'))
  expect(data).toEqual({ ten: 'Chi phái 1', truong: [] })
  expect(body).toBe('')
})
