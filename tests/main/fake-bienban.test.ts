// Plan 8 decision 17: the fake church's biên bản (shared fake church, read only; CONSTITUTION 13).
import { inject } from 'vitest'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { docFiles } from '../../src/main/files'
import { listNotes } from '../../src/main/writer'
import { listBienBan, bbDecisions, bbSections, BB_DIR } from '../../src/core/bienban'

test('the fake church has 33 months of biên bản 2024-01 to 2026-11, one month PDF only, one note only, notes with decisions', async () => {
  const vault = join(inject('fakeChurch'), 'Vault')
  const s = new VaultStore(vault)
  await s.load()
  const items = listBienBan(docFiles(s, BB_DIR), listNotes(s, BB_DIR))
  expect(items).toHaveLength(33)
  expect(items[0]!.month).toBe('2024-01')
  expect(items.at(-1)!.month).toBe('2026-11')
  for (const m of ['2024-08', '2025-02']) expect(items.some(i => i.month === m)).toBe(false)
  expect(items.filter(i => !i.note).map(i => i.month)).toEqual(['2025-06'])
  expect(items.filter(i => !i.pdf).map(i => i.month)).toEqual(['2025-09'])
  for (const i of items.filter(i => i.note)) {
    expect(i.note!.data.thang).toBe(i.month)
    const n = bbDecisions(i.note!.body).length
    expect(n >= 1 && n <= 3).toBe(true)
    expect(bbSections(i.note!.body).summary).not.toBe('')
    expect(bbSections(i.note!.body).todo).toMatch(/^- \[[ x]\] /)
  }
  const pdf = (await readFile(join(vault, items[0]!.pdf!))).toString('latin1')
  expect(pdf.startsWith('%PDF-1.4')).toBe(true)
})
