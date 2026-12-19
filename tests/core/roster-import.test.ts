// T-414: markdown tables into a proposed roster (plan 10a "Core", "Fixtures"; GOAL check 11). Fixtures use made-up names.
import { readFileSync } from 'node:fs'
import { fnv1a, readImport, type ImportProblem, type ImportTable } from '../../src/core/roster-import'

const fixture = (f: string) => readFileSync(`tests/fixtures/roster/${f}`, 'utf8')
const texts = (t: ImportTable, day: string, col: string) => t.rows[day]?.cells[t.cols.indexOf(col)]?.map(c => c.text)
const kinds = (ps: ImportProblem[]) => ps.map(p => p.kind)

test('fnv1a: 32-bit FNV-1a of the UTF-8 bytes, 8 hex', () => {
  expect(fnv1a('')).toBe('811c9dc5')
  expect(fnv1a('a')).toBe('e40c292c')
  expect(fnv1a('foobar')).toBe('bf9cf968')
  expect(fnv1a('Lê')).toMatch(/^[0-9a-f]{8}$/)
  expect(fnv1a('Lê')).not.toBe(fnv1a('Le'))
})

describe('two days in one row (Thứ Năm and Chúa nhật)', () => {
  const { tables, problems } = readImport(fixture('hai-ngay-mot-hang.md'), 'Roster/hai-ngay-mot-hang.md')
  const [thu, cn] = tables

  test('each date column with the columns after it is one service, named by its date header', () => {
    expect(tables.map(t => t.name)).toEqual(['Thứ Năm', 'Chúa nhật'])
    expect(thu.cols).toEqual(['Hướng dẫn'])
    expect(cn.cols).toEqual(['Hướng dẫn', 'Dâng hiến'])
  })

  test('year from the heading, December to January raises the year, bold dates read', () => {
    expect(thu.days).toEqual(['2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31', '2027-01-07'])
    expect(cn.days).toEqual(['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27', '2027-01-03', '2027-01-10'])
    expect(thu.ngay).toEqual({ kieu: 'tuan', thu: [4], cach: 1 })
    expect(cn.ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 1 })
  })

  test('names: bold dropped (every name is the pastor\'s anyway), two names in a cell, - and — are the empty mark', () => {
    expect(texts(cn, '2026-12-06', 'Hướng dẫn')).toEqual(['Lê Thị Bình'])
    expect(texts(cn, '2026-12-06', 'Dâng hiến')).toEqual(['Phạm Cường', 'Võ Dung'])
    expect(texts(cn, '2026-12-13', 'Dâng hiến')).toEqual(['-'])
    expect(texts(thu, '2026-12-17', 'Hướng dẫn')).toEqual(['-'])
  })

  test('strike and arrow are kept as text and listed, with what leaving them out gives', () => {
    const arrow = cn.rows['2026-12-20'].cells[0][0]
    expect(arrow.text).toBe('~~Lê Thị Bình~~ → Hồ Gia')
    expect(arrow.instead).toBe('Hồ Gia')
    const strike = cn.rows['2027-01-10'].cells[0][0]
    expect(strike.text).toBe('~~Ngô Em~~')
    expect(strike.instead).toBeNull()
    const p = problems.find(x => x.id === arrow.problem)!
    expect(p).toMatchObject({ kind: 'arrow', table: 1, day: '2026-12-20', col: 'Hướng dẫn', does: 'keep', canLeaveOut: true })
    expect(problems.find(x => x.id === strike.problem)).toMatchObject({ kind: 'strike', does: 'keep', canLeaveOut: true })
  })

  test('highlight: the name is kept without the marks, and listed', () => {
    const c = cn.rows['2026-12-27'].cells[1]
    expect(c.map(x => x.text)).toEqual(['Đặng Hà', 'Bùi Khang'])
    expect(problems.find(x => x.id === c[1].problem)).toMatchObject({ kind: 'highlight', does: 'name_only', text: '==Bùi Khang==' })
  })

  test('OFF alone on a row makes the day off; an event text is kept and listed; a row without a date is listed', () => {
    expect(thu.rows['2026-12-31'].off?.reason).toBe('OFF')
    expect(thu.rows['2026-12-31'].cells[0]).toEqual([])
    expect(problems.find(x => x.id === thu.rows['2026-12-31'].off?.problem)).toMatchObject({ kind: 'off', does: 'day_off', canLeaveOut: true })
    const ev = thu.rows['2026-12-24'].cells[0][0]
    expect(ev.text).toBe('Tiệc Giáng Sinh cả nhà thờ')
    expect(problems.find(x => x.id === ev.problem)).toMatchObject({ kind: 'event', does: 'keep' })
    expect(problems.filter(x => x.kind === 'no_date')).toEqual([expect.objectContaining({ table: 0, does: 'left_out', text: expect.stringContaining('ghi chú: đổi giờ') })])
  })

  test('every problem has its own id', () => {
    expect(new Set(problems.map(p => p.id)).size).toBe(problems.length)
  })
})

