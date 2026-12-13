// T-33: T-29 probes P6-P9 as real tests, plus a failed log write kept for the next refresh. Fake data, os.tmpdir() only.
import { mkdtemp, mkdir, writeFile, readFile, rm, rename } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { watchVault } from '../../src/main/watch'
import { writeNote, renameNote } from '../../src/main/writer'
import { expectFast } from '../timing'

type Diff = { added: string[]; changed: string[]; removed: string[] }
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const pad = (n: number) => String(n).padStart(2, '0')
const logRel = () => { const d = new Date(); return `_log/${d.getFullYear()}-${pad(d.getMonth() + 1)}.md` }
const person = (n: string) => `---\nho_ten: ${n}\n---\n`
const readLog = () => readFile(join(dir, logRel()), 'utf8').catch(() => '')
const outside = (log: string) => log.split('\n').filter(l => l.includes('Sửa ngoài ứng dụng'))

let dir: string, store: VaultStore, stop: (() => void) | undefined
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t29-'))
  expect(dir).not.toMatch(/OneDrive/i)
  await mkdir(join(dir, 'Người'), { recursive: true })
  await writeFile(join(dir, 'Người', 'Lê Văn An.md'), person('Lê Văn An'))
  await writeFile(join(dir, 'Người', 'Bạn.md'), '---\nho_ten: Bạn\n---\nBạn của [[Lê Văn An]]\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(async () => { stop?.(); stop = undefined; await sleep(50); await rm(dir, { recursive: true, force: true }) })

test('P6 no onChange after stop() (stop called while the log line is being written)', async () => {
  const calls: Diff[] = []
  const put = store.put.bind(store)
  store.put = async (rel: string, raw: string) => { stop?.(); return put(rel, raw) } // the app stops watching at this moment
  stop = watchVault(store, d => calls.push(d), 50)
  await writeFile(join(dir, 'Người', 'Sau.md'), person('Sau'))
  await sleep(800)
  console.log('P6 calls after stop: ' + JSON.stringify(calls))
  expect(calls).toHaveLength(0)
})

test('P7 an outside change is seen within 2 s even when other files keep changing', async () => {
  const calls: Diff[] = []
  let seenAt = 0
  stop = watchVault(store, d => { calls.push(d); seenAt ||= Date.now() })
  const t0 = Date.now()
  await writeFile(join(dir, 'Người', 'Trần Thị Mai.md'), person('Trần Thị Mai'))
  // another program keeps writing a non-note file in the vault every 150 ms for 7 s (was 4 s: a busy PC saw the change at
  // 4056 ms, T-384). A watcher that waits for quiet sees it only after the writes stop, at 7 s + 300 ms, so this still fails.
  while (Date.now() - t0 < 7000) { await writeFile(join(dir, 'busy.dat'), String(Date.now())); await sleep(150) }
  await sleep(800)
  console.log(`P7 first onChange after ${seenAt ? seenAt - t0 : 'never'} ms`)
  expect(seenAt).toBeGreaterThan(0)
  expect(seenAt - t0).toBeLessThan(7000) // seen while the other file was still changing
  expectFast(seenAt - t0, 2000, 'P7 outside change seen') // a busy PC took 2007 and 2056 ms
})

test('P8 an outside edit 1 s after the app wrote the same note is logged', async () => {
  const calls: Diff[] = []
  stop = watchVault(store, d => calls.push(d))
  await writeNote(store, 'Người/Lê Văn An.md', { ho_ten: 'Lê Văn An', gioi_tinh: 'nam' }, '', 'Sửa [[Lê Văn An]]')
  await sleep(1000)
  await writeFile(join(dir, 'Người', 'Lê Văn An.md'), '---\nho_ten: Lê Văn An\ngioi_tinh: nữ\n---\n') // e.g. Obsidian
  await sleep(900)
  console.log('P8 calls: ' + JSON.stringify(calls) + '\nP8 log:\n' + await readLog())
  expect(calls).toEqual([{ added: [], changed: ['Người/Lê Văn An.md'], removed: [] }])
  expect(outside(await readLog())).toHaveLength(1)
})

test('P9 a refresh that fails once is tried again without a new file event', async () => {
  const calls: Diff[] = []
  const real = store.refresh.bind(store)
  let n = 0
  store.refresh = async () => { if (n++ === 0) throw Object.assign(new Error('EBUSY: folder busy'), { code: 'EBUSY' }); return real() }
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  stop = watchVault(store, d => calls.push(d), 100)
  await writeFile(join(dir, 'Người', 'A.md'), person('A'))
  await sleep(2000)
  spy.mockRestore()
  console.log('P9 refresh tries: ' + n + ' calls: ' + JSON.stringify(calls))
  expect(calls.flatMap(c => c.added)).toEqual(['Người/A.md'])
})

test('a log write that fails is kept and written by a later refresh', async () => {
  await mkdir(join(dir, logRel()), { recursive: true }) // a folder where the log file should be: the log write fails
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  stop = watchVault(store, () => {}, 50)
  await writeFile(join(dir, 'Người', 'A.md'), person('A'))
  await sleep(600)
  await rm(join(dir, logRel()), { recursive: true })
  await writeFile(join(dir, 'Người', 'B.md'), person('B'))
  await sleep(900)
  spy.mockRestore()
  expect(outside(await readLog()).map(l => l.replace(/^.*· /, '')).sort()).toEqual(['Sửa ngoài ứng dụng: [[A]]', 'Sửa ngoài ứng dụng: [[B]]'])
})
