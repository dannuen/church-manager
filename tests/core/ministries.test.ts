// T-143: ministry rules (plan 5 Task 1; docs/plans/plan-5.md decisions 1-4, 6, 10). Fake data only.
import {
  parseMinistry, membersOf, suggest, outOfRange, joinMinistry, leaveMinistry, moveMinistry, setRole, currentMinistries,
  earlyEnd, ageSuggestion, genderSuggestion, suggestGender, wrongGender, personSuggestions, suggestedFor, joinOnce, ROLES_AGE, ROLES_FUNCTIONAL, DEFAULT_ROLE, type Ministry
} from '../../src/core/ministries'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'
import type { NoteRec } from '../../src/core/records'

const lists = readStatusLists(undefined)
const today = new Date(2027, 0, 15)
const rec = (folder: string, name: string, data: Record<string, unknown>, error?: string): NoteRec =>
  ({ rel: `${folder}/${name}.md`, name, data, body: '', mtimeMs: 0, ...(error ? { error } : {}) })
const ban = (name: string, data: Record<string, unknown>, error?: string): Ministry => parseMinistry(rec('Ban ngành', name, { ten: name, ...data }, error))
const age = (name: string, from: unknown, to: unknown) => ban(name, { loai: 'tuoi', tuoi_tu: from, tuoi_den: to })
const person = (name: string, extra: Record<string, unknown>, error?: string) =>
  parsePerson(rec('Người', name, { ho_ten: name, trang_thai: [{ ten: 'Tín hữu', tu: '2020' }], ...extra }, error), lists)

const thieuNhi = age('Thiếu nhi', 6, 11)
const thieuNien = age('Thiếu niên', 12, 17)
const thanhNien = age('Thanh niên', 18, 35)
const trungNien = age('Trung niên', 30, 55)
const all = [thieuNhi, thieuNien, thanhNien, trungNien]

test('roles: the build plan lists', () => {
  expect(ROLES_AGE).toEqual(['Trưởng ban', 'Phó ban', 'Thư ký', 'Thủ quỹ', 'Ủy viên'])
  expect(ROLES_FUNCTIONAL).toEqual(['Trưởng ban'])
  expect(DEFAULT_ROLE).toBe('Ban viên')
})

test('parseMinistry: loai tuoi is an age ministry; anything else is functional', () => {
  expect(thieuNien).toMatchObject({ name: 'Thiếu niên', kind: 'tuoi', from: 12, to: 17 })
  expect(ban('Ban Hát', { loai: 'chuc_nang' })).toMatchObject({ kind: 'chuc_nang' })
  expect(ban('Ban Hát', { loai: 'khác' }).kind).toBe('chuc_nang')
  expect(ban('Ban Hát', {}).kind).toBe('chuc_nang')
  expect(ban('Ban Hát', { tuoi_tu: 1, tuoi_den: 5 })).not.toHaveProperty('from')
})

test('parseMinistry: a bad age range reads as no range (decision 3)', () => {
  for (const [f, t] of [[undefined, 17], [12, undefined], [12.5, 17], [-1, 17], [12, 151], [18, 12], ['a', 17]]) {
    const m = age('X', f, t)
    expect(m.kind).toBe('tuoi')
    expect(m.from).toBeUndefined()
    expect(m.to).toBeUndefined()
  }
  expect(age('X', 0, 150)).toMatchObject({ from: 0, to: 150 })
  expect(age('X', '12', '17')).toMatchObject({ from: 12, to: 17 })
})

test('suggest: age ministries whose range holds the age, both ends included', () => {
  expect(suggest(16, all)).toEqual([thieuNien])
  expect(suggest(12, all)).toEqual([thieuNien])
  expect(suggest(17, all)).toEqual([thieuNien])
  expect(suggest(32, all)).toEqual([thanhNien, trungNien])
  expect(suggest(null, all)).toEqual([])
  expect(suggest(80, all)).toEqual([])
})