describe('band calendar whose columns change by quarter', () => {
  const { tables, problems } = readImport(fixture('ban-dan-2027.md'), 'Roster/ban-dan-2027.md')
  test('one service named by the shared heading (year left out), a period per column set', () => {
    expect(tables).toHaveLength(1)
    const [t] = tables
    expect(t.name).toBe('Lịch Ban Đàn')
    expect(t.cols).toEqual(['Organ', 'Guitar', 'Keyboard'])
    expect(t.periods).toEqual([{ tu: '2027-01-03', cols: [0, 1] }, { tu: '2027-04-04', cols: [2, 1] }])
    expect(t.days).toEqual(['2027-01-03', '2027-01-10', '2027-01-17', '2027-04-04', '2027-04-11'])
    expect(texts(t, '2027-04-04', 'Keyboard')).toEqual(['Đoàn Quý'])
    expect(texts(t, '2027-04-11', 'Guitar')).toEqual(['-'])
    expect(t.ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 1 })
    expect(problems).toEqual([])
  })
})

describe('media calendar, year only in the file name', () => {
  const { tables, problems } = readImport(fixture('truyen-thong-2027.md'), 'Roster/truyen-thong-2027.md')
  const [t] = tables
  test('year from the file name; heading as the name', () => {
    expect(t.name).toBe('Lịch Ban Truyền Thông')
    expect(t.days[0]).toBe('2027-01-03')
    expect(texts(t, '2027-01-03', 'Chụp hình')).toEqual(['Hà My', 'Tôn Lực'])
  })
  test('the same text in every cell of a row is one event, kept; OFF beside names is kept as text and listed', () => {
    const ev = problems.filter(p => p.kind === 'event')
    expect(ev).toEqual([expect.objectContaining({ day: '2027-01-24', text: 'Họp ban 14:00', does: 'keep' })])
    expect(t.rows['2027-01-24'].cells.map(c => c.map(x => x.text))).toEqual([['Họp ban 14:00'], ['Họp ban 14:00'], ['Họp ban 14:00']])
    expect(t.rows['2027-01-31'].off).toBeUndefined()
    expect(texts(t, '2027-01-31', 'Âm thanh')).toEqual(['OFF'])
    expect(problems.find(p => p.kind === 'off')).toMatchObject({ day: '2027-01-31', does: 'keep', canLeaveOut: true })
    expect(texts(t, '2027-01-31', 'Máy chiếu')).toEqual(['Kha Vũ', '~~Phó Duy~~'])
  })
})

