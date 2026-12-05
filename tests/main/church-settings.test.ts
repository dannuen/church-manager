// T-175: per-church settings in the Hub (plan 6 Task 2, docs/plans/plan-6.md decision 6). A temp Hub only (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hubChurchSettings, hubSaveChurchSettings } from '../../src/main/settings'

let hub: string
const dir = () => join(hub, '_app', 'settings')
beforeEach(async () => { hub = await mkdtemp(join(tmpdir(), 'cm-settings-')) })
afterEach(() => rm(hub, { recursive: true, force: true }))

test('a missing file reads as no values', async () => {
  expect(await hubChurchSettings(hub, 'tam-dan')).toEqual({ values: {}, movedTo: null })
})

test('save then read gives the same values', async () => {
  await hubSaveChurchSettings(hub, 'tam-dan', { care: { perWeek: 3, mode: 'gia_dinh' } })
  expect(await hubChurchSettings(hub, 'tam-dan')).toEqual({ values: { care: { perWeek: 3, mode: 'gia_dinh' } }, movedTo: null })
  expect(await readdir(dir())).toEqual(['tam-dan.json']) // no temp file left behind
})

test('a patch keeps the keys it does not name', async () => {
  await writeFile(join(await mkdirp(), 'tam-dan.json'), JSON.stringify({ sau_nay: { a: 1 }, care: { perWeek: 2 } }))
  await hubSaveChurchSettings(hub, 'tam-dan', { care: { perWeek: 5, mode: 'nguoi' } })
  expect((await hubChurchSettings(hub, 'tam-dan')).values).toEqual({ sau_nay: { a: 1 }, care: { perWeek: 5, mode: 'nguoi' } })
})

test('a broken file is moved aside byte for byte, never overwritten', async () => {
  const broken = '{ "care": { "perWeek": 3, '
  await writeFile(join(await mkdirp(), 'tam-dan.json'), broken)
  const r = await hubChurchSettings(hub, 'tam-dan')
  expect(r.values).toEqual({})
  expect(r.movedTo).toMatch(/^tam-dan\.broken-\d{8}-\d{6}\.json$/)
  expect(await readFile(join(dir(), r.movedTo!), 'utf8')).toBe(broken)
  expect(await readdir(dir())).toEqual([r.movedTo])
  // A second broken file in the same second gets its own name; the first one stays as it was.
  await writeFile(join(dir(), 'tam-dan.json'), '[1, 2]')
  const taken = r.movedTo!
  const r2 = await hubChurchSettings(hub, 'tam-dan')
  expect(r2.movedTo).not.toBe(taken)
  expect(await readFile(join(dir(), taken), 'utf8')).toBe(broken)
  expect(await readFile(join(dir(), r2.movedTo!), 'utf8')).toBe('[1, 2]')
})

test('a name already taken gets (2)', async () => {
  await mkdirp()
  // Every name this second (and the next) is taken, so the save must add (2).
  const d = new Date(), pad = (n: number) => String(n).padStart(2, '0')
  const stamps = [0, 1].map(k => { const t = new Date(d.getTime() + k * 1000); return `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}-${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}` })
  for (const s of stamps) await writeFile(join(dir(), `tam-dan.broken-${s}.json`), 'old')
  await writeFile(join(dir(), 'tam-dan.json'), 'not json')
  await hubSaveChurchSettings(hub, 'tam-dan', { care: { perWeek: 4 } })
  const files = (await readdir(dir())).sort()
  const moved = files.find(f => f.endsWith(' (2).json'))!
  expect(moved).toBeTruthy()
  expect(await readFile(join(dir(), moved), 'utf8')).toBe('not json')
  for (const s of stamps) expect(await readFile(join(dir(), `tam-dan.broken-${s}.json`), 'utf8')).toBe('old')
  expect(JSON.parse(await readFile(join(dir(), 'tam-dan.json'), 'utf8'))).toEqual({ care: { perWeek: 4 } })
})

test('a church id that is not plain letters, digits, - or _ is bad_path', async () => {
  for (const id of ['../x', 'a/b', '..', 'a.b', ''])  {
    await expect(hubChurchSettings(hub, id), id).rejects.toThrow('bad_path')
    await expect(hubSaveChurchSettings(hub, id, { a: 1 }), id).rejects.toThrow('bad_path')
  }
  expect(await readdir(hub)).toEqual([])
})

async function mkdirp(): Promise<string> { await mkdir(dir(), { recursive: true }); return dir() }

test('a good file saved with a UTF-8 BOM is read, not moved aside (T-187 finding 2)', async () => {
  await writeFile(join(await mkdirp(), 'tam-dan.json'), '\uFEFF' + JSON.stringify({ care: { perWeek: 4 } }))
  expect(await hubChurchSettings(hub, 'tam-dan')).toEqual({ values: { care: { perWeek: 4 } }, movedTo: null })
  expect(await readdir(dir())).toEqual(['tam-dan.json'])
})
