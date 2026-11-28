// T-29 Reviewer probes for src/main/watch.ts (commit c3d866b). Fake data, os.tmpdir() only.
import { mkdtemp, mkdir, writeFile, readFile, rm, rename } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { watchVault } from '../../src/main/watch'
import { writeNote, renameNote } from '../../src/main/writer'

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

test('P1 own writeNote and renameNote are not logged as outside edits', async () => {
  const calls: Diff[] = []
  stop = watchVault(store, d => calls.push(d))
  await writeNote(store, 'Người/Lê Văn An.md', { ho_ten: 'Lê Văn An', gioi_tinh: 'nam' }, '', 'Sửa [[Lê Văn An]]')
  await writeNote(store, 'Người/Mới.md', { ho_ten: 'Mới' }, '', 'Thêm [[Mới]]')
  await sleep(800)
  await renameNote(store, 'Người/Lê Văn An.md', 'Người/Lê Văn Ân.md')
  await sleep(1200)
  const log = await readLog()
  console.log('P1 log:\n' + log + 'P1 onChange calls: ' + JSON.stringify(calls))
  expect(outside(log)).toEqual([])
  expect(calls).toEqual([])
})

test('P2 own writes racing with running refreshes: no outside line for them, each outside file logged once', async () => {
  for (let i = 0; i < 300; i++) await writeFile(join(dir, 'Người', `Cũ ${i}.md`), person(`Cũ ${i}`))
  await store.load()
  stop = watchVault(store, () => {}, 30)
  for (let i = 0; i < 40; i++) {
    await writeFile(join(dir, 'Người', `Ngoài ${i}.md`), person(`Ngoài ${i}`)) // outside
    await writeNote(store, `Người/Cũ ${i}.md`, { ho_ten: `Cũ ${i}`, gioi_tinh: 'nam' }, '', `Sửa [[Cũ ${i}]]`) // own
    await sleep(15)
  }
  await sleep(1500)
  const lines = outside(await readLog())
  const own = lines.filter(l => l.includes('[[Cũ '))
  const names = lines.map(l => l.replace(/^.*\[\[(.*)\]\].*$/, '$1')).sort()
  console.log(`P2 outside lines: ${lines.length}, about own writes: ${own.length}`)
  expect(own).toEqual([])
  expect(names).toEqual(Array.from({ length: 40 }, (_, i) => `Ngoài ${i}`).sort())
})

test('P3 a 200-file burst gives exactly 200 log lines, none twice', async () => {
  stop = watchVault(store, () => {})
  await Promise.all(Array.from({ length: 200 }, (_, i) => writeFile(join(dir, 'Người', `Người ${i}.md`), person(`Người ${i}`))))
  await sleep(1500)
  const lines = outside(await readLog())
  expect(lines).toHaveLength(200)
  expect(new Set(lines.map(l => l.replace(/^.*\[\[/, ''))).size).toBe(200)
})

test('P4 a file added while a refresh is running is still picked up', async () => {
  const calls: Diff[] = []
  const real = store.refresh.bind(store)
  let n = 0
  store.refresh = async () => { n++; const d = await real(); await sleep(700); return d } // slow refresh
  stop = watchVault(store, d => calls.push(d), 100)
  await writeFile(join(dir, 'Người', 'A.md'), person('A'))
  await sleep(400) // refresh 1 has walked and is still "running"
  await writeFile(join(dir, 'Người', 'B.md'), person('B'))
  await sleep(2500)
  console.log('P4 refreshes: ' + n + ' calls: ' + JSON.stringify(calls))
  expect(calls.flatMap(c => c.added).sort()).toEqual(['Người/A.md', 'Người/B.md'])
  expect(outside(await readLog())).toHaveLength(2)
})

test('P5 an NFD file name from outside is logged once under its NFC name', async () => {
  stop = watchVault(store, () => {})
  await writeFile(join(dir, 'Người', 'Trần Thị Mai.md'.normalize('NFD')), person('Trần Thị Mai'))
  await sleep(900)
  expect(outside(await readLog()).map(l => l.replace(/^.*· /, ''))).toEqual(['Sửa ngoài ứng dụng: [[Trần Thị Mai]]'])
})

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
  // another program keeps writing a non-note file in the vault every 150 ms for 4 s
  while (Date.now() - t0 < 4000) { await writeFile(join(dir, 'busy.dat'), String(Date.now())); await sleep(150) }
  await sleep(800)
  console.log(`P7 first onChange after ${seenAt ? seenAt - t0 : 'never'} ms`)
  expect(seenAt).toBeGreaterThan(0)
  expect(seenAt - t0).toBeLessThan(2000)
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

test('P10 the vault folder vanishes: no crash, no unhandled error, stop() still works', async () => {
  const calls: Diff[] = []
  const errors: unknown[] = []
  const onErr = (e: unknown) => errors.push(e)
  process.on('uncaughtException', onErr); process.on('unhandledRejection', onErr)
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  stop = watchVault(store, d => calls.push(d), 100)
  const moved = dir + '-gone'
  let how = 'renamed'
  try { await rename(dir, moved) } catch (e: any) {
    how = 'rename refused: ' + e.code
    await rm(dir, { recursive: true, force: true }).then(() => { how += ', removed' }, (e2: any) => { how += ', rm refused: ' + e2.code })
  }
  await sleep(1200)
  const said = spy.mock.calls.map(c => `${c[0]} ${(c[1] as any)?.code ?? ''}`)
  spy.mockRestore()
  console.log(`P10 folder ${how}; console.error: ${JSON.stringify(said)}; onChange: ${JSON.stringify(calls)}; people still in memory: ${store.list('Người').length}`)
  expect(() => stop!()).not.toThrow()
  process.off('uncaughtException', onErr); process.off('unhandledRejection', onErr)
  await rm(moved, { recursive: true, force: true })
  expect(errors).toEqual([])
})
