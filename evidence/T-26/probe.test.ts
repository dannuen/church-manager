// T-26 Reviewer probes for commit bd34008 (T-25). Each test states the SAFE behaviour.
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
  top = await mkdtemp(join(tmpdir(), 'cm-t26-'))
  dir = join(top, 'Vault')
  await mkdir(dir); await mkdir(p('Người')); await mkdir(p('Gia đình'))
  await writeFile(p(OLD), B)
  store = new VaultStore(dir)
})
afterEach(async () => {
  for (const f of await tree().catch(() => [])) if (!f.endsWith('/')) await chmod(p(f), 0o666).catch(() => {})
  await rm(top, { recursive: true, force: true })
})

// ---- 1. NFC / NFD twin names -------------------------------------------------
describe('N1 NFC/NFD twins', () => {
  const A = () => join(dir, 'Người', 'Hòa'.normalize('NFC') + '.md'), D = () => join(dir, 'Người', 'Hòa'.normalize('NFD') + '.md')
  beforeEach(async () => {
    await writeFile(A(), '---\nho_ten: Hòa\n---\nbản NFC\n')
    await writeFile(D(), '---\nho_ten: Hòa\n---\nbản NFD dài hơn nhiều\n')
  })
  test('N1a both twins are on disk (NTFS keeps both)', async () => {
    expect((await readdir(p('Người'))).filter(n => n.normalize('NFC') === 'Hòa.md').length).toBe(2)
  })
  test('N1b a refresh with no disk change reports nothing changed', async () => {
    await store.load()
    const runs: number[] = []
    for (let i = 0; i < 4; i++) { const r = await store.refresh(); runs.push(r.added.length + r.changed.length + r.removed.length) }
    expect(runs).toEqual([0, 0, 0, 0])
  })
  test('N1c a save changes at most one twin, and only the text the store showed', async () => {
    await store.load(); await store.refresh()
    const shown = store.get('Người/Hòa.md')!.note!
    const beforeA = await readFile(A(), 'utf8'), beforeD = await readFile(D(), 'utf8')
    const res = await writeNote(store, 'Người/Hòa.md', { ...shown.data, gioi_tinh: 'Nữ' }, shown.body, 'Sửa Hòa', now).catch((e: Error) => 'refused:' + e.message)
    const afterA = await readFile(A(), 'utf8'), afterD = await readFile(D(), 'utf8')
    const changedA = afterA !== beforeA, changedD = afterD !== beforeD
    const bodyKept = (!changedA || (beforeA === shown.raw && afterA.endsWith(shown.body))) && (!changedD || (beforeD === shown.raw && afterD.endsWith(shown.body)))
    console.log('N1c', res, { changedA, changedD })
    expect({ both: changedA && changedD, bodyKept }).toEqual({ both: false, bodyKept: true })
  })
  test('N1d renaming one twin does not delete or overwrite the other', async () => {
    await store.load()
    const all = new Set([await readFile(A(), 'utf8'), await readFile(D(), 'utf8')])
    await renameNote(store, 'Người/Hòa.md', 'Người/Hoà Bình.md', now).catch(() => {})
    const left = new Set<string>()
    for (const n of await readdir(p('Người'))) if (/^Ho/.test(n.normalize('NFD'))) left.add(await readFile(join(dir, 'Người', n), 'utf8'))
    expect(left).toEqual(all)
  })
})

