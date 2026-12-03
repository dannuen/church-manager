// T-97 Reviewer: findings on commit bfed50a as tests. Each test states what a SAFE app does; a failing test is the proof.
// Fake data only, temp folders under os.tmpdir() (outside OneDrive). Run:
//   npx vitest run --config evidence/T-97/vitest.config.ts evidence/T-97/attack.test.ts --reporter=verbose
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'
import { parseNote, serializeNote } from '../../src/core/note'
import { encodeError, plainError } from '../../src/shared/errors'

const save = (raw: string, f: (d: any, b: string) => [any, string]) => {
  const n = parseNote(raw); if (n.error) throw new Error('BROKEN FIXTURE')
  const [d, b] = f(structuredClone(n.data), n.body)
  try { return serializeNote(n, d, b) } catch (e: any) { return `REFUSED: ${e.message}` }
}
const body = (d: any, b: string): [any, string] => [d, b + 'Thêm.\n']

let top: string
beforeEach(async () => { top = await mkdtemp(join(tmpdir(), 'cm-t97-')) })
afterEach(() => rm(top, { recursive: true, force: true }))

describe('1 (must-fix): a top part with no field is rewritten when only the body changes', () => {
  // The pastor (or a rename) changes only the body. Safe: the lines from the first --- to the second --- stay as they were.
  const tops: [string, string][] = [
    ['1a empty top part', '---\n---\n'],
    ['1b empty top part, CRLF', '---\r\n---\r\n'],
    ['1c only blank lines', '---\n\n\n---\n'],
    ['1d only a comment', '---\n# mẫu ghi chú nhóm\n---\n'],
    ['1e --- lines that end in spaces', '---  \n--- \n'],
  ]
  for (const [name, front] of tops) test(`${name}: change only the body`, () => {
    const raw = front + 'Gặp [[Lê Thị B]].\n'
    expect(save(raw, body)).toBe(raw + 'Thêm.\n')
  })
  test('1f in the app: renaming a person rewrites the top part of a linked note that has an empty top part, and says all links are fixed', async () => {
    const dir = join(top, 'Vault'); await mkdir(join(dir, 'Người'), { recursive: true }); await mkdir(join(dir, 'Nhóm'))
    await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
    await writeFile(join(dir, 'Nhóm/Họp.md'), '---  \n---\nGặp [[Lê Thị B]].\n')
    const store = new VaultStore(dir); await store.load()
    await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md') // no error: "all fixed"
    expect(await readFile(join(dir, 'Nhóm/Họp.md'), 'utf8')).toBe('---  \n---\nGặp [[Lê Thị C]].\n')
  })
})

describe('2 (optional): a good file is refused although only the body changes', () => {
  const files: [string, string][] = [
    ['2a JSON top part (Obsidian reads it)', '---\n{"ho_ten": "A", "tags": ["a","b"]}\n---\nThân.\n'],
    ['2b a |+ text as the last field, blank lines after it', '---\nho_ten: A\nghi_chu: |+\n  a\n\n\n---\nThân.\n'],
  ]
  for (const [name, raw] of files) test(`${name}: change only the body`, () => expect(save(raw, body)).toBe(raw + 'Thêm.\n'))
  test('2c every field indented two spaces: add a field', () => {
    const raw = '---\n  ho_ten: A\n  ten_goi: An\n---\n'
    expect(save(raw, (d, b) => [{ ...d, nghe: 'may' }, b])).not.toMatch(/^REFUSED/)
  })
  test('2d a top part with only a comment: add a field', () => {
    const raw = '---\n# mẫu\n---\n'
    expect(save(raw, (d, b) => [{ ...d, nghe: 'may' }, b])).toBe('---\n# mẫu\nnghe: may\n---\n')
  })
})

describe('3 (optional): after a rename, a note the guard refused gets a sentence with advice that cannot work', () => {
  test('3a the note is fine, yet the sentence offers Thử lại, which can never succeed', async () => {
    const dir = join(top, 'Vault'); await mkdir(join(dir, 'Người'), { recursive: true }); await mkdir(join(dir, 'Nhóm'))
    await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
    const X = '---\n{"tags": ["a","b"]}\n---\nGặp [[Lê Thị B]].\n'
    await writeFile(join(dir, 'Nhóm/Họp.md'), X)
    const store = new VaultStore(dir); await store.load()
    const err = await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md').catch(e => e)
    expect(err?.message).toBe('links_not_fixed') // true and named: good
    expect(await readFile(join(dir, 'Nhóm/Họp.md'), 'utf8')).toBe(X) // not written: good
    const again = await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị C.md').catch(e => e)
    console.log('sentence:', plainError(encodeError(again), 'note').text)
    expect(plainError(encodeError(again), 'note').retry, 'Thử lại is offered but fails every time').toBe(false)
  })
})

describe('4 (optional): layout inside a CHANGED field, not checked by the guard', () => {
  test('4a list not indented under its key, blank line between phones: delete the first phone; the other phone keeps its own lines', () => {
    const raw = '---\nho_ten: A\ndien_thoai:\n- nhan: Nhà\n  so: 0901234567\n\n- nhan: Di động\n  so: "0912 345 678"\nx: 1\n---\n'
    expect(save(raw, (d, b) => (d.dien_thoai.shift(), [d, b]))).toContain('\n- nhan: Di động\n  so: "0912 345 678"\n')
  })
  test('4b empty a list: the comment lines that sat between its items are kept', () => {
    const raw = '---\nho_ten: A\ncon:\n  # đầu\n  - "[[B]]"\n  # giữa\n  - "[[C]]"\nx: 1\n---\n'
    const out = save(raw, (d, b) => [{ ...d, con: [] }, b])
    expect(out).toContain('# đầu'); expect(out).toContain('# giữa')
  })
  test('4c a link fixed inside one item: the other fields of that item keep their own spacing', () => {
    const raw = '---\nho_ten: A\nmoc:\n  - voi: "[[B]]"\n    ghi:  "x"   # c\n---\n'
    expect(save(raw, (d, b) => (d.moc[0].voi = '[[C]]', [d, b]))).toBe(raw.replace('[[B]]', '[[C]]'))
  })
  test('4d clear the only field: no {} line is left', () => {
    expect(save('---\nten_goi: An\n---\nThân.\n', (d, b) => [{}, b])).not.toContain('{}')
  })
})
