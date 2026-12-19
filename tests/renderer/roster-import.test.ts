// The import page's logic (T-414 core, T-415 page; GOAL US6, check 11): what each problem says, which questions block `Nhập`,
// and what `Nhập` writes (the setup plus one file per year, joined to a roster already there). Made-up names only
// (tests/fixtures/roster, CONSTITUTION 13).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readImport } from '../../src/core/roster-import'
import { readSetup } from '../../src/core/roster'
import { readYear, cellKey } from '../../src/core/roster-file'
import { parseNote, serializeNote } from '../../src/core/note'
import { problemLine, openAsks, importPlan, mergeAnswers, mergeChoices } from '../../src/renderer/roster-import'

const fx = (f: string) => readFileSync(join(__dirname, '..', 'fixtures', 'roster', f), 'utf8')
const FILES = ['hai-ngay-mot-hang.md', 'ban-dan-2027.md', 'truyen-thong-2027.md', 'xuat-cong-cu-cu.md']
const roundTrip = (y: { data: Record<string, unknown>; body: string }) => parseNote(serializeNote(null, y.data, y.body))

describe('roster import page', () => {
  it('every problem of the four fixtures has a place, the source text and a plain sentence of what the app does', () => {
    for (const f of FILES) {
      const r = readImport(fx(f), f)
      for (const p of r.problems) {
        const l = problemLine(p, r.tables)
        expect(l.does, `${f} ${p.kind}`).toMatch(/\S/)
        expect(l.text).toBe(p.text)
        if (p.canLeaveOut) expect(l.leaveOut, `${f} ${p.kind}`).toMatch(/\S/)
      }
    }
    const r = readImport(fx('hai-ngay-mot-hang.md'), 'hai-ngay-mot-hang.md')
    const arrow = r.problems.find(p => p.kind === 'arrow')!
    expect(problemLine(arrow, r.tables)).toMatchObject({ where: '20/12/2026 · Hướng dẫn', does: 'Giữ nguyên cả hai tên và mũi tên.', leaveOut: 'Chỉ giữ tên mới: Hồ Gia' })
    const off = r.problems.find(p => p.kind === 'off' && p.does === 'day_off')!
    expect(problemLine(off, r.tables).does).toBe('Cả hàng ghi OFF: ngày này thành ngày nghỉ.')
  })

  it('a cell past the last column says the app does not import it (T-457)', () => {
    const r = readImport('# Lịch 2027\n\n| Ngày | Đàn |\n|---|---|\n| 03/01 | Mai Thử | Lê Thừa |\n', 'x.md')
    const extra = r.problems.find(p => p.kind === 'extra_cell')!
    expect(problemLine(extra, r.tables)).toMatchObject({ where: '03/01/2027', text: 'Lê Thừa', does: 'Ô nằm ngoài các cột của bảng: không nhập chữ này.' })
  })

  it('a separate table (Hát Dẫn) blocks Nhập until the pastor says where it goes; no guess', () => {
    const r = readImport(fx('xuat-cong-cu-cu.md'), 'xuat-cong-cu-cu.md')
    const sep = r.problems.find(p => p.kind === 'separate')!
    expect(openAsks(r.problems, {})).toEqual([sep.id])
    expect(mergeChoices(r.tables, sep.table).map(c => c.label)).toEqual(['Để riêng thành một buổi', 'Gộp vào Chúa nhật · Lễ 1', 'Gộp vào Chúa nhật · thêm một lễ mới'])
    expect(openAsks(r.problems, { [sep.table]: 'own' })).toEqual([])
    expect(mergeAnswers({ [sep.table]: `${r.tables.findIndex(t => t.name === 'Chúa nhật')}:0` })).toEqual({ [sep.table]: { into: 0, sitting: 0 } })
    expect(mergeAnswers({ [sep.table]: 'own' })).toEqual({})
  })

  it('a file with no year asks for it before Nhập', () => {
    const text = '| Ngày | Đàn |\n|---|---|\n| 03/01 | Lý Minh |\n'
    const r = readImport(text, 'khong-nam.md')
    expect(openAsks(r.problems, {})).toHaveLength(1)
    expect(openAsks(readImport(text, 'khong-nam.md', 2027).problems, {})).toEqual([])
  })

  it('Nhập on a church with no roster: the setup and one file per year, every name locked, December to January in the next year', () => {
    const r = readImport(fx('hai-ngay-mot-hang.md'), 'Roster/hai-ngay-mot-hang.md')
    const source = { tep: 'Roster/hai-ngay-mot-hang.md', dau: 'abcd1234', ngay: '2027-02-10' }
    const p = importPlan(r.tables, { source }, null, () => null)
    expect(p.loss).toBeNull()
    expect(p.files.map(f => f.year)).toEqual([2026, 2027])
    const setup = readSetup(p.setupData).setup!
    expect(setup.nhap).toEqual([source])
    const sun = setup.phien[0].buoi.find(s => s.ten === 'Chúa nhật')!
    const y27 = readYear(roundTrip(p.files[1]), setup, 2027)
    const col = sun.tiet_muc.find(t => t.ten === 'Hướng dẫn')!
    expect(y27.cells[cellKey(sun.id, '2027-01-03', `${sun.le[0].id}:${col.id}:*`)]).toEqual([{ text: 'Trần Văn An', locked: true }])
    expect(Object.values(y27.cells).flat().every(s => s.locked)).toBe(true)
  })

  it('Nhập into a roster already there keeps its services and names; the second year file is joined, not replaced', () => {
    const first = readImport(fx('truyen-thong-2027.md'), 'truyen-thong-2027.md')
    const a = importPlan(first.tables, {}, null, () => null)
    const base = readSetup(a.setupData).setup!
    const onDisk = roundTrip(a.files[0])
    const second = readImport(fx('ban-dan-2027.md'), 'ban-dan-2027.md')
    const b = importPlan(second.tables, {}, base, y => (y === 2027 ? onDisk : null))
    expect(b.loss).toBeNull()
    const setup = readSetup(b.setupData).setup!
    expect(setup.phien.at(-1)!.buoi.map(s => s.ten)).toEqual(['Lịch Ban Truyền Thông', 'Lịch Ban Đàn'])
    const after = readYear(roundTrip(b.files[0]), setup, 2027)
    const before = readYear(onDisk, base, 2027)
    for (const [k, v] of Object.entries(before.cells)) expect(after.cells[k]).toEqual(v)
    expect(Object.keys(after.cells).length).toBeGreaterThan(Object.keys(before.cells).length)
  })
})
