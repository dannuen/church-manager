// T-173: care rules (plan 6 Task 1, docs/plans/plan-6.md decision 1). Fake data only; today is passed in.
import { pool, lastVisits, order, weekPlan, logVisitChanges, marksOff, flagOf, DEFAULT_CARE, type CareItem } from '../../src/core/care'
import { parsePerson } from '../../src/core/people'
import { parseFamily } from '../../src/core/families'
import { readStatusLists } from '../../src/core/lists'
import type { NoteRec } from '../../src/core/records'

const lists = readStatusLists(undefined)
const rec = (folder: string, name: string, data: Record<string, unknown>, error?: string): NoteRec =>
  ({ rel: `${folder}/${name}.md`, name, data, body: '', mtimeMs: 1, ...(error ? { error } : {}) })
const person = (name: string, status: string, extra: Record<string, unknown> = {}, error?: string) =>
  parsePerson(rec('Người', name, { ho_ten: name, trang_thai: [{ ten: status, tu: '2020' }], ...extra }, error), lists)
const family = (name: string, members: string[], extra: Record<string, unknown> = {}, error?: string) =>
  parseFamily(rec('Gia đình', name, { ten: name, thanh_vien: members.map(m => ({ nguoi: `[[${m}]]`, vai: 'Con', tu: '2019' })), ...extra }, error))
const visit = (ngay: unknown, tham: unknown, file = `${String(ngay)} x`): NoteRec =>
  rec('Thăm viếng', file, { ngay, tham, nguoi_di: ['[[Người đi]]'], loai: 'Tại nhà' })
const item = (name: string, lastVisit: string | null, flag?: { reason: string; since: string }): CareItem =>
  ({ name, kind: 'nguoi', lastVisit, ...(flag ? { flag } : {}) })
const today = new Date(2026, 11, 3) // Thursday; week 2026-11-30 .. 2026-12-06, key 2026-W49
const HUNG = 'Gia đình Trần Văn Hùng'

test('DEFAULT_CARE', () => {
  expect(DEFAULT_CARE).toEqual({ perWeek: 2, mode: 'nguoi', skipped: {} })
})

test('order: flagged oldest since first, then never visited, then oldest visit first', () => {
  const items = [item('E', '2026-10-01'), item('C', null), item('A', '2026-12-01', { reason: 'Bệnh', since: '2026-11-25' }), item('D', '2026-05-01'), item('B', null, { reason: 'Bệnh', since: '2026-11-20' })]
  expect(order(items).map(i => i.name)).toEqual(['B', 'A', 'C', 'D', 'E'])
})

test('order: a flag with no since comes after the dated flags; ties go by Vietnamese name order', () => {
  const items = [item('Ư', null), item('U', null), item('X', null, { reason: 'Cần thăm', since: '' }), item('Y', null, { reason: 'Bệnh', since: '2026-01-01' })]
  expect(order(items).map(i => i.name)).toEqual(['Y', 'X', 'U', 'Ư'])
})

test('weekPlan: perWeek 2 with one visited this week → 1 done, 1 suggestion', () => {
  const sat = new Date(2026, 10, 28) // week 2026-11-23 .. 2026-11-29
  const items = [item('A', '2026-11-24'), item('B', null), item('C', '2026-01-01')]
  const plan = weekPlan(items, { ...DEFAULT_CARE, perWeek: 2 }, sat)
  expect(plan).toEqual({ target: 2, done: ['A'], suggestions: [items[1]] })
})

test('weekPlan: perWeek 5 with a pool of 3 shows each once, never repeats', () => {
  const items = [item('A', '2026-12-01'), item('B', null), item('C', '2026-01-01')]
  const plan = weekPlan(items, { ...DEFAULT_CARE, perWeek: 5 }, today)
  expect(plan.done).toEqual(['A'])
  expect(plan.suggestions.map(i => i.name)).toEqual(['B', 'C'])
  expect(plan.suggestions.length).toBeLessThanOrEqual(3 - plan.done.length)
})

