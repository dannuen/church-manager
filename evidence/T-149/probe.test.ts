// T-149 reviewer probe: ministry changes on hand-edited person files through the real writer. Temp folder only.
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote } from '../../src/main/writer'
import { leaveMinistry, setRole, moveMinistry, joinMinistry, membersOf, parseMinistry, currentMinistries } from '../../src/core/ministries'

const now = new Date(2026, 11, 3, 9, 30)
let dir: string, store: VaultStore
const REL = 'Người/An.md'
async function setup(text: string) {
  dir = await mkdtemp(join(tmpdir(), 'cm-t149-'))
  for (const f of ['Người', 'Ban ngành', '_log']) await mkdir(join(dir, f))
  await writeFile(join(dir, REL), text)
  store = new VaultStore(dir); await store.load()
}
afterEach(() => rm(dir, { recursive: true, force: true }))
const run = async (change: (d: any) => any, log = 'x') => {
  const f = store.get(REL)!
  const r = await saveNote(store, REL, change(f.note!.data), f.note!.body, log, f.mtimeMs, now).catch(e => 'ERR ' + e.message)
  return { r, text: await readFile(join(dir, REL), 'utf8') }
}
const lostLines = (before: string, after: string, touched: RegExp) => before.split(/\r?\n/).filter(l => !touched.test(l) && !after.split(/\r?\n/).includes(l))

const RICH = ['---', 'ho_ten: An', '# a comment', 'la_gi: giữ lại', 'ban_nganh:', '  - ten: "[[Thiếu nhi]]"', '    tu: 2015', '    den: 2021-01', '    ghi: cũ # note', '  - "[[Bare]]"', '  - ten: "[[Thiếu niên]]"', '    vai: Thư ký', '    tu: 2021-01', '    la: x', 'sau: 1', '---', 'Thân bài', ''].join('\r\n')

test('Rời ban on a CRLF hand-edited file: only den is added', async () => {
  await setup(RICH)
  const { r, text } = await run(d => leaveMinistry(d, 'Thiếu niên', '2026-12'), 'An rời')
  console.log('LEAVE', r, JSON.stringify(text))
  expect(r).toBe('written')
  expect(lostLines(RICH, text, /^$/)).toEqual([])
  expect(text.replace(/\r\n/g, '').includes('\n')).toBe(false)
  expect(text).toContain('den: 2026-12')
  expect(await readFile(join(dir, '_log/2026-12.md'), 'utf8')).toContain('An rời')
})
test('Đổi vai trò keeps the old entry', async () => {
  await setup(RICH)
  const { r, text } = await run(d => setRole(d, 'Thiếu niên', 'Phó ban', '2026-12'))
  console.log('ROLE', r, JSON.stringify(text))
  expect(r).toBe('written'); expect(lostLines(RICH, text, /^$/)).toEqual([])
  expect(text).toContain('vai: Thư ký'); expect(text).toContain('vai: Phó ban')
})
test('Chuyển keeps every line', async () => {
  await setup(RICH)
  const { r, text } = await run(d => moveMinistry(d, 'Thiếu niên', 'Thanh niên', '2026-12'))
  console.log('MOVE', r, JSON.stringify(text))
  expect(r).toBe('written'); expect(lostLines(RICH, text, /^$/)).toEqual([])
  expect(currentMinistries(store.get(REL)!.note!.data).map(c => c.ministry)).toEqual(['Thanh niên'])
})
test('scalar ban_nganh, then Rời ban', async () => {
  const t = '---\nho_ten: An\nban_nganh: "[[Thiếu niên]]"\nsau: 1\n---\n'
  await setup(t)
  const { r, text } = await run(d => leaveMinistry(d, 'Thiếu niên', '2026-12'))
  console.log('SCALAR', r, JSON.stringify(text))
  expect(text).toContain('Thiếu niên'); expect(text).toContain('sau: 1')
})
test('no ban_nganh: join adds it last', async () => {
  const t = '---\nho_ten: An\nsau: 1\n---\nBody\n'
  await setup(t)
  const { r, text } = await run(d => joinMinistry(d, 'Thiếu niên', '', '2026-12'))
  console.log('JOIN', r, JSON.stringify(text))
  expect(r).toBe('written'); expect(text.startsWith('---\nho_ten: An\nsau: 1\nban_nganh:')).toBe(true); expect(text.endsWith('---\nBody\n')).toBe(true)
})
test('path link, alias link, NFD link and plain text all count as the ministry', async () => {
  const m = parseMinistry({ rel: 'Ban ngành/Thiếu niên.md', name: 'Thiếu niên', data: { loai: 'tuoi', tuoi_tu: 12, tuoi_den: 17 }, body: '', mtimeMs: 1 } as any)
  const person = (ten: string) => ({ rec: { rel: 'Người/A.md', name: 'A', data: { ban_nganh: [{ ten }] }, body: '', mtimeMs: 1 } } as any)
  const res = ['[[Ban ngành/Thiếu niên]]', '[[Thiếu niên|TN]]', '[[' + 'Thiếu niên'.normalize('NFD') + ']]', 'Thiếu niên'].map(t => membersOf(m, [person(t)]).length)
  console.log('LINKFORMS', res)
})
test('stale mtime is refused, file untouched', async () => {
  await setup(RICH)
  const f = store.get(REL)!
  await expect(saveNote(store, REL, leaveMinistry(f.note!.data, 'Thiếu niên', '2026-12'), f.note!.body, 'x', f.mtimeMs - 5, now)).rejects.toThrow('note_changed')
  expect(await readFile(join(dir, REL), 'utf8')).toBe(RICH)
})
