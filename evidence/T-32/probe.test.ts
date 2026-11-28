// T-32 Reviewer probes for commit a2aeb03 (T-31). Each test states the SAFE behaviour.
// A failing test is a finding. Every file lives in a fresh temp folder under os.tmpdir() (rule 13). Fake data only.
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

// ---- 1. Read-only note in a rename -------------------------------------------
test('R1a the renamed note itself is read-only (no self link): all-or-nothing, no dead links', async () => {
  await three()
  await chmod(p(OLD), 0o444)
  const res = await run()
  console.log('R1a', res)
  expect(await dead()).toBe(0)
})
test('R1b the renamed note is read-only and links to itself: refused, nothing changed, retry works', async () => {
  await writeFile(p(OLD), B + 'Tôi là [[Lê Thị B]].\n')
  await three()
  await chmod(p(OLD), 0o444)
  const before = await snap()
  const first = await run()
  const same = JSON.stringify(await snap()) === JSON.stringify(before)
  await chmod(p(OLD), 0o666)
  const second = await run()
  console.log('R1b', { first, same, second })
  expect({ first, same, second, dead: await dead(), self: await read(NEW) }).toEqual({ first: 'note_locked', same: true, second: 'ok:4', dead: 0, self: B + 'Tôi là [[Lê Thị Bình]].\n' })
})

