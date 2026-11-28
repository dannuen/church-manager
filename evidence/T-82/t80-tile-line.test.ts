// T-80 Reviewer probes against commit f2ab399. Run from a copy of the commit in a temp folder:
//   npx vitest run tests/t80.test.ts
// Tests named "FINDING" fail on purpose: each one shows a problem.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { VaultStore } from '../src/main/vault'
import { createNote, listNotes } from '../src/main/writer'
import { fold, matches } from '../src/core/text'
import { parsePerson, personFileName, ageAndGrade, isInside } from '../src/core/people'
import { readStatusLists } from '../src/core/lists'
import { parsePartialDate } from '../src/core/dates'
import { weekDays, weekOf, birthdayDays } from '../src/core/week'
import { str, arr } from '../src/core/records'

const nfd = (s: string) => s.normalize('NFD')
const lists = readStatusLists(undefined)
const rec = (name: string, data: Record<string, unknown>) => ({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0 })

describe('search', () => {
  it('folds accents, case, đ and NFD on both sides', () => {
    expect(fold(nfd('Nguyễn Đức Ưởng'))).toBe('nguyen duc uong')
    expect(matches('nguyen van', nfd('Nguyễn Văn An'))).toBe(true)
    expect(matches(nfd('nguyễn văn'), 'Nguyễn Văn An')).toBe(true)
    expect(matches('NGUYEN  VAN', 'Nguyễn Văn An')).toBe(true)
    expect(matches('do', 'Đỗ Thị B')).toBe(true)
  })
  it('does not match by accident', () => {
    expect(matches('nguyen van', 'Trần Thị B', '', '', '0901')).toBe(false)
    expect(matches('nguyen van', 'Nguyễn Thị B', '', '', '')).toBe(false) // every word is needed
    expect(matches('.*', 'Nguyễn Văn An')).toBe(false) // not a pattern
    expect(matches('nguyen', '', '', '', '')).toBe(false)
  })
})

// The same line PeopleTile.svelte uses for "birthdays this week".
const birthdayThisWeek = (ngay_sinh: string, today: Date) => {
  const p = parsePerson(rec('X', { ngay_sinh, trang_thai: [{ ten: 'Tín hữu', tu: '2010' }] }), lists)
  const days = birthdayDays(today) // T-82: the tile's line now (PeopleTile.svelte)
  return isInside(p) && p.birth !== 'unknown' && !!p.birth.m && !!p.birth.d && days.has(`${String(p.birth.m).padStart(2, '0')}-${String(p.birth.d).padStart(2, '0')}`)
}

describe('week and birthdays', () => {
  const wed = new Date(2026, 10, 25) // week 2026-11-23 (Mon) .. 2026-11-29 (Sun)
  it('Monday and Sunday are in, the days next to them are out', () => {
    expect(birthdayThisWeek('1980-11-23', wed)).toBe(true)
    expect(birthdayThisWeek('1980-11-29', wed)).toBe(true)
    expect(birthdayThisWeek('1980-11-22', wed)).toBe(false)
    expect(birthdayThisWeek('1980-11-30', wed)).toBe(false)
  })
  it('today is a Sunday or a Monday', () => {
    expect(weekOf(new Date(2026, 10, 29, 23, 59))).toMatchObject({ start: '2026-11-23', end: '2026-11-29' })
    expect(weekOf(new Date(2026, 10, 30, 0, 0))).toMatchObject({ start: '2026-11-30', end: '2026-12-06' })
    expect(birthdayThisWeek('1980-11-23', new Date(2026, 10, 29))).toBe(true)
    expect(birthdayThisWeek('1980-11-29', new Date(2026, 10, 30))).toBe(false)
  })
  it('across a year end', () => {
    const d = new Date(2026, 11, 31) // week 2026-12-28 .. 2027-01-03
    expect(birthdayThisWeek('1980-01-02', d)).toBe(true)
    expect(birthdayThisWeek('1980-12-28', d)).toBe(true)
    expect(birthdayThisWeek('1980-01-04', d)).toBe(false)
  })
  it('unknown and partial birth dates do not crash and are not listed', () => {
    for (const s of ['?', '', '1980', '1980-11', 'abc', '1980-13-40']) expect(birthdayThisWeek(s, wed)).toBe(false)
    const p = parsePerson(rec('X', { ngay_sinh: '?' }), lists)
    expect(ageAndGrade(p, wed)).toEqual({ age: null, grade: null })
  })
  it('odd frontmatter does not crash parsePerson or the table columns', () => {
    for (const data of [{}, { trang_thai: 'x', dien_thoai: 'x' }, { trang_thai: [null, 1, { ten: 5 }], dien_thoai: [null] }, { ngay_sinh: 1985, ho_ten: 7 }] as Record<string, unknown>[]) {
      const p = parsePerson(rec('X', data), lists)
      ageAndGrade(p, wed)
      void arr<{ so?: unknown }>(data, 'dien_thoai')[0]?.so
    }
  })
  it('29 February in a leap year', () => {
    expect(birthdayThisWeek('1996-02-29', new Date(2028, 1, 29))).toBe(true)
  })
  it('FINDING 1: a person born on 29 February has a birthday in a year without one', () => {
    // 2027 has no 29 February. Check every week of 2027: the person should be listed in one of them.
    let listed = 0
    for (let d = new Date(2027, 0, 4); d.getFullYear() === 2027; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) if (birthdayThisWeek('1996-02-29', d)) listed++
    expect(listed).toBe(1)
  })
})

