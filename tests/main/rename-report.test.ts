// T-35: T-34 probes W7 and X6 as real tests. A failed move leaves no "app is writing" mark, and a broken
// linking note is left unwritten but named. Every file lives in a fresh temp folder under os.tmpdir() (rule 13). Fake data only.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'
import { watchVault, type VaultDiff } from '../../src/main/watch'

let top: string, dir: string
let store: VaultStore
let stops: Array<() => void> = []
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFile(p(rel))
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const B = '---\nho_ten: Lê Thị B\n---\n'
const OLD = 'Người/Lê Thị B.md', NEW = 'Người/Lê Thị Bình.md'
const HOUSES = ['Nhà 1', 'Nhà 2', 'Nhà 3']
const run = (a = OLD, b = NEW, s = store) => renameNote(s, a, b).then(c => 'ok:' + c.length, (e: any) => String(e.code ?? e.message) + (e.notes ? ' ' + JSON.stringify(e.notes) : ''))
const logText = async () => { const d = p('_log'); if (!await exists(d)) return ''; return (await Promise.all((await readdir(d)).map(f => readFile(join(d, f), 'utf8')))).join('') }
const logLines = async (re: RegExp) => (await logText()).split(/\r?\n/).filter(l => re.test(l))
async function deadIn(names: string[], old = '[[Lê Thị B]]') { return (await Promise.all(names.map(n => readFile(p(`Gia đình/${n}.md`), 'utf8')))).filter(t => t.includes(old)).length }
async function three() { for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n'); await store.load() }
// Another program holds the file. share: what it still lets others do ('Read', 'ReadWrite' = no delete or replace, 'None').
async function lock(abs: string, share: string): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read',$env:CM_SHARE); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs, CM_SHARE: share }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}
const watchIt = (diffs: VaultDiff[]) => { const s = watchVault(store, d => diffs.push(d)); stops.push(s); return s }

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t35-'))
  dir = join(top, 'Vault')
  await mkdir(dir); await mkdir(p('Người')); await mkdir(p('Gia đình'))
  await writeFile(p(OLD), B)
  store = new VaultStore(dir)
})
afterEach(async () => {
  for (const s of stops) s(); stops = []
  await sleep(100)
  await rm(top, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

// Windows only: there a held or read-only file cannot be replaced; a Mac replaces it, so the case does not exist.
test.skipIf(process.platform !== 'win32')('W7 a rename that fails at the move (renamed note held) does not hide later outside edits to the new name', async () => {
  await three()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  const release = await lock(p(OLD), 'ReadWrite')
  const first = await run()
  await release()
  const moved = await exists(p(NEW))
  await writeFile(p(NEW), '---\nho_ten: Lê Thị Bình\n---\nNgười khác, tạo trong Obsidian.\n') // made outside the app
  await sleep(2500)
  const r = { first, moved, added: diffs.flatMap(d => d.added), outside: (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị Bình\]\]/)).length }
  console.log('W7', r)
  expect(r.moved).toBe(false)
  expect(r.outside).toBe(1)
}, 60000)

test('X6 a linking note with broken YAML: left unwritten, logged, and named in links_not_fixed', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), '---\nho_ten: [chưa đóng\n---\nCó [[Lê Thị B]].\n')
  await three()
  expect(store.get('Gia đình/Hỏng.md')?.note?.error).toBeTruthy()
  const before = await read('Gia đình/Hỏng.md')
  const first = await run()
  const r = { first, sameBytes: before.equals(await read('Gia đình/Hỏng.md')), dead: await deadIn(HOUSES), moved: await exists(p(NEW)), log: (await logLines(/chưa sửa được liên kết trong \[\[Hỏng\]\]/)).length }
  console.log('X6', r)
  expect(r).toEqual({ first: 'links_not_fixed ["Gia đình/Hỏng.md"]', sameBytes: true, dead: 0, moved: true, log: 1 })
})

test('X6b a linking note that is not UTF-8: left unwritten, logged, and named in links_not_fixed', async () => {
  const bytes = Buffer.from('676869206368fa205b5b4cc3aa205468e1bb8b20425d5d0a', 'hex') // "ghi chú [[Lê Thị B]]" with one Latin-1 byte
  await writeFile(p('Gia đình/Cũ.md'), bytes)
  await three()
  const first = await run()
  const r = { first, sameBytes: bytes.equals(await read('Gia đình/Cũ.md')), dead: await deadIn(HOUSES), log: (await logLines(/chưa sửa được liên kết trong \[\[Cũ\]\]/)).length }
  console.log('X6b', r)
  expect(r).toEqual({ first: 'links_not_fixed ["Gia đình/Cũ.md"]', sameBytes: true, dead: 0, log: 1 })
})
