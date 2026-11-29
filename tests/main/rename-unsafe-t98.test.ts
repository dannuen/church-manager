// T-98 (T-97 findings 1 and 6): a rename keeps an empty top part whole, and a note the write guard refuses gets a
// sentence with no Thử lại (it can never work). Fake data only, temp folders under os.tmpdir() (rule 13).
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'
import { encodeError, plainError, plainRenameError } from '../../src/shared/errors'

let top: string, dir: string
const p = (rel: string) => join(dir, rel)
// Every field indented two spaces: a changed field is refused by the guard (T-97 optional 4, not fixed).
const UNSAFE = '---\n  voi: "[[Lê Thị B]]"\n  x: 1\n---\n'

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'cm-t98-'))
  dir = join(top, 'Vault')
  await mkdir(p('Người'), { recursive: true }); await mkdir(p('Nhóm'))
  await writeFile(p('Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
})
afterEach(() => rm(top, { recursive: true, force: true }))

const rename = async () => { const s = new VaultStore(dir); await s.load(); return renameNote(s, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md').then(() => null, e => e) }

test('a linked note with an empty top part changes only in its body', async () => {
  await writeFile(p('Nhóm/Họp.md'), '---  \n---\nGặp [[Lê Thị B]].\n')
  expect(await rename()).toBe(null)
  expect(await readFile(p('Nhóm/Họp.md'), 'utf8')).toBe('---  \n---\nGặp [[Lê Thị C]].\n')
})

test('a guard-refused note: named, not written, no Thử lại, never "all fixed"', async () => {
  await writeFile(p('Nhóm/Họp.md'), UNSAFE)
  const e = await rename()
  expect(e?.message).toBe('links_not_fixed')
  expect(await readFile(p('Nhóm/Họp.md'), 'utf8')).toBe(UNSAFE)
  for (const r of [plainError(encodeError(e), 'note'), plainRenameError(encodeError(e))]) {
    expect(r.retry).toBe(false)
    expect(r.text).toContain('Họp')
    expect(r.text).toContain('Obsidian')
    expect(r.text).not.toContain('Thử lại')
    expect(r.text).toMatch(/^Ghi chú đã được đổi tên\./)
  }
})

test('a guard-refused note and a note another program could not take: Thử lại stays for the second only', async () => {
  await writeFile(p('Nhóm/Họp.md'), UNSAFE)
  const e = Object.assign(new Error('links_not_fixed'), { notes: ['Nhóm/Khác.md'], unsafe: ['Nhóm/Họp.md'] })
  const r = plainError(encodeError(e), 'note')
  expect(r.retry).toBe(true)
  expect(r.text).toContain('vẫn dùng tên cũ: Khác.')
  expect(r.text).toContain('Họp')
  expect(r.text.indexOf('Họp')).toBeGreaterThan(r.text.indexOf('Thử lại'))
})

test('the same rename again after a guard refusal still names the note and still has no Thử lại', async () => {
  await writeFile(p('Nhóm/Họp.md'), UNSAFE)
  const s = new VaultStore(dir); await s.load()
  await renameNote(s, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md').catch(() => {})
  const again = await renameNote(s, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md').catch(e => e)
  expect(again?.message).toBe('links_not_fixed')
  expect(plainError(encodeError(again), 'note').retry).toBe(false)
})
