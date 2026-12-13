import { mkdtemp, mkdir, writeFile, readFile, rm, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { watchVault } from '../../src/main/watch'

type Diff = { added: string[]; changed: string[]; removed: string[] }
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const pad = (n: number) => String(n).padStart(2, '0')
const logRel = () => { const d = new Date(); return `_log/${d.getFullYear()}-${pad(d.getMonth() + 1)}.md` }

let dir: string, store: VaultStore, stop: () => void
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-watch-'))
  await mkdir(join(dir, 'Người'), { recursive: true })
  await mkdir(join(dir, '.git'), { recursive: true })
  await writeFile(join(dir, 'Người', 'Lê Văn An.md'), '---\nho_ten: Lê Văn An\n---\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(async () => { stop?.(); await rm(dir, { recursive: true, force: true }) })

test('a burst of 200 new files gives one refresh with 200 added', async () => {
  const calls: Diff[] = []
  stop = watchVault(store, d => calls.push(d))
  await Promise.all(Array.from({ length: 200 }, (_, i) => writeFile(join(dir, 'Người', `Người ${i}.md`), `---\nho_ten: Người ${i}\n---\n`)))
  // T-261: wait for the refresh, then 1 s more for a second one. A fixed 1 s wait missed the refresh when the full suite
  // starved the PC (the commit hook of T-261 saw 0 refreshes).
  while (!calls.length) await sleep(50)
  await sleep(1000)
  expect(calls).toHaveLength(1)
  expect(calls[0].added).toHaveLength(200)
  expect(store.list('Người')).toHaveLength(201)
})

test('an outside new file is seen within 2 s and logged once', async () => {
  const calls: Diff[] = []
  let seenAt = 0
  stop = watchVault(store, d => { calls.push(d); seenAt = Date.now() })
  const t0 = Date.now()
  await writeFile(join(dir, 'Người', 'Trần Thị Mai.md'), '---\nho_ten: Trần Thị Mai\n---\n')
  while (!seenAt && Date.now() - t0 < 2000) await sleep(20)
  console.log(`watcher delay: ${seenAt - t0} ms`)
  expect(seenAt).toBeGreaterThan(0)
  expect(seenAt - t0).toBeLessThan(2000)
  expect(calls[0]).toEqual({ added: ['Người/Trần Thị Mai.md'], changed: [], removed: [] })
  await sleep(600) // the log write itself must not cause a second change or line
  expect(calls).toHaveLength(1)
  const log = await readFile(join(dir, logRel()), 'utf8')
  expect(log.match(/Sửa ngoài ứng dụng: \[\[Trần Thị Mai\]\]/g)).toHaveLength(1)
})

test('an outside edit is logged; a delete is reported; .git and .tmp are ignored', async () => {
  const calls: Diff[] = []
  stop = watchVault(store, d => calls.push(d))
  await writeFile(join(dir, 'Người', 'Lê Văn An.md'), '---\nho_ten: Lê Văn An\ngioi_tinh: nam\n---\n')
  // Waits until seen, up to 5 s, not a fixed 800 ms: during the whole suite the delete below took longer (T-385).
  await vi.waitFor(() => expect(calls).toEqual([{ added: [], changed: ['Người/Lê Văn An.md'], removed: [] }]), { timeout: 5000 })
  expect(await readFile(join(dir, logRel()), 'utf8')).toMatch(/Sửa ngoài ứng dụng: \[\[Lê Văn An\]\]/)

  await unlink(join(dir, 'Người', 'Lê Văn An.md'))
  await vi.waitFor(() => expect(calls[1]).toEqual({ added: [], changed: [], removed: ['Người/Lê Văn An.md'] }), { timeout: 5000 })
  expect(store.get('Người/Lê Văn An.md')).toBeUndefined()

  await writeFile(join(dir, '.git', 'index'), 'x')
  await writeFile(join(dir, 'Người', 'x.md.tmp'), 'x')
  await sleep(800)
  expect(calls).toHaveLength(2)
})

test('stop ends watching', async () => {
  const calls: Diff[] = []
  stop = watchVault(store, d => calls.push(d))
  stop()
  await writeFile(join(dir, 'Người', 'Sau.md'), '---\nho_ten: Sau\n---\n')
  await sleep(600)
  expect(calls).toHaveLength(0)
})