test('weekPlan: week edges — Monday counts, last Sunday does not; a Sunday today includes itself', () => {
  const items = [item('Mon', '2026-11-30'), item('Sun', '2026-11-29')]
  expect(weekPlan(items, DEFAULT_CARE, today).done).toEqual(['Mon'])
  expect(weekPlan([item('S', '2026-12-06')], DEFAULT_CARE, new Date(2026, 11, 6)).done).toEqual(['S'])
})

test('weekPlan: skipped this week is left out and not brought back; an old week skip is ignored', () => {
  const items = [item('A', null), item('B', null), item('C', '2026-01-01')]
  const plan = weekPlan(items, { perWeek: 3, mode: 'nguoi', skipped: { A: '2026-W49', C: '2026-W48' } }, today)
  expect(plan.suggestions.map(i => i.name)).toEqual(['B', 'C'])
})

test('weekPlan: an empty church gives an empty plan with target 2 (0/2)', () => {
  expect(weekPlan(pool([], [], 'nguoi'), DEFAULT_CARE, today)).toEqual({ target: 2, done: [], suggestions: [] })
})

test('weekPlan: more done than target gives no suggestions', () => {
  const items = [item('A', '2026-12-01'), item('B', '2026-12-02'), item('C', '2026-12-03'), item('D', null)]
  expect(weekPlan(items, DEFAULT_CARE, today)).toMatchObject({ target: 2, done: ['A', 'B', 'C'], suggestions: [] })
})

test('pool: Inside people and Thân hữu; not Khách, not ended; broken notes never', () => {
  const people = [person('An', 'Tín hữu'), person('Bình', 'Thân hữu'), person('Chi', 'Khách'), person('Dũng', 'Nghỉ nhóm'), person('Em', 'Tân tín hữu', {}, 'broken')]
  expect(pool(people, [], 'nguoi').map(i => [i.name, i.kind, i.lastVisit])).toEqual([['An', 'nguoi', null], ['Bình', 'nguoi', null]])
})

test('pool family mode: one item per family with a pool member; a Thân hữu with no family is one nguoi item', () => {
  const people = [person('An', 'Tín hữu'), person('Bình', 'Tín hữu'), person('Chi', 'Thân hữu'), person('Dũng', 'Khách')]
  const families = [family(HUNG, ['An', 'Bình']), family('Gia đình Khách', ['Dũng']), family('Gia đình Cũ', [], { thanh_vien: [{ nguoi: '[[X]]', vai: 'Con', den: '2020' }] })]
  expect(pool(people, families, 'gia_dinh').map(i => [i.name, i.kind])).toEqual([[HUNG, 'gia_dinh'], ['Chi', 'nguoi']])
})

test('pool family mode: a member of a broken family counts as one', () => {
  const people = [person('An', 'Tín hữu')]
  expect(pool(people, [family(HUNG, ['An'], {}, 'broken')], 'gia_dinh').map(i => [i.name, i.kind])).toEqual([['An', 'nguoi']])
})

test('pool: a flagged family flags its members in person mode, with its name as source', () => {
  const people = [person('An', 'Tín hữu'), person('Bình', 'Tín hữu')]
  const families = [family(HUNG, ['An'], { can_tham: { ly_do: 'Bệnh', tu: '2026-11-20' } })]
  const items = pool(people, families, 'nguoi')
  expect(items[0]).toMatchObject({ name: 'An', flag: { reason: 'Bệnh', since: '2026-11-20', from: HUNG } })
  expect(items[1].flag).toBeUndefined()
})

test('pool: the oldest flag gives the reason; own flag has no source', () => {
  const people = [person('An', 'Tín hữu', { can_tham: { ly_do: 'Mới đến', tu: '2026-11-01' } })]
  const families = [family(HUNG, ['An'], { can_tham: { ly_do: 'Bệnh', tu: '2026-11-20' } })]
  expect(pool(people, families, 'nguoi')[0].flag).toEqual({ reason: 'Mới đến', since: '2026-11-01' })
})

