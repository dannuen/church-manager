// Plan 3 Task 4: the fake church has the list files and people with statuses. Fake data in os.tmpdir() only.
import { mkdtemp, rm, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t64-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

test('the fake church has the 4 list files, and every person a status in roughly the planned mix', async () => {
  const pkg = await makeFakeChurch(dir, { people: 1000 })
  const lists = await readdir(join(pkg, 'Vault', 'Danh sách'))
  expect(lists.sort()).toEqual(['Chức vụ.md', 'Loại thăm.md', 'Trạng thái.md', 'Vai trò gia đình.md'].sort())
  const files = await readdir(join(pkg, 'Vault', 'Người'))
  expect(files.length).toBe(1000)
  const names = new Set(files.map(f => f.slice(0, -3)))
  const count: Record<string, number> = {}
  let baptized = 0, believers = 0
  for (const f of files) {
    const { data } = parseNote(await readFile(join(pkg, 'Vault', 'Người', f), 'utf8'))
    const tt = data.trang_thai as { ten: string; tu: string; den?: string }[]
    const open = tt.filter(e => !e.den)
    expect(open.length).toBe(1) // exactly one current status
    const cur = open[0].ten
    count[cur] = (count[cur] ?? 0) + 1
    if (cur === 'Tín hữu' || cur === 'Tân tín hữu') {
      believers++
      if ((data.moc as { loai: string }[] | undefined)?.some(m => m.loai === 'Báp-têm')) baptized++
    }
    if (cur === 'Thân hữu') expect(names.has(String(data.nguoi_phu_trach).slice(2, -2))).toBe(true)
  }
  expect(count['Tín hữu']).toBeGreaterThan(620); expect(count['Tín hữu']).toBeLessThan(780)
  expect(count['Thân hữu']).toBeGreaterThan(60)
  expect(count['Khách']).toBeGreaterThan(25)
  expect(count['Tân tín hữu']).toBeGreaterThan(50)
  expect(baptized / believers).toBeGreaterThan(0.25); expect(baptized / believers).toBeLessThan(0.35)
}, 30_000) // 1,000 real files: ~2 s alone, over 5 s when other test files share the disk (as bridge.test.ts, T-70 finding 4)
