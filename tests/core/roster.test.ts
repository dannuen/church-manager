import { readSetup, setupData, emptySetup, versionOn, changeFrom, columnsOf, columnTitle, SUGGESTED_ITEMS, type RosterSetup, type Service } from '../../src/core/roster'
import { parseNote } from '../../src/core/note'
import { meetingDays } from '../../src/core/roster-dates'

// Made-up setup (CONSTITUTION 13). Ids and words are the pastor's choice, not cases in code.
const FILE = `---
loai: lich-phuc-vu
phien_ban: 1
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm sáng
        ngay: { kieu: tuan, thu: [0], cach: 1 }
        le:
          - { id: l1, ten: Lễ sớm, gio: "07:00" }
          - { id: l2, ten: Lễ trưa, gio: "11:30" }
        giua_cac_le: { cach: khac, pham_vi: tiet_muc }
        tiet_muc:
          - { id: t1, ten: Người dẫn, so_nguoi: 1 }
          - id: t2
            ten: Dâng hiến
            phan:
              - { id: p1, ten: Nam, so_nguoi: 2, loc: { gioi_tinh: nam }, danh_sach: d1 }
              - { id: p2, ten: Nữ, so_nguoi: 2, loc: { gioi_tinh: nữ }, danh_sach: d1 }
          - { id: t3, ten: Tiệc thánh, so_nguoi: 5, khi: { kieu: dau_thang }, le: [l1] }
          - { id: t4, ten: Chia sẻ, le: [l1], cach_chia: { kieu: xoay_vong, doi: tuan } }
      - id: b2
        ten: Cầu nguyện sáng
        ngay: { kieu: hang_ngay, tru: [0] }
        le: [{ id: l3, ten: Lễ 1 }]
        tu_nhap_het: true
        tiet_muc: [{ id: t5, ten: Người cầu nguyện, cach_chia: { kieu: tu_nhap } }]
danh_sach:
  - id: d1
    ten: Ban giả
    nguoi:
      - { nguoi: "[[Trần Văn Giả]]", ten: Giả }
      - { ten: Khách mời, nghi: [{ tu: 2027-07-01 }] }
luat: [{ id: r1, tu: 2027-01-01, kieu: tranh, muc: chac, ai: [x] }]
nhap: []
ghi_rieng: giữ nguyên
---
Ghi chú của Mục sư.
`

const read = (text = FILE) => readSetup(parseNote(text).data)
const good = () => read().setup!

test('reads a setup with no problems, defaults filled', () => {
  const { setup, problems } = read()
  expect(problems).toEqual([])
  const b1 = setup!.phien[0].buoi[0]
  expect(b1.le.map(l => l.ten)).toEqual(['Lễ sớm', 'Lễ trưa'])
  expect(b1.tiet_muc[1].so_nguoi).toBe(1) // default when absent
  expect(b1.tiet_muc[0].khi).toEqual({ kieu: 'moi_tuan' }) // default when absent
  expect(setup!.phien[0].buoi[1].tu_nhap_het).toBe(true)
})

test('keys of later plans and unknown keys are kept and written back', () => {
  const data = setupData(good())
  expect(Object.keys(data)).toEqual(['loai', 'phien_ban', 'phien', 'danh_sach', 'luat', 'nhap', 'ghi_rieng'])
  const b1 = (data.phien as RosterSetup['phien'])[0].buoi[0]
  expect(b1.giua_cac_le).toEqual({ cach: 'khac', pham_vi: 'tiet_muc' })
  expect(b1.tiet_muc[3].cach_chia).toEqual({ kieu: 'xoay_vong', doi: 'tuan' })
  expect(data.luat).toEqual([{ id: 'r1', tu: '2027-01-01', kieu: 'tranh', muc: 'chac', ai: ['x'] }])
  // read again: the same setup
  expect(readSetup(data)).toEqual({ setup: good(), problems: [] })
})

test('a blank setup has no service and reads back cleanly', () => {
  const blank = emptySetup('2027-01-01')
  expect(readSetup(setupData(blank))).toEqual({ setup: blank, problems: [] })
})

test('a file without the marker is not ours', () => {
  expect(readSetup({ loai: 'khac' })).toEqual({ setup: null, problems: [{ code: 'ROSTER_NOT_OURS', where: '' }] })
  expect(readSetup(null).setup).toBeNull()
})

