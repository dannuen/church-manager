// Tài liệu in main (docs/plans/plan-8.md decisions 6 to 10): list, thumbnails, open, drag in, Xoá.
// A fake church in the temp folder (CONSTITUTION 13). The shell calls are passed in, so nothing opens and no Recycle Bin fills.
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { flushLog } from '../../src/main/writer'
import { docFiles, docPath, copyIn, trashDocument, openDoc, thumb } from '../../src/main/files'

let root: string, vault: string, outside: string, store: VaultStore
const D = 'Tài liệu'
const logText = async () => {
  await flushLog(store)
  const dir = join(vault, '_log')
  const files = await readdir(dir).catch(() => [])
  return (await Promise.all(files.map(f => readFile(join(dir, f), 'utf8')))).join('')
}
const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: Error) => e.message)

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-docs-'))
  vault = join(root, 'Hội Thánh Tam Dân', 'Vault'); outside = join(root, 'ngoài')
  for (const d of [join(vault, D, 'Thư gửi'), join(vault, D, 'Biên bản'), join(vault, '_app'), join(vault, 'Người'), outside]) await mkdir(d, { recursive: true })
  await writeFile(join(vault, D, 'Thư gửi', 'Thư mời.pdf'), '%PDF-1.4 thư')
  await writeFile(join(vault, D, 'Thư gửi', 'a.pdf'), 'cũ')
  await writeFile(join(vault, D, 'Ghi chú chung.docx'), 'docx')
  await writeFile(join(vault, D, 'Biên bản', '2025-03 Biên bản họp BCS.pdf'), '%PDF bb')
  await writeFile(join(vault, D, 'Biên bản', '2025-03 Biên bản họp BCS.md'), '## Tóm tắt\n')
  await writeFile(join(vault, D, 'Biên bản', 'ghi chú.pdf'), '%PDF khác')
  await writeFile(join(vault, D, 'chạy.exe'), 'MZ')
  await writeFile(join(vault, 'Người', 'An.md'), '---\nho_ten: An\n---\n')
  await writeFile(join(outside, 'a.pdf'), 'mới')
  await writeFile(join(outside, 'A.PDF.txt'), 't')
  await writeFile(join(outside, 'không đuôi'), 'x')
  await mkdir(join(outside, 'thư mục'))
  await symlink(outside, join(vault, D, 'link'), 'junction')
  store = new VaultStore(vault)
  await store.load()
})
afterEach(() => rm(root, { recursive: true, force: true }))

test('docFiles: every file under Tài liệu with its group, name, ext; a folder outside Tài liệu is bad_path', async () => {
  const list = docFiles(store, D)
  const thu = list.find(f => f.name === 'Thư mời.pdf')!
  expect(thu).toMatchObject({ rel: `${D}/Thư gửi/Thư mời.pdf`, ext: 'pdf', group: 'Thư gửi', size: Buffer.byteLength('%PDF-1.4 thư') })
  expect(list.find(f => f.name === 'Ghi chú chung.docx')).toMatchObject({ group: '', ext: 'docx' })
  expect(list.some(f => f.rel.startsWith('Người/'))).toBe(false)
  expect(docFiles(store, `${D}/Biên bản`).map(f => f.name).sort()).toEqual(['2025-03 Biên bản họp BCS.md', '2025-03 Biên bản họp BCS.pdf', 'ghi chú.pdf'])
  for (const bad of ['Người', '', `${D}/../Người`, 'Tài liệu x']) expect(() => docFiles(store, bad)).toThrow('bad_path')
})

test('docPath refuses paths outside Tài liệu, tricks and a junction out; a missing file is not_found', async () => {
  expect(await docPath(store, `${D}/Thư gửi/Thư mời.pdf`)).toBe(join(vault, D, 'Thư gửi', 'Thư mời.pdf'))
  for (const bad of ['Người/An.md', `${D}/../Người/An.md`, `${D}\\..\\x`, `${D}/link/a.pdf`, `${D}/.GIT/x`, 'C:/x', `${D}`, 42 as any])
    expect(await code(docPath(store, bad))).toBe('bad_path')
  expect(await code(docPath(store, `${D}/không có.pdf`))).toBe('not_found')
})

