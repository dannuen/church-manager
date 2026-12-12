// T-345 (from the T-344 replay): a left note changed between the stop and Thử lại gets a new log line. Fake data, temp folder.
// Question: Thêm tất cả [P1, P2, P3] stops at P2 (one line logged; P2 and P3 are "left"). While "Thử lại" still shows,
// the pastor adds P3 with Thêm người (own line) and takes P3 out with Rời ban (own line). Then Thử lại.
// Thử lại writes P2 and P3 again. Does P3's second join get a log line? (CONSTITUTION 12; T-342's own stated risk.)
import { mkdtemp, mkdir, writeFile, readFile, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, writeMany, listNotes } from '../../src/main/writer'
import { joinOnce, joinMinistry, leaveMinistry, currentMinistries } from '../../src/core/ministries'

const now = new Date(2026, 10, 28, 9, 30)
let dir: string, store: VaultStore
const logLines = () => readFile(join(dir, '_log/2026-11.md'), 'utf8').then(t => t.split('\n').filter(Boolean), () => [] as string[])
const person = (n: string) => `---\nho_ten: ${n}\ngioi_tinh: nam\n---\n`
const recs = () => listNotes(store, 'Người')
const NAMES = ['P1', 'P2', 'P3']
// MinistryPage.runBatch: the fixed names, each built with joinOnce from the newest copy.
const batch = () => NAMES.map(n => recs().find(r => r.name === n)!).map(r => ({ rel: r.rel, data: joinOnce(r.data, 'Thiếu niên', '', '2026-11'), body: r.body, mtimeMs: r.mtimeMs }))
const LOGTEXT = 'Thêm 3 người vào [[Thiếu niên]]: [[P1]], [[P2]], [[P3]]'
const inBan = (n: string) => currentMinistries(recs().find(r => r.name === n)!.data).some(x => x.ministry === 'Thiếu niên')

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t345-'))
  await mkdir(join(dir, 'Người'))
  for (const n of NAMES) await writeFile(join(dir, 'Người', `${n}.md`), person(n))
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

test.skipIf(process.platform !== 'win32')('stop at P2, P3 added and removed by hand, Thử lại: P3 joining again has a log line', async () => {
  await chmod(join(dir, 'Người/P2.md'), 0o444)
  try { expect((await writeMany(store, batch(), LOGTEXT, now).catch(e => e)).message).toBe('note_locked') }
  finally { await chmod(join(dir, 'Người/P2.md'), 0o666) }
  await store.refresh()
  expect(await logLines()).toHaveLength(1) // P1 is in; P2, P3 are left

  // Thêm người: P3 (MinistryPage.addPerson), then Rời ban: P3 (MinistryPage.leave). Thử lại is still on screen.
  let p3 = recs().find(r => r.name === 'P3')!
  await saveNote(store, p3.rel, joinMinistry(p3.data, 'Thiếu niên', '', '2026-11'), p3.body, 'Thêm [[P3]] vào [[Thiếu niên]]', p3.mtimeMs, now)
  await store.refresh()
  p3 = recs().find(r => r.name === 'P3')!
  await saveNote(store, p3.rel, leaveMinistry(p3.data, 'Thiếu niên', '2026-11'), p3.body, '[[P3]] rời [[Thiếu niên]]', p3.mtimeMs, now)
  await store.refresh()
  expect(await logLines()).toHaveLength(3)
  expect(inBan('P3')).toBe(false)

  // Thử lại: the same fixed batch.
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(2) // P2 and P3 are written
  await store.refresh()
  expect(NAMES.map(inBan)).toEqual([true, true, true])
  const lines = await logLines()

  // The last line about P3 says "rời" while P3 is in the ban: its second join must have a line.
  expect(lines).toHaveLength(4)
})

// Control: a true resend (nothing done in between) keeps ONE line in total.
test.skipIf(process.platform !== 'win32')('control: stop at P2, Thử lại with nothing in between: one line in total', async () => {
  await chmod(join(dir, 'Người/P2.md'), 0o444)
  try { expect((await writeMany(store, batch(), LOGTEXT, now).catch(e => e)).message).toBe('note_locked') }
  finally { await chmod(join(dir, 'Người/P2.md'), 0o666) }
  await store.refresh()
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(2)
  expect(await logLines()).toHaveLength(1)
})