describe('Thêm người never overwrites', () => {
  let dir: string, store: VaultStore
  const AN = '---\nho_ten: Nguyễn Văn An\n---\nGốc.\n'
  // The file name rule of PeoplePage.svelte add(), then the bridge call.
  const add = async (name: string, ngay_sinh = '', tag = '') => {
    const data: Record<string, unknown> = { ho_ten: name, ...(ngay_sinh ? { ngay_sinh } : {}) }
    const n = str(data, 'ho_ten')
    if (!n) return 'no name'
    const taken = new Set(listNotes(store, 'Người').map(r => r.name))
    const birth = parsePartialDate(str(data, 'ngay_sinh'))
    const file = tag ? personFileName(`${n} (${tag})`, 'unknown', taken) : personFileName(n, typeof birth === 'object' && 'error' in birth ? 'unknown' : birth, taken)
    if (!file) return 'ask tag'
    await createNote(store, `Người/${file}.md`, data, '', `Thêm người ${file}`)
    return file
  }
  const tree = async () => (await readdir(dir, { recursive: true })).map(f => String(f).replace(/\\/g, '/')).filter(f => !f.startsWith('_log')).sort()
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'cm-t80-'))
    await mkdir(join(dir, 'Người')); await mkdir(join(dir, 'Danh sách'))
    await writeFile(join(dir, 'Người', nfd('Nguyễn Văn An') + '.md'), AN) // NFD file name on disk
    await writeFile(join(dir, 'Danh sách', 'Trạng thái.md'), '---\nan: []\n---\n')
    store = new VaultStore(dir); await store.load()
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))
  const original = () => readFile(join(dir, 'Người', nfd('Nguyễn Văn An') + '.md'), 'utf8')

  it('same name (NFC, NFD, other letter case), with and without a year', async () => {
    expect(await add('Nguyễn Văn An')).toBe('ask tag')
    expect(await add(nfd('Nguyễn Văn An'))).toBe('ask tag')
    expect(await add('NGUYỄN VĂN AN')).toBe('ask tag')
    expect(await add('nguyễn văn an', '1990')).toBe('nguyễn văn an (1990)')
    expect(await add('Nguyễn Văn An', '1990')).toBe('ask tag')
    expect(await add('Nguyễn Văn An', '1990', 'Q7')).toBe('Nguyễn Văn An (Q7)')
    expect(await add('Nguyễn Văn An', '1990', 'q7')).toBe('ask tag')
    expect(await add('  ')).toBe('no name')
    expect(await original()).toBe(AN)
  })
  it('a stale list on the screen: the bridge still refuses', async () => {
    for (const n of ['Nguyễn Văn An', nfd('Nguyễn Văn An')])
      await expect(createNote(store, `Người/${n}.md`, { ho_ten: 'X' }, '', 'Thêm')).rejects.toThrow('exists')
    expect(await original()).toBe(AN)
  })
  it('FINDING 3: stale list, the file on disk is NFD, the new name differs by letter case: the bridge refuses', async () => {
    const r = await createNote(store, 'Người/NGUYỄN VĂN AN.md', { ho_ten: 'X' }, '', 'Thêm').then(() => 'created', e => e.message)
    expect(await original()).toBe(AN) // not overwritten
    console.log('files in Người:', (await readdir(join(dir, 'Người'))).length)
    expect(r).toBe('exists')
  })
  it('forbidden characters are refused and leave nothing behind', async () => {
    const before = await tree()
    for (const n of ['A:B', 'A?', 'A*', 'A<B>', 'A"B', 'A|B', 'A[B]', 'A#B', 'A^B', 'A\\B', '../../A', '../_app/A', '../_log/A'])
      await expect(add(n), n).rejects.toThrow(/bad_name|bad_path/)
    await expect(add('../Danh sách/Trạng thái')).rejects.toThrow('exists')
    expect(await tree()).toEqual(before)
    expect(await original()).toBe(AN)
  })
  it('FINDING 2: a name with "/" stays a person file in Người/', async () => {
    const before = await tree()
    const made: string[] = []
    for (const n of ['Lê Thị Mai/Hoa', '../Lê Thị Mai', '../Danh sách/Lê Thị Mai']) await add(n).then(f => made.push(String(f)), () => {})
    const extra = (await tree()).filter(f => !before.includes(f))
    console.log('made:', made, 'new on disk:', extra)
    expect(extra.filter(f => f.endsWith('.md')).every(f => /^Người\/[^/]+\.md$/.test(f))).toBe(true)
  })
})
