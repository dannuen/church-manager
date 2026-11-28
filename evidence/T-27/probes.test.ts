// T-27 Reviewer probes. Each test states the SAFE behaviour; a failing test is the proof of a finding.
// Fake data only, in os.tmpdir() (outside OneDrive). Nothing here touches the app's code.
import { mkdtemp, mkdir, writeFile, readFile, rm, stat, symlink, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, markOutsideEdits } from '../../src/main/writer'
import { makeFakeChurch } from '../../scripts/fake-church'

const now = new Date(2026, 10, 27, 14, 5)
const exists = (p: string) => stat(p).then(() => true, () => false)
let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'cm-t27-')) })
afterEach(async () => { await chmod(join(dir, '_log', '2026-11.md'), 0o666).catch(() => {}); await rm(dir, { recursive: true, force: true }) })

// ---- generator ----
test('P1 generator: a junction that leads into a OneDrive folder is refused', async () => {
  const target = join(dir, 'OneDrive', 'Church')
  await mkdir(target, { recursive: true })
  const link = join(dir, 'link')
  await symlink(target, link, 'junction')
  const r = await makeFakeChurch(link, { people: 1 }).then(() => 'made', (e: Error) => e.message)
  console.log('P1 result:', r, '| folder made inside OneDrive:', await exists(join(target, 'Hội Thánh Ân Điển')))
  expect(r).toBe('onedrive')
})

test('P2 generator: a name with ".." cannot write outside the given folder', async () => {
  const given = join(dir, 'given')
  await mkdir(given)
  const r = await makeFakeChurch(given, { people: 1, name: 'a/../../escaped' }).then(p => p, (e: Error) => 'refused: ' + e.message)
  console.log('P2 result:', r, '| folder made outside the given folder:', await exists(join(dir, 'escaped', 'Vault')))
  expect(await exists(join(dir, 'escaped'))).toBe(false)
})

test('P2b generator: a name with ".." cannot reach a OneDrive folder next to the given folder', async () => {
  const given = join(dir, 'given')
  await mkdir(given)
  const r = await makeFakeChurch(given, { people: 1, name: 'a/../../OneDrive/x' }).then(p => p, (e: Error) => 'refused: ' + e.message)
  console.log('P2b result:', r)
  expect(await exists(join(dir, 'OneDrive'))).toBe(false)
})

// ---- writer: the T-08 note_changed log line ----
async function vault() {
  await mkdir(join(dir, 'Người'))
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  const store = new VaultStore(dir)
  await store.load()
  return store
}
const log = () => readFile(join(dir, '_log', '2026-11.md'), 'utf8').catch(() => '')

test('P3 writer: a refused write never overwrites the outside edit (safety kept)', async () => {
  const store = await vault()
  const outside = '---\nho_ten: Lê Thị B\nghi_chu: mới\n---\n'
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), outside)
  await expect(writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now)).rejects.toThrow('note_changed')
  expect(await readFile(join(dir, 'Người', 'Lê Thị B.md'), 'utf8')).toBe(outside)
  expect((await log()).split('\n').filter(Boolean).length).toBe(1)
})

test('P4 writer: a refused write while the watcher refresh is running gives ONE log line, not two', async () => {
  const store = await vault()
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\nghi_chu: mới\n---\n')
  // Hold the refresh's read of the file, as a slow disk would, until the refused write is done.
  let release!: () => void
  const held = new Promise<void>(r => { release = r })
  const real = store.read.bind(store)
  let first = true
  store.read = async abs => { if (first) { first = false; await held } return real(abs) }
  const refreshing = store.refresh() // what watch.ts run() does
  await new Promise(r => setTimeout(r, 100)) // the refresh has reached the file
  await expect(writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now)).rejects.toThrow('note_changed')
  release()
  const diff = await refreshing
  await markOutsideEdits(store, [...diff.added, ...diff.changed], now) // what watch.ts run() does next
  console.log('P4 log:\n' + await log())
  expect((await log()).split('\n').filter(Boolean).length).toBe(1)
})

test('P5 writer: when the log cannot be written, the refusal is still note_changed and the line is not lost', async () => {
  const store = await vault()
  await mkdir(join(dir, '_log'))
  await writeFile(join(dir, '_log', '2026-11.md'), '')
  await store.refresh()
  await chmod(join(dir, '_log', '2026-11.md'), 0o444) // read-only, as when another program holds it
  await writeFile(join(dir, 'Người', 'Lê Thị B.md'), '---\nho_ten: Lê Thị B\nghi_chu: mới\n---\n')
  const r = await writeNote(store, 'Người/Lê Thị B.md', { ho_ten: 'Y' }, '', 'Sửa', now).then(() => 'written', (e: any) => e.code ?? e.message)
  await chmod(join(dir, '_log', '2026-11.md'), 0o666) // the log is free again
  const diff = await store.refresh()
  await markOutsideEdits(store, [...diff.added, ...diff.changed], now)
  console.log('P5 error given to the caller:', r, '| later refresh changed:', JSON.stringify(diff.changed), '| log:', JSON.stringify(await log()))
  expect(r).toBe('note_changed')
  expect(await log()).toMatch(/Sửa ngoài ứng dụng: \[\[Lê Thị B\]\]/)
})