// ---- 2. Locked note ----------------------------------------------------------
test('R2a the renamed note itself is held (read allowed): nothing changes, retry works', async () => {
  await three()
  const before = await snap()
  const release = await lock(p(OLD), 'Read')
  const first = await run()
  const same = JSON.stringify(await snap()) === JSON.stringify(before)
  await release()
  const second = await run()
  console.log('R2a', { first, same, second })
  expect({ same, second, dead: await dead() }).toEqual({ same: true, second: 'ok:3', dead: 0 })
})
test('R2b a backlink note held with share ReadWrite (write allowed, replace refused): no dead links, or a retry finishes the job', async () => {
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
test('R2c an UNRELATED note (no link) gets fully locked after the load: the rename leaves no dead links; after release it works', async () => {
  await writeFile(p('Gia đình/Khác.md'), 'Không liên quan.\n')
  await three()
  const release = await lock(p('Gia đình/Khác.md'), 'None')
  const first = await run()
  const moved = await exists(p(NEW))
  await release()
  const second = moved ? 'not needed' : await run()
  console.log('R2c', { first, moved, second })
  expect(await dead()).toBe(0)
})
test('R2d an UNRELATED note is locked while the store loads: rename refused, nothing moved; after release the retry works', async () => {
  await writeFile(p('Gia đình/Khác.md'), 'Không liên quan.\n')
  for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n')
  const release = await lock(p('Gia đình/Khác.md'), 'None')
  await store.load()
  const flag = store.get('Gia đình/Khác.md')?.note?.error
  const first = await run()
  const moved = await exists(p(NEW))
  await release()
  const second = await run()
  console.log('R2d', { flag, first, moved, second })
  expect({ moved, second, dead: await dead() }).toEqual({ moved: false, second: 'ok:3', dead: 0 })
})

// ---- 3. Log file locked ------------------------------------------------------
for (const share of ['Read', 'None', 'ReadWrite']) {
  test(`R3 the month log is held by another program (share ${share}): no dead links, nothing half done, retry works`, async () => {
    await mkdir(p('_log')); await writeFile(p(LOG), '- 2026-11-01 08:00 · cũ\n')
    await three()
    const release = await lock(p(LOG), share)
    const first = await run()
    const moved = await exists(p(NEW))
    const deadNow = await dead()
    await release()
    const second = moved ? 'not needed' : await run()
    const log = await read(LOG)
    const r = { first, moved, deadNow, second, dead: await dead(), renameLines: log.split('\n').filter(l => l.endsWith('· Đổi tên Lê Thị B → Lê Thị Bình')).length, fixLines: log.split('\n').filter(l => l.includes('trong [[')).length }
    console.log('R3', share, r)
    expect(r).toEqual({ ...r, deadNow: 0, dead: 0, renameLines: 1, fixLines: 3 })
  })
}

// ---- 4. NFD note with no link to change --------------------------------------
test('R4a NFD notes that link elsewhere stay byte-for-byte, are not listed and not logged', async () => {
  const nfd = (s: string) => s.normalize('NFD')
  await writeFile(p('Gia đình/Lê Thị B.md'), '---\nten: nhà\n---\n')
  await writeFile(p('Người/Nguyễn Hòa.md'), '---\nho_ten: Nguyễn Hòa\n---\n')
  const a = Buffer.from(nfd('---\nten: Nhà Hòa\n---\nBạn của [[Nguyễn Hòa]] và [[Gia đình/Lê Thị B]]. Không phải Lê Thị B.\n'))
  const b = Buffer.from(nfd('Chỉ có chữ: Lê Thị B, [Lê Thị B], [[Lê Thị Bình]].\r\n'))
  await writeFile(p('Gia đình/Nhà 1.md'), a); await writeFile(p('Gia đình/Nhà 2.md'), b)
  await store.load()
  const changed = await renameNote(store, OLD, NEW, now)
  const log = await read(LOG)
  expect({ changed, a: (await readFile(p('Gia đình/Nhà 1.md'))).equals(a), b: (await readFile(p('Gia đình/Nhà 2.md'))).equals(b), logLines: log.trim().split('\n').length }).toEqual({ changed: [], a: true, b: true, logLines: 1 })
})
test('R4b an NFD-spelled link to the renamed note IS fixed, in the frontmatter too, and every other NFD byte is kept', async () => {
  const nfd = (s: string) => s.normalize('NFD')
  const before = nfd('---\nten: Nhà Hòa\nthanh_vien:\n  - "[[Lê Thị B|chị]]"\n---\nBạn của Hòa: [[Người/Lê Thị B#Tiểu sử]].\n')
  await writeFile(p('Gia đình/Nhà 1.md'), before)
  await store.load()
  const changed = await renameNote(store, OLD, NEW, now)
  expect({ changed, text: await read('Gia đình/Nhà 1.md') }).toEqual({ changed: ['Gia đình/Nhà 1.md'], text: nfd('---\nten: Nhà Hòa\nthanh_vien:\n  - "') + '[[Lê Thị Bình' + nfd('|chị]]"\n---\nBạn của Hòa: ') + '[[Người/Lê Thị Bình' + nfd('#Tiểu sử]].\n') })
})
test('R4c the renamed file has an NFD name on disk and an NFD note links to it: rename works, links fixed, no twin left', async () => {
  await rm(p(OLD))
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'.normalize('NFD')), B)
  await writeFile(p('Gia đình/Nhà 1.md'), 'Có [[Lê Thị B]].\n'.normalize('NFD'))
  await store.load()
  const res = await run()
  expect({ res, names: await readdir(p('Người')), text: await read('Gia đình/Nhà 1.md') }).toEqual({ res: 'ok:1', names: ['Lê Thị Bình.md'], text: 'Có '.normalize('NFD') + '[[Lê Thị Bình]].\n' })
})

// ---- 5. Retry after refusal --------------------------------------------------
test('R5a three refusals in a row change no byte and write no log line; the retry then works once, with one rename line', async () => {
  await mkdir(p('_log')); await writeFile(p(LOG), '- 2026-11-01 08:00 · cũ\n')
  await three()
  await chmod(p('Gia đình/Nhà 3.md'), 0o444)
  const before = await snap()
  const refusals = [await run(), await run(), await run()]
  const same = JSON.stringify(await snap()) === JSON.stringify(before)
  await chmod(p('Gia đình/Nhà 3.md'), 0o666)
  const retry = await run()
  const again = await run() // the same rename once more: the old name is gone
  const log = await read(LOG)
  expect({ refusals, same, retry, again, dead: await dead(), renameLines: log.split('\n').filter(l => l.endsWith('· Đổi tên Lê Thị B → Lê Thị Bình')).length, tmps: (await tree()).filter(f => f.endsWith('.tmp')) })
    .toEqual({ refusals: ['note_locked', 'note_locked', 'note_locked'], same: true, retry: 'ok:3', again: 'not_found', dead: 0, renameLines: 1, tmps: [] })
})
test('R5b refusal by an outside edit (note_changed), then by a lock (note_locked), then free: the last try works and the outside edit is kept', async () => {
  await three()
  await writeFile(p('Gia đình/Nhà 1.md'), 'Sửa ngoài. Có [[Lê Thị B]].\n')
  const first = await run()
  await chmod(p('Gia đình/Nhà 2.md'), 0o444)
  const second = await run()
  await chmod(p('Gia đình/Nhà 2.md'), 0o666)
  const third = await run()
  expect({ first, second, third, dead: await dead(), kept: await read('Gia đình/Nhà 1.md') }).toEqual({ first: 'note_changed', second: 'note_locked', third: 'ok:3', dead: 0, kept: 'Sửa ngoài. Có [[Lê Thị Bình]].\n' })
})

// ---- 6. A lock lands between the check and the writes (no rollback) ----------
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
test('R6b (replaces T-26 N3e) after that half-done rename, renaming BACK to the old name makes every link good again, and the rename can then be done', async () => {
  await halfway()
  const back = await run(NEW, OLD)
  const good = (await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))).filter(t => t.includes('[[Lê Thị B]]')).length
  const redo = await run()
  const r = { back, good, redo, dead: await dead() }
  console.log('R6b', r)
  expect(r).toEqual({ ...r, good: 3, dead: 0 })
})
test('R6c after that half-done rename, a restart (fresh store) plus rename back also repairs it', async () => {
  await halfway()
  store = new VaultStore(dir); await store.load()
  const back = await run(NEW, OLD)
  const good = (await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))).filter(t => t.includes('[[Lê Thị B]]')).length
  console.log('R6c', { back, good })
  expect(good).toBe(3)
})
