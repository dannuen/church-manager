import { parsePerson, isInside, ageAndGrade, timeline, setStatus, believe, personFileName, personNameError, nameTaken, MILESTONES } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import type { NoteRec } from '../../src/core/records'

const lists = readStatusLists(undefined)
const today = new Date(2026, 10, 28)
const rec = (data: Record<string, unknown>, name = 'Nguyễn Văn An'): NoteRec => ({ rel: `Người/${name}.md`, name, data, body: '', mtimeMs: 0 })
const believer = { ho_ten: 'Nguyễn Văn An', trang_thai: [{ ten: 'Thân hữu', tu: '2019' }, { ten: 'Tín hữu', tu: '2021-05', den: null }] }

test('parsePerson: the open status entry with the latest start is the current one', () => {
  const p = parsePerson(rec(believer), lists)
  expect(p.status).toBe('Tín hữu')
  expect(p.statusSince).toBe('2021-05')
  expect(p.group).toBe('trong')
  expect(isInside(p)).toBe(true)
})

test('parsePerson reads the other fields; no status gives null; a bad birth date is unknown', () => {
  const p = parsePerson(rec({ ho_ten: 'Lê Thị Mai', danh_xung: 'Chị', ten_goi: 'Mai', gioi_tinh: 'nữ', ngay_sinh: 1990, nguoi_phu_trach: '[[Trần Văn Hùng]]', nguoi_cham_soc: '[[Phạm Thị Lan|chị Lan]]', moc: [{ loai: 'Báp-têm', ngay: '2010' }] }, 'Lê Thị Mai'), lists)
  expect(p).toMatchObject({ name: 'Lê Thị Mai', prefix: 'Chị', nickname: 'Mai', gender: 'nữ', birth: { y: 1990 }, status: null, statusSince: '', group: null, responsible: 'Trần Văn Hùng', carer: 'Phạm Thị Lan' })
  expect(p.milestones).toEqual([{ loai: 'Báp-têm', ngay: '2010' }])
  expect(isInside(p)).toBe(false)
  expect(parsePerson(rec({ ngay_sinh: 'hôm qua', gioi_tinh: 'khác' }), lists)).toMatchObject({ birth: 'unknown', gender: '', name: 'Nguyễn Văn An' })
})

test('setStatus closes the open entry and appends the new one, never deleting history', () => {
  const next = setStatus(believer, 'Nghỉ nhóm', '2026-11', today)
  const st = next.trang_thai as Record<string, unknown>[]
  expect(st).toHaveLength(3)
  expect(st[0]).toEqual({ ten: 'Thân hữu', tu: '2019' })
  expect(st[1]).toEqual({ ten: 'Tín hữu', tu: '2021-05', den: '2026-11' })
  expect(st[2]).toEqual({ ten: 'Nghỉ nhóm', tu: '2026-11' })
  expect(believer.trang_thai[1].den).toBeNull() // the input is not changed
  expect(parsePerson(rec(next), lists).status).toBe('Nghỉ nhóm')
  // no date given: since this month
  expect((setStatus({}, 'Khách', '', today).trang_thai as unknown[])).toEqual([{ ten: 'Khách', tu: '2026-11' }])
})

test('believe adds Tin Chúa, makes the person Tân tín hữu and hands the carer over', () => {
  const friend = { ho_ten: 'Lê Văn Bình', trang_thai: [{ ten: 'Thân hữu', tu: '2024' }], nguoi_phu_trach: '[[Trần Văn Hùng]]' }
  const next = believe(friend, '2026-11-28')
  expect(next.moc).toEqual([{ loai: 'Tin Chúa', ngay: '2026-11-28' }])
  expect(next.nguoi_cham_soc).toBe('[[Trần Văn Hùng]]')
  const p = parsePerson(rec(next), lists)
  expect(p.status).toBe('Tân tín hữu')
  expect(p.statusSince).toBe('2026-11-28')
  expect(timeline(p)[0]).toEqual({ date: '2026-11-28', text: 'Tin Chúa' })
  // no responsible person: no carer is set
  expect('nguoi_cham_soc' in believe({ ho_ten: 'X' }, '2026-11-28')).toBe(false)
})