test('pool family mode: a flagged pool member flags the family', () => {
  const people = [person('An', 'Tín hữu', { can_tham: { ly_do: 'Ngưng nhóm', tu: '2026-11-10' } }), person('Bình', 'Tín hữu')]
  expect(pool(people, [family(HUNG, ['An', 'Bình'])], 'gia_dinh')[0]).toMatchObject({ name: HUNG, flag: { reason: 'Ngưng nhóm', since: '2026-11-10', from: 'An' } })
})

test('pool: lastVisit comes from the map when given', () => {
  expect(pool([person('An', 'Tín hữu')], [], 'nguoi', new Map([['An', '2026-11-02']]))[0].lastVisit).toBe('2026-11-02')
})

test('flagOf: map, text, true; anything else is not flagged', () => {
  expect(flagOf({ can_tham: { ly_do: ' Bệnh ', tu: '2026-11-20' } })).toEqual({ reason: 'Bệnh', since: '2026-11-20' })
  expect(flagOf({ can_tham: 'Đau chân' })).toEqual({ reason: 'Đau chân', since: '' })
  expect(flagOf({ can_tham: true })).toEqual({ reason: 'Cần thăm', since: '' })
  for (const v of [undefined, null, false, '', '  ', { ly_do: '' }, { tu: '2026-01-01' }, 3, []]) expect(flagOf({ can_tham: v })).toBeNull()
})

test('lastVisits person mode: a family visit counts for each current member, not past ones', () => {
  const families = [family(HUNG, ['An', 'Bình'], { thanh_vien: [{ nguoi: '[[An]]', vai: 'Chủ hộ' }, { nguoi: '[[Bình]]', vai: 'Vợ' }, { nguoi: '[[Cũ]]', vai: 'Con', den: '2024' }] })]
  const people = [person('An', 'Tín hữu'), person('Bình', 'Tín hữu'), person('Cũ', 'Tín hữu')]
  const { map, bad } = lastVisits([visit('2026-11-02', `[[${HUNG}]]`)], people, families, 'nguoi', today)
  expect(map.get('An')).toBe('2026-11-02')
  expect(map.get('Bình')).toBe('2026-11-02')
  expect(map.has('Cũ')).toBe(false)
  expect(bad).toEqual([])
})

test('lastVisits family mode: a person visit counts for their current family and for the person', () => {
  const people = [person('Trần Văn Hùng', 'Tín hữu')]
  const families = [family(HUNG, ['Trần Văn Hùng'])]
  const { map } = lastVisits([visit('2026-11-02', '[[Trần Văn Hùng]]')], people, families, 'gia_dinh', today)
  expect(map.get(HUNG)).toBe('2026-11-02')
  expect(map.get('Trần Văn Hùng')).toBe('2026-11-02')
})

test('lastVisits: the latest valid visit wins; nguoi_di never counts', () => {
  const people = [person('An', 'Tín hữu'), person('Người đi', 'Tín hữu')]
  const { map } = lastVisits([visit('2026-10-01', '[[An]]', 'a'), visit('2026-11-15', '[[An]]', 'b'), visit('2026-09-01', '[[An]]', 'c')], people, [], 'nguoi', today)
  expect(map.get('An')).toBe('2026-11-15')
  expect(map.has('Người đi')).toBe(false)
})

test('lastVisits: future, unreal or missing dates and links with no note are bad and ignored', () => {
  const people = [person('An', 'Tín hữu')]
  const visits = [
    visit('2027-01-01', '[[An]]', 'future'), visit('2026-12-04', '[[An]]', 'tomorrow'), visit('2026-02-30', '[[An]]', 'unreal'),
    visit('3/12/2026', '[[An]]', 'format'), visit('2026-1-2', '[[An]]', 'short'), visit(undefined, '[[An]]', 'none'), visit('2026-11-01', '[[Không có]]', 'nonote'),
    visit('2026-11-01', 'An', 'nolink'), visit('2026-12-03', '[[An]]', 'today')
  ]
  const { map, bad } = lastVisits(visits, people, [], 'nguoi', today)
  expect(map.get('An')).toBe('2026-12-03')
  expect(bad).toEqual(['future', 'tomorrow', 'unreal', 'format', 'short', 'none', 'nonote', 'nolink'].map(n => `Thăm viếng/${n}.md`))
})

