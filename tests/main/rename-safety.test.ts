// T-31: T-26 probes N3a, N3b, N5b, N6, N7, N8a-c, N9 as real tests (imports adapted only).
// A failing test is a finding. Every file lives in a fresh temp folder under os.tmpdir() (rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, stat, chmod, open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, renameNote } from '../../src/main/writer'

const now = new Date(2026, 10, 28, 9, 5)
let top: string, dir: string
let store: VaultStore
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFile(p(rel), 'utf8')
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const B = '---\nho_ten: Lê Thị B\n---\n'
const OLD = 'Người/Lê Thị B.md', NEW = 'Người/Lê Thị Bình.md'
const HOUSES = ['Nhà 1', 'Nhà 2', 'Nhà 3']

async function tree(d = dir, pre = ''): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(d, { withFileTypes: true })) {
    const rel = pre + e.name
    if (e.isDirectory()) out.push(rel + '/', ...await tree(join(d, e.name), rel + '/')); else out.push(rel)
  }
  return out.sort()
}
// Dead link = a link to a name that has no file once the rename settled.
async function dead(): Promise<number> {
  const moved = await exists(p(NEW))
  const texts = await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))
  return texts.filter(t => t.includes(moved ? '[[Lê Thị B]]' : '[[Lê Thị Bình]]')).length
}
async function three() {
  for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n')
  await store.load()
}
// Rename, then (if links are dead) try the same rename once more, as a user would.
async function renameTwice(release: () => Promise<void>) {
  let err = ''
  try { await renameNote(store, OLD, NEW, now) } catch (e: any) { err = e.code ?? e.message }
  await release()
  const afterFirst = await dead()
  const retry = afterFirst ? await renameNote(store, OLD, NEW, now).then(() => 'ok', (e: any) => e.message) : 'not needed'
  return { err, afterFirst, retry, afterRetry: await dead() }
}

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t31-'))
  dir = join(top, 'Vault')
  await mkdir(dir); await mkdir(p('Người')); await mkdir(p('Gia đình'))
  await writeFile(p(OLD), B)
  store = new VaultStore(dir)
})
afterEach(async () => {
  for (const f of await tree().catch(() => [])) if (!f.endsWith('/')) await chmod(p(f), 0o666).catch(() => {})
  await rm(top, { recursive: true, force: true })
})
// ---- 3. A file that cannot be replaced right now -----------------------------
test('N3a rename when one backlink note is read-only: no dead links, or a second try finishes the job', async () => {
  await three()
  await chmod(p('Gia đình/Nhà 2.md'), 0o444)
  const r = await renameTwice(() => chmod(p('Gia đình/Nhà 2.md'), 0o666))
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
test('N3b rename when the month log cannot be written: no dead links, or a second try finishes the job', async () => {
  await mkdir(p('_log')); await writeFile(p('_log/2026-11.md'), '- 2026-11-01 08:00 · cũ\n')
  await three()
  await chmod(p('_log/2026-11.md'), 0o444)
  const r = await renameTwice(() => chmod(p('_log/2026-11.md'), 0o666))
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
// ---- 5. Names with `..` and look-alike folder names --------------------------
test('N5a harmless names with dots are allowed', async () => {
  await store.load()
  for (const rel of ['Người/a..b.md', '..ghi chú.md']) expect(await writeNote(store, rel, { ten: 'x' }, '', 'Thêm', now)).toBe('written')
  await renameNote(store, OLD, 'Người/Lê..Bình.md', now)
  expect(await exists(p('Người/Lê..Bình.md'))).toBe(true)
})
test('N5b no spelling of `..`, `.git` or `_app` puts a file outside the vault, in a skipped folder, or in an odd new folder', async () => {
  await mkdir(p('.git')); await mkdir(p('_app')); await writeFile(p('_app/church.json'), '{}')
  await store.load()
  const before = await tree(top)
  const tries = ['../x.md', 'Người/../../x.md', 'Người/.. /.. /x.md', 'Người/.../x.md', 'Người/..\\..\\x.md', '.git./x.md', '.git /x.md', '.GIT/x.md', '_APP/x.md', '_app./x.md', 'Người/x.md:y.md', 'Người/..%2f..%2fx.md', 'Người/..md', '/x.md', 'Người//x.md']
  const report: Record<string, string> = {}
  for (const rel of tries) report[rel] = await writeNote(store, rel, { ten: 'x' }, '', 'Thêm', now).then(r => r, (e: any) => 'refused:' + (e.code ?? e.message))
  const added = (await tree(top)).filter(f => !before.includes(f) && !f.startsWith('Vault/_log'))
  console.log('N5b report', JSON.stringify(report, null, 1)); console.log('N5b new entries', JSON.stringify(added))
  const bad = added.filter(f => !f.startsWith('Vault/') || /^Vault\/(\.git|_app)/i.test(f) || f.split('/').some(s => /[. ]$/.test(s)))
  expect(bad).toEqual([])
})

// ---- 6. Extra: a note that needs no link change is not rewritten -------------
test('N6 a note whose only link is a path link to ANOTHER note is left byte-for-byte alone (rule 12)', async () => {
  await writeFile(p('Gia đình/Lê Thị B.md'), '---\nten: nhà\n---\n')
  const before = Buffer.from('Ghi chú gõ trên máy Mac: ' + 'Nguyễn Hòa'.normalize('NFD') + '. Xem [[Gia đình/Lê Thị B]].\n')
  await writeFile(p('Gia đình/Nhà 1.md'), before)
  await store.load()
  const changed = await renameNote(store, OLD, NEW, now)
  expect({ changed, same: (await readFile(p('Gia đình/Nhà 1.md'))).equals(before) }).toEqual({ changed: [], same: true })
})

// ---- 7. Extra: renaming a note that is itself not UTF-8 ----------------------
test('N7 renaming a not-UTF-8 note keeps its bytes and it stays marked read-only', async () => {
  const bytes = Buffer.concat([Buffer.from('---\nho_ten: C\n---\nghi ch'), Buffer.from([0xfa]), Buffer.from(' xong\n')])
  await writeFile(p('Người/Cũ.md'), bytes)
  await store.load()
  expect(store.get('Người/Cũ.md')!.note!.error).toBe('not_utf8')
  await renameNote(store, 'Người/Cũ.md', 'Người/Mới.md', now).catch(() => {})
  const at = (await exists(p('Người/Mới.md'))) ? 'Người/Mới.md' : 'Người/Cũ.md'
  expect({ same: (await readFile(p(at))).equals(bytes), error: store.get(at)?.note?.error }).toEqual({ same: true, error: 'not_utf8' })
})

// ---- 8. Real Windows file locks (another program holds the file) -------------
import { spawn } from 'node:child_process'
// share 'Read': the other program lets us read but not replace the file. 'None': we cannot even read it.
async function lock(abs: string, share: 'Read' | 'None'): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read',$env:CM_SHARE); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs, CM_SHARE: share }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}
// Windows only: there a held or read-only file cannot be replaced; a Mac replaces it, so the case does not exist.
test.skipIf(process.platform !== 'win32')('N8a real lock (read allowed, replace refused) on one backlink note: no dead links, or a second try finishes the job', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'Read')
  const r = await renameTwice(release)
  console.log('N8a', r)
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
test.skipIf(process.platform !== 'win32')('N8b real full lock on one backlink note: the rename is refused, and a second try right after the lock is gone leaves no dead links', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'None')
  const first = await renameNote(store, OLD, NEW, now).then(() => 'ok', (e: any) => e.code ?? e.message)
  const movedAfterFirst = await exists(p(NEW))
  await release()
  const second = await renameNote(store, OLD, NEW, now).then(c => 'ok:' + c.length, (e: any) => e.code ?? e.message)
  const r = { first, movedAfterFirst, second, dead: await dead() }
  console.log('N8b', r)
  expect(r).toEqual({ ...r, movedAfterFirst: false, dead: 0 })
})
test.skipIf(process.platform !== 'win32')('N8c real full lock while the store loads: the load works, and a rename then leaves no dead link in the locked note', async () => {
  for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n')
  const release = await lock(p('Gia đình/Nhà 2.md'), 'None')
  const loaded = await store.load().then(() => 'ok', (e: any) => e.code ?? e.message)
  const flag = store.get('Gia đình/Nhà 2.md')?.note?.error
  const res = await renameNote(store, OLD, NEW, now).then(c => 'ok:' + c.length, (e: any) => e.code ?? e.message)
  await release()
  const r = { loaded, flag, res, dead: await dead() }
  console.log('N8c', r)
  expect(r).toEqual({ ...r, loaded: 'ok', dead: 0 })
})
// ---- 9. Extra: a link fix must change only the link --------------------------
test('N9 a link fix in a note that also holds NFD text changes only the link (rule 12)', async () => {
  const nfd = 'Nguyễn Hòa'.normalize('NFD')
  await writeFile(p('Gia đình/Nhà 1.md'), `Bạn của ${nfd}: [[Lê Thị B]].\n`)
  await store.load()
  await renameNote(store, OLD, NEW, now)
  expect(await read('Gia đình/Nhà 1.md')).toBe(`Bạn của ${nfd}: [[Lê Thị Bình]].\n`)
})