test('copyIn: a second a.pdf becomes a (2).pdf, the old file stays, one log line each, into the group', async () => {
  const first = await copyIn(store, [join(outside, 'a.pdf')], 'Thư gửi')
  expect(first).toEqual([`${D}/Thư gửi/a (2).pdf`])
  const second = await copyIn(store, [join(outside, 'a.pdf'), join(outside, 'a.pdf'), join(outside, 'không đuôi')], 'Thư gửi')
  expect(second).toEqual([`${D}/Thư gửi/a (3).pdf`, `${D}/Thư gửi/a (4).pdf`, `${D}/Thư gửi/không đuôi`])
  expect(await readFile(join(vault, D, 'Thư gửi', 'a.pdf'), 'utf8')).toBe('cũ')
  expect(await readFile(join(vault, D, 'Thư gửi', 'a (2).pdf'), 'utf8')).toBe('mới')
  expect(store.get(`${D}/Thư gửi/a (3).pdf`)?.size).toBe(Buffer.byteLength('mới'))
  const root = await copyIn(store, [join(outside, 'A.PDF.txt'), join(outside, 'không đuôi')], '')
  expect(root).toEqual([`${D}/A.PDF.txt`, `${D}/không đuôi`])
  const log = await logText()
  for (const n of ['a (2).pdf', 'a (3).pdf', 'a (4).pdf', 'không đuôi']) expect(log).toContain(`Thêm tài liệu: ${n}\n`)
  expect(log.match(/Thêm tài liệu/g)).toHaveLength(6)
})

test('copyIn: letter case counts as the same name (as on Windows)', async () => {
  await writeFile(join(outside, 'A.pdf'), 'hoa')
  expect(await copyIn(store, [join(outside, 'A.pdf')], 'Thư gửi')).toEqual([`${D}/Thư gửi/A (2).pdf`])
})

test('copyIn: a folder in the drop copies nothing (drop_folder); a bad group is bad_path', async () => {
  expect(await code(copyIn(store, [join(outside, 'a.pdf'), join(outside, 'thư mục')], 'Thư gửi'))).toBe('drop_folder')
  expect(await code(copyIn(store, [join(outside, 'nope.pdf')], 'Thư gửi'))).toBe('drop_folder')
  expect((await readdir(join(vault, D, 'Thư gửi'))).sort()).toEqual(['Thư mời.pdf', 'a.pdf'])
  for (const g of ['..', '../Người', 'a/b', 'link', '.git']) expect(await code(copyIn(store, [join(outside, 'a.pdf')], g))).toBe('bad_path')
  expect(await code(copyIn(store, 'x' as any, ''))).toBe('bad_path')
  expect(await logText()).not.toContain('Thêm tài liệu')
})

test('trashDocument: the file goes to the bin, leaves the list, one log line; biên bản files are refused', async () => {
  const binned: string[] = []
  await trashDocument(store, `${D}/Thư gửi/Thư mời.pdf`, async p => { binned.push(p) })
  expect(binned).toEqual([join(vault, D, 'Thư gửi', 'Thư mời.pdf')])
  expect(store.get(`${D}/Thư gửi/Thư mời.pdf`)).toBeUndefined()
  expect(await logText()).toContain('Xoá tài liệu: Thư gửi/Thư mời.pdf\n')
  for (const bb of ['2025-03 Biên bản họp BCS.pdf', '2025-03 Biên bản họp BCS.md'])
    expect(await code(trashDocument(store, `${D}/Biên bản/${bb}`, async p => { binned.push(p) }))).toBe('bb_protected')
  await trashDocument(store, `${D}/Biên bản/ghi chú.pdf`, async p => { binned.push(p) }) // not a biên bản name: ordinary
  expect(binned).toHaveLength(2)
})

test('trashDocument: a failed bin move is trash_failed and changes nothing', async () => {
  expect(await code(trashDocument(store, `${D}/Thư gửi/a.pdf`, async () => { throw new Error('held') }))).toBe('trash_failed')
  expect(store.get(`${D}/Thư gửi/a.pdf`)).toBeDefined()
  expect(await logText()).not.toContain('Xoá tài liệu')
})

test('openDoc: document types open through the shell; programs are refused; a shell error is thrown', async () => {
  const opened: string[] = []
  await openDoc(store, `${D}/Thư gửi/Thư mời.pdf`, async p => { opened.push(p); return '' })
  expect(opened).toEqual([join(vault, D, 'Thư gửi', 'Thư mời.pdf')])
  expect(await code(openDoc(store, `${D}/chạy.exe`, async p => { opened.push(p); return '' }))).toBe('open_refused')
  expect(await code(openDoc(store, `${D}/Ghi chú chung.docx`, async () => 'No application'))).toBe('open_failed')
  expect(opened).toHaveLength(1)
})