test('a newer file format is read but flagged', () => {
  const { setup, problems } = read(FILE.replace('phien_ban: 1', 'phien_ban: 2'))
  expect(setup).not.toBeNull()
  expect(problems.map(p => p.code)).toEqual(['ROSTER_NEWER'])
})

test('no version at all: nothing to show', () => {
  expect(readSetup({ loai: 'lich-phuc-vu', phien: [] })).toEqual({ setup: null, problems: [{ code: 'ROSTER_BROKEN', where: 'phien' }] })
})

test.each([
  ['count above 50', 'so_nguoi: 5, khi', 'so_nguoi: 51, khi', 'ROSTER_COUNT'],
  ['count 0', 'so_nguoi: 5, khi', 'so_nguoi: 0, khi', 'ROSTER_COUNT'],
  ['no sitting', 'le: [{ id: l3, ten: Lễ 1 }]', 'le: []', 'ROSTER_SITTINGS'],
  ['empty name', 'ten: Người dẫn', 'ten: " "', 'ROSTER_NAME'],
  ['name too long', 'ten: Người dẫn', `ten: ${'a'.repeat(121)}`, 'ROSTER_NAME'],
  ['a 30 February', 'tu: 2027-07-01', 'tu: 2027-02-30', 'ROSTER_DAY'],
  ['bad version day', '  - tu: 2027-01-01', '  - tu: 2027-02-30', 'ROSTER_DAY'],
  ['unknown day kind', 'kieu: hang_ngay', 'kieu: thinh_thoang', 'ROSTER_BROKEN'],
  ['every 9 weeks', 'cach: 1 }', 'cach: 9 }', 'ROSTER_BROKEN'],
  ['unknown khi', 'kieu: dau_thang', 'kieu: hai_lan', 'ROSTER_BROKEN'],
  ['tuần 6', 'kieu: dau_thang', 'kieu: tuan_n, n: 6', 'ROSTER_BROKEN'],
  ['same item id twice', 'id: t2', 'id: t1', 'ROSTER_BROKEN'],
  ['id with capitals', 'id: t2', 'id: T2', 'ROSTER_BROKEN'],
  ['item in a sitting that does not exist', 'le: [l1] }', 'le: [l9] }', 'ROSTER_BROKEN'],
  ['list that does not exist', 'danh_sach: d1 }\n              - { id: p2', 'danh_sach: d9 }\n              - { id: p2', 'ROSTER_BROKEN'],
  ['bad gender filter', 'gioi_tinh: nam', 'gioi_tinh: khac', 'ROSTER_BROKEN'],
  ['bad time', '"07:00"', '"7h"', 'ROSTER_BROKEN']
])('%s is a problem (%s)', (_, from, to, code) => {
  expect(FILE.includes(from)).toBe(true)
  const { problems } = read(FILE.replace(from, to))
  expect(problems.map(p => p.code)).toContain(code)
})

test.each([[100000000], [0], [51], [2.5]])('a hand-typed count %s is flagged and read as 1, so no cell gets millions of slots (T-428)', n => {
  const { setup, problems } = read(FILE.replace('so_nguoi: 5, khi', `so_nguoi: ${n}, khi`))
  expect(problems.map(p => p.code)).toContain('ROSTER_COUNT')
  expect(setup!.phien.flatMap(v => v.buoi.flatMap(s => s.tiet_muc)).every(t => t.so_nguoi >= 1 && t.so_nguoi <= 50)).toBe(true)
})

test('a version day twice is a problem', () => {
  const data = setupData(good()) as unknown as RosterSetup
  data.phien.push({ ...data.phien[0] })
  expect(readSetup(data).problems).toContainEqual({ code: 'ROSTER_BROKEN', where: 'phien 2027-01-01' })
})