test('believe changes nothing on a person who is not a Thân hữu (T-74 finding 1)', () => {
  const member = { ho_ten: 'Lê Văn Bình', trang_thai: [{ ten: 'Tín hữu', tu: '2015' }], nguoi_phu_trach: '[[Trần Văn Hùng]]', nguoi_cham_soc: '[[Phạm Thị Lan]]' }
  expect(believe(member, '2026-11-28', today)).toEqual(member)
  expect(believe({ ho_ten: 'X' }, '2026-11-28', today)).toEqual({ ho_ten: 'X' })
  const ended = { trang_thai: [{ ten: 'Thân hữu', tu: '2019', den: '2020' }, { ten: 'Nghỉ nhóm', tu: '2020' }] }
  expect(believe(ended, '2026-11-28', today)).toEqual(ended)
})

test('believe twice adds only one Tin Chúa milestone (T-74 finding 2)', () => {
  const friend = { trang_thai: [{ ten: 'Thân hữu', tu: '2024' }] }
  const once = believe(friend, '2026-11-28', today)
  expect(believe(once, '2026-11-29', today)).toEqual(once)
  // A Thân hữu who already has a Tin Chúa milestone (written by hand) does not get a second one.
  const marked = { trang_thai: [{ ten: 'Thân hữu', tu: '2024' }], moc: [{ loai: 'Tin Chúa', ngay: '2020' }] }
  expect(believe(marked, '2026-11-28', today)).toEqual(marked)
})

test('believe with a blank date uses today, never writes ngay: "" (T-74 finding 3)', () => {
  const next = believe({ trang_thai: [{ ten: 'Thân hữu', tu: '2024' }] }, '  ', today)
  expect(next.moc).toEqual([{ loai: 'Tin Chúa', ngay: '2026-11-28' }])
  expect(parsePerson(rec(next), lists).statusSince).toBe('2026-11-28')
})

test('ageAndGrade: grade only under 18, with the lop override', () => {
  const at = (data: Record<string, unknown>) => ageAndGrade(parsePerson(rec(data), lists), today)
  expect(at({ ngay_sinh: '2015' })).toEqual({ age: 11, grade: 'Lớp 6' })
  expect(at({ ngay_sinh: '2015', lop: { lech: -1 } })).toEqual({ age: 11, grade: 'Lớp 5' })
  expect(at({ ngay_sinh: '2015', lop: { nghi: 4 } })).toEqual({ age: 11, grade: 'Nghỉ học (lớp 4)' })
  expect(at({ ngay_sinh: '2015', lop: { ghi: 'Học ở nhà' } })).toEqual({ age: 11, grade: 'Học ở nhà' })
  expect(at({ ngay_sinh: '2023' })).toEqual({ age: 3, grade: 'Mầm non' })
  expect(at({ ngay_sinh: '2005' })).toEqual({ age: 21, grade: null })
  expect(at({ ngay_sinh: '?' })).toEqual({ age: null, grade: null })
})

test('timeline: statuses and milestones, newest first, unknown dates last', () => {
  const p = parsePerson(rec({
    trang_thai: [{ ten: 'Thân hữu', tu: '2008' }, { ten: 'Tín hữu', tu: '2010', den: '2026-11' }, { ten: 'Nghỉ nhóm', tu: '2026-11' }],
    moc: [{ loai: 'Kết hôn' }, { loai: 'Báp-têm', ngay: '2010-06-01' }, { loai: 'Kỷ luật', tu: '2015', den: '2016' }]
  }), lists)
  expect(timeline(p)).toEqual([
    { date: '2026-11', text: 'Nghỉ nhóm từ 2026-11' },
    { date: '2015', text: 'Kỷ luật' },
    { date: '2010-06-01', text: 'Báp-têm' },
    { date: '2010', text: 'Tín hữu từ 2010 đến 2026-11' },
    { date: '2008', text: 'Thân hữu từ 2008' },
    { date: '', text: 'Kết hôn' }
  ])
})

