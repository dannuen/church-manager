// T-86 Reviewer probes (core and main side) for ad33400 (T-85) and 395a4de (T-87). Fake data in the temp folder only.
// Run: npx vitest run --config evidence/T-86/vitest.config.ts
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseNote, serializeNote } from '../../src/core/note'
import { serializeNote as serializeOld } from './note-before-T85'
import { personFileName, personNameError } from '../../src/core/people'
import { VaultStore } from '../../src/main/vault'
import { createNote, renameNote } from '../../src/main/writer'
import { encodeError, plainError, plainRenameError } from '../../src/shared/errors'
import { defaultListFiles, statusData, listData, readStatusLists, readList, LISTS } from '../../src/core/lists'

const nfd = (s: string) => s.normalize('NFD')

// ---------- serializeNote: a changed list is edited in place (every list the app writes) ----------
type Case = { name: string; raw: string; change: (d: any) => any }
const fm = (yaml: string, body = 'Thân bài.\n') => `---\n${yaml}---\n${body}`
const CASES: Case[] = [
  { name: 'flow list + item', raw: fm('muc: [Mục sư, Truyền đạo]\nan: []\n'), change: d => ({ ...d, muc: [...d.muc, 'Chấp sự'] }) },
  { name: 'flow list reorder', raw: fm('muc: [a, b, c]\n'), change: d => ({ ...d, muc: ['c', 'a', 'b'] }) },
  { name: 'flow list rename one', raw: fm('muc: [a, b, c]\n'), change: d => ({ ...d, muc: ['a', 'B', 'c'] }) },
  { name: 'block list with comments, add', raw: fm('# đầu tệp\nmuc:\n  # trước mục đầu\n  - Mục sư # ghi chú 1\n  # trước mục hai\n  - Truyền đạo\nan: [] # ẩn\nkhac: 1\n'), change: d => ({ ...d, muc: [...d.muc, 'Chấp sự'] }) },
  { name: 'block list with comments, remove first', raw: fm('muc:\n  # trước mục đầu\n  - Mục sư # ghi chú 1\n  # trước mục hai\n  - Truyền đạo # ghi chú 2\n'), change: d => ({ ...d, muc: ['Truyền đạo'] }) },
  { name: 'block list with comments, rename first', raw: fm('muc:\n  - Mục sư # ghi chú 1\n  - Truyền đạo # ghi chú 2\n'), change: d => ({ ...d, muc: ['Mục sư nhiệm chức', 'Truyền đạo'] }) },
  { name: 'hide one (empty flow an gets an item)', raw: fm('muc:\n  - a\n  - b\nan: []\n'), change: d => ({ ...d, an: ['a'] }) },
  { name: 'unhide all (an back to empty)', raw: fm('muc:\n  - a\n  - b\nan:\n  - a\n'), change: d => ({ ...d, an: [] }) },
  { name: 'unhide one of two', raw: fm('muc:\n  - a\n  - b\nan:\n  - a\n  - b\n'), change: d => ({ ...d, an: ['b'] }) },
  { name: 'numbers and yes in a list', raw: fm('muc:\n  - 2020\n  - 007\n  - yes\n  - 0x1F\n'), change: d => ({ ...d, muc: [...d.muc, 'mới'] }) },
  { name: 'duplicates', raw: fm('muc:\n  - a\n  - a\n  - b\n'), change: d => ({ ...d, muc: ['a', 'b', 'a'] }) },
  { name: 'null item kept', raw: fm('muc:\n  - a\n  -\n  - b\n'), change: d => ({ ...d, muc: [...d.muc, 'c'] }) },
  { name: 'nested list inside item', raw: fm('moc:\n  - loai: Báp-têm\n    ngay: 2020-01-05\n    nguoi: [a, b]\n  - loai: Tin Chúa\n    ngay: 2019\n'), change: d => ({ ...d, moc: [...d.moc, { loai: 'Kỷ luật', tu: '2026-01' }] }) },
  { name: 'anchor and alias, drop the anchor item', raw: fm('muc:\n  - &x Mục sư\n  - *x\n  - b\n'), change: d => ({ ...d, muc: [d.muc[1], 'b', 'c'] }) },
  { name: 'anchor used by another key, drop the anchor item', raw: fm('muc:\n  - &x Mục sư\n  - b\nchinh: *x\n'), change: d => ({ ...d, muc: ['b', 'c'] }) },
  { name: 'CRLF block list', raw: fm('muc:\n  - a\n  - b\nan: []\n').replace(/\n/g, '\r\n'), change: d => ({ ...d, muc: ['a', 'b', 'c'] }) },
  { name: 'quoted items keep quotes', raw: fm('muc:\n  - "a: b"\n  - \'c\'\n'), change: d => ({ ...d, muc: [...d.muc, 'd'] }) },
  { name: 'trang_thai entries (setStatus shape)', raw: fm('ho_ten: A\ntrang_thai:\n  - ten: Khách # lúc đầu\n    tu: 2020-01\n'), change: d => ({ ...d, trang_thai: [{ ...d.trang_thai[0], den: '2026-11' }, { ten: 'Tín hữu', tu: '2026-11' }] }) },
  { name: 'trang_thai keep first, add', raw: fm('ho_ten: A\ntrang_thai:\n  - ten: Khách # lúc đầu\n    tu: 2020-01\n    den: 2021-02\n'), change: d => ({ ...d, trang_thai: [...d.trang_thai, { ten: 'Tín hữu', tu: '2026-11' }] }) },
  { name: 'list value becomes a scalar', raw: fm('muc:\n  - a\n'), change: d => ({ ...d, muc: 'a' }) },
  { name: 'scalar becomes a list', raw: fm('email: a@b.c\n'), change: d => ({ ...d, email: ['a@b.c', 'x@y.z'] }) },
  { name: 'scalar number becomes a list (what the form does for dien_thoai: 0901234567)', raw: fm('dien_thoai: 0901234567\n'), change: d => ({ ...d, dien_thoai: [d.dien_thoai, { so: '0987' }] }) },
  { name: 'list with a trailing blank line and comment after', raw: fm('muc:\n  - a\n  - b\n\n# cuối\nan: []\n'), change: d => ({ ...d, muc: ['a', 'b', 'c'] }) },
]

