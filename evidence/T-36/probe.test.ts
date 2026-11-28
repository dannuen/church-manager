// T-36 Reviewer probes for commit 3e33ce6 (T-35). Each test states the SAFE behaviour; a failing test is a finding.
// Every file lives in a fresh temp folder under os.tmpdir() (rule 13, outside OneDrive). Fake data only.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, stat, chmod, rename } from 'node:fs/promises'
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
const bytes = (rel: string) => readFile(p(rel))
const exists = (abs: string) => stat(abs).then(() => true, () => false)
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const B = '---\nho_ten: Lê Thị B\n---\n'
const OLD = 'Người/Lê Thị B.md', NEW = 'Người/Lê Thị Bình.md'
const HOUSES = ['Nhà 1', 'Nhà 2', 'Nhà 3']
const run = (a = OLD, b = NEW, s = store) => renameNote(s, a, b).then(c => 'ok:' + c.length, (e: any) => String(e.code ?? e.message) + (e.notes ? ' ' + JSON.stringify(e.notes) : ''))
const logText = async () => { const d = p('_log'); if (!await exists(d)) return ''; return (await Promise.all((await readdir(d)).map(f => readFile(join(d, f), 'utf8')))).join('') }
const logLines = async (re: RegExp) => (await logText()).split(/\r?\n/).filter(l => re.test(l))
async function deadIn(names: string[], old = '[[Lê Thị B]]') { return (await Promise.all(names.map(n => read(`Gia đình/${n}.md`)))).filter(t => t.includes(old)).length }
async function three() { for (const n of HOUSES) await writeFile(p(`Gia đình/${n}.md`), 'Có [[Lê Thị B]].\n'); await store.load() }
// Another program holds the file. share: what it still lets others do.
async function lock(abs: string, share: string): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read',[IO.FileShare]$env:CM_SHARE); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs, CM_SHARE: share }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}
const watchIt = (diffs: VaultDiff[]) => { const s = watchVault(store, d => diffs.push(d)); stops.push(s); return s }

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t36-'))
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

// ---- 1. Move fails, then outside edits ---------------------------------------------
test('Y1a move fails (note held), then the other program renames the note itself and edits it twice: every outside edit is logged; a later app write is not', async () => {
  await three()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  const release = await lock(p(OLD), 'ReadWrite')
  const first = await run()
  await release()
  await rename(p(OLD), p(NEW)) // "Obsidian" does the rename
  await sleep(2500)
  const afterMove = (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị Bình\]\]/)).length
  await writeFile(p(NEW), B + 'sửa lần hai\n')
  await sleep(2500)
  const afterEdit = (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị Bình\]\]/)).length
  const w = await writeNote(store, NEW, { ho_ten: 'Lê Thị B' }, 'app viết\n', 'Sửa [[Lê Thị Bình]]').catch((e: any) => e.message)
  await sleep(2500)
  const r = { first, afterMove, afterEdit, w, afterAppWrite: (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị Bình\]\]/)).length, inStore: !!store.get(NEW), oldInStore: !!store.get(OLD) }
  console.log('Y1a', r, '\n' + await logText())
  expect(r).toMatchObject({ afterMove: 1, afterEdit: 2, w: 'written', afterAppWrite: 2, inStore: true, oldInStore: false })
})

test('Y1b move fails (note held), release, the same rename again: works, every link fixed, no "outside edit" line', async () => {
  await three()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  const release = await lock(p(OLD), 'ReadWrite')
  const first = await run()
  const deadWhileHeld = await deadIn(HOUSES)
  await release()
  const again = await run()
  await sleep(2500)
  const r = { first, deadWhileHeld, again, dead: await deadIn(HOUSES), outside: (await logLines(/Sửa ngoài/)).length, unfixedLines: (await logLines(/chưa sửa được/)).length }
  console.log('Y1b', r)
  expect(r).toMatchObject({ deadWhileHeld: 3, again: 'ok:3', dead: 0, outside: 0, unfixedLines: 0 })
  expect(r.first.startsWith('ok')).toBe(false)
})

