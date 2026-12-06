import { inject } from 'vitest'
import { mkdtemp, rm, readFile, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { DEFAULT_LAYOUT } from '../../src/core/layout'
import { parsePartialDate } from '../../src/core/dates'
import { makeFakeChurch } from '../../scripts/fake-church'
import { FAKE_TODAY } from '../fake-church-setup'
import { expectFast } from '../timing'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-fake-')) })
afterEach(() => rm(dir, { recursive: true, force: true }))

test('1,000 people load warm in under 1 s', async () => {
  const pkg = inject('fakeChurch') // T-261: the run's shared 1,000-person fake church
  const vault = join(pkg, 'Vault')
  await new VaultStore(vault).load() // cold
  const s = new VaultStore(vault)
  const t0 = performance.now()
  await s.load()
  const ms = performance.now() - t0
  expectFast(ms, 1000, 'warm load of 1000 people')
  expect(s.list('Người').length).toBe(1000)
}, 60_000)

test('package shape: folders, church.json, layout.json, media, valid people', async () => {
  // T-261: the shape from a named build with no people (no 300 visit files to write), the people from the run's shared
  // 1,000-person church (was 50 people here; the 400-file build ran past 5 s when the full suite shared the PC).
  const pkg = await makeFakeChurch(dir, { people: 0, name: 'Thử Nghiệm' })
  expect(pkg).toBe(join(dir, 'Hội Thánh Thử Nghiệm'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Ban ngành', 'Ban Chấp sự', 'Thăm viếng', 'Tài chính', 'Tài liệu/Biên bản', 'Lịch sử', 'Roster', 'Danh sách', '_log', '_app'])
    expect((await stat(join(pkg, 'Vault', f))).isDirectory()).toBe(true)
  expect((await stat(join(pkg, 'Ảnh & Video'))).isDirectory()).toBe(true)
  const church = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8'))
  expect(church).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), name: 'Thử Nghiệm', media: '../Ảnh & Video' })
  expect(JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'layout.json'), 'utf8'))).toEqual(DEFAULT_LAYOUT)

  const s = new VaultStore(join(inject('fakeChurch'), 'Vault'))
  await s.load()
  const people = s.list('Người')
  expect(people.length).toBe(1000)
  const kinds = new Set<string>()
  for (const p of people) {
    const d = p.note!.data
    expect(p.note!.error).toBeUndefined()
    expect(typeof d.ho_ten).toBe('string')
    expect(['nam', 'nữ']).toContain(d.gioi_tinh)
    const nd = String(d.ngay_sinh)
    expect(parsePartialDate(nd)).not.toHaveProperty('error')
    kinds.add(nd === '?' ? '?' : nd.length === 4 ? 'year' : 'full')
    // File name is the name, or the name plus " (YYYY)" for a duplicate.
    const base = p.rel.slice('Người/'.length, -3)
    expect(base === d.ho_ten || base === `${d.ho_ten} (${nd.slice(0, 4)})`).toBe(true)
  }
  expect(kinds).toEqual(new Set(['?', 'year', 'full']))
})

test('seeded: the same people every run; duplicates get (YYYY)', async () => {
  // T-261: the run's shared fake church (built in globalSetup) against a fresh build here: still two separate runs.
  const a = inject('fakeChurch')
  const b = await makeFakeChurch(join(dir, 'b'), { today: FAKE_TODAY })
  const names = async (p: string) => { const s = new VaultStore(join(p, 'Vault')); await s.load(); return s.list('Người').map(f => f.rel + JSON.stringify(f.note!.data)).sort() }
  const na = await names(a)
  expect(na).toEqual(await names(b))
  expect(na.some(r => / \(\d{4}\)\.md/.test(r))).toBe(true)
}, 60_000)

test('refuses a path containing OneDrive', async () => {
  await expect(makeFakeChurch(join(dir, 'OneDrive', 'x'))).rejects.toThrow('onedrive')
  await expect(makeFakeChurch(join(dir, 'onedrive - Church'))).rejects.toThrow('onedrive')
})

test('refuses to overwrite an existing package', async () => {
  await makeFakeChurch(dir, { people: 1 })
  await expect(makeFakeChurch(dir, { people: 1 })).rejects.toThrow('exists')
})