test('S1: after a list change the file reads back as exactly the data that was saved (every case)', () => {
  for (const c of CASES) {
    const n = parseNote(c.raw)
    expect(n.error, c.name).toBeUndefined()
    const next = c.change(structuredClone(n.data))
    let out = '', outOld = ''
    try { out = serializeNote(n, next, n.body) } catch (e: any) { out = 'THROWS: ' + e.message }
    try { outOld = serializeOld(n, next, n.body) } catch (e: any) { outOld = 'THROWS: ' + e.message }
    const back = parseNote(out)
    console.log(`S1 [${c.name}]${out === outOld ? ' (same as before T-85)' : ''}\n--- now ---\n${out}${out === outOld ? '' : `--- before T-85 ---\n${outOld}`}`)
    expect.soft(back.error, `${c.name}: the saved file is not broken`).toBeUndefined()
    expect.soft(back.data, `${c.name}: reads back as the saved data`).toEqual(next)
    expect.soft(back.body, c.name).toBe(n.body)
    // Saving the same data again changes nothing (rule 12).
    if (!back.error) expect.soft(serializeNote(back, structuredClone(next), back.body), `${c.name}: second save is a no-op`).toBe(out)
  }
})

test('S2: the four default list files, changed the way the Lists page changes them, read back right and keep comments outside the changed list', () => {
  for (const f of defaultListFiles()) {
    const first = serializeNote(null, f.data, '')
    const withComment = first.replace('---\n', '---\n# ghi chú của mục sư\n')
    const n = parseNote(withComment)
    const rec = { rel: f.rel, name: '', data: n.data, body: n.body, mtimeMs: 0 }
    let next: Record<string, unknown>
    if (f.rel === LISTS.trang_thai.rel) {
      const l = readStatusLists(rec); l.groups.trong = [...l.groups.trong, 'Thành viên chính thức']; l.hidden = ['Liên hệ']
      next = statusData(rec, l)
    } else {
      const l = readList(rec, []); l.items = [l.items[1], l.items[0], ...l.items.slice(2), 'Mới']; l.hidden = [l.items[0]]
      next = listData(rec, l)
    }
    const out = serializeNote(n, next, n.body)
    console.log(`S2 ${f.rel}\n${out}`)
    expect.soft(parseNote(out).data, f.rel).toEqual(next)
    expect.soft(out, f.rel).toContain('# ghi chú của mục sư')
    expect.soft(Object.keys(parseNote(out).data), `${f.rel}: key order`).toEqual(Object.keys(n.data))
  }
})

// ---------- T-87: person names in core and the bridge ----------
const NAMES: [string, string][] = [
  ['.', 'bad_name'], ['..', 'bad_name'], ['...', 'bad_name'], ['CON', 'bad_name'], ['con', 'bad_name'], ['Con.txt', 'bad_name'], ['NUL', 'bad_name'], ['COM1', 'bad_name'], ['lpt9', 'bad_name'], ['AUX.x.y', 'bad_name'],
  ['Lê Thị Mai.', 'bad_name'], ['Lê Thị Mai ', 'bad_name'], ['a:b', 'bad_name'], ['a/b', 'bad_name'], ['a\\b', 'bad_name'], ['a\tb', 'bad_name'], ['a\nb', 'bad_name'],
  ['x'.repeat(121), 'too_long'], ['ế'.repeat(121), 'too_long'], [nfd('ế'.repeat(120)), ''], ['x'.repeat(120), ''],
  [nfd('Trần Thị Ánh'), ''], ['Conan', ''], ['Lê Văn A.B', ''], ['Constantine', ''], ['Nguyễn Văn Con', ''], ['COM10', ''], ['', '?'], ['   ', 'bad_name'], ['CONIN$', '?'], ['CONOUT$', '?'], ['.ẩn', '?'], [' đầu', '?'],
]
const short = (name: string) => JSON.stringify(name.length > 30 ? name.slice(0, 6) + `… (${[...name.normalize('NFC')].length} chars)` : name)

