// T-143: ministry rules (plan 5 Task 1; docs/plans/plan-5.md decisions 1-4, 6, 10). Fake data only.
import {
  parseMinistry, membersOf, suggest, outOfRange, joinMinistry, leaveMinistry, moveMinistry, setRole, currentMinistries,
  earlyEnd, ageSuggestion, ROLES_AGE, ROLES_FUNCTIONAL, DEFAULT_ROLE, type Ministry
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
