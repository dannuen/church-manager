// T-85 (T-83 finding 2): after links_not_fixed for a broken linking note, the same rename again
// says the same thing (not not_found), and after the pastor repairs the note it fixes the link. Fake data in os.tmpdir() only.
import { mkdtemp, mkdir, writeFile, readFile, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'

let top: string, dir: string
afterEach(() => rm(top, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }))

test('a rename left with a broken linking note can be finished with Thử lại once the note is repaired', async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t85-'))
  dir = join(top, 'Vault')
  await mkdir(join(dir, 'Người'), { recursive: true })
  await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: [chưa đóng\n---\nCó [[Lê Thị B]].\n')
  const store = new VaultStore(dir)
  await store.load()
  const run = () => renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md').then(() => 'ok', (e: any) => e.message)
  expect(await run()).toBe('links_not_fixed')
  expect(await run()).toBe('links_not_fixed') // still broken: says so again
  await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: Hỏng\n---\nCó [[Lê Thị B]].\n') // repaired in Obsidian
  await store.reread('Người/Hỏng.md')
  expect(await run()).toBe('ok')
  expect(await readFile(join(dir, 'Người/Hỏng.md'), 'utf8')).toContain('[[Lê Thị Bình]]')
})

// T-88 (T-86 finding 3): the same rename again, refused because the repaired note is held or changed, still says
// "links not fixed" (the file HAS moved) and names the note, so the page keeps its sentence and Thử lại.
test('a resume refused by a held or changed note is still links_not_fixed, naming the note', async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t88-'))
  dir = join(top, 'Vault')
  await mkdir(join(dir, 'Người'), { recursive: true })
  await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: [chưa đóng\n---\nCó [[Lê Thị B]].\n')
  const store = new VaultStore(dir)
  await store.load()
  const run = () => renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md').then(() => 'ok' as any, (e: any) => e)
  expect((await run()).message).toBe('links_not_fixed')
  await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: Hỏng\n---\nCó [[Lê Thị B]].\n')
  await store.reread('Người/Hỏng.md')
  await chmod(join(dir, 'Người/Hỏng.md'), 0o444) // held
  try {
    const e = await run()
    expect([e.message, e.notes]).toEqual(['links_not_fixed', ['Người/Hỏng.md']])
  } finally { await chmod(join(dir, 'Người/Hỏng.md'), 0o666) }
  await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: Hỏng\n---\nVẫn có [[Lê Thị B]].\n') // changed outside, not reread
  const e2 = await run()
  expect([e2.message, e2.notes]).toEqual(['links_not_fixed', ['Người/Hỏng.md']])
  expect(await run()).toBe('ok')
  expect(await readFile(join(dir, 'Người/Hỏng.md'), 'utf8')).toBe('---\nho_ten: Hỏng\n---\nVẫn có [[Lê Thị Bình]].\n')
})