// ---- 2. CRLF notes -----------------------------------------------------------
test('N2 CRLF backlink with path links and a CRLF log: only the right links change, endings kept', async () => {
  await writeFile(p('Gia đình/Lê Thị B.md'), '---\r\nten: nhà\r\n---\r\n')
  const before = '---\r\nten: Nhà 1 # ghi chú\r\nso: 007\r\nthanh_vien:\r\n  - "[[Người/Lê Thị B|chị B]]"\r\n  - "[[Gia đình/Lê Thị B]]"\r\n---\r\nXem [[Lê Thị B#Tiểu sử]] và [[Gia đình/Lê Thị B]].\r\n'
  await writeFile(p('Gia đình/Nhà 1.md'), before)
  await mkdir(p('_log')); await writeFile(p('_log/2026-11.md'), '- 2026-11-01 08:00 · cũ\r\n')
  await store.load()
  await renameNote(store, OLD, NEW, now)
  expect(await read('Gia đình/Nhà 1.md')).toBe(before.replace('[[Người/Lê Thị B|chị B]]', '[[Người/Lê Thị Bình|chị B]]').replace('[[Lê Thị B#Tiểu sử]]', '[[Lê Thị Bình#Tiểu sử]]'))
  expect((await read('_log/2026-11.md')).replace(/\r\n/g, '')).not.toContain('\n')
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
test('N3e (information) after the N3a failure, renaming BACK to the old name makes every link good again', async () => {
  await three()
  await chmod(p('Gia đình/Nhà 2.md'), 0o444)
  await renameNote(store, OLD, NEW, now).catch(() => {})
  await chmod(p('Gia đình/Nhà 2.md'), 0o666)
  const back = await renameNote(store, NEW, OLD, now).then(() => 'ok', (e: any) => e.code ?? e.message)
  const texts = await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))
  expect({ back, good: texts.filter(t => t.includes('[[Lê Thị B]]')).length, oldExists: await exists(p(OLD)) }).toEqual({ back: 'ok', good: 3, oldExists: true })
})
test('N3c a save into a read-only note: the note is whole and no temp file is left', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), '---\nten: Nhà 1\n---\nthân\n')
  await store.load()
  await chmod(p('Gia đình/Nhà 1.md'), 0o444)
  const n = store.get('Gia đình/Nhà 1.md')!.note!
  const res = await writeNote(store, 'Gia đình/Nhà 1.md', { ...n.data, x: 1 }, n.body, 'Sửa', now).then(r => r, (e: any) => 'refused:' + (e.code ?? e.message))
  console.log('N3c', res)
  const text = await read('Gia đình/Nhà 1.md')
  expect({ whole: ['---\nten: Nhà 1\n---\nthân\n', '---\nten: Nhà 1\nx: 1\n---\nthân\n'].includes(text), tmps: (await tree()).filter(f => f.endsWith('.tmp')) }).toEqual({ whole: true, tmps: [] })
})
test('N3d a note held open by another handle while the store loads: the load works', async () => {
  await writeFile(p('Gia đình/Nhà 1.md'), '---\nten: Nhà 1\n---\nthân\n')
  const h = await open(p('Gia đình/Nhà 1.md'), 'r+')
  try { await store.load() } finally { await h.close() }
  expect(store.get('Gia đình/Nhà 1.md')?.note?.data).toEqual({ ten: 'Nhà 1' })
})

// ---- 4. A crash between steps ------------------------------------------------
test('N4a the program dies right after the file moved: after a restart the links are not dead', async () => {
  await three()
  const put = store.put.bind(store)
  store.put = async (rel: string, raw: string) => { if (rel === NEW) throw new Error('CRASH'); return put(rel, raw) } // the process dies here
  await renameNote(store, OLD, NEW, now).catch(() => {})
  const restarted = new VaultStore(dir); await restarted.load()
  store = restarted
  expect({ moved: await exists(p(NEW)), dead: await dead() }).toEqual({ moved: true, dead: 0 })
})
test('N4b a temp file left by a crash in the middle of a save: not shown as a note, blocks nothing, and is cleaned up', async () => {
  await writeFile(p('Người/.Lê Thị B.md.11111111-2222-3333-4444-555555555555.tmp'), 'nửa chừng')
  await store.load()
  const shown = store.list('Người').map(f => f.rel)
  const n = store.get(OLD)!.note!
  const res = await writeNote(store, OLD, { ...n.data, gioi_tinh: 'Nữ' }, n.body, 'Sửa', now)
  expect({ shown, res, left: (await tree()).filter(f => f.endsWith('.tmp')) }).toEqual({ shown: [OLD], res: 'written', left: [] })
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
test('N8a real lock (read allowed, replace refused) on one backlink note: no dead links, or a second try finishes the job', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'Read')
  const r = await renameTwice(release)
  console.log('N8a', r)
  expect(r).toEqual({ ...r, afterRetry: 0 })
})
test('N8b real full lock on one backlink note: the rename is refused, and a second try right after the lock is gone leaves no dead links', async () => {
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
test('N8c real full lock while the store loads: the load works, and a rename then leaves no dead link in the locked note', async () => {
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
