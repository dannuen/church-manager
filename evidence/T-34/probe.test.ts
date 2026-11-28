// T-34 Reviewer probes for commit a2fa0ba (T-33). Each test states the SAFE behaviour; a failing test is a finding.
// Every file lives in a fresh temp folder under os.tmpdir() (rule 13, outside OneDrive). Fake data only.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, stat, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { VaultStore } from '../../src/main/vault'
import { renameNote, writeNote } from '../../src/main/writer'
import { watchVault, type VaultDiff } from '../../src/main/watch'

let top: string, dir: string
let store: VaultStore
let stops: Array<() => void> = []
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFile(p(rel), 'utf8')
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const B = '---\nho_ten: Lê Thị B\n---\n'
const OLD = 'Người/Lê Thị B.md', NEW = 'Người/Lê Thị Bình.md'
const HOUSES = ['Nhà 1', 'Nhà 2', 'Nhà 3']
const run = (a = OLD, b = NEW, s = store) => renameNote(s, a, b).then(c => 'ok:' + c.length, (e: any) => String(e.code ?? e.message) + (e.notes ? ' ' + JSON.stringify(e.notes) : ''))
const logText = async () => { const d = p('_log'); if (!await exists(d)) return ''; return (await Promise.all((await readdir(d)).map(f => readFile(join(d, f), 'utf8')))).join('') }
const logLines = async (re: RegExp) => (await logText()).split(/\r?\n/).filter(l => re.test(l))
async function until(fn: () => boolean | Promise<boolean>, ms: number) { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return Date.now() - t; await sleep(25) } return -1 }
async function deadIn(names: string[], old = '[[Lê Thị B]]') { return (await Promise.all(names.map(n => read(`Gia đình/${n}.md`)))).filter(t => t.includes(old)).length }
async function three() { for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n'); await store.load() }
// Another program holds the file. share: what it still lets others do ('Read', 'ReadWrite' = no delete or replace, 'None').
async function lock(abs: string, share: string): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read',$env:CM_SHARE); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs, CM_SHARE: share }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}
const watchIt = (diffs: VaultDiff[]) => { const s = watchVault(store, d => diffs.push(d)); stops.push(s); return s }

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t34-'))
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

// ---- Watcher -------------------------------------------------------------------
test('W1 burst then stop: nothing is reported or logged after stop()', async () => {
  await store.load()
  const diffs: VaultDiff[] = []
  const stop = watchIt(diffs)
  await sleep(200)
  for (let i = 0; i < 60; i++) await writeFile(p(`Người/Mới ${i}.md`), `---\nho_ten: Mới ${i}\n---\n`)
  stop()
  await sleep(2500)
  const r = { diffs: diffs.length, lines: (await logLines(/Sửa ngoài/)).length }
  console.log('W1', r)
  expect(r).toEqual({ diffs: 0, lines: 0 })
})

test('W1b burst, stop while the refresh runs (350 ms after the burst): no report after stop', async () => {
  await store.load()
  const diffs: VaultDiff[] = []
  const stop = watchIt(diffs)
  await sleep(200)
  for (let i = 0; i < 300; i++) await writeFile(p(`Người/Mới ${i}.md`), `---\nho_ten: Mới ${i}\n---\n`)
  await sleep(310)
  stop()
  const at = diffs.length
  await sleep(2500)
  console.log('W1b', { atStop: at, after: diffs.length })
  expect(diffs.length).toBe(at)
})

test('W2 outside edit of the SAME size right after the app\'s own write: logged', async () => {
  await store.load()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  await writeNote(store, OLD, { ho_ten: 'Lê Thị B' }, 'abc\n', 'Sửa [[Lê Thị B]]')
  const mine = await read(OLD)
  await writeFile(p(OLD), mine.replace('abc', 'xyz')) // same byte length, at once
  await sleep(2500)
  const r = { outside: (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị B\]\]/)).length, stored: store.get(OLD)?.note?.body }
  console.log('W2', r, await logText())
  expect(r).toEqual({ outside: 1, stored: 'xyz\n' })
})

test('W3 the vault folder is DELETED while watched: no crash, stop() works', async () => {
  for (let i = 0; i < 5; i++) await writeFile(p(`Người/N${i}.md`), `---\nho_ten: N${i}\n---\n`)
  await store.load()
  const diffs: VaultDiff[] = []
  const errs: unknown[] = []
  const on = (e: unknown) => errs.push(e)
  process.on('uncaughtException', on); process.on('unhandledRejection', on)
  const stop = watchIt(diffs)
  await sleep(200)
  await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(e => console.log('W3 rm', e.code))
  await sleep(4000)
  let stopErr = ''
  try { stop() } catch (e: any) { stopErr = String(e) }
  process.off('uncaughtException', on); process.off('unhandledRejection', on)
  const r = { gone: !await exists(dir), errs: errs.length, stopErr, diffs: diffs.length, inMemory: store.list('Người').length }
  console.log('W3', r)
  expect({ errs: r.errs, stopErr: r.stopErr }).toEqual({ errs: 0, stopErr: '' })
})