test('Y1c move fails, then an outside edit to the OLD name (still there): logged', async () => {
  await three()
  watchIt([])
  await sleep(200)
  const release = await lock(p(OLD), 'ReadWrite')
  const first = await run()
  await release()
  await writeFile(p(OLD), B + 'sửa ngoài\n')
  await sleep(2500)
  const r = { first, outside: (await logLines(/Sửa ngoài ứng dụng: \[\[Lê Thị B\]\]/)).length }
  console.log('Y1c', r)
  expect(r.outside).toBe(1)
})

// ---- 2. Broken-YAML linking notes ---------------------------------------------------
const BAD = '---\nho_ten: [chưa đóng\n---\n'
test('Y2a broken-YAML notes that link with an alias, a path, an embed, a heading, and from the YAML itself: each is named, none is written', async () => {
  const kinds: Record<string, string> = {
    'Bí danh': BAD + 'Có [[Lê Thị B|chị B]].\n',
    'Đường dẫn': BAD + 'Có [[Người/Lê Thị B]].\n',
    'Nhúng': BAD + 'Có ![[Lê Thị B]].\n',
    'Đề mục': BAD + 'Có [[Lê Thị B#Ghi chú]].\n',
    'Trong YAML': '---\nvo: "[[Lê Thị B]]"\nho_ten: [chưa đóng\n---\nthân\n',
    'CRLF': BAD.replace(/\n/g, '\r\n') + 'Có [[Lê Thị B]].\r\n',
  }
  for (const [n, t] of Object.entries(kinds)) await writeFile(p(`Gia đình/${n}.md`), t)
  await three()
  const diffs: VaultDiff[] = []
  watchIt(diffs)
  await sleep(200)
  const before = await Promise.all(Object.keys(kinds).map(n => bytes(`Gia đình/${n}.md`)))
  const first = await run()
  await sleep(2500)
  const after = await Promise.all(Object.keys(kinds).map(n => bytes(`Gia đình/${n}.md`)))
  const named = Object.keys(kinds).filter(n => first.includes(`Gia đình/${n}.md`))
  const logged = Object.keys(kinds).filter(async n => (await logText()).includes(`[[${n}]]`))
  const line = await logLines(/chưa sửa được/)
  const r = { first, named: named.length, sameBytes: before.every((b, i) => b.equals(after[i])), dead: await deadIn(HOUSES), moved: await exists(p(NEW)), line, inLine: Object.keys(kinds).filter(n => line.join('').includes(`[[${n}]]`)).length, outside: (await logLines(/Sửa ngoài/)).length, logged: logged.length }
  console.log('Y2a', r)
  expect(r).toMatchObject({ named: 6, inLine: 6, sameBytes: true, dead: 0, moved: true, outside: 0 })
  expect(first.startsWith('links_not_fixed')).toBe(true)
})

test('Y2b the RENAMED note itself has broken YAML and links to itself: moved, same bytes, named by its new path', async () => {
  await writeFile(p(OLD), BAD + 'Xem [[Lê Thị B]].\n')
  await three()
  const before = await bytes(OLD)
  const first = await run()
  const r = { first, moved: await exists(p(NEW)), sameBytes: before.equals(await bytes(NEW)), dead: await deadIn(HOUSES), line: await logLines(/chưa sửa được/) }
  console.log('Y2b', r)
  expect(r).toMatchObject({ first: 'links_not_fixed ["Người/Lê Thị Bình.md"]', moved: true, sameBytes: true, dead: 0 })
  expect(r.line.length).toBe(1)
})

test('Y2c a broken note that links to ANOTHER note with the same name by path is not named (no false alarm)', async () => {
  await mkdir(p('Khác'))
  await writeFile(p('Khác/Lê Thị B.md'), B)
  await writeFile(p('Gia đình/Hỏng.md'), BAD + 'Có [[Khác/Lê Thị B]].\n')
  await three()
  const first = await run()
  const r = { first, text: await read('Gia đình/Hỏng.md') }
  console.log('Y2c', r)
  expect(r.first).toBe('ok:3')
})

test('Y2d broken linking note: after links_not_fixed, renaming BACK makes its link good again with plain success', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), BAD + 'Có [[Lê Thị B]].\n')
  await three()
  const first = await run()
  const back = await run(NEW, OLD)
  const r = { first, back, oldBack: await exists(p(OLD)), live: (await deadIn(HOUSES)) === 3 && (await read('Gia đình/Hỏng.md')).includes('[[Lê Thị B]]') }
  console.log('Y2d', r)
  expect(r).toMatchObject({ back: 'ok:3', oldBack: true, live: true })
})