test('N1: personNameError and personFileName on the T-87 name list', () => {
  for (const [name, want] of NAMES) {
    const got = personNameError(name) ?? ''
    let file: string
    try { file = JSON.stringify(personFileName(name, 'unknown', new Set())) } catch (e: any) { file = 'throws ' + e.message }
    console.log(`N1 ${short(name)} -> personNameError: ${got || 'ok'} | personFileName: ${file.length > 60 ? file.slice(0, 20) + '…' : file}`)
    if (want !== '?') expect.soft(got, JSON.stringify(name)).toBe(want)
  }
})

test('N2: the bridge createNote on the same names writes nothing for a refused name', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cm-t86-'))
  try {
    await mkdir(join(dir, 'Người'))
    const store = new VaultStore(dir); await store.load()
    for (const [name, want] of NAMES) {
      const rel = `Người/${name}.md`
      const got = await createNote(store, rel, { ho_ten: 'x' }, '', 'Thêm', new Date(2026, 10, 29)).then(() => 'written', (e: any) => String(e.message).split('\n')[0])
      const plain = got === 'written' ? '' : plainError(encodeError(new Error(got)), 'create').text
      console.log(`N2 ${short(name)} -> ${got}${plain ? ' | ' + plain.slice(0, 70) + '…' : ''}`)
      if (want && want !== '?') expect.soft(got, JSON.stringify(name)).not.toBe('written')
      if (want === '') expect.soft(got, JSON.stringify(name)).toBe('written')
    }
    const files = await readdir(join(dir, 'Người'))
    console.log('N2 files in Người/ at the end:', files.map(f => (f.length > 30 ? f.slice(0, 8) + `…(${f.length})` : f)))
    console.log('N2 anything outside Người/:', (await readdir(dir)).filter(f => f !== 'Người' && f !== '_log'))
    for (const f of files) expect.soft(f.normalize('NFC'), 'file names are NFC').toBe(f)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

// ---------- T-85 writer line: Thử lại (the same rename again) after links_not_fixed ----------
test('R5: the same rename again, while the repaired note is held by another program, tells the truth', async () => {
  const top = await mkdtemp(join(tmpdir(), 'cm-t86-'))
  const dir = join(top, 'Vault')
  try {
    await mkdir(join(dir, 'Người'), { recursive: true })
    await writeFile(join(dir, 'Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
    await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: [chưa đóng\n---\nCó [[Lê Thị B]].\n')
    const store = new VaultStore(dir); await store.load()
    const run = () => renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md').then(() => 'ok' as any, (e: any) => e)
    expect((await run()).message).toBe('links_not_fixed')
    await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: Hỏng\n---\nCó [[Lê Thị B]].\n') // repaired in Obsidian
    await store.reread('Người/Hỏng.md')
    await chmod(join(dir, 'Người/Hỏng.md'), 0o444) // ...and still held (read-only)
    const e = await run()
    const sentence = plainRenameError(encodeError(e)).text
    console.log('R5 main answers:', e.message, '| the person page would say:', sentence)
    // The file HAS moved (Lê Thị Bình.md exists), so a sentence that says the file name is still the old one is not true.
    expect((await readdir(join(dir, 'Người'))).includes('Lê Thị Bình.md')).toBe(true)
    expect.soft(sentence, 'the sentence must not say the file still has the old name').not.toContain('tên tệp và các liên kết vẫn là tên cũ')
    await chmod(join(dir, 'Người/Hỏng.md'), 0o666)
    expect(await run()).toBe('ok')
    expect(await readFile(join(dir, 'Người/Hỏng.md'), 'utf8')).toContain('[[Lê Thị Bình]]')
  } finally { await chmod(join(dir, 'Người/Hỏng.md'), 0o666).catch(() => {}); await rm(top, { recursive: true, force: true }) }
})

test('R6: a rename that left a broken note does not get in the way of a later, different rename', async () => {
  const top = await mkdtemp(join(tmpdir(), 'cm-t86-'))
  const dir = join(top, 'Vault')
  try {
    await mkdir(join(dir, 'Người'), { recursive: true })
    await writeFile(join(dir, 'Người/A.md'), '---\nho_ten: A\n---\n')
    await writeFile(join(dir, 'Người/Hỏng.md'), '---\nho_ten: [x\n---\n[[A]]\n')
    const store = new VaultStore(dir); await store.load()
    const r = (a: string, b: string) => renameNote(store, `Người/${a}.md`, `Người/${b}.md`).then(() => 'ok', (e: any) => e.message)
    expect(await r('A', 'B')).toBe('links_not_fixed')
    expect(await r('B', 'A')).toBe('ok') // back again: the broken note's [[A]] is right again
    expect(await r('A', 'C')).toBe('links_not_fixed')
    expect(await r('A', 'B')).toBe('not_found') // A is gone and A→B is not the unfinished one any more
    console.log('R6 files:', await readdir(join(dir, 'Người')))
    expect((await readdir(join(dir, 'Người'))).sort()).toEqual(['C.md', 'Hỏng.md'])
  } finally { await rm(top, { recursive: true, force: true }) }
})
