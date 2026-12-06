// T-94: the write guard in main. Fake data only, in a temp folder under os.tmpdir() (rule 13).
import { inject } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote, writeMany, writeNote } from '../../src/main/writer'
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'
import { makeFakeChurch } from '../../scripts/fake-church'

let top: string
beforeEach(async () => { top = await mkdtemp(join(tmpdir(), 'cm-t94-')) })
afterEach(() => rm(top, { recursive: true, force: true }))

async function files(dir: string, rel = ''): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...await files(dir, r)); else if (r.endsWith('.md')) out.push(r)
  }
  return out
}

test('the guard over every file of the 1,000-person fake church: no ordinary save is refused', async () => {
  const vault = join(inject('fakeChurch'), 'Vault') // T-261: the run's shared 1,000-person fake church (only read here)
  const all = await files(vault)
  let n = 0
  for (const rel of all) {
    const raw = await readFile(join(vault, rel), 'utf8'), note = parseNote(raw)
    expect(note.error, rel).toBeUndefined()
    expect(writeGuard(note, note.data, note.body, raw), rel).toBe(true)
    const d = note.data as Record<string, any>
    // The saves the screens make: change a field, add a phone, add a key, rename a link, change the body.
    const edits: Record<string, unknown>[] = [{ ...d, ten_goi: 'Tên mới' }, { ...d, t94: 'x' }, { ...d, dien_thoai: [...(d.dien_thoai ?? []), { nhan: 'Mới', so: '0999' }] },
      JSON.parse(JSON.stringify(d).replaceAll('[[', '[[X '))]
    for (const e of edits) { expect(() => serializeNote(note, e, note.body), rel).not.toThrow(); n++ }
    expect(() => serializeNote(note, d, note.body + 'Thêm.\n'), rel).not.toThrow()
  }
  expect(all.length).toBeGreaterThan(1000)
  console.log(`fake church: ${all.length} files, ${n} edits, none refused`)
}, 120_000)

test('saveMany: a file the guard refuses stops the batch before the first file is written', async () => {
  const dir = join(top, 'Vault'); await mkdir(join(dir, 'Người'), { recursive: true })
  const A = '---\nho_ten: A\nchuc_vu: Mục sư\n---\n', B = '---\nmuc:\n  - &x Mục sư\n  - b\nchinh: *x\n---\n'
  await writeFile(join(dir, 'Người/A.md'), A); await writeFile(join(dir, 'Người/B.md'), B)
  const store = new VaultStore(dir); await store.load()
  const items = [{ rel: 'Người/A.md', data: { ho_ten: 'A', chuc_vu: 'Mục sư mới' }, body: '' }, { rel: 'Người/B.md', data: { muc: ['b', 'c'], chinh: 'Mục sư' }, body: '' }]
  const err = await writeMany(store, items, 'Đổi tên').catch(e => e)
  expect(err.message).toBe('note_unsafe')
  expect(err.notes).toEqual(['Người/B.md']) // T-96: the refused note is named
  await expect(writeNote(store, 'Người/B.md', items[1].data, '', 'Sửa')).rejects.toMatchObject({ message: 'note_unsafe', notes: ['Người/B.md'] })
  expect(await readFile(join(dir, 'Người/A.md'), 'utf8')).toBe(A)
  expect(await readFile(join(dir, 'Người/B.md'), 'utf8')).toBe(B)
  expect(await readdir(dir)).not.toContain('_log')
})

test('a rename never says "all fixed" while a note still holds the old link (a link in a comment)', async () => {
  const dir = join(top, 'Vault'); await mkdir(join(dir, 'Người'), { recursive: true }); await mkdir(join(dir, 'Ban'))
  await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
  await writeFile(join(dir, 'Ban/X.md'), '---\nban: "[[Lê Thị B]]"\n# cũ: [[Lê Thị B]]\n---\n')
  const store = new VaultStore(dir); await store.load()
  const err = await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md').catch(e => e)
  expect(err.message).toBe('links_not_fixed')
  expect(err.notes).toEqual(['Ban/X.md'])
  const log = await readFile(join(dir, '_log', (await readdir(join(dir, '_log')))[0]), 'utf8')
  expect(log).toContain('chưa sửa được liên kết trong [[X]]')
})
