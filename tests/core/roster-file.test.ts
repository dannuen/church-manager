import { readYear, writeYear, yearTables, slotToMd, mdToSlot, isLocked, lostCells, cellKey, offKey, type Cells, type OffDays } from '../../src/core/roster-file'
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

// Weekly Sundays with a first-of-month item (its own table), plus a daily service sharing the ids l1 and t1.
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
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc: [{ id: t1, ten: Người cầu nguyện }]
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
    expect(readYear(note, SMALL)).toEqual({ cells, offDays: off, problems: [] })
  })
  test('only what the church made: no table for a service with no item, no empty table', () => {
    const s = setupOf(`loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - { id: b1, ten: Trống, ngay: { kieu: tuan, thu: [3] }, le: [{ id: l1, ten: Lễ 1 }], tiet_muc: [] }
      - { id: b2, ten: Ngày khác năm, ngay: { kieu: rieng, ngay: [2028-01-02] }, le: [{ id: l1, ten: Lễ 1 }], tiet_muc: [{ id: t1, ten: Đàn }] }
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
    [cellKey('b2', '2027-01-03', 'l1:t1:*')]: [S('Ảo D')]
  })
  test('a first-of-month item has its own table under its service, and no column in the main table', () => {
    const tables = yearTables(WEEKLY, 2027)
    expect(tables.map(t => [t.buoi, t.tiet_muc, t.cot, t.days.length])).toEqual([
      ['b1', undefined, ['l1:t1:*', 'l1:t2:*'], 52],
      ['b1', 't3', ['l1:t3:*'], 12],
      ['b2', undefined, ['l1:t1:*'], 365]
    ])
    expect(text).toContain('## Nhóm sáng\n\n| Ngày | Người dẫn | Dâng hiến |')
    expect(text).toContain('### Bàn tiệc\n\n| Ngày | Bàn tiệc |\n| --- | --- |\n| 03/01 | **Giả B**, **Giả C** |\n| 07/02 | |')
    expect(text).toContain('## Cầu nguyện\n\n| Ngày | Người cầu nguyện |')
  })
  test('two services on one day with the same ids do not mix', () => {
    const { cells } = readYear(note, WEEKLY)
    expect(cells).toEqual({
      [cellKey('b1', '2027-01-03', 'l1:t1:*')]: [S('Giả A')],
      [cellKey('b1', '2027-01-03', 'l1:t3:*')]: [S('Giả B'), S('Giả C')],
      [cellKey('b2', '2027-01-03', 'l1:t1:*')]: [S('Ảo D')]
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
    const { cells, offDays, problems } = readYear(old, WEEKLY)
    expect(problems).toEqual([])
    expect(save(old, WEEKLY, cells, offDays).text).toBe(crlf)
  })
  test('one cell: one line changes, CRLF and the pastor text kept', () => {
    const { cells, offDays } = readYear(old, WEEKLY)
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
    const r = readYear(old, WEEKLY)
    const offText = save(old, WEEKLY, r.cells, { [offKey('b1', '2027-01-03')]: 'Mưa bão' }).text
    expect(offText).toContain('| 03/01 (nghỉ: Mưa bão) | **Giả A** | |\r\n')
    const offNote = parseNote(offText)
    const back = readYear(offNote, WEEKLY)
    expect(back.offDays).toEqual({ [offKey('b1', '2027-01-03')]: 'Mưa bão' })
    expect(back.cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Giả A')])
    expect(save(offNote, WEEKLY, back.cells, {}).text).toBe(crlf)
  })
  test('an off day reads on the first-of-month table too', () => {
    const text = save(old, WEEKLY, readYear(old, WEEKLY).cells, { [offKey('b1', '2027-01-03')]: '' }).text
    expect(text).toContain('| 03/01 (nghỉ: ) | **Giả A** | |\r\n')
    expect(text).toContain('### Bàn tiệc\r\n\r\n| Ngày | Bàn tiệc |\r\n| --- | --- |\r\n| 03/01 (nghỉ: ) | |\r\n')
    expect(readYear(parseNote(text), WEEKLY).offDays).toEqual({ [offKey('b1', '2027-01-03')]: '' })
  })
  test('a renamed item rewrites only the header line', () => {
    const renamed = structuredClone(WEEKLY)
    renamed.phien[0].buoi[0].tiet_muc[1].ten = 'Dâng hiến | quỹ'
    const { cells, offDays } = readYear(old, WEEKLY)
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
    const { cells } = readYear(parseNote(edited), WEEKLY)
    expect(cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', true)])
    expect(cells[cellKey('b1', '2027-01-10', 'l1:t1:*')]).toEqual([S('Ảo Y — mới', true)])
  })
  test('a plain slot is the machine\'s only while it is what the machine put', () => {
    const withMay = (v: string) => parseNote(edited.replace('may_xep: {}', `may_xep: { "2027-01-03|l1:t1:*|0": ${v} }`))
    expect(readYear(withMay('Ảo X'), WEEKLY).cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', false)])
    expect(readYear(withMay('Giả A'), WEEKLY).cells[cellKey('b1', '2027-01-03', 'l1:t1:*')]).toEqual([S('Ảo X', true)])
  })
  test('the next save keeps those rows as they are, and writes a changed row with the pastor\'s slots bold', () => {
    const note = parseNote(edited)
    const { cells, offDays } = readYear(note, WEEKLY)
    cells[cellKey('b1', '2027-01-03', 'l1:t2:*')] = [S('Giả C')]
    const text = save(note, WEEKLY, cells, offDays).text
    expect(text).toContain('| 03/01 | **Ảo X** | **Giả C** |\n')
    expect(text).toContain('| **10/01** | Ảo Y — mới |')
  })
})

describe('broken files and tables', () => {
  const good = save(null, SMALL, { [cellKey('b1', '2027-12-24', 'l1:t1:*')]: [S('Giả A')] }).text
  test('a header with another number of cells: ROSTER_TABLE, read only, kept byte for byte', () => {
    const twoTables = save(null, WEEKLY, { [cellKey('b2', '2027-01-01', 'l1:t1:*')]: [S('Ảo D')] }).text
    const bad = twoTables.replace('| Ngày | Người dẫn | Dâng hiến |', '| Ngày | Người dẫn | Dâng hiến | Thêm |')
    const note = parseNote(bad)
    const r = readYear(note, WEEKLY)
    expect(r.problems).toEqual([{ code: 'ROSTER_TABLE', where: 'Nhóm sáng', buoi: 'b1', table: 0 }])
    expect(r.cells).toEqual({ [cellKey('b2', '2027-01-01', 'l1:t1:*')]: [S('Ảo D')] })
    r.cells[cellKey('b2', '2027-01-02', 'l1:t1:*')] = [S('Ảo E')]
    const text = save(note, WEEKLY, r.cells, r.offDays).text
    const a = bad.split('\n'), b = text.split('\n')
    expect(b.filter((l, i) => l !== a[i])).toEqual(['| 02/01 | **Ảo E** |'])
  })
  test('a row with more cells than the header is ROSTER_TABLE too', () => {
    expect(readYear(parseNote(good.replace('| 24/12 | **Giả A** | | |', '| 24/12 | **Giả A** | | | x |')), SMALL).problems)
      .toEqual([{ code: 'ROSTER_TABLE', where: 'Đêm Giáng Sinh', buoi: 'b1', table: 0 }])
  })
  test('a broken front part: ROSTER_BROKEN, nothing read, writeYear refuses', () => {
    const note = parseNote(good.replace('nam: 2027', 'nam: [2027'))
    expect(readYear(note, SMALL)).toEqual({ cells: {}, offDays: {}, problems: [{ code: 'ROSTER_BROKEN', where: '' }] })
    expect(() => writeYear(note, SMALL, 2027, {}, {})).toThrow('ROSTER_BROKEN')
  })
  test('tables and bang that do not agree: ROSTER_BROKEN', () => {
    expect(readYear(parseNote(good.replace(/bang:[\s\S]*?may_xep/, 'bang: []\nmay_xep')), SMALL).problems).toEqual([{ code: 'ROSTER_BROKEN', where: 'bang' }])
  })
  test('a file without the year marker is not ours', () => {
    expect(readYear(parseNote(good.replace('lich-phuc-vu-nam', 'khac')), SMALL).problems).toEqual([{ code: 'ROSTER_NOT_OURS', where: '' }])
    expect(() => writeYear(parseNote(good.replace('lich-phuc-vu-nam', 'khac')), SMALL, 2027, {}, {})).toThrow('ROSTER_NOT_OURS')
  })
  test('the pastor\'s own table (no Ngày column) is text, kept byte for byte', () => {
    const withOwn = good.replace('## Đêm Giáng Sinh', '| Việc | Ai |\n| --- | --- |\n| Trang trí | Giả |\n\n## Đêm Giáng Sinh')
    const note = parseNote(withOwn)
    const r = readYear(note, SMALL)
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
    const after = readYear(note, later)
    expect(after.problems).toEqual([])
    expect(lostCells(cells, after.cells)).toEqual([cellKey('b1', '2027-07-04', 'l1:t2:*')]) // `-` is not a name
    expect(after.cells[cellKey('b1', '2027-06-27', 'l1:t2:*')]).toEqual([S('Giả A')])
  })
  test('lostCells is empty when nothing named goes', () => {
    expect(lostCells(cells, cells)).toEqual([])
    expect(lostCells(cells, { ...cells, [cellKey('b1', '2027-07-04', 'l1:t2:*')]: [S('Giả B'), S('Mới')] })).toEqual([])
  })
})
