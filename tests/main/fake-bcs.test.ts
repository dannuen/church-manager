// T-145 (plan 5 Task 3, docs/plans/plan-5.md decision 20, GOAL check 10 terms part): the fake church's deacon terms.
// Fake data in os.tmpdir() only (CONSTITUTION rule 13).
import { inject } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { FAKE_TODAY } from '../fake-church-setup'
import { VaultStore } from '../../src/main/vault'
import { listNotes } from '../../src/main/writer'
import { parsePerson, isInside, ageAndGrade } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import { parseTerm, currentTerm, missingPositions, deaconHistory } from '../../src/core/bcs'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t145-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const today = FAKE_TODAY

test('a 1,000-person fake church has 3 terms of 9 to 11 Inside deacons aged 25+, each with Thư ký and Thủ quỹ', async () => {
  const pkg = inject('fakeChurch') // T-261: the run's shared 1,000-person fake church, built with today = FAKE_TODAY
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  const recs = listNotes(s, 'Ban Chấp sự')
  expect(recs.map(r => r.name)).toEqual(['Nhiệm kỳ 2021-2023', 'Nhiệm kỳ 2023-2025', 'Nhiệm kỳ 2025-2027'])
  const terms = recs.map(parseTerm)
  const people = new Map(listNotes(s, 'Người').map(r => [r.name, parsePerson(r, readStatusLists(undefined))]))
  for (const t of terms) {
    expect(Object.keys(t.rec.data)).toEqual(['ten', 'tu', 'den', 'thanh_vien'])
    expect(t.rec.data.ten).toBe(t.name)
    expect(t.readable).toBe(true)
    expect(t.from.slice(5)).toBe('01')
    expect(t.members.length).toBeGreaterThanOrEqual(9)
    expect(t.members.length).toBeLessThanOrEqual(11)
    expect(missingPositions(t)).toEqual([])
    for (const m of t.members) {
      const p = people.get(m.person)!
      expect(p).toBeDefined()
      expect(isInside(p)).toBe(true)
      expect(ageAndGrade(p, today).age).toBeGreaterThanOrEqual(25)
    }
  }
  expect(currentTerm(terms, today).term?.name).toBe('Nhiệm kỳ 2025-2027')
  const h = deaconHistory(terms)
  expect(h.some(x => x.terms.length === 1)).toBe(true)
  expect(h.some(x => x.terms.length === 3)).toBe(true)
}, 60_000)

test('terms are anchored on today: on 2027-06-01 the current term is 2027-2029', async () => {
  const pkg = await makeFakeChurch(dir, { people: 300, today: new Date(2027, 5, 1) })
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  const terms = listNotes(s, 'Ban Chấp sự').map(parseTerm)
  expect(terms.map(t => t.name)).toEqual(['Nhiệm kỳ 2023-2025', 'Nhiệm kỳ 2025-2027', 'Nhiệm kỳ 2027-2029'])
  expect(currentTerm(terms, new Date(2027, 5, 1)).term?.name).toBe('Nhiệm kỳ 2027-2029')
}, 60_000)
