// Path escapes found by review T-294 (replay of its probe), kept as tests. docs/plans/plan-8.md decisions 1 and 3.
// Fake church in the temp folder (CONSTITUTION 13).
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveChurchFile, serveChurchFile } from '../../src/main/files'
import { openPackage, mediaInside } from '../../src/main/package'

let root: string, church: string, vault: string, media: string, cache: string
const roots = () => ({ vault, media, cache })
const D = 'T%C3%A0i%20li%E1%BB%87u'
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-escape-'))
  church = join(root, 'Hội Thánh Tam Dân'); vault = join(church, 'Vault'); media = join(church, 'Ảnh & Video'); cache = join(root, 'Hub', 'cache', 'id', 'thumbs')
  for (const d of [join(vault, 'Tài liệu', '.git'), join(vault, 'Tài liệu', '.obsidian'), join(vault, 'Tài liệu', '.trash'), join(vault, '_app'), join(media, '.git'), join(media, '.obsidian'), join(media, '.trash'), cache, join(root, 'ngoài')]) await mkdir(d, { recursive: true })
  await writeFile(join(vault, 'Tài liệu', 'a.png'), 'x')
  for (const s of ['.git', '.obsidian', '.trash']) {
    await writeFile(join(vault, 'Tài liệu', s, 'x.png'), 'x')
    await writeFile(join(media, s, 'x.png'), 'x')
  }
  await writeFile(join(vault, 'x.png'), 'x')
  await writeFile(join(vault, '_app', 'x.png'), 'x')
  await writeFile(join(media, 'm.png'), 'x')
  await writeFile(join(root, 'ngoài', 's.pdf'), 'x')
  await writeFile(join(church, 'c.png'), 'x')
})
afterEach(() => rm(root, { recursive: true, force: true }))

// Windows folder names ignore letter case, so every spelling of a hidden folder is refused.
test.each([
  ['.GIT (vault)', `church-file://vault/${D}/.GIT/x.png`],
  ['.Git (vault)', `church-file://vault/${D}/.Git/x.png`],
  ['.Obsidian (vault)', `church-file://vault/${D}/.Obsidian/x.png`],
  ['.OBSIDIAN (vault)', `church-file://vault/${D}/.OBSIDIAN/x.png`],
  ['.TRASH (vault)', `church-file://vault/${D}/.TRASH/x.png`],
  ['.Trash (vault)', `church-file://vault/${D}/.Trash/x.png`],
  ['.GIT (media)', 'church-file://media/.GIT/x.png'],
  ['.Obsidian (media)', 'church-file://media/.Obsidian/x.png'],
  ['.Trash (media)', 'church-file://media/.Trash/x.png'],
  ['.git trailing dot (vault)', `church-file://vault/${D}/.git./x.png`],
  ['.git trailing space (vault)', `church-file://vault/${D}/.git%20/x.png`],
  ['file trailing dot', `church-file://vault/${D}/a.png.`],
  ['file trailing space', `church-file://vault/${D}/a.png%20`],
  ['NTFS stream', `church-file://vault/${D}/a.png%3A%3A%24DATA`],
  ['Tài liệu trailing dot', `church-file://vault/${D}./a.png`],
  ['lower-case Tài liệu', 'church-file://vault/t%C3%A0i%20li%E1%BB%87u/a.png'],
  ['device NUL', 'church-file://media/NUL.png'],
  ['device CON', 'church-file://media/CON.pdf'],
  ['device COM1', 'church-file://media/COM1.png'],
  ['raw backslash', `church-file://vault/${D}\\..\\x.png`],
  ['double slash', `church-file://vault/${D}//a.png`],
  ['UNC-like', 'church-file://media//server/share/x.png'],
  ['drive letter', 'church-file://media/C:/Windows/x.png'],
  ['a port', `church-file://vault:80/${D}/a.png`],
  ['double escaped dot dot', `church-file://vault/${D}/%252e%252e/x.png`],
  ['media up to the church folder', 'church-file://media/../c.png'],
  ['media dot then up', 'church-file://media/./../c.png'],
  ['a tab', `church-file://vault/${D}/a%09.png`],
])('refused: %s', async (_w, url) => {
  expect(await resolveChurchFile(roots(), url)).toBeNull()
})

test('the plain hidden-folder names are refused too, and an ordinary file is served; only GET', async () => {
  for (const s of ['.git', '.obsidian', '.trash']) {
    expect(await resolveChurchFile(roots(), `church-file://vault/${D}/${s}/x.png`)).toBeNull()
    expect(await resolveChurchFile(roots(), `church-file://media/${s}/x.png`)).toBeNull()
  }
  expect(await resolveChurchFile(roots(), `church-file://vault/${D}/a.png`)).toBe(join(vault, 'Tài liệu', 'a.png'))
  expect(await resolveChurchFile(roots(), 'church-file://media/m.png')).toBe(join(media, 'm.png'))
  expect((await serveChurchFile(roots(), new Request(`church-file://vault/${D}/a.png`, { method: 'POST' }))).status).toBe(405)
  expect((await serveChurchFile(roots(), new Request(`church-file://vault/${D}/a.png`, { method: 'HEAD' }))).status).toBe(405)
})

test('Tài liệu itself a junction to a folder outside the church: nothing is served', async () => {
  await rm(join(vault, 'Tài liệu'), { recursive: true })
  await symlink(join(root, 'ngoài'), join(vault, 'Tài liệu'), 'junction')
  expect(await resolveChurchFile(roots(), `church-file://vault/${D}/s.pdf`)).toBeNull()
})

// media is written relative to Vault/; inside the church folder, but not the vault itself, nor the church folder.
test.each([
  ['.', false], ['./', false], ['..', false], ['../', false], ['../.', false], ['../../Hội Thánh Tam Dân', false],
  ['../Ảnh & Video/..', false], ['../Ảnh & Video', true], ['../ảnh & video', true], ['C:\\', false],
  ['\\\\127.0.0.1\\nope\\x', false], ['../../ngoài', false], ['../Ảnh & Video/../../ngoài', false], ['Tài liệu', true]
])('mediaInside media=%j -> %j', async (m, want) => {
  await writeFile(join(vault, '_app', 'church.json'), JSON.stringify({ id: 'id', name: 'Tam Dân', media: m }))
  expect(await mediaInside(await openPackage(church))).toBe(want)
})

test('media = the vault through a junction is refused as well', async () => {
  await symlink(vault, join(church, 'Kho'), 'junction')
  await writeFile(join(vault, '_app', 'church.json'), JSON.stringify({ id: 'id', name: 'Tam Dân', media: '../Kho' }))
  expect(await mediaInside(await openPackage(church))).toBe(false)
})
