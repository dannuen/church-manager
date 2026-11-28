import { mkdtemp, mkdir, writeFile, readFile, rm, rename, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { watchVault } from '../../src/main/watch'
import { writeNote } from '../../src/main/writer'
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const pad = (n: number) => String(n).padStart(2, '0')
const d0 = new Date()
const logRel = `_log/${d0.getFullYear()}-${pad(d0.getMonth() + 1)}.md`
const md = (n: string) => `---\nho_ten: ${n}\n---\nghi chú\n`
const out: string[] = []
const P = (s: string) => { out.push(s); console.log(s) }
async function main() {
  const dir = await mkdtemp(join(tmpdir(), 'cm-t30-'))
  P('temp ' + dir)
  const N = join(dir, 'Người')
  await mkdir(N, { recursive: true })
  for (const n of ['Lê Văn An', 'Trần Thị Bé', 'Nguyễn Hữu Đức']) await writeFile(join(N, n + '.md'), md(n))
  const store = new VaultStore(dir); await store.load()
  const calls: { t: number; d: any }[] = []
  let t0 = 0
  const stop = watchVault(store, d => calls.push({ t: Date.now() - t0, d }))
  const readLog = async () => readFile(join(dir, logRel), 'utf8').catch(() => '')
  const step = async (name: string, act: () => Promise<void>, wait = 1200) => {
    calls.length = 0; t0 = Date.now(); await act(); await sleep(wait)
    P(`${name}: refreshes=${calls.length} firstAt=${calls[0]?.t}ms diff=${JSON.stringify(calls.map(c => c.d))}`)
  }
  await step('add', () => writeFile(join(N, 'Phạm Mới.md'), md('Phạm Mới')))
  await step('edit', () => writeFile(join(N, 'Lê Văn An.md'), md('Lê Văn An') + 'sửa thêm\n'))
  await step('rename', () => rename(join(N, 'Trần Thị Bé.md'), join(N, 'Trần Thị Bé 2.md')))
  await step('delete', () => unlink(join(N, 'Nguyễn Hữu Đức.md')))
  let log = await readLog(); P('--- log after outside ops ---\n' + log)
  // own write
  const before = log
  await step('own write', async () => { await writeNote(store, 'Người/Phạm Mới.md', { ho_ten: 'Phạm Mới', sdt: '1' }, 'ghi chú\n', 'Sửa trong app') })
  log = await readLog(); P('--- log new lines after own write ---\n' + log.slice(before.length))
  P('own write logged as outside edit? ' + /Sửa ngoài ứng dụng: \[\[Phạm Mới\]\]/.test(log.slice(before.length)))
  // burst
  await step('burst 200', async () => { await Promise.all(Array.from({ length: 200 }, (_, i) => writeFile(join(N, `Burst ${i}.md`), md('Burst ' + i)))) }, 1500)
  // steady activity: write a file every 100ms for 4s, then a target edit; measure time from target edit to a refresh containing it
  calls.length = 0; t0 = Date.now()
  let busy = true
  const noise = (async () => { let i = 0; while (busy) { await writeFile(join(N, 'noise.md'), md('noise') + (i++)); await sleep(100) } })()
  await sleep(1000)
  const tEdit = Date.now() - t0
  await writeFile(join(N, 'Lê Văn An.md'), md('Lê Văn An') + 'giữa ồn\n')
  await sleep(3000); busy = false; await noise
  const hit = calls.find(c => c.t >= tEdit && c.d.changed.includes('Người/Lê Văn An.md'))
  P(`steady: refreshes=${calls.length}; target edit at ${tEdit}ms seen at ${hit?.t}ms => latency ${hit ? hit.t - tEdit : 'NOT SEEN'}ms; max gap between refreshes ${Math.max(...calls.map((c, i) => c.t - (calls[i - 1]?.t ?? 0)))}ms`)
  await sleep(1000)
  // stop
  stop(); calls.length = 0
  const logBefore = await readLog()
  await writeFile(join(N, 'After Stop.md'), md('After Stop')); await writeFile(join(N, 'Lê Văn An.md'), 'x'); await sleep(1500)
  P(`after stop: refreshes=${calls.length}, log changed=${(await readLog()) !== logBefore}`)
  P('--- outside-edit line count ---'); P(String((log.match(/Sửa ngoài ứng dụng/g) || []).length))
  await writeFile(join(__dirname, 'probe-output.txt'), out.join('\n') + '\n\n--- full log ---\n' + await readLog())
  await rm(dir, { recursive: true, force: true }); P('removed ' + dir)
}
main().catch(e => { console.error(e); process.exit(1) })