// ---- 3. Not-UTF-8 linking notes -----------------------------------------------------
test('Y3a a Latin-1 byte OUTSIDE the link, CRLF, watcher on: named, same bytes, no false "outside edit" line', async () => {
  const b = Buffer.concat([Buffer.from('ghi ch'), Buffer.from([0xfa]), Buffer.from(' [[Lê Thị B]]\r\nhết\r\n', 'utf8')])
  await writeFile(p('Gia đình/Cũ.md'), b)
  await three()
  watchIt([])
  await sleep(200)
  const first = await run()
  await sleep(2500)
  const r = { first, sameBytes: b.equals(await bytes('Gia đình/Cũ.md')), dead: await deadIn(HOUSES), outside: (await logLines(/Sửa ngoài/)).length, line: (await logLines(/chưa sửa được liên kết trong \[\[Cũ\]\]/)).length }
  console.log('Y3a', r)
  expect(r).toEqual({ first: 'links_not_fixed ["Gia đình/Cũ.md"]', sameBytes: true, dead: 0, outside: 0, line: 1 })
})

test('Y3b (information) a UTF-16 note (Notepad "Unicode") that links to the renamed note: same bytes; is it named?', async () => {
  const b = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Có [[Lê Thị B]].\r\n', 'utf16le')])
  await writeFile(p('Gia đình/Notepad.md'), b)
  await three()
  const first = await run()
  const r = { flag: store.get('Gia đình/Notepad.md')?.note?.error, first, sameBytes: b.equals(await bytes('Gia đình/Notepad.md')), dead: await deadIn(HOUSES) }
  console.log('Y3b', r)
  expect(r.sameBytes).toBe(true)
  expect(r.first.startsWith('ok')).toBe(false) // safe = told
})

test('Y3c (information) a Windows-1252 note where the link name itself holds the bad byte: same bytes; is it named?', async () => {
  await writeFile(p('Người/Hoà An.md'), '---\nho_ten: Hoà An\n---\n')
  const b = Buffer.concat([Buffer.from('Xem [[Ho'), Buffer.from([0xe0]), Buffer.from(' An]].\n')])
  await writeFile(p('Gia đình/Tây.md'), b)
  await store.load()
  const first = await run('Người/Hoà An.md', 'Người/Hoà Ân.md')
  const r = { flag: store.get('Gia đình/Tây.md')?.note?.error, first, sameBytes: b.equals(await bytes('Gia đình/Tây.md')) }
  console.log('Y3c', r)
  expect(r.sameBytes).toBe(true)
  expect(r.first.startsWith('ok')).toBe(false) // safe = told
})

test('Y3d a UTF-8 note WITH a BOM (valid UTF-8) that links: link fixed, BOM and CRLF kept', async () => {
  const b = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('Có [[Lê Thị B]].\r\nhết\r\n', 'utf8')])
  await writeFile(p('Gia đình/BOM.md'), b)
  await three()
  const first = await run()
  const a = await bytes('Gia đình/BOM.md')
  const want = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('Có [[Lê Thị Bình]].\r\nhết\r\n', 'utf8')])
  const r = { first, flag: store.get('Gia đình/BOM.md')?.note?.error, exact: want.equals(a), sameAsBefore: b.equals(a) }
  console.log('Y3d', r, JSON.stringify(a.toString('utf8')))
  expect(r.first.startsWith('ok') && r.sameAsBefore).toBe(false) // not: success with the link still dead
  if (r.first.startsWith('ok')) expect(r.exact).toBe(true)
})

// ---- 4. Rename again after links_not_fixed ------------------------------------------
test('Y4a broken note only: the same rename again gives an error (never plain success), nothing rewritten, no second move line', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), BAD + 'Có [[Lê Thị B]].\n')
  await three()
  const before = await bytes('Gia đình/Hỏng.md')
  const first = await run()
  const again = await run()
  const third = await run()
  const r = { first, again, third, sameBytes: before.equals(await bytes('Gia đình/Hỏng.md')), moveLines: (await logLines(/· Đổi tên Lê Thị B → Lê Thị Bình$/)).length, unfixedLines: (await logLines(/chưa sửa được/)).length }
  console.log('Y4a', r)
  expect(r.again.startsWith('ok')).toBe(false)
  expect(r).toMatchObject({ sameBytes: true, moveLines: 1 })
})

