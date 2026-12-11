// Plan 8 decision 17: the fake church's Tài liệu files (shared fake church, read only; CONSTITUTION 13).
import { inject } from 'vitest'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { docFiles } from '../../src/main/files'

test('the fake church has 25 files in Thư gửi, Giấy tờ, Mẫu đơn and 2 directly in Tài liệu; real PDFs and PNGs, one .docx', async () => {
  const vault = join(inject('fakeChurch'), 'Vault')
  const s = new VaultStore(vault)
  await s.load()
  const list = docFiles(s, 'Tài liệu').filter(f => f.group !== 'Biên bản')
  expect(list).toHaveLength(27)
  const groups = new Map<string, number>()
  for (const f of list) groups.set(f.group, (groups.get(f.group) ?? 0) + 1)
  expect([...groups].sort()).toEqual([['', 2], ['Giấy tờ', 9], ['Mẫu đơn', 8], ['Thư gửi', 8]])
  expect(list.filter(f => f.ext === 'docx').map(f => f.name)).toEqual(['Đơn xin Báp-têm.docx'])
  expect(list.every(f => ['pdf', 'png', 'docx'].includes(f.ext) && / /.test(f.name))).toBe(true)
  for (const f of list.filter(f => f.ext !== 'docx')) {
    const b = await readFile(join(vault, f.rel))
    if (f.ext === 'png') expect([...b.subarray(0, 4)]).toEqual([137, 80, 78, 71])
    else {
      const text = b.toString('latin1')
      expect(text.startsWith('%PDF-1.4')).toBe(true)
      // the xref offset points at the xref table, so a PDF reader can open it
      expect(text.slice(Number(/startxref\n(\d+)/.exec(text)![1]), Number(/startxref\n(\d+)/.exec(text)![1]) + 4)).toBe('xref')
    }
  }
  expect(new Set(list.map(f => new Date(f.mtimeMs).toDateString())).size).toBeGreaterThan(10)
})
