// T-342 (from the T-335 Reviewer probe). Fake data only, temp folder.
// Question: after a Thêm gia đình batch stops part-way (one line logged) and the pastor presses Huỷ,
// does the SAME batch saved later (after one family left again) still write its log line? (CONSTITUTION 12)
import { mkdtemp, mkdir, writeFile, readFile, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, writeMany, listNotes } from '../../src/main/writer'
import { joinChiPhai, leaveChiPhai, parseFamily } from '../../src/core/families'

const now = new Date(2026, 10, 28, 9, 30)
let dir: string, store: VaultStore
const logLines = () => readFile(join(dir, '_log/2026-11.md'), 'utf8').then(t => t.split('\n').filter(Boolean), () => [] as string[])
const fam = (n: string) => `---\nten: ${n}\nchi_phai: []\nthanh_vien:\n  - nguoi: "[[P ${n}]]"\n    vai: Chủ hộ\n---\n`
const recs = () => listNotes(store, 'Gia đình')
const batch = () => recs().map(r => ({ rel: r.rel, data: joinChiPhai(r.data, 'Chi phái 1', '2026-11'), body: r.body, mtimeMs: r.mtimeMs }))
const LOGTEXT = 'Thêm 2 gia đình vào [[Chi phái 1]]: [[A]], [[B]]'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t335-'))
  await mkdir(join(dir, 'Gia đình'))
  await writeFile(join(dir, 'Gia đình', 'A.md'), fam('A'))
  await writeFile(join(dir, 'Gia đình', 'B.md'), fam('B'))
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test.skipIf(process.platform !== 'win32')('part-way stop, Huỷ, A leaves, the same batch again: every change has a log line', async () => {
  await chmod(join(dir, 'Gia đình/B.md'), 0o444)
  try { expect((await writeMany(store, batch(), LOGTEXT, now).catch(e => e)).message).toBe('note_locked') }
  finally { await chmod(join(dir, 'Gia đình/B.md'), 0o666) }
  await store.refresh()
  expect(await logLines()).toHaveLength(1) // A is in, B is not; one line

  // The pastor presses Huỷ, then Bỏ khỏi Chi phái on A.
  const a = recs().find(r => r.name === 'A')!
  expect(parseFamily(a).chiPhai).toBe('Chi phái 1')
  await saveNote(store, a.rel, leaveChiPhai(a.data, 'Chi phái 1', '2026-11'), a.body, '[[A]] rời [[Chi phái 1]]', a.mtimeMs, now)
  await store.refresh()
  expect(await logLines()).toHaveLength(2)

  // Later: Thêm gia đình again, the same two ticks.
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(2) // both files are written
  await store.refresh()
  expect(recs().map(r => parseFamily(r).chiPhai)).toEqual(['Chi phái 1', 'Chi phái 1'])
  const lines = await logLines()
  expect(lines).toHaveLength(3) // the second "Thêm 2 gia đình" must be logged
})
