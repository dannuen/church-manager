import { readYear, writeYear, yearTables, slotToMd, mdToSlot, isLocked, lostCells, droppedRows, unreadText, cellKey, offKey, type Cells, type OffDays } from '../../src/core/roster-file'
import { readSetup, changeFrom, type RosterSetup } from '../../src/core/roster'
import { parseNote, serializeNote } from '../../src/core/note'

// Made-up setups and names only (CONSTITUTION 13). Ids and words are test data, not cases in code.
const setupOf = (yaml: string): RosterSetup => {
  const { setup, problems } = readSetup(parseNote(`---\n${yaml}\n---\n`).data)
  expect(problems).toEqual([])
  return setup!
}

// Two single days, two sittings, one item split in two parts: a small table we can write out exactly.
const SMALL = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Đêm Giáng Sinh
        ngay: { kieu: rieng, ngay: [2027-12-24, 2027-12-25] }
        le: [{ id: l1, ten: Lễ tối }, { id: l2, ten: Lễ khuya }]
        tiet_muc:
          - { id: t1, ten: Người dẫn, so_nguoi: 1 }
          - { id: t2, ten: Đón khách, so_nguoi: 2, le: [l1] }
danh_sach: []
luat: []
nhap: []`)

// Weekly Sundays with a first-of-month item (its own table), plus a daily service with its own ids.
const WEEKLY = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm sáng
        ngay: { kieu: tuan, thu: [0], cach: 1 }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc:
          - { id: t1, ten: Người dẫn }
          - { id: t2, ten: Dâng hiến, so_nguoi: 2 }
          - { id: t3, ten: Bàn tiệc, so_nguoi: 3, khi: { kieu: dau_thang } }
      - id: b2
        ten: Cầu nguyện
        ngay: { kieu: hang_ngay, tru: [] }
        le: [{ id: l9, ten: Lễ 1 }]
        tiet_muc: [{ id: t9, ten: Người cầu nguyện }]
danh_sach: []
luat: []
nhap: []`)

const S = (text: string, locked = true) => ({ text, locked })
/** Saves like the app does: writeYear, then serializeNote; returns the file text and its fresh parse. */
const save = (old: ReturnType<typeof parseNote> | null, setup: RosterSetup, cells: Cells, off: OffDays = {}, year = 2027) => {
  const { data, body } = writeYear(old, setup, year, cells, off)
  const text = serializeNote(old, data, body)
  return { text, note: parseNote(text) }
}

describe('escapes', () => {
  const TEXTS = ['a|b', '*x*', '_x_', '~~x~~', '==x==', '[[Trần Giả]]', '`c`', '# h', 'Giả, Ảo', '-x', '+x', '1. x', '12. x', '2 người',
    'dòng một\ndòng hai', '<b>x</b>', 'a & b', '&lt;', '&amp;', '\\', '\\-', 'a\\', 'x*', '*', '**', '***', '<br>', 'Nguyễn Thị Ánh Giả',
    'Lê Văn Ảo — khách', '—x', '1.5', 'a|b|c, d*e_f~g=h[i]j`k#l', '-', 'Ê', 'MSQN']
  test.each(TEXTS)('%j round-trips, bold and not', t => {
    for (const bold of [false, true]) expect(mdToSlot(slotToMd(t, bold))).toEqual({ text: t, bold: bold && t !== '-' })
  })
  test('the markdown keeps a cell and a table whole: no bare | , or line break', () => {
    for (const t of TEXTS) {
      const md = slotToMd(t, true)
      expect(md).not.toMatch(/(^|[^\\])(\\\\)*[|,]/)
      expect(md).not.toMatch(/\n/)
    }
  })
  test('<b>x</b> stays text: no tag in the file', () => {
    expect(slotToMd('<b>x</b>')).toBe('&lt;b>x&lt;/b>')
  })
  test('a leading list mark gets a backslash', () => {
    expect(slotToMd('-x')).toBe('\\-x')
    expect(slotToMd('+x')).toBe('\\+x')
    expect(slotToMd('3. x')).toBe('\\3. x')
    expect(slotToMd('3 x')).toBe('3 x')
  })
  test('reading a hand-made cell', () => {
    expect(mdToSlot(' — ')).toEqual({ text: '-', bold: false })
    expect(mdToSlot('-')).toEqual({ text: '-', bold: false })
    expect(mdToSlot('**Giả**')).toEqual({ text: 'Giả', bold: true })
    expect(mdToSlot('Giả')).toEqual({ text: 'Giả', bold: false })
    expect(mdToSlot('a<br>b<br/>c')).toEqual({ text: 'a\nb\nc', bold: false })
    expect(mdToSlot('')).toEqual({ text: '', bold: false })
    expect(mdToSlot('**a\\**')).toEqual({ text: '**a**', bold: false }) // the closing ** is not whole: `\*` is a star
  })
})

describe('the lock', () => {
  test('isLocked: bold, -, or not what the machine put', () => {
    expect(isLocked({ text: 'Giả', bold: true }, 'Giả')).toBe(true)
    expect(isLocked({ text: 'Giả', bold: false }, undefined)).toBe(true)
    expect(isLocked({ text: 'Giả', bold: false }, 'Ảo')).toBe(true)
    expect(isLocked({ text: 'Giả', bold: false }, 'Giả')).toBe(false)
    expect(isLocked({ text: '-', bold: false }, '-')).toBe(true)
    expect(isLocked({ text: '', bold: false }, undefined)).toBe(false)
  })
})

