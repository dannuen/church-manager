// T-144 (plan 5 Task 2, docs/plans/plan-5.md decision 20, GOAL check 10 ministries part): the fake church's ministries and memberships.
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
import { parseMinistry, membersOf, outOfRange, wrongGender, personSuggestions, suggestedFor, ROLES_AGE } from '../../src/core/ministries'
import { entries, linkName } from '../../src/core/records'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t144-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const today = FAKE_TODAY

test('a 1,000-person fake church has 9 ministries, 80 % of Inside people with a known age in one, 3 out of range and 1 of the wrong gender', async () => {
  const pkg = inject('fakeChurch') // T-261: the run's shared 1,000-person fake church, built with today = FAKE_TODAY
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()

  const recs = listNotes(s, 'Ban ngành')
  const byName = new Map(recs.map(r => [r.name, r]))
  const AGE: [string, number, number][] = [['Thiếu nhi', 6, 11], ['Thiếu niên', 12, 17], ['Thanh niên', 18, 35], ['Trung niên', 36, 59], ['Cao niên', 60, 120]]
  expect(recs).toHaveLength(9)
  for (const [n, from, to] of AGE) {
    const r = byName.get(n)!
    expect(r.error).toBeUndefined()
    expect(Object.keys(r.data)).toEqual(['ten', 'loai', 'tuoi_tu', 'tuoi_den'])
    expect(r.data).toEqual({ ten: n, loai: 'tuoi', tuoi_tu: from, tuoi_den: to })
  }
  for (const n of ['Ban Âm nhạc', 'Ban Tiếp tân']) expect(byName.get(n)!.data).toEqual({ ten: n, loai: 'chuc_nang' })
  for (const [n, g] of [['Ban Nam giới', 'nam'], ['Ban Phụ nữ', 'nữ']]) {
    expect(Object.keys(byName.get(n)!.data)).toEqual(['ten', 'loai', 'gioi_tinh', 'tuoi_tu'])
    expect(byName.get(n)!.data).toEqual({ ten: n, loai: 'gioi_tinh', gioi_tinh: g, tuoi_tu: 18 })
  }

  const people = listNotes(s, 'Người').map(r => parsePerson(r, readStatusLists(undefined)))
  const ministries = recs.map(parseMinistry)
  const age = ministries.filter(m => m.kind === 'tuoi')

  // Exactly round(0.8 × N) Inside people with a known age have one open age-ministry entry.
  const known = people.filter(p => isInside(p) && ageAndGrade(p, today).age !== null)
  const inAge = new Map<string, number>()
  for (const m of age) for (const x of membersOf(m, people)) inAge.set(x.person.rec.name, (inAge.get(x.person.rec.name) ?? 0) + 1)
  expect(inAge.size).toBe(Math.round(0.8 * known.length))
  for (const n of inAge.values()) expect(n).toBe(1)
  for (const name of inAge.keys()) expect(known.some(p => p.rec.name === name)).toBe(true)

  expect(age.reduce((n, m) => n + outOfRange(m, people, today).length, 0)).toBe(3)

  const byGender = ministries.filter(m => m.kind === 'gioi_tinh')
  expect(byGender.reduce((n, m) => n + wrongGender(m, people).length, 0)).toBe(1)
  for (const m of byGender) expect(membersOf(m, people).filter(x => x.role === 'Trưởng ban')).toHaveLength(1)
  const adults = known.filter(p => p.gender && ageAndGrade(p, today).age! >= 18)
  expect(byGender.reduce((n, m) => n + membersOf(m, people).length, 0)).toBe(Math.round(0.4 * adults.length))

  for (const m of age) {
    const roles = membersOf(m, people).map(x => x.role)
    expect(roles.filter(r => r === 'Trưởng ban')).toHaveLength(1)
    expect(roles.some(r => r !== 'Trưởng ban' && ROLES_AGE.includes(r))).toBe(true)
  }
  for (const m of ministries.filter(m => m.kind === 'chuc_nang')) {
    const mem = membersOf(m, people)
    expect(mem.length).toBeGreaterThanOrEqual(10)
    expect(mem.length).toBeLessThanOrEqual(20)
    expect(mem.filter(x => x.role === 'Trưởng ban')).toHaveLength(1)
    for (const x of mem) expect(isInside(x.person)).toBe(true)
  }

  // Every link has a ministry file; ban_nganh is the last key; about 10 closed older entries.
  let closed = 0
  for (const p of people) {
    const list = entries(p.rec.data, 'ban_nganh', 'ten') as Record<string, unknown>[]
    if (!list.length) continue
    expect(Object.keys(p.rec.data).filter(k => k !== 'can_tham').at(-1)).toBe('ban_nganh')
    for (const e of list) { expect(byName.has(linkName(e.ten)!)).toBe(true); if (e.den) closed++ }
  }
  expect(closed).toBeGreaterThanOrEqual(8)
  expect(closed).toBeLessThanOrEqual(12)
}, 60_000)

test('a church with no people still gets the 9 ministries', async () => {
  const pkg = await makeFakeChurch(dir, { people: 0, today })
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  expect(listNotes(s, 'Ban ngành')).toHaveLength(9)
})

// T-334 (gop-y-1 decision 10): the ministry page lists exactly the people whose person page suggests that ministry.
test('fake church: suggestedFor equals the person-page rule for every ministry, and age and gender ministries have suggestions', async () => {
  const s = new VaultStore(join(inject('fakeChurch'), 'Vault'))
  await s.load()
  const ministries = listNotes(s, 'Ban ngành').map(parseMinistry)
  const people = listNotes(s, 'Người').map(r => parsePerson(r, readStatusLists(undefined)))
  for (const m of ministries) {
    const listed = suggestedFor(m, people, ministries, today).map(p => p.rec.name)
    const want = people.filter(p => personSuggestions(p, ministries, today).some(x => x.name === m.name)).map(p => p.rec.name)
    expect(listed).toEqual([...want].sort((a, b) => a.localeCompare(b, 'vi')))
    if (m.kind === 'chuc_nang') expect(listed).toEqual([])
  }
  for (const kind of ['tuoi', 'gioi_tinh']) expect(ministries.filter(m => m.kind === kind).some(m => suggestedFor(m, people, ministries, today).length > 0)).toBe(true)
})