test('personFileName: the name, else name (year), else null so the caller asks for a tag', () => {
  expect(personFileName('Nguyễn Văn An', { y: 1985 }, new Set())).toBe('Nguyễn Văn An')
  expect(personFileName('Nguyễn Văn An', { y: 1985 }, new Set(['Nguyễn Văn An']))).toBe('Nguyễn Văn An (1985)')
  expect(personFileName('Nguyễn Văn An', 'unknown', new Set(['Nguyễn Văn An']))).toBeNull()
  expect(personFileName('Nguyễn Văn An', { y: 1985 }, new Set(['Nguyễn Văn An', 'Nguyễn Văn An (1985)']))).toBeNull()
  // NFD and other letter case count as taken (Windows file names ignore case)
  expect(personFileName('nguyễn văn an', { y: 1985 }, new Set(['Nguyễn Văn An']))).toBe('nguyễn văn an (1985)')
})

test('MILESTONES lists the fixed kinds', () => {
  expect(MILESTONES).toEqual(['Tin Chúa', 'Báp-têm', 'Thành viên chính thức', 'Kết hôn', 'Kỷ luật'])
})

// A name is a file name, never a path (T-80 finding 2): no caller can build `Người/../x` or `Người/a/b` from it.
test('personFileName refuses a name with / or \\ with bad_name', () => {
  for (const n of ['Lê Thị Mai/Hoa', '../Lê Thị Mai', '../Danh sách/Lê Thị Mai', 'A\\B', '..\\A'])
    expect(() => personFileName(n, { y: 1990 }, new Set()), n).toThrow('bad_name')
})

// T-81 findings 1-3 (T-87): a name Windows cannot hold as a file name, or a very long one, is refused with a code the page can explain.
test('personNameError: forbidden characters, dot names, Windows names, a dot or space at the end, more than 120 characters', () => {
  for (const n of ['a:b', 'a*b', 'a?b', 'a"b', 'a<b', 'a>b', 'a|b', 'a[b', 'a]b', 'a#b', 'a^b', 'a/b', 'a\b', 'a\tb', '.', '..', '...', 'CON', 'con', 'Prn', 'AUX', 'NUL', 'COM1', 'lpt9', 'CON.txt', 'Lê Thị Mai.', 'Lê Thị Mai '])
    expect(personNameError(n), JSON.stringify(n)).toBe('bad_name')
  expect(personNameError('a'.repeat(121))).toBe('too_long')
  for (const n of ['Nguyễn Văn An', 'Lê Thị Mai (Q7)', 'Cô Ba', 'Conan', 'Lê Văn A.B', 'ạ'.repeat(120)])
    expect(personNameError(n), n).toBeNull()
})

test('personNameError: a backslash is a bad name too (so the pages need no slash check of their own, T-269)', () => {
  expect(personNameError('a\\b')).toBe('bad_name')
})

test('nameTaken: any letter case and either Unicode form count as the same name; another name does not', () => {
  const taken = ['Gia đình Trần', 'Chi phái 9']
  expect(nameTaken('gia đình trần', taken)).toBe(true)
  expect(nameTaken('CHI PHÁI 9', taken)).toBe(true)
  expect(nameTaken('Gia đình Trần'.normalize('NFD'), taken)).toBe(true)
  expect(nameTaken('Gia đình Trần', ['Gia đình Trần'.normalize('NFD')])).toBe(true)
  expect(nameTaken('Gia đình Trần Văn', taken)).toBe(false)
  expect(nameTaken('x', [])).toBe(false)
})

test('personFileName throws the personNameError code', () => {
  expect(() => personFileName('CON', { y: 1990 }, new Set())).toThrow('bad_name')
  expect(() => personFileName('a:b', 'unknown', new Set())).toThrow('bad_name')
  expect(() => personFileName('x'.repeat(430), 'unknown', new Set())).toThrow('too_long')
})