describe('a new year file', () => {
  test('is built from the setup, exactly', () => {
    const cells: Cells = {
      [cellKey('b1', '2027-12-24', 'l1:t1:*')]: [S('Trần Giả')],
      [cellKey('b1', '2027-12-24', 'l1:t2:*')]: [S(''), S('Lê | Ảo')],
      [cellKey('b1', '2027-12-25', 'l2:t1:*')]: [S('-')]
    }
    const { data, body } = writeYear(null, SMALL, 2027, cells, { [offKey('b1', '2027-12-25')]: 'Mưa to' })
    expect(data).toEqual({
      loai: 'lich-phuc-vu-nam', nam: 2027, may_xep: {}, khong_xep: [],
      bang: [{ buoi: 'b1', tu: '2027-01-01', den: '2027-12-31', cot: ['l1:t1:*', 'l1:t2:*', 'l2:t1:*'] }]
    })
    expect(Object.keys(data)).toEqual(['loai', 'nam', 'bang', 'may_xep', 'khong_xep'])
    expect(body).toBe([
      '## Đêm Giáng Sinh', '',
      '| Ngày | Lễ tối · Người dẫn | Lễ tối · Đón khách | Lễ khuya · Người dẫn |',
      '| --- | --- | --- | --- |',
      '| 24/12 | **Trần Giả** | , **Lê \\| Ảo** | |',
      '| 25/12 (nghỉ: Mưa to) | | | - |', ''
    ].join('\n'))
  })
  test('reads back what it wrote', () => {
    const cells: Cells = {
      [cellKey('b1', '2027-12-24', 'l1:t1:*')]: [S('dòng một\ndòng hai')],
      [cellKey('b1', '2027-12-24', 'l1:t2:*')]: [S('<b>x</b>'), S('Giả, Ảo')],
      [cellKey('b1', '2027-12-25', 'l1:t1:*')]: [S('-x')],
      [cellKey('b1', '2027-12-25', 'l2:t1:*')]: [S('-')]
    }
    const off = { [offKey('b1', '2027-12-25')]: 'Bão (cấp 9)' }
    const { note } = save(null, SMALL, cells, off)
    expect(readYear(note, SMALL, 2027)).toEqual({ cells, offDays: off, problems: [] })
  })
  test('only what the church made: no table for a service with no item, no empty table', () => {
    const s = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - { id: b1, ten: Trống, ngay: { kieu: tuan, thu: [3] }, le: [{ id: l1, ten: Lễ 1 }], tiet_muc: [] }
      - { id: b2, ten: Ngày khác năm, ngay: { kieu: rieng, ngay: [2028-01-02] }, le: [{ id: l2, ten: Lễ 1 }], tiet_muc: [{ id: t2, ten: Đàn }] }
danh_sach: []
luat: []
nhap: []`)
    expect(writeYear(null, s, 2027, {}, {})).toEqual({ data: expect.objectContaining({ bang: [] }), body: '' })
  })
})

describe('sparse items, many days, two services', () => {
  const { text, note } = save(null, WEEKLY, {
    [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Giả A')],
    [cellKey('b1', '2027-01-03', 'l1:t3:*')]: [S('Giả B'), S('Giả C')],
    [cellKey('b2', '2027-01-03', 'l9:t9:*')]: [S('Ảo D')]
  })
  test('a first-of-month item has its own table under its service, and no column in the main table', () => {
    const tables = yearTables(WEEKLY, 2027)
    expect(tables.map(t => [t.buoi, t.tiet_muc, t.cot, t.days.length])).toEqual([
      ['b1', undefined, ['l1:t1:*', 'l1:t2:*'], 52],
      ['b1', 't3', ['l1:t3:*'], 12],
      ['b2', undefined, ['l9:t9:*'], 365]
    ])
    expect(text).toContain('## Nhóm sáng\n\n| Ngày | Người dẫn | Dâng hiến |')
    expect(text).toContain('### Bàn tiệc\n\n| Ngày | Bàn tiệc |\n| --- | --- |\n| 03/01 | **Giả B**, **Giả C** |\n| 07/02 | |')
    expect(text).toContain('## Cầu nguyện\n\n| Ngày | Người cầu nguyện |')
  })
  test('two services on one day do not mix', () => {
    const { cells } = readYear(note, WEEKLY, 2027)
    expect(cells).toEqual({
      [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Giả A')],
      [cellKey('b1', '2027-01-03', 'l1:t3:*')]: [S('Giả B'), S('Giả C')],
      [cellKey('b2', '2027-01-03', 'l9:t9:*')]: [S('Ảo D')]
    })
  })
})

describe('rewriting only what changed', () => {
  // A file as the app wrote it, then the pastor added text between tables, in CRLF, and a row of their own.
  const base = save(null, WEEKLY, { [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Giả A')] }).text
  const crlf = base
    .replace('## Cầu nguyện\n', 'Ghi chú của mục sư: *đừng* đổi | bảng này.\n\n## Cầu nguyện\n')
    .replace('| 10/01 | | |\n', '| 10/01 | | |\n| 11/01 | Giả riêng | |\n')
    .replace(/\n/g, '\r\n')
  const old = parseNote(crlf)

  test('no change writes the same bytes', () => {
    const { cells, offDays, problems } = readYear(old, WEEKLY, 2027)
    expect(problems).toEqual([])
    expect(save(old, WEEKLY, cells, offDays).text).toBe(crlf)
  })
  test('one cell: one line changes, CRLF and the pastor text kept', () => {
    const { cells, offDays } = readYear(old, WEEKLY, 2027)
    cells[cellKey('b1', '2027-01-17', 'l1:t2:*')] = [S('Ảo E'), S('Ảo F')]
    const text = save(old, WEEKLY, cells, offDays).text
    const a = crlf.split('\r\n'), b = text.split('\r\n')
    expect(b.length).toBe(a.length)
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| 17/01 | | **Ảo E**, **Ảo F** |'])
    expect(text.replace(/\r\n/g, '')).not.toContain('\n')
    expect(text).toContain('Ghi chú của mục sư: *đừng* đổi | bảng này.\r\n')
    expect(text).toContain('| 11/01 | Giả riêng | |\r\n') // a day the setup does not have stays
  })
  test('a day off keeps its names; meeting again brings them back', () => {
    const r = readYear(old, WEEKLY, 2027)
    const offText = save(old, WEEKLY, r.cells, { [offKey('b1', '2027-01-03')]: 'Mưa bão' }).text
    expect(offText).toContain('| 03/01 (nghỉ: Mưa bão) | **Giả A** | |\r\n')
    const offNote = parseNote(offText)
    const back = readYear(offNote, WEEKLY, 2027)
    expect(back.offDays).toEqual({ [offKey('b1', '2027-01-03')]: 'Mưa bão' })
    expect(back.cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Giả A')])
    expect(save(offNote, WEEKLY, back.cells, {}).text).toBe(crlf)
  })
  test('an off day reads on the first-of-month table too', () => {
    const text = save(old, WEEKLY, readYear(old, WEEKLY, 2027).cells, { [offKey('b1', '2027-01-03')]: '' }).text
    expect(text).toContain('| 03/01 (nghỉ: ) | **Giả A** | |\r\n')
    expect(text).toContain('### Bàn tiệc\r\n\r\n| Ngày | Bàn tiệc |\r\n| --- | --- |\r\n| 03/01 (nghỉ: ) | |\r\n')
    expect(readYear(parseNote(text), WEEKLY, 2027).offDays).toEqual({ [offKey('b1', '2027-01-03')]: '' })
  })
  test('a renamed item rewrites only the header line', () => {
    const renamed = structuredClone(WEEKLY)
    renamed.phien[0].buoi[0].tiet_muc[1].ten = 'Dâng hiến | quỹ'
    const { cells, offDays } = readYear(old, WEEKLY, 2027)
    const text = save(old, renamed, cells, offDays).text
    const a = crlf.split('\r\n'), b = text.split('\r\n')
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| Ngày | Người dẫn | Dâng hiến \\| quỹ |'])
  })
})

describe('edits made outside the app', () => {
  const app = save(null, WEEKLY, { [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Giả A')], [cellKey('b1', '2027-01-10', 'l1:t1:*')]: [S('Giả B')] }).text
  // Changed in Obsidian, not bold: one while the app was open, one while it was closed (the file is all the app sees).
  const edited = app.replace('| 03/01 | **Giả A** |', '| 03/01 | Ảo X |').replace('| 10/01 | **Giả B** |', '| **10/01** | Ảo Y — mới |')
  test('become the pastor\'s (locked) cells', () => {
    const { cells } = readYear(parseNote(edited), WEEKLY, 2027)
    expect(cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', true)])
    expect(cells[cellKey('b1', '2027-01-10', 'l1:t1:*')]).toEqual([S('Ảo Y — mới', true)])
  })
  test('a plain slot is the machine\'s only while it is what the machine put', () => {
    const withMay = (v: string) => parseNote(edited.replace('may_xep: {}', `may_xep: { "2027-01-03|l1:t1:*|0": ${v} }`))
    expect(readYear(withMay('Ảo X'), WEEKLY, 2027).cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', false)])
    expect(readYear(withMay('Giả A'), WEEKLY, 2027).cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', true)])
  })
  test('the next save keeps those rows as they are, and writes a changed row with the pastor\'s slots bold', () => {
    const note = parseNote(edited)
    const { cells, offDays } = readYear(note, WEEKLY, 2027)
    cells[cellKey('b1', '2027-01-03', 'l1:t2:*')] = [S('Giả C')]
    const text = save(note, WEEKLY, cells, offDays).text
    expect(text).toContain('| 03/01 | Ảo X | **Giả C** |\n') // the other cell keeps its bytes (T-437)
    expect(text).toContain('| **10/01** | Ảo Y — mới |')
  })
})

describe('broken files and tables', () => {
  const good = save(null, SMALL, { [cellKey('b1', '2027-12-24', 'l1:t1:*')]: [S('Giả A')] }).text
  test('a header with another number of cells: ROSTER_TABLE, read only, kept byte for byte', () => {
    const twoTables = save(null, WEEKLY, { [cellKey('b2', '2027-01-01', 'l9:t9:*')]: [S('Ảo D')] }).text
    const bad = twoTables.replace('| Ngày | Người dẫn | Dâng hiến |', '| Ngày | Người dẫn | Dâng hiến | Thêm |')
    const note = parseNote(bad)
    const r = readYear(note, WEEKLY, 2027)
    expect(r.problems).toEqual([{ code: 'ROSTER_TABLE', where: 'Nhóm sáng', buoi: 'b1', table: 0 }])
    expect(r.cells).toEqual({ [cellKey('b2', '2027-01-01', 'l9:t9:*')]: [S('Ảo D')] })
    r.cells[cellKey('b2', '2027-01-02', 'l9:t9:*')] = [S('Ảo E')]
    const text = save(note, WEEKLY, r.cells, r.offDays).text
    const a = bad.split('\n'), b = text.split('\n')
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| 02/01 | **Ảo E** |'])
  })
  test('a row with more cells than the header is ROSTER_TABLE too', () => {
    expect(readYear(parseNote(good.replace('| 24/12 | **Giả A** | | |', '| 24/12 | **Giả A** | | | x |')), SMALL, 2027).problems)
      .toEqual([{ code: 'ROSTER_TABLE', where: 'Đêm Giáng Sinh', buoi: 'b1', table: 0 }])
  })
  test('a broken front part: ROSTER_BROKEN, nothing read, writeYear refuses', () => {
    const note = parseNote(good.replace('nam: 2027', 'nam: [2027'))
    expect(readYear(note, SMALL, 2027)).toEqual({ cells: {}, offDays: {}, problems: [{ code: 'ROSTER_BROKEN', where: '' }] })
    expect(() => writeYear(note, SMALL, 2027, {}, {})).toThrow('ROSTER_BROKEN')
  })
  test('tables and bang that do not agree: ROSTER_BROKEN', () => {
    expect(readYear(parseNote(good.replace(/bang:[\s\S]*?may_xep/, 'bang: []\nmay_xep')), SMALL, 2027).problems).toEqual([{ code: 'ROSTER_BROKEN', where: 'bang' }])
  })
  test('a file without the year marker is not ours', () => {
    expect(readYear(parseNote(good.replace('lich-phuc-vu-nam', 'khac')), SMALL, 2027).problems).toEqual([{ code: 'ROSTER_NOT_OURS', where: '' }])
    expect(() => writeYear(parseNote(good.replace('lich-phuc-vu-nam', 'khac')), SMALL, 2027, {}, {})).toThrow('ROSTER_NOT_OURS')
  })
  test('the pastor\'s own table (no Ngày column) is text, kept byte for byte', () => {
    const withOwn = good.replace('## Đêm Giáng Sinh', '| Việc | Ai |\n| --- | --- |\n| Trang trí | Giả |\n\n## Đêm Giáng Sinh')
    const note = parseNote(withOwn)
    const r = readYear(note, SMALL, 2027)
    expect(r.problems).toEqual([])
    expect(save(note, SMALL, r.cells, r.offDays).text).toBe(withOwn)
  })
})

describe('a change from a day', () => {
  const cells: Cells = {
    [cellKey('b1', '2027-06-27', 'l1:t2:*')]: [S('Giả A')],
    [cellKey('b1', '2027-07-04', 'l1:t2:*')]: [S('Giả B')],
    [cellKey('b1', '2027-07-04', 'l1:t1:*')]: [S('Giả C')],
    [cellKey('b1', '2027-07-11', 'l1:t2:*')]: [S('-')]
  }
  const old = save(null, WEEKLY, cells)
  const later = changeFrom(WEEKLY, '2027-07-01', v => { v.buoi[0].tiet_muc = v.buoi[0].tiet_muc.filter(t => t.id !== 't2') })

  test('keeps the days before; the new table comes after the old one; lostCells names what goes', () => {
    const { text, note } = save(old.note, later, cells)
    const tables = (note.data.bang as { buoi: string; tiet_muc?: string; tu: string; den: string }[]).map(t => `${t.buoi} ${t.tiet_muc ?? ''} ${t.tu} ${t.den}`)
    expect(tables).toEqual(['b1  2027-01-01 2027-06-30', 'b1 t3 2027-01-01 2027-06-30', 'b1  2027-07-01 2027-12-31', 'b1 t3 2027-07-01 2027-12-31', 'b2  2027-01-01 2027-12-31'])
    expect(text).toContain('| 27/06 | | **Giả A** |\n\n### Bàn tiệc') // the first period ends at June
    expect(text).toContain('### từ 01/07\n\n| Ngày | Người dẫn |\n| --- | --- |\n| 04/07 | **Giả C** |')
    const after = readYear(note, later, 2027)
    expect(after.problems).toEqual([])
    expect(lostCells(cells, after.cells)).toEqual([cellKey('b1', '2027-07-04', 'l1:t2:*')]) // `-` is not a name
    expect(after.cells[cellKey('b1', '2027-06-27', 'l1:t2:*')]).toEqual([S('Giả A')])
  })
  test('lostCells is empty when nothing named goes', () => {
    expect(lostCells(cells, cells)).toEqual([])
    expect(lostCells(cells, { ...cells, [cellKey('b1', '2027-07-04', 'l1:t2:*')]: [S('Giả B'), S('Mới')] })).toEqual([])
  })
})

describe('T-419 findings', () => {
  // Finding 1 (probe section 5): a copy of 2027.md saved as 2028.md still says nam: 2027.
  test('a file whose nam is not the year asked for: ROSTER_BROKEN nam, nothing read, writeYear refuses', () => {
    const { note } = save(null, WEEKLY, { [cellKey('b2', '2027-01-01', 'l9:t9:*')]: [S('Trần Giả')] })
    expect(readYear(note, WEEKLY, 2028)).toEqual({ cells: {}, offDays: {}, problems: [{ code: 'ROSTER_BROKEN', where: 'nam' }] })
    expect(() => writeYear(note, WEEKLY, 2028, { [cellKey('b2', '2028-01-01', 'l9:t9:*')]: [S('Lê Ảo')] }, {})).toThrow('ROSTER_BROKEN')
  })

  // Finding 2 (probe section 4b): a hand-typed row whose day belongs to another period table.
  test('a row outside its table\'s own tu..den is the pastor\'s text: not read, kept, never replaces a name', () => {
    const two = changeFrom(WEEKLY, '2027-07-04', v => { v.buoi[0].tiet_muc.push({ id: 't4', ten: 'Đàn', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }) })
    const cells: Cells = { [cellKey('b1', '2027-07-04', 'l1:t1:*')]: [S('Trần Giả')], [cellKey('b1', '2027-06-27', 'l1:t1:*')]: [S('Hồ Bịa')] }
    const typed = save(null, two, cells).text.replace('| 27/06 | **Hồ Bịa** | |\n', '| 27/06 | **Hồ Bịa** | |\n| 04/07 | **Lê Ảo** | |\n')
    expect(typed).toContain('| 04/07 | **Lê Ảo** | |\n')
    const old = parseNote(typed), r = readYear(old, two, 2027)
    expect(r.problems).toEqual([])
    expect(r.cells[cellKey('b1', '2027-07-04', 'l1:t1:*')]).toEqual([S('Trần Giả')])
    const w = save(old, two, { ...r.cells, [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Vũ Hư')] }, r.offDays)
    const a = typed.split('\n'), b = w.text.split('\n')
    expect(b.length).toBe(a.length)
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| 03/01 | **Vũ Hư** | |']) // the typed row and Trần Giả stay
    expect(readYear(w.note, two, 2027).cells[cellKey('b1', '2027-07-04', 'l1:t1:*')]).toEqual([S('Trần Giả')])
  })

  // Finding 5 (probe section 10): no regex that backtracks on a long line.
  test.each([
    ['a date cell "(nghỉ:" with 5,000 spaces and no closing bracket', (t: string) => t.replace('| 03/01 |', `| 03/01 (nghỉ:${' '.repeat(5000)}x |`)],
    ['a line of 80,000 spaces after a line with |', (t: string) => t + `\na | b\n${' '.repeat(80000)}x\n`],
    ['a separator-like line with 80,000 spaces', (t: string) => t + `\na | b\n---${' '.repeat(80000)}x\n`]
  ])('%s reads in well under one second', (_, edit) => {
    const text = edit(save(null, WEEKLY, {}).text)
    const t0 = performance.now()
    readYear(parseNote(text), WEEKLY, 2027)
    expect(performance.now() - t0).toBeLessThan(500)
  })
  test('the off-day reason still reads the same way', () => {
    const base = save(null, SMALL, {}).text
    const off = (date: string) => readYear(parseNote(base.replace('| 24/12 |', `| ${date} |`)), SMALL, 2027).offDays[offKey('b1', '2027-12-24')]
    expect(off('24/12 (nghỉ: Mưa (to) )')).toBe('Mưa (to)')
    expect(off('24/12 (nghỉ)')).toBe('')
    expect(off('24/12 (nghỉ:)')).toBe('')
    expect(off('24/12  (nghỉ:  a  )')).toBe('a')
    expect(off('24/12 (nghỉ: a')).toBeUndefined()
    expect(off('24/12 x')).toBeUndefined()
  })

  // Finding 6 (probe section 3): Ctrl+B on a whole cell of two names in Obsidian.
  test('a cell wholly wrapped in ** is unwrapped first: every slot is the pastor\'s', () => {
    const base = save(null, SMALL, {}).text
    const note = parseNote(base.replace('| 24/12 | |', '| 24/12 | **Trần Giả, Lê Ảo** |'))
    const r = readYear(note, SMALL, 2027)
    expect(r.cells[cellKey('b1', '2027-12-24', 'l1:t1:*')]).toEqual([S('Trần Giả'), S('Lê Ảo')])
    r.cells[cellKey('b1', '2027-12-25', 'l1:t1:*')] = [S('Hồ Bịa')]
    const out = save(note, SMALL, r.cells, r.offDays).text
    expect(out).toContain('| 24/12 | **Trần Giả, Lê Ảo** |') // that row is unchanged, so its bytes stay
    expect(readYear(parseNote(out), SMALL, 2027).cells[cellKey('b1', '2027-12-24', 'l1:t1:*')]).toEqual([S('Trần Giả'), S('Lê Ảo')])
    // two bold slots as the app writes them are still two slots
    expect(readYear(parseNote(base.replace('| 24/12 | |', '| 24/12 | **Trần Giả**, **Lê Ảo** |')), SMALL, 2027).cells[cellKey('b1', '2027-12-24', 'l1:t1:*')])
      .toEqual([S('Trần Giả'), S('Lê Ảo')])
  })

  // Finding 7 (probe section 9): a blank line typed in the middle of a table.
  test('a blank line inside a table: ROSTER_TABLE for that table, read only, its bytes kept', () => {
    const text = save(null, WEEKLY, { [cellKey('b1', '2027-01-17', 'l1:t1:*')]: [S('Trần Giả')] }).text.replace('| 10/01 | | |\n', '| 10/01 | | |\n\n')
    const note = parseNote(text), r = readYear(note, WEEKLY, 2027)
    expect(r.problems).toEqual([{ code: 'ROSTER_TABLE', where: 'Nhóm sáng', buoi: 'b1', table: 0 }])
    expect(save(note, WEEKLY, r.cells, r.offDays).text).toBe(text)
    r.cells[cellKey('b2', '2027-01-02', 'l9:t9:*')] = [S('Ảo E')]
    const a = text.split('\n'), b = save(note, WEEKLY, r.cells, r.offDays).text.split('\n')
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| 02/01 | **Ảo E** |'])
  })
})

describe('T-421 findings', () => {
  // One weekly service, two items: one table of width 3 for the whole year (probe2 WEEK).
  const WEEK = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm sáng
        ngay: { kieu: tuan, thu: [0], cach: 1 }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc:
          - { id: t1, ten: Người dẫn }
          - { id: t2, ten: Đón khách, so_nguoi: 2 }
danh_sach: []
luat: []
nhap: []`)
  type V = RosterSetup['phien'][number]
  const addItem = (v: V) => { v.buoi[0].tiet_muc.push({ id: 't3', ten: 'Đàn', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }) }
  const popItem = (v: V) => { v.buoi[0].tiet_muc.pop() }
  const k1 = (day: string) => cellKey('b1', day, 'l1:t1:*')
  const NOTE = '| ghi chú | họp ban sau lễ | |', ODD = '| 24.01 | **Lê Ảo** | **Hồ Bịa** |'
  // Probe N6: the pastor typed a note row without a date and a row dated "24.01" (not read) with two names.
  const typed = () => {
    const text = save(null, WEEK, { [k1('2027-01-03')]: [S('Trần Giả')] }).text
      .replace('| 10/01 | | |\n', `| 10/01 | | |\n${NOTE}\n`).replace('| 24/01 | | |', ODD)
    const note = parseNote(text)
    return { text, note, r: readYear(note, WEEK, 2027) }
  }

  test('unreadText: a row with text readYear did not read (no date, a date not read) is seen; empty and read rows are not (T-448)', () => {
    expect(unreadText(typed().note, 2027)).toBe(true)
    const raw = save(null, WEEK, { [k1('2027-01-03')]: [S('Trần Giả')] }).text, clean = parseNote(raw)
    expect(unreadText(clean, 2027)).toBe(false)
    const blank = parseNote(raw.replace('| 10/01 | | |\n', '| 10/01 | | |\n|  |  |  |\n'))
    expect(unreadText(blank, 2027)).toBe(false)
    const twice = parseNote(raw.replace('| 10/01 | | |\n', '| 10/01 | | |\n| 10/01 | Người Lạ Giả | |\n'))
    expect(unreadText(twice, 2027)).toBe(true)
    const undated = parseNote(raw.replace('| 10/01 | | |\n', '| 10/01 | | |\n| dặn | Người Lạ Giả |  |\n'))
    expect(readYear(undated, WEEK, 2027).problems).toEqual([])
    expect(unreadText(undated, 2027)).toBe(true)
  })

  test('6a: same setup, one cell typed: the unread rows stay, nothing is dropped', () => {
    const { note, r } = typed()
    expect(r.problems).toEqual([])
    expect(droppedRows(note, WEEK, 2027)).toEqual([])
    const out = save(note, WEEK, { ...r.cells, [k1('2027-12-26')]: [S('Vũ Hư')] }, r.offDays).text
    expect(out).toContain(NOTE + '\n')
    expect(out).toContain(ODD + '\n')
  })

  test('6b: a column added (table rewritten whole): the unread rows fit, so they stay in place', () => {
    const { note, r } = typed()
    const wider = changeFrom(WEEK, '2027-01-01', addItem)
    expect(droppedRows(note, wider, 2027)).toEqual([])
    const out = save(note, wider, r.cells, r.offDays)
    const lines = out.text.split('\n')
    expect(lines[lines.indexOf(NOTE) - 1]).toBe('| 10/01 | | | |')
    expect(lines[lines.indexOf(ODD) - 1]).toBe('| 17/01 | | | |')
    const again = readYear(out.note, wider, 2027)
    expect(again.problems).toEqual([])
    expect(again.cells[k1('2027-01-03')]).toEqual([S('Trần Giả')])
    expect(lostCells(r.cells, again.cells)).toEqual([])
  })

  test('6c: a column removed: rows wider than the new header are reported by droppedRows before the write drops them', () => {
    const { note, r } = typed()
    const fewer = changeFrom(WEEK, '2027-01-01', popItem)
    expect(droppedRows(note, fewer, 2027)).toEqual([{ where: 'Nhóm sáng', buoi: 'b1', row: NOTE }, { where: 'Nhóm sáng', buoi: 'b1', row: ODD }])
    const out = save(note, fewer, r.cells, r.offDays)
    expect(out.text).not.toContain('họp ban')
    expect(readYear(out.note, fewer, 2027).problems).toEqual([])
  })

  test('6d: a table that goes away: its unread rows are reported', () => {
    const two = changeFrom(WEEK, '2027-07-04', addItem)
    const row = '| ghi chú | **Lê Ảo** đi vắng | | |'
    const note = parseNote(save(null, two, {}).text.replace('| 11/07 | | | |\n', `| 11/07 | | | |\n${row}\n`))
    expect(droppedRows(note, WEEK, 2027)).toEqual([{ where: 'Nhóm sáng', buoi: 'b1', row }])
    expect(droppedRows(note, two, 2027)).toEqual([])
    const r = readYear(note, WEEK, 2027)
    expect(save(note, WEEK, r.cells, r.offDays).text).not.toContain('đi vắng')
  })

  test('a dated row outside its table\'s range, table rewritten whole: kept when it fits, else reported', () => {
    const two = changeFrom(WEEK, '2027-07-04', addItem) // table 0: 01/01..03/07, 3 cells
    const narrow = changeFrom(two, '2027-01-01', popItem) // table 0 now 2 cells, table 1 3 cells
    const make = (row: string) => parseNote(save(null, two, {}).text.replace('| 27/06 | | |\n', `| 27/06 | | |\n${row}\n`))
    const wide = make('| 11/07 | **Lê Ảo** | x |')
    expect(droppedRows(wide, narrow, 2027)).toEqual([{ where: 'Nhóm sáng', buoi: 'b1', row: '| 11/07 | **Lê Ảo** | x |' }])
    const fits = make('| 11/07 | **Lê Ảo** |')
    expect(droppedRows(fits, narrow, 2027)).toEqual([])
    const r = readYear(fits, two, 2027)
    const out = save(fits, narrow, r.cells, r.offDays)
    expect(out.text).toContain('| 27/06 | |\n| 11/07 | **Lê Ảo** |\n')
    expect(readYear(out.note, narrow, 2027).problems).toEqual([])
  })

  // Finding 3 (probe N2 d, e, f): the pastor's own lines after the last table, one blank line between.
  test.each([
    ['a dated line wider than the table', '| 03/01 | việc riêng | xong |'],
    ['a fraction, not a day', '1/2 ngày | nghỉ bù']
  ])('the blank-line rule does not fire on %s', (_, extra) => {
    const text = save(null, WEEKLY, {}).text + '\n' + extra + '\n'
    const note = parseNote(text), r = readYear(note, WEEKLY, 2027)
    expect(r.problems).toEqual([])
    expect(save(note, WEEKLY, r.cells, r.offDays).text).toBe(text)
  })

  // Finding 4 (probe N2 h): a blank line, then an undated row, then the dated rows of the same table.
  test('a blank line then an undated row inside a table: ROSTER_TABLE for that table, bytes kept', () => {
    const text = save(null, WEEKLY, {}).text.replace('| 10/01 | | |\n', '| 10/01 | | |\n\n| ghi chú | | |\n')
    const note = parseNote(text), r = readYear(note, WEEKLY, 2027)
    expect(r.problems).toEqual([{ code: 'ROSTER_TABLE', where: 'Nhóm sáng', buoi: 'b1', table: 0 }])
    expect(save(note, WEEKLY, r.cells, r.offDays).text).toBe(text)
  })
})

describe('T-423 must-fix 1: an unread row is kept only under the same columns', () => {
  const WEEK = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm sáng
        ngay: { kieu: tuan, thu: [0], cach: 1 }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc:
          - { id: t1, ten: Người dẫn }
          - { id: t2, ten: Đón khách, so_nguoi: 2 }
danh_sach: []
luat: []
nhap: []`)
  type V = RosterSetup['phien'][number]
  const addItem = (v: V) => { v.buoi[0].tiet_muc.push({ id: 't3', ten: 'Đàn', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }) }
  const addFront = (v: V) => { v.buoi[0].tiet_muc.unshift({ id: 't0', ten: 'Đàn', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }) }
  const front = changeFrom(WEEK, '2027-01-01', addFront)
  const named = (c: Cells, day: string) => Object.entries(c).filter(([k, v]) => k.includes(day) && v.some(s => s.text)).map(([k]) => k)

  test('F3: the same day typed twice, a column added in front: the second row is reported and no name moves to the new column', () => {
    const row = '| 10/01 | **Hồ Bịa** | |'
    const note = parseNote(save(null, WEEK, {}).text.replace('| 10/01 | | |\n', `| 10/01 | | |\n${row}\n`))
    const r = readYear(note, WEEK, 2027)
    expect(droppedRows(note, front, 2027)).toEqual([{ where: 'Nhóm sáng', buoi: 'b1', row }])
    const out = save(note, front, r.cells, r.offDays), again = readYear(out.note, front, 2027)
    expect(again.problems).toEqual([])
    expect(named(again.cells, '2027-01-10').filter(k => k.includes(':t0:'))).toEqual([])
    // A second save changes nothing: no name is written under a column nobody gave it.
    expect(save(out.note, front, again.cells, again.offDays).text).toBe(out.text)
  })

  test('F4: a dated row outside its range, periods merged and a column added in front: reported, not read under Đàn', () => {
    const two = changeFrom(WEEK, '2027-07-04', addItem)
    const row = '| 11/07 | **Lê Ảo** | |'
    const note = parseNote(save(null, two, {}).text.replace('| 27/06 | | |\n', `| 27/06 | | |\n${row}\n`))
    expect(droppedRows(note, front, 2027)).toEqual([{ where: 'Nhóm sáng', buoi: 'b1', row }])
    const r = readYear(note, front, 2027)
    const out = save(note, front, r.cells, r.offDays)
    expect(out.text).not.toContain(row)
    expect(named(readYear(out.note, front, 2027).cells, '2027-07-11')).toEqual([])
  })

  test('6b kept: a column added at the end keeps the second row of a day', () => {
    const row = '| 10/01 | **Hồ Bịa** | |'
    const note = parseNote(save(null, WEEK, {}).text.replace('| 10/01 | | |\n', `| 10/01 | | |\n${row}\n`))
    const wider = changeFrom(WEEK, '2027-01-01', addItem)
    expect(droppedRows(note, wider, 2027)).toEqual([])
    const r = readYear(note, WEEK, 2027)
    // The first row is written from the cells (the second row filled them); the second row stays as typed.
    expect(save(note, wider, r.cells, r.offDays).text).toContain(`| 10/01 | **Hồ Bịa** | | |\n${row}\n`)
  })
})

test('a service or item name with marks is written as plain text in its heading, and the file still reads back (T-430 finding 5)', () => {
  const s = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: "**Nhóm** <b>tối</b> # 1"
        ngay: { kieu: rieng, ngay: [2027-12-24] }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc:
          - { id: t1, ten: "*Dẫn* <i>x</i>", so_nguoi: 1 }
          - { id: t2, ten: "_Tiệc_ [[a]]", so_nguoi: 1, khi: { kieu: ngay, ngay: [2027-12-24] } }
danh_sach: []
luat: []
nhap: []`)
  const cells = { [cellKey('b1', '2027-12-24', 'l1:t2:*')]: [{ text: 'An', locked: true }] }
  const y = writeYear(null, s, 2027, cells, {})
  const heads = y.body.split('\n').filter(l => l.startsWith('#'))
  expect(heads).toEqual(['## \\*\\*Nhóm\\*\\* &lt;b>tối&lt;/b> \\# 1', '### \\_Tiệc\\_ \\[\\[a\\]\\]'])
  expect(heads.map(h => mdToSlot(h.replace(/^#+ /, '')).text)).toEqual(['**Nhóm** <b>tối</b> # 1', '_Tiệc_ [[a]]'])
  expect(readYear(y, s, 2027).cells).toEqual(cells)
})

describe('T-437: [[links]] stay links, other cells of a row keep their bytes, a dash reason stays', () => {
  const K1 = cellKey('b1', '2027-01-03', 'l1:t1:*'), K2 = cellKey('b1', '2027-01-03', 'l1:t2:*')
  const app = save(null, WEEKLY, { [cellKey('b1', '2027-01-10', 'l1:t1:*')]: [S('Giả B')] }).text
  const hand = (row: string, eol = '\n') => parseNote(app.replace('| 03/01 | | |', row).replace(/\n/g, eol))

  test.each(['[[Trần Giả]]', '[[Trần Giả|Giả]]', 'Anh [[Lê Ảo]] và [[Hồ Bịa|Bịa]]', '[[Giả, Ảo]]', '[[a#b|c]]', '[[x & y]]'])('%j round-trips and is written as a link', t => {
    for (const bold of [false, true]) {
      const md = slotToMd(t, bold)
      expect(mdToSlot(md)).toEqual({ text: t, bold })
      expect(md).not.toContain('\\[') // the link is written as it was typed
      expect(md).not.toMatch(/(^|[^\\])(\\\\)*[|]/) // the alias pipe is escaped for the table, as Obsidian accepts it
    }
  })
  test('a link typed in Obsidian is read as one slot and written back unchanged', () => {
    for (const eol of ['\n', '\r\n']) {
      const note = hand('|03/01|  [[Quách Giả\\|Giả]], [[Mạc Ảo]]  | |', eol)
      const r = readYear(note, WEEKLY, 2027)
      expect(r.cells[K1]).toEqual([S('[[Quách Giả|Giả]]'), S('[[Mạc Ảo]]')])
      expect(save(note, WEEKLY, r.cells, r.offDays).text).toBe(serializeNote(note, note.data, note.body))
      r.cells[K1] = [S('[[Quách Giả|Giả]]'), S('[[Mạc Ảo]]'), S('[[Hồ Bịa]]')]
      const text = save(note, WEEKLY, r.cells, r.offDays).text
      expect(text).toContain(`|03/01| **[[Quách Giả\\|Giả]]**, **[[Mạc Ảo]]**, **[[Hồ Bịa]]** | |${eol}`)
      expect(readYear(parseNote(text), WEEKLY, 2027).cells[K1]).toEqual(r.cells[K1])
    }
  })
  test('editing one cell keeps the other cells of the row byte for byte (P5)', () => {
    const note = hand('|03/01|  [[Quách Giả]]  | _Khải_, #ban-hát |')
    const r = readYear(note, WEEKLY, 2027)
    r.cells[K2] = [S('Đỗ Ảo')]
    expect(save(note, WEEKLY, r.cells, r.offDays).text).toContain('\n|03/01|  [[Quách Giả]]  | **Đỗ Ảo** |\n')
    const back = readYear(parseNote(save(note, WEEKLY, r.cells, r.offDays).text), WEEKLY, 2027)
    expect(back.cells[K1]).toEqual([S('[[Quách Giả]]')]) // still the pastor's: the lock rule did not change
  })
  test('a machine slot keeps its bytes too, and stays the machine\'s', () => {
    const note = parseNote(serializeNote(hand('| 03/01 | Giả M | |'), { ...hand('| 03/01 | Giả M | |').data, may_xep: { '2027-01-03|l1:t1:*|0': 'Giả M' } }, hand('| 03/01 | Giả M | |').body))
    const r = readYear(note, WEEKLY, 2027)
    expect(r.cells[K1]).toEqual([S('Giả M', false)])
    r.cells[K2] = [S('Đỗ Ảo')]
    expect(save(note, WEEKLY, r.cells, r.offDays).text).toContain('\n| 03/01 | Giả M | **Đỗ Ảo** |\n')
  })
  test('a day-off reason of only a dash is kept as typed (P3)', () => {
    const note = hand('| 03/01 | | |')
    for (const why of ['-', '—', '–']) {
      const text = save(note, WEEKLY, {}, { [offKey('b1', '2027-01-03')]: why }).text
      expect(readYear(parseNote(text), WEEKLY, 2027).offDays[offKey('b1', '2027-01-03')]).toBe(why)
    }
  })
})