describe('old tool export with a separate Hát Dẫn table', () => {
  const { tables, problems } = readImport(fixture('xuat-cong-cu-cu.md'), 'Roster/xuat-cong-cu-cu.md')
  test('each table is its own service; the table sharing days with an earlier one asks where to merge', () => {
    expect(tables.map(t => t.name)).toEqual(['Chúa nhật', 'Hát Dẫn'])
    expect(tables[1].overlaps).toBe(0)
    expect(problems.filter(p => p.kind === 'separate')).toEqual([expect.objectContaining({ table: 1, does: 'ask' })])
    expect(tables[0].days.at(-1)).toBe('2027-01-03')
    expect(tables[1].days).toEqual(['2026-12-06', '2026-12-13', '2027-01-03'])
  })
})

describe('what the app does not understand is listed, never guessed', () => {
  test('no table with a date column: ROSTER_NO_TABLE', () => {
    const r = readImport('# Ghi chú\n\n| Tên | Việc |\n|---|---|\n| Giả An | Hát |\n', 'Roster/x 2027.md')
    expect(r.tables).toEqual([])
    expect(kinds(r.problems)).toEqual(['ROSTER_NO_TABLE'])
  })
  test('a table without a date column beside one with dates is listed and left out', () => {
    const r = readImport('| Tên | Việc |\n|---|---|\n| Giả An | Hát |\n\n| Ngày | Đàn |\n|---|---|\n| 03/01 | Giả Bình |\n', 'Roster/x 2027.md')
    expect(r.tables).toHaveLength(1)
    expect(r.problems).toEqual([expect.objectContaining({ kind: 'bad_table', does: 'left_out' })])
  })
  test('no year anywhere: asked, no days guessed; given the year it reads', () => {
    const text = '| Ngày | Đàn |\n|---|---|\n| 03/01 | Giả Bình |\n'
    const r = readImport(text, 'Roster/lich.md')
    expect(kinds(r.problems)).toEqual(['no_year'])
    expect(r.problems[0].does).toBe('ask')
    expect(r.tables[0].days).toEqual([])
    expect(readImport(text, 'Roster/lich.md', 2027).tables[0].days).toEqual(['2027-01-03'])
  })
  test('a day that does not exist, a day twice, text after the date, a full date with its year', () => {
    const r = readImport('| Ngày | Đàn |\n|---|---|\n| 30/02 | Giả An |\n| 07/03 | Giả Bình |\n| 07/03 | Giả Chi |\n| 14/03 (đổi giờ) | Giả Dũng |\n| 21/03/2028 | Giả Em |\n', 'Roster/lich 2027.md')
    expect(kinds(r.problems)).toEqual(['bad_date', 'twice', 'date_text', 'irregular'])
    expect(r.problems.slice(0, 3).every(p => p.does === 'left_out')).toBe(true)
    const [t] = r.tables
    expect(t.days).toEqual(['2027-03-07', '2027-03-14', '2028-03-21'])
    expect(texts(t, '2027-03-07', 'Đàn')).toEqual(['Giả Bình'])
    expect(texts(t, '2027-03-14', 'Đàn')).toEqual(['Giả Dũng'])
  })
  test('a cell past the header\'s last column is listed as left out, never dropped silently (T-456 finding 1)', () => {
    const r = readImport('# Lịch 2027\n\n| Ngày | Đàn |\n|---|---|\n| 03/01 | Mai Thử | Lê Thừa |\n| 10/01 | Hồ Giả |\n| abc | Vũ Ảo | Đỗ Mẫu |\n', 'x.md')
    expect(texts(r.tables[0], '2027-01-03', 'Đàn')).toEqual(['Mai Thử'])
    const extra = r.problems.find(p => p.kind === 'extra_cell')!
    expect(extra).toMatchObject({ table: 0, day: '2027-01-03', text: 'Lê Thừa', does: 'left_out' })
    // A row with no date lists its extra cell too.
    expect(r.problems.find(p => p.kind === 'no_date')!.text).toContain('Đỗ Mẫu')
  })
  test('days on several weekdays: the service uses exactly the table\'s days, listed', () => {
    const r = readImport('| Ngày | Đàn |\n|---|---|\n| 03/01 | A Giả |\n| 06/01 | B Giả |\n', 'Roster/x 2027.md')
    expect(r.tables[0].ngay).toEqual({ kieu: 'rieng', ngay: ['2027-01-03', '2027-01-06'] })
    expect(r.problems).toEqual([expect.objectContaining({ kind: 'irregular', does: 'days_as_is' })])
  })
  test('every other week becomes every 2 weeks from the first day', () => {
    const r = readImport('| Ngày | Đàn |\n|---|---|\n| 03/01 | A Giả |\n| 17/01 | B Giả |\n| 14/02 | C Giả |\n', 'Roster/x 2027.md')
    expect(r.tables[0].ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 2, moc: '2027-01-03' })
  })
  test('an escaped pipe and a link stay in the name; CRLF and front matter are read', () => {
    const r = readImport('---\r\nx: 1\r\n---\r\n| Ngày | Đàn |\r\n|---|---|\r\n| 03/01 | Giả \\| An, [[Giả Bình\\|Bình]] |\r\n', 'Roster/x 2027.md')
    expect(texts(r.tables[0], '2027-01-03', 'Đàn')).toEqual(['Giả | An', '[[Giả Bình|Bình]]'])
  })
})