test('W4 two outside edits to one note, 100 ms apart, then a third 1.2 s later: last text shown, 2 log lines', async () => {
  await store.load()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  await writeFile(p(OLD), B + 'một\n'); await sleep(100); await writeFile(p(OLD), B + 'hai hai\n')
  await sleep(1200)
  await writeFile(p(OLD), B + 'ba ba ba\n')
  await sleep(1500)
  const r = { lines: (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị B\]\]/)).length, body: store.get(OLD)?.note?.body, diffs: diffs.length }
  console.log('W4', r)
  expect(r).toEqual({ lines: 2, body: 'ba ba ba\n', diffs: 2 })
})

for (const hold of [1000, 4000]) {
  test(`W5 the month log is held by another program for ${hold} ms while a note is edited outside: the line is written after release, with no new file event`, async () => {
    await store.load()
    await writeNote(store, OLD, { ho_ten: 'Lê Thị B' }, 'a\n', 'Sửa [[Lê Thị B]]') // makes the log
    const logFile = join(p('_log'), (await readdir(p('_log')))[0])
    const diffs: VaultDiff[] = []
    watchIt(diffs)
    await sleep(200)
    const release = await lock(logFile, 'Read')
    await writeFile(p('Người/Trần Văn C.md'), '---\nho_ten: Trần Văn C\n---\n')
    await sleep(hold)
    await release()
    const quiet = await until(async () => (await logLines(/Sửa ngoài ứng dụng: \[\[Trần Văn C\]\]/)).length > 0, 4000)
    let afterEvent = -2
    if (quiet < 0) { await writeFile(p('Người/Khác D.md'), '---\nho_ten: Khác D\n---\n'); afterEvent = await until(async () => (await logLines(/Sửa ngoài ứng dụng: \[\[Trần Văn C\]\]/)).length > 0, 4000) }
    const r = { hold, msAfterRelease: quiet, onlyAfterNextEvent: afterEvent, lines: (await logLines(/Trần Văn C/)).length, diffs: diffs.length }
    console.log('W5', r)
    expect(r.lines).toBe(1)
    expect(quiet).toBeGreaterThanOrEqual(0)
  })
}

test('W6 the 2 s cap under steady activity: 3 new people during 7 s of non-stop writes are each reported in under 2 s', async () => {
  for (let i = 0; i < 1000; i++) await writeFile(p(`Người/N${i}.md`), `---\nho_ten: N${i}\n---\n`)
  await store.load()
  const seen = new Map<string, number>()
  stops.push(watchVault(store, d => { for (const a of d.added) seen.set(a, Date.now()) }))
  await sleep(200)
  let busy = true, n = 0
  const noise = (async () => { while (busy) { await writeFile(p('busy.dat'), String(n++)); await writeFile(p('Gia đình/ồn.md'), `ồn ${n}\n`); await sleep(80) } })()
  const made = new Map<string, number>()
  for (const [i, at] of [500, 2500, 4500].entries()) {
    setTimeout(async () => { const rel = `Người/Thêm ${i}.md`; made.set(rel, Date.now()); await writeFile(p(rel), `---\nho_ten: Thêm ${i}\n---\n`) }, at)
  }
  await sleep(7000)
  busy = false; await noise
  await sleep(600)
  const waits = [...made].map(([rel, t]) => (seen.has(rel) ? seen.get(rel)! - t : -1))
  console.log('W6 waits ms', waits, 'noise writes', n)
  expect(waits.length).toBe(3)
  for (const w of waits) { expect(w).toBeGreaterThanOrEqual(0); expect(w).toBeLessThan(2000) }
})

test('W7 a rename that FAILS at the move (renamed note held) must not hide later outside edits to the new name', async () => {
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
  console.log('W7', r, await logText())
  expect(r.outside).toBe(1)
})

// ---- Rename --------------------------------------------------------------------
test('X1 real PowerShell ReadWrite-share lock on a linking note, watcher running: error names the note, others fixed, same rename again finishes, own writes not logged as outside', async () => {
  await three()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const first = await run()
  const afterFirst = await deadIn(HOUSES)
  const whileHeld = await run() // again, lock still there
  const afterHeld = await deadIn(HOUSES)
  await release()
  const third = await run()
  const fourth = await run()
  await sleep(2500)
  const r = {
    first, afterFirst, whileHeld, afterHeld, third, fourth, dead: await deadIn(HOUSES), moved: await exists(p(NEW)), oldGone: !await exists(p(OLD)),
    renameLines: (await logLines(/· Đổi tên Lê Thị B → Lê Thị Bình$/)).length,
    unfixedLines: (await logLines(/chưa sửa được liên kết trong \[\[Nhà 2\]\]/)).length,
    fixLines: (await logLines(/Lê Thị Bình trong \[\[Nhà \d\]\]/)).length,
    outside: (await logLines(/Sửa ngoài/)).length,
  }
  console.log('X1', r, '\n' + await logText())
  expect(r).toMatchObject({ first: 'links_not_fixed ["Gia đình/Nhà 2.md"]', afterFirst: 1, third: 'ok:1', dead: 0, moved: true, oldGone: true, renameLines: 1, fixLines: 3, outside: 0 })
})

