// T-85 (T-83 finding 2): after links_not_fixed for a broken linking note, the same rename again
// says the same thing (not not_found), and after the pastor repairs the note it fixes the link. Fake data in os.tmpdir() only.
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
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