// ---- proposeSetup: the proposal as a real setup and year cells (T-414) ----
import { importedBefore, proposeSetup } from '../../src/core/roster-import'
import { readSetup, setupData, emptySetup, type RosterSetup } from '../../src/core/roster'
import { readYear, writeYear, cellKey, type Cells } from '../../src/core/roster-file'
import { parseNote, serializeNote } from '../../src/core/note'

/** Writes each year file as the app would, reads it back, and returns every year's cells and off days. */
function roundTrip(setup: RosterSetup, years: Record<number, { cells: Cells; offDays: Record<string, string> }>) {
  const back: Record<number, ReturnType<typeof readYear>> = {}
  for (const y of Object.keys(years).map(Number)) {
    const { data, body } = writeYear(null, setup, y, years[y].cells, years[y].offDays)
    const note = parseNote(serializeNote(null, data, body))
    back[y] = readYear(note, setup, y)
  }
  return back
}
const colOf = (setup: RosterSetup, buoi: string, item: string) => {
  const s = setup.phien.at(-1)!.buoi.find(b => b.id === buoi)!
  const t = s.tiet_muc.find(x => x.ten === item) ?? setup.phien[0].buoi.find(b => b.id === buoi)!.tiet_muc.find(x => x.ten === item)!
  return `${s.le[0].id}:${t.id}:*`
}