test('X2 two of five linking notes held: the other three are fixed, the error names both, again finishes', async () => {
  const five = ['Nhà 1', 'Nhà 2', 'Nhà 3', 'Nhà 4', 'Nhà 5']
  for (const n of five) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n')
  await store.load()
  const r1 = await lock(p('Gia đình/Nhà 1.md'), 'ReadWrite'), r2 = await lock(p('Gia đình/Nhà 5.md'), 'ReadWrite')
  const first = await run()
  const afterFirst = await deadIn(five)
  await r1(); await r2()
  const again = await run()
  const r = { first, afterFirst, again, dead: await deadIn(five) }
  console.log('X2', r)
  expect(r).toEqual({ first: 'links_not_fixed ["Gia đình/Nhà 1.md","Gia đình/Nhà 5.md"]', afterFirst: 2, again: 'ok:2', dead: 0 })
})

test('X3 after links_not_fixed and a RESTART: the app still gives an error, and renaming back repairs every link', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const first = await run()
  await release()
  const s2 = new VaultStore(dir); await s2.load()
  const again = await run(OLD, NEW, s2)
  const back = await run(NEW, OLD, s2)
  const texts = await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))
  const r = { first, again, back, deadAfterBack: texts.filter(t => !t.includes('[[Lê Thị B]]')).length }
  console.log('X3', r)
  expect(r.again).not.toMatch(/^ok/)
  expect(r.deadAfterBack).toBe(0)
})

test('X4 after links_not_fixed, a rename to a THIRD name: the old dead link must not stay with no error', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const first = await run()
  await release()
  const THIRD = 'Người/Lê Thị Bích.md'
  const second = await run(NEW, THIRD)
  const again = await run(OLD, NEW)
  const texts = await Promise.all(HOUSES.map(n => read(`Gia đình/${n}.md`)))
  const r = { first, second, again, texts, stillOld: texts.filter(t => t.includes('[[Lê Thị B]]')).length }
  console.log('X4', r)
  // Safe: either the third rename is refused/warns, or it also fixes the left-over link.
  expect(r.second.startsWith('ok') && r.stillOld > 0).toBe(false)
})

test('X5 the month log cannot be written right after the move (injected at store.reread): links are still fixed, or the same rename again finishes', async () => {
  await mkdir(p('_log'))
  const d = new Date(), logFile = p(`_log/${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.md`)
  await writeFile(logFile, '- cũ\n')
  await three()
  const orig = store.reread.bind(store)
  let hit = false
  store.reread = async (rel: string) => { await orig(rel); if (!hit && rel === NEW) { hit = true; await chmod(logFile, 0o444) } }
  const first = await run()
  await chmod(logFile, 0o666)
  const moved = await exists(p(NEW))
  const afterFirst = await deadIn(HOUSES)
  const again = afterFirst ? await run() : 'not needed'
  const r = { hit, first, moved, afterFirst, again, afterAgain: await deadIn(HOUSES) }
  console.log('X5', r)
  expect(r.afterAgain).toBe(0)
})

test('X6 a note with broken YAML links to the renamed note: the rename must not report plain success while that link is dead', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), '---\nho_ten: [chưa đóng\n---\nCó [[Lê Thị B]].\n')
  await three()
  const flag = store.get('Gia đình/Hỏng.md')?.note?.error
  const before = await read('Gia đình/Hỏng.md')
  const first = await run()
  const after = await read('Gia đình/Hỏng.md')
  const r = { flag: !!flag, first, sameBytes: before === after, deadInBroken: after.includes('[[Lê Thị B]]'), log: await logLines(/Hỏng/) }
  console.log('X6', r)
  expect(r.sameBytes).toBe(true) // a broken note is never written
  expect(r.first.startsWith('ok') && r.deadInBroken && r.log.length === 0).toBe(false)
})

test('X7 a link that sits in a YAML key or a YAML comment: not left dead with plain success', async () => {
  await writeFile(p('Gia đình/Khóa.md'), '---\n# xem [[Lê Thị B]]\n"[[Lê Thị B]]": vợ\n---\nthân\n')
  await three()
  const first = await run()
  const after = await read('Gia đình/Khóa.md')
  const r = { first, after, dead: after.split('[[Lê Thị B]]').length - 1 }
  console.log('X7', r)
  expect(r.first.startsWith('ok') && r.dead > 0).toBe(false)
})

test('X8 after links_not_fixed the other program fixes the link itself, then the same rename again: ok, nothing left', async () => {
  await three()
  const release = await lock(p('Gia đình/Nhà 2.md'), 'ReadWrite')
  const first = await run()
  await release()
  await writeFile(p('Gia đình/Nhà 2.md'), 'Có [[Lê Thị Bình]].\n')
  await store.refresh()
  const again = await run()
  const fresh = await run() // a later, unrelated try of the old name must say not_found, not resume
  const r = { first, again, fresh, dead: await deadIn(HOUSES) }
  console.log('X8', r)
  expect(r).toMatchObject({ again: 'ok:0', fresh: 'not_found', dead: 0 })
})