describe('versions', () => {
  const two = () => changeFrom(good(), '2027-04-04', v => { v.buoi[0].tiet_muc[0].ten = 'Người dẫn mới' })
  test('versionOn: the latest start on or before the day; before the first uses the first', () => {
    const s = two()
    expect(versionOn(s, '2026-12-31').tu).toBe('2027-01-01')
    expect(versionOn(s, '2027-04-03').tu).toBe('2027-01-01')
    expect(versionOn(s, '2027-04-04').tu).toBe('2027-04-04')
    expect(versionOn(s, '2028-01-01').tu).toBe('2027-04-04')
  })
  test('changeFrom adds a version from that day; earlier days keep the old one; the input is unchanged', () => {
    const before = good()
    const s = changeFrom(before, '2027-04-04', v => { v.buoi[0].tiet_muc[0].ten = 'Người dẫn mới' })
    expect(s.phien.map(v => v.tu)).toEqual(['2027-01-01', '2027-04-04'])
    expect(versionOn(s, '2027-03-28').buoi[0].tiet_muc[0].ten).toBe('Người dẫn')
    expect(versionOn(s, '2027-04-04').buoi[0].tiet_muc[0].ten).toBe('Người dẫn mới')
    expect(before).toEqual(good())
    expect(readSetup(setupData(s)).problems).toEqual([])
  })
  test('a change from a day that already starts a version changes it in place', () => {
    const s = changeFrom(two(), '2027-04-04', v => { v.buoi[0].tiet_muc[1].so_nguoi = 3 })
    expect(s.phien).toHaveLength(2)
    expect(s.phien[0].buoi[0].tiet_muc[1].so_nguoi).toBe(1)
    expect(s.phien[1].buoi[0].tiet_muc[1].so_nguoi).toBe(3)
  })
  test('a change from the first day (or before) changes the first version in place', () => {
    const s = changeFrom(good(), '2027-01-01', v => { v.buoi.pop() })
    expect(s.phien).toHaveLength(1)
    expect(s.phien[0].buoi).toHaveLength(1)
    expect(changeFrom(good(), '2026-06-01', v => { v.buoi.pop() }).phien.map(v => v.tu)).toEqual(['2027-01-01'])
  })
  test('a change from a middle day also holds in later versions', () => {
    const s = changeFrom(two(), '2027-02-07', v => { v.buoi[0].tiet_muc = v.buoi[0].tiet_muc.filter(t => t.id !== 't4') })
    expect(s.phien.map(v => v.tu)).toEqual(['2027-01-01', '2027-02-07', '2027-04-04'])
    expect(s.phien.map(v => v.buoi[0].tiet_muc.length)).toEqual([4, 3, 3])
    expect(s.phien[2].buoi[0].tiet_muc[0].ten).toBe('Người dẫn mới') // the later change stays
  })
})

describe('columns', () => {
  const b1 = () => good().phien[0].buoi[0]
  test('sitting by sitting, only the items each sitting has, parts as columns; sparse items apart', () => {
    expect(columnsOf(b1())).toEqual({
      main: ['l1:t1:*', 'l1:t2:p1', 'l1:t2:p2', 'l1:t4:*', 'l2:t1:*', 'l2:t2:p1', 'l2:t2:p2'],
      sparse: [{ item: 't3', cot: ['l1:t3:*'] }]
    })
  })
  test('trừ đầu tháng stays in the main table', () => {
    const s = b1()
    s.tiet_muc[2].khi = { kieu: 'tru_dau_thang' }
    expect(columnsOf(s).main).toContain('l1:t3:*')
    expect(columnsOf(s).sparse).toEqual([])
  })
  test('titles: sitting name in front only with two or more sittings', () => {
    expect(columnTitle(b1(), 'l2:t2:p2')).toBe('Lễ trưa · Dâng hiến · Nữ')
    const one: Service = { ...b1(), le: [b1().le[0]] }
    expect(columnTitle(one, 'l1:t2:p1')).toBe('Dâng hiến · Nam')
    expect(columnTitle(one, 'l1:t1:*')).toBe('Người dẫn')
  })
  test('two columns only when the church has two items (no empty column)', () => {
    const s: Service = { id: 'b1', ten: 'Chúa nhật', ngay: { kieu: 'tuan', thu: [0], cach: 1 }, le: [{ id: 'l1', ten: 'Lễ 1' }],
      tiet_muc: [{ id: 't1', ten: 'A', so_nguoi: 1, khi: { kieu: 'moi_tuan' } }, { id: 't2', ten: 'B', so_nguoi: 2, khi: { kieu: 'moi_tuan' } }] }
    expect(columnsOf(s)).toEqual({ main: ['l1:t1:*', 'l1:t2:*'], sparse: [] })
    expect(columnsOf({ ...s, tiet_muc: [] })).toEqual({ main: [], sparse: [] })
  })
})

test('suggested items: counts and Tiệc thánh at the start of the month', () => {
  const by = Object.fromEntries(SUGGESTED_ITEMS.map(i => [i.ten, i]))
  expect(by['Tiệc thánh']).toEqual({ ten: 'Tiệc thánh', so_nguoi: 5, khi: { kieu: 'dau_thang' } })
  expect(by['Dâng hiến'].so_nguoi).toBe(2)
  expect(SUGGESTED_ITEMS.filter(i => i.ten !== 'Tiệc thánh' && i.ten !== 'Dâng hiến').every(i => i.so_nguoi === 1)).toBe(true)
})

