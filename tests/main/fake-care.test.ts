// T-174 (plan 6 Task 3, docs/plans/plan-6.md decision 13, GOAL check 7 fake part): the fake church's visits and Cần thăm flags.
// Fake data in os.tmpdir() only (CONSTITUTION rule 13).
import { inject } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { FAKE_TODAY } from '../fake-church-setup'
import { VaultStore } from '../../src/main/vault'
import { listNotes } from '../../src/main/writer'
import { parsePerson } from '../../src/core/people'
import { parseFamily } from '../../src/core/families'
import { readStatusLists } from '../../src/core/lists'
import { lastVisits, flagOf, pool } from '../../src/core/care'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t174-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const today = FAKE_TODAY

test('a 1,000-person fake church has 300 good visits over the 2 years before today and 12 flags (8 people, 4 families) on pool notes', async () => {
  const pkg = inject('fakeChurch') // T-261: the run's shared 1,000-person fake church, built with today = FAKE_TODAY
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  const visits = listNotes(s, 'Thăm viếng')
  expect(visits).toHaveLength(300)
  const people = listNotes(s, 'Người').map(r => parsePerson(r, readStatusLists(undefined)))
  const families = listNotes(s, 'Gia đình').map(parseFamily)
  for (const v of visits) {
    expect(Object.keys(v.data)).toEqual(['ngay', 'tham', 'nguoi_di', 'loai'])
    expect(v.name.startsWith(`${v.data.ngay} `)).toBe(true)
    expect(String(v.data.ngay) < '2026-12-03').toBe(true)
    expect(String(v.data.ngay) >= '2024-12-03').toBe(true)
    expect((v.data.nguoi_di as unknown[]).length).toBeLessThanOrEqual(2)
    expect(['Tại nhà', 'Bệnh viện', 'Điện thoại', 'Tin nhắn', 'Khác']).toContain(v.data.loai)
  }
  // Every visit counts: a real day not after today, linked to a note.
  expect(lastVisits(visits, people, families, 'nguoi', today).bad).toEqual([])
  const toFamily = visits.filter(v => String(v.data.tham).startsWith('[[Gia đình ')).length
  expect(toFamily).toBeGreaterThan(130)
  expect(toFamily).toBeLessThan(230)

  const flaggedPeople = people.filter(p => flagOf(p.rec.data))
  const flaggedFams = families.filter(f => flagOf(f.rec.data))
  expect(flaggedPeople).toHaveLength(8)
  expect(flaggedFams).toHaveLength(4)
  const inPool = new Set([...pool(people, families, 'nguoi'), ...pool(people, families, 'gia_dinh')].map(i => i.name))
  for (const r of [...flaggedPeople.map(p => p.rec), ...flaggedFams.map(f => f.rec)]) {
    expect(inPool.has(r.name)).toBe(true)
    expect(Object.keys(r.data).at(-1)).toBe('can_tham')
    const f = flagOf(r.data)!
    expect(f.since >= '2026-10-04' && f.since <= '2026-12-03').toBe(true)
  }
  const reasons = new Set([...flaggedPeople.map(p => p.rec.data), ...flaggedFams.map(f => f.rec.data)].map(d => flagOf(d)!.reason))
  for (const r of ['Bệnh', 'Mới đến', 'Ngưng nhóm']) expect(reasons.has(r)).toBe(true)
  expect([...reasons].some(r => !['Bệnh', 'Mới đến', 'Ngưng nhóm'].includes(r))).toBe(true)
}, 60_000)

test('an empty fake church gets no visits and no flags', async () => {
  const pkg = await makeFakeChurch(dir, { people: 0, today })
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  expect(listNotes(s, 'Thăm viếng')).toHaveLength(0)
}, 60_000)
