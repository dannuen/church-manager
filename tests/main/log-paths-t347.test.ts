// T-347 (final pass 3), fixed in T-348: writeMany log memory after T-345. Fake data, temp folder (deleted in afterEach). No app is started.
import { mkdtemp, mkdir, writeFile, readFile, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeMany, listNotes } from '../../src/main/writer'
import { joinOnce, currentMinistries } from '../../src/core/ministries'

const now = new Date(2026, 10, 28, 9, 30)
let dir: string, store: VaultStore
const logLines = () => readFile(join(dir, '_log/2026-11.md'), 'utf8').then(t => t.split('\n').filter(Boolean), () => [] as string[])
const person = (n: string) => `---\nho_ten: ${n}\ngioi_tinh: nam\n---\n`
const recs = () => listNotes(store, 'Người')
const NAMES = ['P1', 'P2', 'P3']
const batchOf = (names: string[], ban: string) => names.map(n => recs().find(r => r.name === n)!).map(r => ({ rel: r.rel, data: joinOnce(r.data, ban, '', '2026-11'), body: r.body, mtimeMs: r.mtimeMs }))
const text = (names: string[], ban: string) => `Thêm ${names.length} người vào [[${ban}]]: ${names.map(n => `[[${n}]]`).join(', ')}`
const LOGTEXT = text(NAMES, 'Thiếu niên')
const batch = () => batchOf(NAMES, 'Thiếu niên')
const inBan = (n: string, ban = 'Thiếu niên') => currentMinistries(recs().find(r => r.name === n)!.data).some(x => x.ministry === ban)
const file = (n: string) => join(dir, 'Người', `${n}.md`)
const batchLines = async (t = LOGTEXT) => (await logLines()).filter(l => l.endsWith(t))
// A stop: the named file is read-only while the batch runs.
async function stopped(n: string, items: () => any[], t: string) {
  await chmod(file(n), 0o444)
  try { expect((await writeMany(store, items(), t, now).catch(e => e)).message).toBe('note_locked') }
  finally { await chmod(file(n), 0o666) }
  await store.refresh()
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t347-'))
  await mkdir(join(dir, 'Người'))
  for (const n of NAMES) await writeFile(file(n), person(n))
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))
const win = process.platform === 'win32'

test.skipIf(!win)('A: stop at the first file logs nothing; the save after logs one line', async () => {
  await stopped('P1', batch, LOGTEXT)
  expect(await logLines()).toHaveLength(0)
  expect(NAMES.map(n => inBan(n))).toEqual([false, false, false])
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(3)
  expect(await logLines()).toHaveLength(1)
})

test.skipIf(!win)('B: stop at P2, resend stops at P3, resend finishes: one line in total', async () => {
  await stopped('P2', batch, LOGTEXT)
  await stopped('P3', batch, LOGTEXT)
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(1)
  await store.refresh()
  expect(NAMES.map(n => inBan(n))).toEqual([true, true, true])
  expect(await logLines()).toHaveLength(1)
})

test.skipIf(!win)('C: stop at P2, P3 changed outside and changed back, resend: one batch line, P3 written once', async () => {
  await stopped('P2', batch, LOGTEXT)
  await writeFile(file('P3'), person('P3') + 'ghi chú\n'); await store.refresh()
  await writeFile(file('P3'), person('P3')); await store.refresh()
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(2)
  await store.refresh()
  expect(NAMES.map(n => inBan(n))).toEqual([true, true, true])
  expect(await batchLines()).toHaveLength(1)
})

test.skipIf(!win)('D: two different batches stopped in a row, then each resent: one line each', async () => {
  const X = ['P1', 'P2'], Y = ['P1', 'P3'], tx = text(X, 'Thiếu niên'), ty = text(Y, 'Nam giới')
  await stopped('P2', () => batchOf(X, 'Thiếu niên'), tx)
  await stopped('P3', () => batchOf(Y, 'Nam giới'), ty)
  expect(await logLines()).toHaveLength(2)
  expect(await writeMany(store, batchOf(Y, 'Nam giới'), ty, now)).toBe(1)
  await store.refresh()
  expect(await writeMany(store, batchOf(X, 'Thiếu niên'), tx, now)).toBe(1)
  await store.refresh()
  expect(await batchLines(tx)).toHaveLength(1)
  expect(await batchLines(ty)).toHaveLength(1)
  expect(await logLines()).toHaveLength(2)
  expect([inBan('P1'), inBan('P2'), inBan('P1', 'Nam giới'), inBan('P3', 'Nam giới')]).toEqual([true, true, true, true])
})

test.skipIf(!win)('E: two batches stopped in a row that share a left note: the second resend writes a changed note, so it logs', async () => {
  const X = ['P1', 'P2', 'P3'], Y = ['P1', 'P3'], tx = text(X, 'Thiếu niên'), ty = text(Y, 'Nam giới')
  await stopped('P2', () => batchOf(X, 'Thiếu niên'), tx) // left: P2, P3
  await stopped('P3', () => batchOf(Y, 'Nam giới'), ty) // left: P3
  expect(await writeMany(store, batchOf(Y, 'Nam giới'), ty, now)).toBe(1) // P3 changed by Y
  await store.refresh()
  expect(await writeMany(store, batchOf(X, 'Thiếu niên'), tx, now)).toBe(2)
  expect(await batchLines(ty)).toHaveLength(1)
  expect((await batchLines(tx)).length).toBeGreaterThanOrEqual(1) // 2 is allowed: P3 was changed in between
})

// F: the memory of the first stop is kept when the resend stops again. A note the resend wrote (P2) and that is then
// put back outside the app (its old text again) is written a second time by the next resend. Does that write get a line?
test.skipIf(!win)('F: stop at P2, resend writes P2 and stops at P3, P2 put back outside, resend: P2 joining again has a line', async () => {
  await stopped('P2', batch, LOGTEXT) // P1 written, line 1; left P2, P3
  await stopped('P3', batch, LOGTEXT) // P2 written (covered by line 1); stops at P3
  expect(inBan('P2')).toBe(true)
  expect(await batchLines()).toHaveLength(1)
  await writeFile(file('P2'), person('P2')); await store.refresh() // put back in Obsidian or by git
  expect(inBan('P2')).toBe(false)
  expect(await writeMany(store, batch(), LOGTEXT, now)).toBe(2) // P2 (second time) and P3 are written
  await store.refresh()
  expect(NAMES.map(n => inBan(n))).toEqual([true, true, true])
  console.log((await logLines()).join('\n'))
  expect(await batchLines()).toHaveLength(2) // the app wrote P2 twice: line 1 covers the first write only
})