test('thumb: made once into the Hub cache, an empty result is remembered and never tried again', async () => {
  const cache = join(root, 'Hub', 'cache', 'id', 'thumbs')
  let made = 0
  const png = async () => { made++; return Buffer.from('png') }
  const url = await thumb(store, `${D}/Thư gửi/Thư mời.pdf`, cache, png)
  expect(url).toMatch(/^church-file:\/\/cache\/[0-9a-f]{40}\.png$/)
  expect(await thumb(store, `${D}/Thư gửi/Thư mời.pdf`, cache, png)).toBe(url)
  expect(made).toBe(1)
  expect((await readdir(cache)).filter(f => f.endsWith('.png'))).toHaveLength(1)
  let tries = 0
  const none = async () => { tries++; return null }
  expect(await thumb(store, `${D}/Ghi chú chung.docx`, cache, none)).toBeNull()
  expect(await thumb(store, `${D}/Ghi chú chung.docx`, cache, none)).toBeNull()
  expect(tries).toBe(1)
  expect(await thumb(store, `${D}/Thư gửi/a.pdf`, cache, async () => { throw new Error('x') })).toBeNull()
  expect(await thumb(store, `${D}/Thư gửi/a.pdf`, null, png)).toBeNull()
  // nothing written in the church folder
  expect((await stat(join(vault, D, 'Thư gửi'))).isDirectory()).toBe(true)
  expect((await readdir(join(vault, D, 'Thư gửi'))).sort()).toEqual(['Thư mời.pdf', 'a.pdf'])
})

// T-304 (review T-301 finding 1): the guard decides from the real path, letter case ignored; these names all reach the
// real biên bản file on Windows and must never reach shell.trashItem.
test('trashDocument: a biên bản reached by another letter case or a junction is still bb_protected', async () => {
  const BB = '2025-03 Biên bản họp BCS'
  await symlink(join(vault, D, 'Biên bản'), join(vault, D, 'bb-link'), 'junction')
  await store.load()
  const binned: string[] = []
  for (const rel of [`${D}/biên bản/${BB}.pdf`, `${D}/BIÊN BẢN/${BB}.md`, `${D}/bb-link/${BB}.pdf`, `${D}/Biên bản/${BB}.PDF`, `${D}/Biên bản/${BB.toLowerCase()}.pdf`])
    expect([rel, await code(trashDocument(store, rel, async p => { binned.push(p) }))]).toEqual([rel, 'bb_protected'])
  // Windows drops a dot or space at the end of a name: these reach the same file and are refused too.
  for (const rel of [`${D}/Biên bản./${BB}.pdf`, `${D}/Biên bản/${BB}.pdf.`, `${D}/Biên bản/${BB}.pdf `])
    expect(await code(trashDocument(store, rel, async p => { binned.push(p) }))).not.toBe('ok')
  expect(binned).toEqual([])
  expect(await logText()).not.toContain('Xoá tài liệu')
})

test('trashDocument: an ordinary file named in another letter case drops and logs its real name', async () => {
  const binned: string[] = []
  await trashDocument(store, `${D}/thư gửi/THƯ MỜI.pdf`, async p => { binned.push(p) })
  expect(binned).toHaveLength(1)
  expect(store.get(`${D}/Thư gửi/Thư mời.pdf`)).toBeUndefined()
  expect(await logText()).toContain('Xoá tài liệu: Thư gửi/Thư mời.pdf\n')
})

// Finding 3: the group must be the folder's real name, so the returned rel and the log name the real place.
test('copyIn: a group in another letter case or a junction to another group is bad_path; nothing copied', async () => {
  await symlink(join(vault, D, 'Biên bản'), join(vault, D, 'bb-link'), 'junction')
  for (const g of ['thư gửi', 'THƯ GỬI', 'bb-link']) expect([g, await code(copyIn(store, [join(outside, 'a.pdf')], g))]).toEqual([g, 'bad_path'])
  expect((await readdir(join(vault, D, 'Biên bản'))).sort()).toEqual(['2025-03 Biên bản họp BCS.md', '2025-03 Biên bản họp BCS.pdf', 'ghi chú.pdf'])
  expect(await logText()).not.toContain('Thêm tài liệu')
})

// Finding 4: a file copied in always gets its log line (CONSTITUTION 12), even when the store cannot take it.
test('copyIn: the log line is written even when the store fails after the copy', async () => {
  vi.spyOn(store, 'put').mockRejectedValueOnce(new Error('store'))
  expect(await code(copyIn(store, [join(outside, 'không đuôi')], 'Thư gửi'))).toBe('store')
  expect(await readFile(join(vault, D, 'Thư gửi', 'không đuôi'), 'utf8')).toBe('x')
  expect(await logText()).toContain('Thêm tài liệu: không đuôi\n')
})
