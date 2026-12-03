import { parsePerson, ageAndGrade, timeline, setStatus, believe, personFileName } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import { fold, matches } from '../../src/core/text'
import { parseNote, serializeNote } from '../../src/core/note'
import type { NoteRec } from '../../src/core/records'

const lists = readStatusLists(undefined)
const today = new Date(2026, 10, 28)
const rec = (data: Record<string, unknown>, name = 'Nguyễn Văn An', extra: Partial<NoteRec> = {}): NoteRec => ({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0, ...extra })
const NFD = (s: string) => s.normalize('NFD')

test('NFD vs NFC name', () => {
  const nfd = NFD('Nguyễn Văn An')
  expect(nfd).not.toBe('Nguyễn Văn An')
  expect(parsePerson(rec({ ho_ten: nfd }, nfd), lists).name).toBe('Nguyễn Văn An')
  expect(personFileName(nfd, 'unknown', new Set(['Nguyễn Văn An']))).toBeNull()
  expect(personFileName('Nguyễn Văn An', { y: 1990 } as any, new Set([nfd]))).toBe('Nguyễn Văn An (1990)')
  expect(matches('nguyễn văn', nfd)).toBe(true)
  expect(matches(nfd, 'Nguyễn Văn An')).toBe(true)
  const p = parsePerson(rec({ trang_thai: [{ ten: NFD('Tín hữu'), tu: '2020' }] }), lists)
  expect(p.status).toBe('Tín hữu'); expect(p.group).toBe('trong')
})
test('search without accents', () => {
  expect(matches('nguyen van', 'Nguyễn Văn An')).toBe(true)
  expect(matches('NGUYEN VAN', 'Nguyễn Văn An')).toBe(true)
  expect(matches('duc', 'Đức')).toBe(true)
  expect(matches('Đức', 'duc')).toBe(true)
  expect(matches('an van', 'Nguyễn Văn An')).toBe(true)
  expect(matches('', 'x')).toBe(true)
  expect(matches('zzz', 'Nguyễn Văn An')).toBe(false)
  expect(matches('nguyen', '0901234567', 'Nguyễn Văn An')).toBe(true)
  expect(fold('Đ Ð')).toBe('d d')
})
test('ngay_sinh ?', () => {
  for (const v of ['?', '', null, undefined, '??', 'abc', '2020-13-45']) {
    const p = parsePerson(rec({ ho_ten: 'A', ngay_sinh: v as any }), lists)
    expect(ageAndGrade(p, today)).toEqual({ age: null, grade: null })
  }
  const p = parsePerson(rec({ ho_ten: 'A' }), lists)
  expect(ageAndGrade(p, today)).toEqual({ age: null, grade: null })
  expect(timeline(p)).toEqual([])
})
test('status change keeps old with end date; timeline newest first', () => {
  let d: Record<string, unknown> = { ho_ten: 'A', trang_thai: [{ ten: 'Khách', tu: '2020-03' }] }
  d = setStatus(d, 'Tín hữu', '2022-06', today)
  d = setStatus(d, 'Nghỉ nhóm', '2025', today)
  const st = d.trang_thai as any[]
  expect(st.map(e => [e.ten, e.tu, e.den])).toEqual([['Khách', '2020-03', '2022-06'], ['Tín hữu', '2022-06', '2025'], ['Nghỉ nhóm', '2025', undefined]])
  d.moc = [{ loai: 'Báp-têm', ngay: '2023-05-01' }, { loai: 'Tin Chúa', ngay: '2021' }]
  const tl = timeline(parsePerson(rec(d), lists))
  console.log('TIMELINE', JSON.stringify(tl))
  const t = tl.map(x => x.date)
  expect(t).toEqual([...t].sort().reverse())
  expect(parsePerson(rec(d), lists).status).toBe('Nghỉ nhóm')
  expect((setStatus({}, 'Khách', '2020', today).trang_thai as any[])).toHaveLength(1)
  console.log('BLANK STATUS NAME', JSON.stringify(setStatus({}, '   ', '2020', today).trang_thai))
})
test('mixed granularity ordering', () => {
  const p = parsePerson(rec({ moc: [{ loai: 'a', ngay: '2010' }, { loai: 'b', ngay: '2010-06-15' }, { loai: 'c', ngay: '2010-06' }, { loai: 'd', ngay: '?' }] }), lists)
  console.log('MIXED', JSON.stringify(timeline(p).map(x => x.text)))
  expect(timeline(p).map(x => x.text)).toEqual(['b', 'c', 'a', 'd'])
})
test('Tin Chúa on Thân hữu', () => {
  const d = { ho_ten: 'B', trang_thai: [{ ten: 'Thân hữu', tu: '2024' }], nguoi_phu_trach: '[[Trần Văn Hùng]]', zz: 1 }
  const n = believe(d, '2026-11-28') as any
  expect(n.trang_thai).toEqual([{ ten: 'Thân hữu', tu: '2024', den: '2026-11-28' }, { ten: 'Tân tín hữu', tu: '2026-11-28' }])
  expect(n.nguoi_cham_soc).toBe('[[Trần Văn Hùng]]'); expect(n.moc).toEqual([{ loai: 'Tin Chúa', ngay: '2026-11-28' }])
  expect(Object.keys(n)).toEqual(['ho_ten', 'trang_thai', 'nguoi_phu_trach', 'zz', 'moc', 'nguoi_cham_soc'])
  expect(timeline(parsePerson(rec(n), lists))[0].text).toBe('Tin Chúa')
})
test('Tin Chúa on a Tín hữu must not demote or overwrite carer', () => {
  const d = { ho_ten: 'C', trang_thai: [{ ten: 'Tín hữu', tu: '2015' }], nguoi_phu_trach: '[[Trần Văn Hùng]]', nguoi_cham_soc: '[[Lan]]' }
  const n = believe(d, '2026-11-28') as any
  console.log('BELIEVE ON TIN HUU', JSON.stringify(n))
  expect(parsePerson(rec(n), lists).status).toBe('Tín hữu')
  expect(n.nguoi_cham_soc).toBe('[[Lan]]')
})
test('Tin Chúa on a Thân hữu who already has a carer', () => {
  const d = { trang_thai: [{ ten: 'Thân hữu', tu: '2024' }], nguoi_phu_trach: '[[Hùng]]', nguoi_cham_soc: '[[Lan]]' }
  console.log('BELIEVE EXISTING CARER', JSON.stringify((believe(d, '2026-11-28') as any).nguoi_cham_soc))
})
test('Tin Chúa twice', () => {
  const n = believe(believe({ trang_thai: [{ ten: 'Thân hữu', tu: '2024' }] }, '2026-11-28'), '2026-11-29') as any
  console.log('TWICE', JSON.stringify(n))
  expect(n.moc.filter((m: any) => m.loai === 'Tin Chúa')).toHaveLength(1)
})
test('Tin Chúa blank date', () => {
  const n = believe({ trang_thai: [{ ten: 'Thân hữu', tu: '2024' }] }, '') as any
  console.log('BLANK DATE', JSON.stringify(n))
  expect(n.moc[0].ngay).toBeTruthy()
})
test('same name', () => {
  const taken = new Set(['Nguyễn Văn An'])
  expect(personFileName('Nguyễn Văn An', 'unknown', taken)).toBeNull()
  expect(personFileName('Nguyễn Văn An', { y: 1990 } as any, taken)).toBe('Nguyễn Văn An (1990)')
  expect(personFileName('Nguyễn Văn An', { y: 1990 } as any, new Set(['Nguyễn Văn An', 'Nguyễn Văn An (1990)']))).toBeNull()
  expect(personFileName('nguyễn văn an', { y: 1990 } as any, taken)).toBe('nguyễn văn an (1990)')
  console.log('BLANK/BAD FILE NAME', JSON.stringify(personFileName('   ', 'unknown', new Set())), JSON.stringify(personFileName('A/B:C', 'unknown', new Set())))
})
test('unknown field kept in place', () => {
  const raw = '---\r\nho_ten: Nguyễn Văn An\r\nmau_la: giữ\r\ntrang_thai:\r\n  - ten: Khách\r\n    tu: 2020\r\nsau: 2\r\n---\r\nbody\r\n'
  const n = parseNote(raw)
  expect(n.error).toBeUndefined()
  const next = setStatus(n.data, 'Tín hữu', '2021', today)
  expect(Object.keys(next)).toEqual(['ho_ten', 'mau_la', 'trang_thai', 'sau'])
  const out = serializeNote(n, next, n.body)
  console.log('SERIALIZED', JSON.stringify(out))
  expect(out).toContain('mau_la: giữ')
  expect(out.indexOf('mau_la')).toBeLessThan(out.indexOf('trang_thai'))
  expect(out.indexOf('sau:')).toBeGreaterThan(out.indexOf('trang_thai'))
  expect(out.includes('\r\n')).toBe(true)
  expect(out.replace(/\r\n/g, '').includes('\n')).toBe(false)
})
test('broken YAML', () => {
  const n = parseNote('---\nho_ten: [oops\n  bad: : :\n---\nbody\n')
  console.log('BROKEN', JSON.stringify({ error: n.error, data: n.data }))
  expect(n.error).toBeTruthy()
  const r = rec(n.data, 'X', { error: n.error })
  const p = parsePerson(r, lists)
  console.log('BROKEN PERSON', p.name, p.status, p.group)
  expect(() => timeline(p)).not.toThrow(); expect(() => ageAndGrade(p, today)).not.toThrow()
})
test('garbage shapes do not crash', () => {
  for (const data of [{ trang_thai: 'x' }, { trang_thai: [null, 3, 'a', { ten: 5 }] }, { moc: [null, { loai: 3 }] }, { nguoi_phu_trach: 5 }, { lop: 'x' }, { lop: { lech: 'a' } }, { trang_thai: [{ ten: 'Khách' }] }]) {
    const p = parsePerson(rec(data as any), lists); timeline(p); ageAndGrade(p, today); setStatus(data as any, 'Khách', '', today); believe(data as any, '2026')
  }
})
test('grade output', () => {
  const f = (v: unknown) => JSON.stringify(ageAndGrade(parsePerson(rec({ ngay_sinh: v as any }), lists), today))
  console.log('GRADES child', f('2015-05-05'), 'future', f('2030-05-05'), 'yearonly', f(2015), 'adult', f('1980-01-01'), 'q', f('?'))
})
