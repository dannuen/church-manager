// T-205 (plan 7 Task 2, PLAN plan 7 decision 9, GOAL check 6 fake part): the fake church's two money years.
// Fake data in os.tmpdir() only (CONSTITUTION rule 13).
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { VaultStore } from '../../src/main/vault'
import { listNotes } from '../../src/main/writer'
import { parseYear } from '../../src/core/money'
import { parseFund, balance, MAIN } from '../../src/core/funds'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t205-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

test('the fake church has Tài chính/2025.md (12 months) and 2026.md (January to November) in whole thousands, with 4 notes in 2026', async () => {
  const pkg = await makeFakeChurch(dir, { people: 0 })
  const s = new VaultStore(join(pkg, 'Vault'))
  await s.load()
  const files = listNotes(s, 'Tài chính')
  expect(files.map(r => r.rel).sort()).toEqual(['Tài chính/2025.md', 'Tài chính/2026.md', 'Tài chính/Quỹ/Giáng Sinh 2025.md', 'Tài chính/Quỹ/Lễ Cảm Tạ 2026.md'])
  const funds = files.filter(f => f.rel.includes('/Quỹ/')).map(parseFund)
  expect(funds.map(f => [f.ten, f.dong, f.vao, balance(f, funds)])).toEqual([['Giáng Sinh 2025', '2025-12-28', MAIN, 2_300_000], ['Lễ Cảm Tạ 2026', null, null, 2_500_000]])
  expect(parseYear(files.find(f => f.name === '2025')!).rows[0].dauKy).toBe(120_000_000)
  for (const [name, months] of [['2025', 12], ['2026', 11]] as const) {
    const r = files.find(f => f.name === name)!
    expect(r.error).toBeUndefined()
    const y = parseYear(r)
    expect(y.bad).toBe(false)
    expect(y.rows.filter(m => m.thu !== null && m.chi !== null).map(m => m.month)).toEqual(Array.from({ length: months }, (_, i) => i + 1))
    for (const m of y.rows) {
      expect(m.warn).toBeUndefined()
      if (m.thu === null) continue
      expect(m.thu % 1000).toBe(0); expect(m.chi! % 1000).toBe(0)
      expect(m.thu).toBeGreaterThanOrEqual(40_000_000); expect(m.thu).toBeLessThanOrEqual(70_000_000)
      expect(m.chi).toBeGreaterThanOrEqual(30_000_000); expect(m.chi).toBeLessThanOrEqual(65_000_000)
    }
    if (name === '2026') {
      expect(y.rows.filter(m => m.note)).toHaveLength(4)
      expect(y.rows.some(m => m.note.includes('### Chi tiết') && m.note.includes('[[Ban Âm nhạc]]'))).toBe(true)
    } else expect(y.rows.filter(m => m.note)).toHaveLength(0)
  }
})