describe('proposeSetup', () => {
  test('two days in one row: two services, items tu_nhap, every name locked, written and read back the same', () => {
    const r = readImport(fixture('hai-ngay-mot-hang.md'), 'Roster/hai-ngay-mot-hang.md')
    const { setup, years } = proposeSetup(r.tables, { source: { tep: 'Roster/hai-ngay-mot-hang.md', dau: fnv1a('x'), ngay: '2027-01-15' } })
    const checked = readSetup(setupData(setup))
    expect(checked.problems).toEqual([])
    const [thu, cn] = setup.phien[0].buoi
    expect([thu.ten, cn.ten]).toEqual(['Thứ Năm', 'Chúa nhật'])
    expect(cn.tiet_muc.map(t => [t.ten, t.so_nguoi, t.cach_chia])).toEqual([['Hướng dẫn', 1, { kieu: 'tu_nhap' }], ['Dâng hiến', 2, { kieu: 'tu_nhap' }]])
    expect(setup.nhap).toEqual([{ tep: 'Roster/hai-ngay-mot-hang.md', dau: fnv1a('x'), ngay: '2027-01-15' }])
    expect(Object.keys(years).sort()).toEqual(['2026', '2027'])
    const back = roundTrip(setup, years)
    for (const y of [2026, 2027]) {
      expect(back[y].problems).toEqual([])
      expect(back[y].cells).toEqual(years[y].cells)
      expect(back[y].offDays).toEqual(years[y].offDays)
    }
    const dh = colOf(setup, cn.id, 'Dâng hiến')
    expect(back[2026].cells[cellKey(cn.id, '2026-12-06', dh)]).toEqual([{ text: 'Phạm Cường', locked: true }, { text: 'Võ Dung', locked: true }])
    expect(back[2026].cells[cellKey(cn.id, '2026-12-20', colOf(setup, cn.id, 'Hướng dẫn'))]).toEqual([{ text: '~~Lê Thị Bình~~ → Hồ Gia', locked: true }])
    expect(back[2027].cells[cellKey(cn.id, '2027-01-03', dh)]).toEqual([{ text: 'Phạm Cường', locked: true }])
    expect(back[2026].offDays[`${thu.id}|2026-12-31`]).toBe('OFF')
  })

  test('leave out only what the pastor ticks: the arrow keeps the new name, the strike goes, the day off is not made', () => {
    const r = readImport(fixture('hai-ngay-mot-hang.md'), 'Roster/hai-ngay-mot-hang.md')
    const [thu, cn] = r.tables
    const tick = [cn.rows['2026-12-20'].cells[0][0].problem!, cn.rows['2027-01-10'].cells[0][0].problem!, thu.rows['2026-12-31'].off!.problem]
    const { setup, years } = proposeSetup(r.tables, { leaveOut: tick })
    const [s0, s1] = setup.phien[0].buoi
    const hd = colOf(setup, s1.id, 'Hướng dẫn')
    expect(years[2026].cells[cellKey(s1.id, '2026-12-20', hd)]).toEqual([{ text: 'Hồ Gia', locked: true }])
    expect(years[2027].cells[cellKey(s1.id, '2027-01-10', hd)]).toBeUndefined()
    expect(years[2026].offDays[`${s0.id}|2026-12-31`]).toBeUndefined()
  })

  test('band calendar: a version from the day the columns change, the days before keep Organ', () => {
    const r = readImport(fixture('ban-dan-2027.md'), 'Roster/ban-dan-2027.md')
    const { setup, years } = proposeSetup(r.tables, {})
    expect(readSetup(setupData(setup)).problems).toEqual([])
    expect(setup.phien.map(v => [v.tu, v.buoi[0].tiet_muc.map(t => t.ten)])).toEqual([['2027-01-03', ['Organ', 'Guitar']], ['2027-04-04', ['Keyboard', 'Guitar']]])
    const s = setup.phien[0].buoi[0]
    const back = roundTrip(setup, years)[2027]
    expect(back.problems).toEqual([])
    expect(back.cells).toEqual(years[2027].cells)
    expect(back.cells[cellKey(s.id, '2027-01-03', colOf(setup, s.id, 'Organ'))]).toEqual([{ text: 'Lý Minh', locked: true }])
    expect(back.cells[cellKey(s.id, '2027-04-04', colOf(setup, s.id, 'Keyboard'))]).toEqual([{ text: 'Đoàn Quý', locked: true }])
  })

  test('media calendar: two people where a cell had two names, the event kept in every cell', () => {
    const r = readImport(fixture('truyen-thong-2027.md'), 'Roster/truyen-thong-2027.md')
    const { setup, years } = proposeSetup(r.tables, {})
    expect(setup.phien[0].buoi[0].tiet_muc.map(t => t.so_nguoi)).toEqual([2, 2, 1])
    const back = roundTrip(setup, years)[2027]
    expect(back.cells).toEqual(years[2027].cells)
    expect(Object.values(back.cells).filter(c => c[0].text === 'Họp ban 14:00')).toHaveLength(3)
  })

  test('old export: the Hát Dẫn table merged into the sitting the pastor picks, or into a new sitting', () => {
    const r = readImport(fixture('xuat-cong-cu-cu.md'), 'Roster/xuat-cong-cu-cu.md')
    const one = proposeSetup(r.tables, { merge: { 1: { into: 0, sitting: 0 } } })
    expect(one.setup.phien[0].buoi).toHaveLength(1)
    const s = one.setup.phien[0].buoi[0]
    expect(s.tiet_muc.map(t => t.ten)).toEqual(['Hướng dẫn chương trình', 'Cầu nguyện', 'Dâng hiến', 'Hát Dẫn'])
    expect(s.tiet_muc.every(t => t.le === undefined)).toBe(true)
    const back = roundTrip(one.setup, one.years)
    expect(back[2027].cells[cellKey(s.id, '2027-01-03', colOf(one.setup, s.id, 'Hát Dẫn'))]).toEqual([{ text: 'Vương Sang', locked: true }])
    expect(back[2026].cells).toEqual(one.years[2026].cells)

    const two = proposeSetup(r.tables, { merge: { 1: { into: 0, sitting: 'new' } } })
    const s2 = two.setup.phien[0].buoi[0]
    expect(readSetup(setupData(two.setup)).problems).toEqual([])
    expect(s2.le.map(l => l.ten)).toEqual(['Lễ 1', 'Lễ 2'])
    expect(s2.tiet_muc.find(t => t.ten === 'Hát Dẫn')!.le).toEqual([s2.le[1].id])
    expect(s2.tiet_muc[0].le).toEqual([s2.le[0].id])
    expect(roundTrip(two.setup, two.years)[2026].cells).toEqual(two.years[2026].cells)

    const own = proposeSetup(r.tables, {})
    expect(own.setup.phien[0].buoi.map(b => b.ten)).toEqual(['Chúa nhật', 'Hát Dẫn'])
  })

  test('into an existing roster: its services, lists and versions stay, new ids never repeat old ones', () => {
    const base = emptySetup('2026-01-01')
    base.phien[0].buoi.push({ id: 'b1', ten: 'Cũ', ngay: { kieu: 'tuan', thu: [3], cach: 1 }, le: [{ id: 'l1', ten: 'Lễ 1' }], tiet_muc: [{ id: 't1', ten: 'Đàn', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }] })
    base.danh_sach.push({ id: 'd1', nguoi: [{ ten: 'Giả An' }] })
    base.nhap.push({ tep: 'Roster/a.md', dau: '00000000', ngay: '2026-05-01' })
    const r = readImport(fixture('ban-dan-2027.md'), 'Roster/ban-dan-2027.md')
    const { setup } = proposeSetup(r.tables, { names: { 0: 'Ban nhạc' }, source: { tep: 'Roster/ban-dan-2027.md', dau: 'abcdef01', ngay: '2027-01-02' } }, base)
    expect(readSetup(setupData(setup)).problems).toEqual([])
    expect(setup.phien.map(v => v.tu)).toEqual(['2026-01-01', '2027-04-04'])
    expect(setup.phien.map(v => v.buoi.map(b => b.ten))).toEqual([['Cũ', 'Ban nhạc'], ['Cũ', 'Ban nhạc']])
    expect(setup.danh_sach).toEqual(base.danh_sach)
    expect(setup.phien[0].buoi[1].id).toBe('b2')
    expect(base.phien).toHaveLength(1) // the base is not changed
    expect(importedBefore(setup, 'Roster/a.md', '00000000')).toEqual({ tep: 'Roster/a.md', dau: '00000000', ngay: '2026-05-01' })
    expect(importedBefore(setup, 'Roster/a.md', '00000001')).toBeUndefined()
  })

  test('a table with no year (not answered) is left out of the proposal', () => {
    const r = readImport('| Ngày | Đàn |\n|---|---|\n| 03/01 | Giả Bình |\n', 'Roster/lich.md')
    expect(proposeSetup(r.tables, {}).setup.phien[0].buoi).toEqual([])
  })
})