test('lastVisits: names match in NFC', () => {
  const nfd = 'Bình'.normalize('NFD')
  const { map } = lastVisits([visit('2026-11-01', `[[${nfd}]]`)], [person('Bình', 'Tín hữu')], [], 'nguoi', today)
  expect(map.get('Bình')).toBe('2026-11-01')
})

test('logVisitChanges keepFlag false on a flagged person: visit data in order, target without can_tham', () => {
  const target = rec('Người', 'An', { ho_ten: 'An', can_tham: { ly_do: 'Bệnh', tu: '2026-11-20' }, la: 1 })
  target.body = 'ghi chú'
  const out = logVisitChanges({ date: '2026-12-03', target: 'An', with: ['Bình'], kind: 'Bệnh viện', note: 'Cầu nguyện chung', keepFlag: false }, marksOff(target, [], [], 'nguoi'))
  expect(out.visit).toEqual({ rel: 'Thăm viếng/2026-12-03 An.md', data: { ngay: '2026-12-03', tham: '[[An]]', nguoi_di: ['[[Bình]]'], loai: 'Bệnh viện' }, body: 'Cầu nguyện chung' })
  expect(Object.keys(out.visit.data)).toEqual(['ngay', 'tham', 'nguoi_di', 'loai'])
  expect(out.cleared).toEqual([{ rel: 'Người/An.md', data: { ho_ten: 'An', la: 1 }, body: 'ghi chú' }])
  expect(target.data.can_tham).toBeDefined() // the input record is not changed
})

test('logVisitChanges: keepFlag true, or a target with no flag, changes no target', () => {
  const flagged = rec('Người', 'An', { ho_ten: 'An', can_tham: { ly_do: 'Bệnh', tu: '2026-11-20' } })
  const input = { date: '2026-12-03', target: 'An', with: [], kind: 'Tại nhà', note: '', keepFlag: true }
  const off = (r: NoteRec) => marksOff(r, [], [], 'nguoi')
  expect(logVisitChanges(input, off(flagged)).cleared).toEqual([])
  expect(logVisitChanges({ ...input, keepFlag: false }, off(rec('Người', 'An', { ho_ten: 'An' }))).cleared).toEqual([])
  expect(logVisitChanges(input, off(flagged)).visit.data.nguoi_di).toEqual([])
})

// T-175: the care settings from the Hub file; a value out of range or of the wrong type reads as its default (PLAN Data section).
test('careSettings reads the Hub values and falls back to the defaults', async () => {
  const { careSettings } = await import('../../src/core/care')
  expect(careSettings(undefined)).toEqual(DEFAULT_CARE)
  expect(careSettings('x')).toEqual(DEFAULT_CARE)
  expect(careSettings({ perWeek: 3, mode: 'gia_dinh', skipped: { 'Nguyễn Văn An': '2026-W49' } }))
    .toEqual({ perWeek: 3, mode: 'gia_dinh', skipped: { 'Nguyễn Văn An': '2026-W49' } })
  for (const perWeek of [0, 21, 2.5, '3', null]) expect(careSettings({ perWeek }).perWeek).toBe(2)
  expect(careSettings({ perWeek: 1 }).perWeek).toBe(1)
  expect(careSettings({ perWeek: 20 }).perWeek).toBe(20)
  expect(careSettings({ mode: 'ca_hai' }).mode).toBe('nguoi')
  expect(careSettings({ skipped: ['a'] }).skipped).toEqual({})
  expect(careSettings({ skipped: { A: '2026-W49', B: 3 } }).skipped).toEqual({ A: '2026-W49' })
})