test('suggest: never a functional, rangeless or broken ministry', () => {
  const fn = ban('Ban Hát', { loai: 'chuc_nang', tuoi_tu: 0, tuoi_den: 150 })
  const noRange = age('Không tuổi', 18, 12)
  const broken = age('Hỏng', 0, 150)
  const b = { ...broken, rec: { ...broken.rec, error: 'yaml' } }
  expect(suggest(16, [fn, noRange, b, thieuNien])).toEqual([thieuNien])
})

test('membersOf: current entries matched by note name; role defaults to Ban viên', () => {
  const an = person('An', { ban_nganh: [{ ten: '[[Thiếu niên]]', vai: 'Thư ký', tu: '2025-01' }] })
  const binh = person('Bình', { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: 2024 }] })
  const cu = person('Cũ', { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020', den: '2024' }] })
  const other = person('Khác', { ban_nganh: [{ ten: '[[Thanh niên]]', tu: '2020' }] })
  const one = person('Một', { ban_nganh: { ten: '[[Thiếu niên]]' } })
  expect(membersOf(thieuNien, [an, binh, cu, other, one])).toEqual([
    { person: an, role: 'Thư ký', since: '2025-01' },
    { person: binh, role: 'Ban viên', since: '2024' },
    { person: one, role: 'Ban viên' }
  ])
})

test('membersOf: the open entry with the latest tu gives the role; NFD links match; broken notes are in no ministry', () => {
  const an = person('An', { ban_nganh: [{ ten: '[[Thiếu niên]]', vai: 'Ủy viên', tu: '2024' }, { ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: '2025' }] })
  const nfd = person('Nfd', { ban_nganh: [{ ten: '[[Thiếu niên]]'.normalize('NFD') }] })
  const broken = person('Hỏng', { ban_nganh: [{ ten: '[[Thiếu niên]]' }] }, 'yaml')
  expect(membersOf(thieuNien, [an, nfd, broken])).toEqual([
    { person: an, role: 'Phó ban', since: '2025' },
    { person: nfd, role: 'Ban viên' }
  ])
})