test('Y4b broken note + a note that cannot be written (made read-only after the checks, injected): first names both; again fixes the writable one and still names the broken one', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), BAD + 'Có [[Lê Thị B]].\n')
  await three()
  const orig = store.realAbs.bind(store)
  let hit = false
  store.realAbs = async (rel: string) => { if (!hit && rel === 'Gia đình/Nhà 2.md') { hit = true; await chmod(p(rel), 0o444) } return orig(rel) }
  const first = await run()
  const afterFirst = await deadIn(HOUSES)
  await chmod(p('Gia đình/Nhà 2.md'), 0o666)
  const again = await run()
  const afterAgain = await deadIn(HOUSES)
  const third = await run()
  const r = { hit, first, afterFirst, again, afterAgain, third, brokenStillOld: (await read('Gia đình/Hỏng.md')).includes('[[Lê Thị B]]'), moveLines: (await logLines(/· Đổi tên Lê Thị B → Lê Thị Bình$/)).length, unfixed: await logLines(/chưa sửa được/) }
  console.log('Y4b', r)
  expect(r).toMatchObject({ hit: true, afterFirst: 1, afterAgain: 0, moveLines: 1 })
  expect(r.first).toContain('Nhà 2'); expect(r.first).toContain('Hỏng')
  expect(r.again).toBe('links_not_fixed ["Gia đình/Hỏng.md"]')
  expect(r.third.startsWith('ok')).toBe(false)
})

test('Y4c (information) broken note: pastor repairs the YAML outside (link still old), same rename again', async () => {
  await writeFile(p('Gia đình/Hỏng.md'), BAD + 'Có [[Lê Thị B]].\n')
  await three()
  const first = await run()
  await writeFile(p('Gia đình/Hỏng.md'), '---\nho_ten: đã sửa\n---\nCó [[Lê Thị B]].\n')
  await store.refresh()
  const again = await run()
  const r = { first, again, stillOld: (await read('Gia đình/Hỏng.md')).includes('[[Lê Thị B]]') }
  console.log('Y4c', r)
  expect(r.again.startsWith('ok') && r.stillOld).toBe(false) // an error is enough here; plain success would be silent
})

// ---- 5. The renamed note is held by another program ---------------------------------
for (const share of ['None', 'Read', 'ReadWrite', 'ReadWrite, Delete', 'Delete']) {
  test(`Y5 renamed note held with share "${share}", watcher on: never success with dead links; after release the same rename again leaves none; no false outside line`, async () => {
    await three()
    const diffs: VaultDiff[] = []
    watchIt(diffs)
    await sleep(200)
    const release = await lock(p(OLD), share)
    const first = await run()
    const moved = await exists(p(NEW)), deadFirst = await deadIn(HOUSES)
    await release()
    const again = deadFirst ? await run() : 'not needed'
    await sleep(2500)
    const r = { share, first, moved, deadFirst, again, dead: await deadIn(HOUSES), outside: await logLines(/Sửa ngoài/), flag: store.get(NEW)?.note?.error, moveLines: (await logLines(/· Đổi tên Lê Thị B → Lê Thị Bình$/)).length }
    console.log('Y5', r)
    expect(r.first.startsWith('ok') && r.deadFirst > 0).toBe(false)
    expect(r.dead).toBe(0)
    expect(r.moveLines).toBe(1)
    expect(r.outside.length).toBe(0)
  })
}

test('Y5s renamed note links to ITSELF and is held (share ReadWrite): refused or failed with an error, nothing half done; again after release finishes', async () => {
  await writeFile(p(OLD), B + 'Xem [[Lê Thị B]].\n')
  await three()
  const release = await lock(p(OLD), 'ReadWrite')
  const first = await run()
  const moved = await exists(p(NEW)), deadFirst = await deadIn(HOUSES)
  await release()
  const again = await run()
  const r = { first, moved, deadFirst, again, dead: await deadIn(HOUSES), self: (await read(NEW)).includes('[[Lê Thị Bình]]') }
  console.log('Y5s', r)
  expect(r).toMatchObject({ moved: false, deadFirst: 3, again: 'ok:4', dead: 0, self: true })
})