describe('T-419 findings', () => {
  // Finding 4: ids are unique in their kind across the whole version (plan 10a, Ids), not only inside one service.
  test.each([
    ['a sitting id in two services', 'le: [{ id: l3, ten: Lễ 1 }]', 'le: [{ id: l1, ten: Lễ 1 }]', 'phien 2027-01-01 · id l1'],
    ['an item id in two services', 'tiet_muc: [{ id: t5,', 'tiet_muc: [{ id: t1,', 'phien 2027-01-01 · id t1'],
    ['a part id in two items', 'tiet_muc: [{ id: t5, ten: Người cầu nguyện,', 'tiet_muc: [{ id: t5, ten: Người cầu nguyện, phan: [{ id: p1, ten: Nam }],', 'phien 2027-01-01 · id p1']
  ])('%s is ROSTER_BROKEN', (_, from, to, where) => {
    expect(FILE.includes(from)).toBe(true)
    expect(read(FILE.replace(from, to)).problems).toContainEqual({ code: 'ROSTER_BROKEN', where })
  })

  // Finding 3 (probe section 7): every 2 weeks keeps its days after a change from a day.
  const bi = () => read(`---
loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm hai tuần
        ngay: { kieu: tuan, thu: [0], cach: 2 }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc: [{ id: t1, ten: Người dẫn }]
danh_sach: []
luat: []
nhap: []
---
`).setup!
  test('a new version gets moc = the old version\'s tu, so every-N-weeks days do not move', () => {
    const before = bi()
    expect(meetingDays(before.phien[0].buoi[0], before.phien[0], '2027-03-21', '2027-04-30')).toEqual(['2027-03-28', '2027-04-11', '2027-04-25'])
    const after = changeFrom(before, '2027-03-21', v => { v.buoi[0].tiet_muc[0].ten = 'Chủ lễ' })
    const v = after.phien[1]
    expect(v.buoi[0].ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 2, moc: '2027-01-01' })
    expect(meetingDays(v.buoi[0], v, '2027-03-21', '2027-04-30')).toEqual(['2027-03-28', '2027-04-11', '2027-04-25'])
    expect(after.phien[0].buoi[0].ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 2 }) // the old version is not changed
  })
  test('a moc already set is kept', () => {
    const s = bi()
    s.phien[0].buoi[0].ngay = { kieu: 'tuan', thu: [0], cach: 2, moc: '2027-01-10' }
    const after = changeFrom(s, '2027-03-21', () => {})
    expect(after.phien[1].buoi[0].ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 2, moc: '2027-01-10' })
  })
})

describe('T-421 findings', () => {
  // Finding 2 (probe N4): a service that meets every week has no count to keep, so it gets no moc.
  const weekly = () => read(`---
loai: lich-phuc-vu
phien:
  - tu: 2027-01-01
    buoi:
      - id: b1
        ten: Nhóm sáng
        ngay: { kieu: tuan, thu: [0], cach: 1 }
        le: [{ id: l1, ten: Lễ 1 }]
        tiet_muc: [{ id: t1, ten: Người dẫn }]
danh_sach: []
luat: []
nhap: []
---
`).setup!
  test('a weekly service (cach 1) keeps no moc in the new version', () => {
    const after = changeFrom(weekly(), '2027-03-21', v => { v.buoi[0].tiet_muc[0].ten = 'Chủ lễ' })
    expect(after.phien[1].buoi[0].ngay).toEqual({ kieu: 'tuan', thu: [0], cach: 1 })
  })
  test.each([
    ['the edit sets ngay.cach = 2', (v: RosterSetup['phien'][number]) => { (v.buoi[0].ngay as { cach: number }).cach = 2 }],
    ['the edit puts a new ngay object', (v: RosterSetup['phien'][number]) => { v.buoi[0].ngay = { kieu: 'tuan', thu: [0], cach: 2 } }]
  ])('"from 21/03 every 2 weeks" starts on 21/03 when %s', (_, edit) => {
    const v = changeFrom(weekly(), '2027-03-21', edit).phien[1]
    expect(meetingDays(v.buoi[0], v, '2027-03-21', '2027-04-30')).toEqual(['2027-03-21', '2027-04-04', '2027-04-18'])
  })
})