test('outOfRange: a member aged 18 in Thiếu niên is flagged; unknown age never (review focus 1)', () => {
  const in18 = person('Mười tám', { ngay_sinh: '2008-06-01', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020' }] })
  const in15 = person('Mười lăm', { ngay_sinh: '2011-06-01', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2024' }] })
  const unknown = person('Không rõ', { ngay_sinh: '?', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2024' }] })
  const none = person('Không có', { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2024' }] })
  const left = person('Đã rời', { ngay_sinh: '2000', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2014', den: '2019' }] })
  expect(outOfRange(thieuNien, [in18, in15, unknown, none, left], today)).toEqual([in18])
})

test('outOfRange: nobody for a functional or rangeless ministry; overlap does not flag a fitting member (review focus 2)', () => {
  const p = person('Ba hai', { ngay_sinh: '1994-06-01', ban_nganh: [{ ten: '[[Trung niên]]' }, { ten: '[[Ban Hát]]' }, { ten: '[[Rỗng]]' }] })
  expect(outOfRange(trungNien, [p], today)).toEqual([])
  expect(outOfRange(ban('Ban Hát', { loai: 'chuc_nang' }), [p], today)).toEqual([])
  expect(outOfRange(age('Rỗng', 50, 10), [p], today)).toEqual([])
})

const base = { ho_ten: 'An', ngay_sinh: '2008', ghi: 'giữ', ban_nganh: [{ ten: '[[Thiếu nhi]]', tu: '2015', den: '2020', x: 1 }, { ten: '[[Thiếu niên]]', vai: 'Thư ký', tu: '2020' }] }

test('moveMinistry: closes the old entry, appends the new one with the role back to Ban viên', () => {
  const out = moveMinistry(base, 'Thiếu niên', 'Thanh niên', '2027-01')
  expect(out.ban_nganh).toEqual([
    base.ban_nganh[0],
    { ten: '[[Thiếu niên]]', vai: 'Thư ký', tu: '2020', den: '2027-01' },
    { ten: '[[Thanh niên]]', tu: '2027-01' }
  ])
  expect((out.ban_nganh as unknown[])[0]).toBe(base.ban_nganh[0])
  expect(Object.keys(out)).toEqual(Object.keys(base))
  expect(base.ban_nganh[1]).not.toHaveProperty('den')
})

test('joinMinistry: appends; ban_nganh goes last in a file without it (decision 2); Ban viên is never written', () => {
  const data = { ho_ten: 'B', chuc_vu: 'Mục sư', lop: { lech: 1 } }
  const out = joinMinistry(data, 'Thiếu niên', 'Ban viên', '2026-12')
  expect(Object.keys(out)).toEqual(['ho_ten', 'chuc_vu', 'lop', 'ban_nganh'])
  expect(out.ban_nganh).toEqual([{ ten: '[[Thiếu niên]]', tu: '2026-12' }])
  expect(joinMinistry(data, 'Ban Hát', 'Trưởng ban', '').ban_nganh).toEqual([{ ten: '[[Ban Hát]]', vai: 'Trưởng ban' }])
  expect(joinMinistry(base, 'Ban Hát', '', '2026-12').ban_nganh).toEqual([...base.ban_nganh, { ten: '[[Ban Hát]]', tu: '2026-12' }])
})

test('joinMinistry: a hand-written single entry is kept as an entry', () => {
  const out = joinMinistry({ ban_nganh: '[[Thiếu nhi]]' }, 'Ban Hát', '', '2026')
  expect(out.ban_nganh).toEqual([{ ten: '[[Thiếu nhi]]' }, { ten: '[[Ban Hát]]', tu: '2026' }])
})

test('leaveMinistry: sets den on that ministry\'s open entries only', () => {
  const out = leaveMinistry(base, 'Thiếu niên', '2026-12')
  expect(out.ban_nganh).toEqual([base.ban_nganh[0], { ...base.ban_nganh[1], den: '2026-12' }])
  expect(leaveMinistry(base, 'Thiếu nhi', '2026-12')).toBe(base)
  expect(leaveMinistry(base, 'Ban Hát', '2026-12')).toBe(base)
})

test('setRole: closes the open entry and appends the new role; same month allowed; Ban viên drops vai (decision 6)', () => {
  const out = setRole(base, 'Thiếu niên', 'Phó ban', '2020')
  expect(out.ban_nganh).toEqual([
    base.ban_nganh[0],
    { ...base.ban_nganh[1], den: '2020' },
    { ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: '2020' }
  ])
  expect((setRole(base, 'Thiếu niên', 'Ban viên', '2026-12').ban_nganh as unknown[])[2]).toEqual({ ten: '[[Thiếu niên]]', tu: '2026-12' })
})

// T-144 (T-148 finding 3): Chuyển into a ministry the person is already in only closes the old one.
test('moveMinistry: a target the person already has open keeps its entry and role; no second open entry', () => {
  const data = { ho_ten: 'C', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020' }, { ten: '[[Thanh niên]]', vai: 'Thư ký', tu: '2025' }] }
  const out = moveMinistry(data, 'Thiếu niên', 'Thanh niên', '2027-01')
  expect(out.ban_nganh).toEqual([{ ten: '[[Thiếu niên]]', tu: '2020', den: '2027-01' }, { ten: '[[Thanh niên]]', vai: 'Thư ký', tu: '2025' }])
  expect((out.ban_nganh as unknown[])[1]).toBe(data.ban_nganh[1])
})

test('currentMinistries: one row per ministry with an open entry, latest tu wins; closed ones and other keys left out', () => {
  const data = { ban_nganh: [
    { ten: '[[Thiếu niên]]', tu: '2018', den: '2020' },
    { ten: '[[Thanh niên]]', tu: '2020' },
    { ten: '[[Thanh niên]]', vai: 'Thư ký', tu: '2024' },
    { ten: '[[Ban Hát]]', vai: 'Trưởng ban' },
    'rác'
  ] }
  expect(currentMinistries(data)).toEqual([
    { ministry: 'Thanh niên', role: 'Thư ký', since: '2024' },
    { ministry: 'Ban Hát', role: 'Trưởng ban' }
  ])
  expect(currentMinistries({ ho_ten: 'x' })).toEqual([])
})

// T-151 (T-150 F1): no path that closes a membership may write `den` before its `tu`.
test('earlyEnd and every closing path: an end before the open entry\'s start is refused, nothing written', () => {
  const data = { ho_ten: 'D', ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2027-06' }] }
  expect(earlyEnd(data, 'Thiếu niên', '2026-12')).toBe('2027-06')
  expect(earlyEnd(data, 'Thiếu niên', '2027-06')).toBeNull()
  expect(earlyEnd(data, 'Thanh niên', '2026-12')).toBeNull()
  expect(() => moveMinistry(data, 'Thiếu niên', 'Thanh niên', '2026-12')).toThrow('cm:early_end')
  expect(() => leaveMinistry(data, 'Thiếu niên', '2026-12')).toThrow('cm:early_end')
  expect(() => setRole(data, 'Thiếu niên', 'Phó ban', '2026-12')).toThrow('cm:early_end')
  expect(data.ban_nganh[0]).not.toHaveProperty('den')
})

// T-151 (T-150 F2): a current entry in a broken ministry note may be an age ministry, so no suggestion (decision 8).
test('ageSuggestion: none when the person is in an age ministry, readable range or not, or in a broken ministry note', () => {
  const muoiMay = age('Ban Mười Mấy', 10, 15)
  const broken = ban('Thiếu niên', {}, 'bad yaml')
  const inBroken = { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020' }] }
  expect(ageSuggestion(inBroken, 14, [broken, muoiMay])).toEqual([])
  expect(ageSuggestion({ ban_nganh: [{ ten: '[[Rỗng]]' }] }, 14, [ban('Rỗng', { loai: 'tuoi' }), muoiMay])).toEqual([])
  expect(ageSuggestion({ ban_nganh: [{ ten: '[[Ban Hát]]' }] }, 14, [ban('Ban Hát', { loai: 'chuc_nang' }), muoiMay])).toEqual([muoiMay])
  expect(ageSuggestion({ ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2018', den: '2020' }] }, 14, [broken, muoiMay])).toEqual([muoiMay])
  expect(ageSuggestion({}, null, all)).toEqual([])
})

// Decision 23: gender ministries.
const gender = (name: string, g: unknown, from?: unknown, error?: string) => ban(name, { loai: 'gioi_tinh', gioi_tinh: g, ...(from === undefined ? {} : { tuoi_tu: from }) }, error)
const phuNu = gender('Ban Phụ nữ', 'nữ'), namGioi = gender('Ban Nam giới', 'nam', 25)

test('parseMinistry: a gender ministry reads its gender and youngest age (18 when missing or bad), never an upper age', () => {
  expect(phuNu).toMatchObject({ kind: 'gioi_tinh', gender: 'nữ', from: 18 })
  expect(namGioi).toMatchObject({ kind: 'gioi_tinh', gender: 'nam', from: 25 })
  expect(gender('X', 'nữ'.normalize('NFD')).gender).toBe('nữ')
  for (const bad of ['a', -1, 151, 12.5]) expect(gender('X', 'nam', bad).from).toBe(18)
  for (const g of [undefined, 'khác', 3]) expect(gender('X', g).gender).toBeUndefined()
  expect(phuNu.to).toBeUndefined()
})

test('suggestGender: the same gender from the youngest age up; nothing for an unknown gender or age, or an unreadable ministry', () => {
  const list = [...all, phuNu, namGioi, gender('Không rõ', undefined), gender('Hỏng', 'nữ', 0, 'x')]
  expect(suggestGender('nữ', 18, list)).toEqual([phuNu])
  expect(suggestGender('nữ', 17, list)).toEqual([])
  expect(suggestGender('nữ', 99, list)).toEqual([phuNu])
  expect(suggestGender('nam', 24, list)).toEqual([])
  expect(suggestGender('nam', 25, list)).toEqual([namGioi])
  expect(suggestGender('', 30, list)).toEqual([])
  expect(suggestGender('nữ', null, list)).toEqual([])
  expect(suggest(30, list)).toEqual([thanhNien, trungNien]) // the age suggestion never looks at gender ministries
})

test('age and gender suggestions do not block each other; an open entry of the same kind or a broken note does', () => {
  const list = [...all, phuNu, namGioi]
  const inAge = { ban_nganh: [{ ten: '[[Thanh niên]]', tu: '2020' }] }, inGender = { ban_nganh: [{ ten: '[[Ban Phụ nữ]]', tu: '2020' }] }
  expect(genderSuggestion(inAge, 'nữ', 20, list)).toEqual([phuNu])
  expect(genderSuggestion(inGender, 'nữ', 20, list)).toEqual([])
  expect(ageSuggestion(inGender, 20, list)).toEqual([thanhNien])
  expect(genderSuggestion({ ban_nganh: [{ ten: '[[Ban Phụ nữ]]', tu: '2020', den: '2021' }] }, 'nữ', 20, list)).toEqual([phuNu])
  expect(genderSuggestion({ ban_nganh: [{ ten: '[[Hỏng]]' }] }, 'nữ', 20, [...list, ban('Hỏng', {}, 'x')])).toEqual([])
})

test('wrongGender: current members of a known other gender; never an unknown gender, a past member or another kind', () => {
  const entry = (ten: string, den?: string) => ({ ban_nganh: [{ ten: `[[${ten}]]`, tu: '2020', ...(den ? { den } : {}) }] })
  const man = person('Ông A', { gioi_tinh: 'nam', ...entry('Ban Phụ nữ') })
  const people = [man, person('Bà B', { gioi_tinh: 'nữ', ...entry('Ban Phụ nữ') }), person('C', entry('Ban Phụ nữ')), person('Ông D', { gioi_tinh: 'nam', ...entry('Ban Phụ nữ', '2021') })]
  expect(wrongGender(phuNu, people)).toEqual([man])
  expect(wrongGender(gender('Ban Phụ nữ', undefined), people)).toEqual([])
  expect(wrongGender(ban('Ban Phụ nữ', { loai: 'chuc_nang' }), people)).toEqual([])
  expect(outOfRange(phuNu, people, today)).toEqual([])
})

// T-334 (gop-y-1 decision 10, GOAL check 9): one suggestion rule for the person page and the ministry page.
describe('personSuggestions, suggestedFor, joinOnce', () => {
  const list = [...all, phuNu, namGioi, ban('Ban Hát', { loai: 'chuc_nang' })]
  const y = (n: number) => String(today.getFullYear() - n) // born on 1 January: the age is exact on today (15 January)
  const born = (n: number) => ({ ngay_sinh: `${y(n)}-01-01` })
  const inBan = (ten: string) => ({ ban_nganh: [{ ten: `[[${ten}]]`, tu: '2020' }] })

  test('personSuggestions: the age part then the gender part, as the person page showed', () => {
    expect(personSuggestions(person('Chị A', { gioi_tinh: 'nữ', ...born(20) }), list, today)).toEqual([thanhNien, phuNu])
    expect(personSuggestions(person('Anh B', { gioi_tinh: 'nam', ...born(32) }), list, today)).toEqual([thanhNien, trungNien, namGioi])
    expect(personSuggestions(person('Em C', born(14)), list, today)).toEqual([thieuNien])
  })

  test('check 9: nobody without a birth date, with a broken note, in the Đã kết thúc group, of unknown gender, or already in an age ministry', () => {
    expect(personSuggestions(person('Không ngày sinh', { gioi_tinh: 'nữ' }), list, today)).toEqual([])
    expect(personSuggestions(person('Hỏng', { gioi_tinh: 'nữ', ...born(20) }, 'bad yaml'), list, today)).toEqual([])
    expect(personSuggestions(person('Kết thúc', { gioi_tinh: 'nữ', ...born(20), trang_thai: [{ ten: 'Về với Chúa', tu: '2024' }] }), list, today)).toEqual([])
    expect(personSuggestions(person('Không giới tính', born(20)), list, today)).toEqual([thanhNien])
    // Already in an age ministry: no age ministry, still the gender one (GOAL check 9).
    expect(personSuggestions(person('Đã ở ban', { gioi_tinh: 'nữ', ...born(20), ...inBan('Trung niên') }), list, today)).toEqual([phuNu])
  })

  test('check 9 and Assumptions: Thân hữu and Đang đến people are suggested', () => {
    expect(personSuggestions(person('Khách', { ...born(14), trang_thai: [{ ten: 'Khách', tu: '2024' }] }), list, today)).toEqual([thieuNien])
  })

  const people = [
    person('Lê Văn Mười Bốn', born(14)),
    person('Âu Thị Mười Ba', { gioi_tinh: 'nữ', ...born(13) }),
    person('Bùi Văn Mười Lăm', born(15)),
    person('Đã ở Thiếu niên', { ...born(15), ...inBan('Thiếu niên') }),
    person('Ở ban khác', { ...born(15), ...inBan('Thiếu nhi') }),
    person('Không ngày sinh', {}),
    person('Hỏng', born(14), 'bad yaml'),
    person('Kết thúc', { ...born(14), trang_thai: [{ ten: 'Nghỉ nhóm', tu: '2024' }] }),
    person('Chị Hai Mươi', { gioi_tinh: 'nữ', ...born(20), ...inBan('Thanh niên') }),
    person('Bà Không Rõ', born(40)),
    person('Chị Ở Phụ nữ', { gioi_tinh: 'nữ', ...born(30), ...inBan('Ban Phụ nữ') })
  ]

  test('suggestedFor: an age ministry lists the people of its range in no age ministry, sorted vi', () => {
    expect(suggestedFor(thieuNien, people, list, today).map(p => p.rec.name)).toEqual(['Âu Thị Mười Ba', 'Bùi Văn Mười Lăm', 'Lê Văn Mười Bốn'])
  })

  test('suggestedFor: a gender ministry lists that gender from its youngest age; in an age ministry still counts; unknown gender and members do not', () => {
    expect(suggestedFor(phuNu, people, list, today).map(p => p.rec.name)).toEqual(['Chị Hai Mươi'])
  })

  test('suggestedFor: nobody for a functional ministry, an age ministry with no range, a gender ministry with no gender, or a broken note', () => {
    const noRange = age('Ban Không Tuổi', undefined, undefined), noGender = gender('Ban Không Giới', undefined)
    const brokenAge = parseMinistry(rec('Ban ngành', 'Thiếu niên', { ten: 'Thiếu niên', loai: 'tuoi', tuoi_tu: 12, tuoi_den: 17 }, 'bad yaml'))
    for (const m of [list[6], noRange, noGender, brokenAge]) expect(suggestedFor(m, people, [...list, noRange, noGender], today)).toEqual([])
  })

  test('suggestedFor agrees with personSuggestions both ways', () => {
    for (const m of list) {
      const names = new Set(suggestedFor(m, people, list, today).map(p => p.rec.name))
      for (const p of people) expect(names.has(p.rec.name)).toBe(personSuggestions(p, list, today).some(x => x.name === m.name))
    }
  })

  test('joinOnce: joins once; an open entry already there leaves the same data object (resend writes nothing twice)', () => {
    const data = { ho_ten: 'E', ban_nganh: [{ ten: '[[Thiếu nhi]]', tu: '2014', den: '2020' }] }
    const once = joinOnce(data, 'Thiếu niên', '', '2027-01')
    expect(once.ban_nganh).toEqual([{ ten: '[[Thiếu nhi]]', tu: '2014', den: '2020' }, { ten: '[[Thiếu niên]]', tu: '2027-01' }])
    expect(joinOnce(once, 'Thiếu niên', '', '2027-01')).toBe(once)
    expect(joinOnce(data, 'Thiếu nhi', '', '2027-01').ban_nganh).toHaveLength(2) // a closed entry is not membership
  })
})