// T-198: a visit also takes off related family marks (GOAL check 4 as changed 2026-12-04, PLAN plan 6 decision 18).
describe('marksOff', () => {
  const BENH = { can_tham: { ly_do: 'Bệnh', tu: '2026-11-20' } }
  const MOI = { can_tham: { ly_do: 'Mới đến', tu: '2026-11-25' } }
  const an = rec('Người', 'An', { ho_ten: 'An', ...BENH })
  const binh = rec('Người', 'Bình', { ho_ten: 'Bình', ...MOI })
  const cu = rec('Người', 'Cũ', { ho_ten: 'Cũ', ...MOI })
  const hung = family(HUNG, ['An', 'Bình'], { ...MOI })
  hung.past.push({ person: 'Cũ', role: 'Con', until: '2024' })
  const old = parseFamily(rec('Gia đình', 'Gia đình Cũ', { ten: 'Gia đình Cũ', thanh_vien: [{ nguoi: '[[An]]', vai: 'Con', tu: '2000', den: '2010' }, { nguoi: '[[X]]', vai: 'Con' }], ...BENH }))
  const people = [an, binh, cu]
  const names = (l: { rec: NoteRec }[]) => l.map(x => x.rec.name)

  test('a person visit takes off their own mark and each current family\'s, in either mode; a family they left keeps it', () => {
    for (const mode of ['nguoi', 'gia_dinh'] as const) expect(names(marksOff(an, people, [hung, old], mode))).toEqual(['An', HUNG])
    expect(marksOff(an, people, [hung], 'nguoi')[1].flag).toEqual({ reason: 'Mới đến', since: '2026-11-25' })
  })
  test('a family visit: its own mark only by person count; with its current members\' by family count, never a past member\'s', () => {
    expect(names(marksOff(hung.rec, people, [hung], 'nguoi'))).toEqual([HUNG])
    expect(names(marksOff(hung.rec, people, [hung], 'gia_dinh'))).toEqual([HUNG, 'An', 'Bình'])
  })
  test('a can_tham the app does not read as a flag is never taken off; broken notes are left alone', () => {
    const odd = (v: unknown) => rec('Người', 'An', { ho_ten: 'An', can_tham: v })
    for (const v of [false, '', null, { ly_do: '' }, 3]) expect(marksOff(odd(v), [], [], 'nguoi')).toEqual([])
    const broken = family('Gia đình Hỏng', ['An'], { ...MOI }, 'bad_yaml')
    expect(names(marksOff(an, people, [broken], 'nguoi'))).toEqual(['An'])
    expect(names(marksOff(hung.rec, [rec('Người', 'An', { ...BENH }, 'bad_yaml'), binh], [hung], 'gia_dinh'))).toEqual([HUNG, 'Bình'])
  })
  test('logVisitChanges writes every mark taken off and the log names them; Giữ đánh dấu keeps all', () => {
    const input = { date: '2026-12-03', target: 'An', with: [], kind: 'Tại nhà', note: '', keepFlag: false }
    const off = marksOff(an, people, [hung], 'nguoi')
    const out = logVisitChanges(input, off)
    expect(out.cleared).toEqual([{ rel: 'Người/An.md', data: { ho_ten: 'An' }, body: '' }, { rel: `Gia đình/${HUNG}.md`, data: { ten: HUNG, thanh_vien: hung.rec.data.thanh_vien }, body: '' }])
    expect(out.log).toBe(`Ghi lần thăm [[An]]; bỏ đánh dấu cần thăm [[An]] (Bệnh), [[${HUNG}]] (Mới đến)`)
    const kept = logVisitChanges({ ...input, keepFlag: true }, off)
    expect(kept.cleared).toEqual([]); expect(kept.log).toBe('Ghi lần thăm [[An]]')
  })
})
