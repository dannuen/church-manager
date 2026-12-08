// T-33: T-32 probes R2b and R6a as real tests: a rename that cannot fix a link keeps going and a retry finishes it. Every file lives in a fresh temp folder under os.tmpdir() (rule 13). Fake data only.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, stat, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'

const now = new Date(2026, 10, 28, 9, 5)
let top: string, dir: string
let store: VaultStore
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFile(p(rel), 'utf8')
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const B = '---\nho_ten: Lê Thị B\n---\n'
const OLD = 'Người/Lê Thị B.md', NEW = 'Người/Lê Thị Bình.md'
const HOUSES = ['Nhà 1', 'Nhà 2', 'Nhà 3']
const LOG = '_log/2026-11.md'
const run = (a = OLD, b = NEW) => renameNote(store, a, b, now).then(c => 'ok:' + c.length, (e: any) => String(e.code ?? e.message))

async function tree(d = dir, pre = ''): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(d, { withFileTypes: true })) {
    const rel = pre + e.name
    if (e.isDirectory()) out.push(rel + '/', ...await tree(join(d, e.name), rel + '/')); else out.push(rel)
  }
  return out.sort()
}
// Every file with its bytes, to prove "nothing changed".
async function snap(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const f of await tree()) if (!f.endsWith('/')) out[f] = (await readFile(p(f))).toString('hex')
  return out
}
async function dead(): Promise<number> {
  const moved = await exists(p(NEW))
  const texts = await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))
  return texts.filter(t => t.includes(moved ? '[[Lê Thị B]]' : '[[Lê Thị Bình]]')).length
}
async function three() {
  for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n')
  await store.load()
}
// Another program holds the file. share: what it still lets others do ('Read', 'ReadWrite' = no delete or replace, 'None').
async function lock(abs: string, share: string): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read',$env:CM_SHARE); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs, CM_SHARE: share }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t32-'))
  dir = join(top, 'Vault')
  await mkdir(dir); await mkdir(p('Người')); await mkdir(p('Gia đình'))
  await writeFile(p(OLD), B)
  store = new VaultStore(dir)
})
afterEach(async () => {
  for (const f of await tree().catch(() => [])) if (!f.endsWith('/')) await chmod(p(f), 0o666).catch(() => {})
  await rm(top, { recursive: true, force: true })
})

// Windows only: there a held or read-only file cannot be replaced; a Mac replaces it, so the case does not exist.
test.skipIf(process.platform !== 'win32')('R2b a backlink note held with share ReadWrite (write allowed, replace refused): no dead links, or a retry finishes the job', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const first = await run()
  const moved = await exists(p(NEW))
  await release()
  const afterFirst = await dead()
  const retry = afterFirst ? await run() : 'not needed'
  const r = { first, moved, afterFirst, retry, afterRetry: await dead() }
  console.log('R2b', r)
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
// The lock is injected right after the file moved (the store re-reads the new name there).
async function halfway() {
  await three()
  const reread = store.reread.bind(store)
  store.reread = async (rel: string) => { if (rel === NEW) await chmod(p('Gia đình/Nhà 2.md'), 0o444); return reread(rel) }
  const first = await run()
  store.reread = reread
  await chmod(p('Gia đình/Nhà 2.md'), 0o666)
  return first
}
test('R6a a note becomes read-only between the check and the writes: no dead links, or a second try finishes the job', async () => {
  const first = await halfway()
  const afterFirst = await dead()
  const retry = afterFirst ? await run() : 'not needed'
  const r = { first, afterFirst, retry, afterRetry: await dead() }
  console.log('R6a', r)
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
test.skipIf(process.platform !== 'win32')('the unfixed notes are named in the error and in the log', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const err: any = await renameNote(store, OLD, NEW, now).catch(e => e)
  await release()
  expect({ msg: err.message, notes: err.notes }).toEqual({ msg: 'links_not_fixed', notes: ['Gia đình/Nhà 2.md'] })
  expect(await read(LOG)).toMatch(/Đổi tên Lê Thị B → Lê Thị Bình: chưa sửa được liên kết trong \[\[Nhà 2\]\]/)
})
