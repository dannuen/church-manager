// T-49 Reviewer probe of the open items in the BOARD.md Problems log. Run: npx tsx evidence/T-49/probe.mts
// Fake data in os.tmpdir() only. Prints what the code does today; changes nothing in the project.
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseNote, serializeNote } from '../../src/core/note'
import { extractLinks, renameLinks } from '../../src/core/links'
import { validLayout, resizeTile, addTile, DEFAULT_LAYOUT } from '../../src/core/layout'
import { parsePartialDate, schoolGrade, ageOn, formatPartialDate, gradeLabel } from '../../src/core/dates'
import { createPackage, openPackage } from '../../src/main/package'
import { loadSettings, hubChurches, hubAddChurch, hubLayout } from '../../src/main/settings'
import { VaultStore } from '../../src/main/vault'
import { markOutsideEdits } from '../../src/main/writer'
import { encodeError, plainError } from '../../src/shared/errors'

const show = (k: string, v: unknown) => console.log(k.padEnd(58), JSON.stringify(v))
const tryIt = async (f: () => unknown) => { try { return await f() } catch (e: any) { return `THROWS ${e.message}` } }
const dir = await mkdtemp(join(tmpdir(), 'cm-t49-'))
try {
  console.log('--- layout.ts')
  show('resizeTile w=0', resizeTile(DEFAULT_LAYOUT, 0, 0 as any, 1))
  show('resizeTile w=NaN', resizeTile(DEFAULT_LAYOUT, 0, NaN as any, 1))
  show('validLayout junk tiles [1,null,"a"]', validLayout({ tiles: [1, null, 'a'] }))
  show('validLayout unknown module "xyz"', validLayout({ tiles: [{ module: 'xyz', col: 0, row: 0, w: 1, h: 1 }] }))
  show('addTile same module twice', addTile({ tiles: [{ module: 'people', col: 0, row: 0, w: 1, h: 1 }] }, 'people')?.tiles.length)

  console.log('--- links.ts')
  for (const n of [5000, 20000, 50000]) { const t0 = performance.now(); extractLinks('[['.repeat(n)); show(`extractLinks "[[" x ${n} (ms)`, Math.round(performance.now() - t0)) }
  show('extractLinks "[[ Name ]]"', extractLinks('[[ Name ]]'))
  show('extractLinks "[[x and [[Real]]"', extractLinks('[[x and [[Real]]'))
  show('renameLinks new name "a]]b"', renameLinks('[[Old]]', 'Old', 'a]]b'))

  console.log('--- dates.ts')
  show('schoolGrade(2008, 1 Jan 2026)', schoolGrade(2008, new Date(2026, 0, 1)))
  show('schoolGrade shift NaN', schoolGrade(2015, new Date(2026, 10, 28), { shift: NaN }))
  show('parsePartialDate "0000"', parsePartialDate('0000'))
  show('formatPartialDate {y:5}', formatPartialDate({ y: 5 }))
  show('ageOn born 2030, today 2026', ageOn({ y: 2030 }, new Date(2026, 10, 28)))
  show('gradeLabel text ""', gradeLabel({ kind: 'text', text: '' }))

  console.log('--- note.ts')
  show('BOM note error', parseNote('\uFEFF---\nho_ten: A\n---\nbody').error ?? null)
  show('sdt: 0912345678 data', parseNote('---\nsdt: 0912345678\n---\n').data)
  const n = parseNote('---\nsdt: 0912345678\nten: A\n---\n')
  show('  ... saved after changing ten only', serializeNote(n, { ...n.data, ten: 'B' }, n.body))
  const crlf = parseNote('---\r\nho_ten: A\r\n---\r\nx\r\n')
  show('CRLF kept after a change', serializeNote(crlf, { ho_ten: 'B' }, crlf.body))

  console.log('--- package.ts / settings.ts')
  show('createPackage name with U+202E', String(await tryIt(() => createPackage(dir, 'A\u202Ecod.exe'))).replace(dir, '<tmp>'))
  show('createPackage 300-letter name -> screen sentence', plainError(encodeError(await createPackage(dir, 'x'.repeat(300)).then(() => new Error('made'), e => e))).text.slice(0, 40))
  const hub = join(dir, 'Hub'); await mkdir(join(hub, '_app'), { recursive: true })
  await writeFile(join(hub, '_app', 'churches.json'), '\uFEFF[]')
  show('churches.json with BOM: hubChurches', await tryIt(() => hubChurches(hub)))
  show('  ... hubAddChurch', await tryIt(() => hubAddChurch(hub, { id: 'a', name: 'A', dir: 'x', archived: false })))
  show('  ... file after', await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
  await writeFile(join(hub, '_app', 'churches.json'), '{"a":1}')
  show('churches.json not a list: hubAddChurch', await tryIt(() => hubAddChurch(hub, { id: 'a', name: 'A', dir: 'x', archived: false })))
  show('  ... file after', await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
  await writeFile(join(dir, 'settings.json'), '{"hubDir": "D:/Hub", "lastChurch": "abc"') // cut off
  show('cut-off settings.json: loadSettings', await loadSettings(join(dir, 'settings.json')))
  await mkdir(join(hub, '_app', 'layouts'), { recursive: true })
  await writeFile(join(hub, '_app', 'layouts', 'c1.json'), '{"tiles":[1,null,"a"]}')
  show('hub layout junk -> validLayout', validLayout(await hubLayout(hub, 'c1')))
  const pkg = await createPackage(dir, 'Thử')
  await writeFile(join(pkg, 'Vault', '_app', 'church.json'), JSON.stringify({ id: 'c1', name: 'Thử', media: '\\server\share' }))
  show('church.json media = network path: mediaDir', (await openPackage(pkg)).mediaDir)

  console.log('--- vault.ts / writer.ts (what the watcher can write)')
  const vault = join(pkg, 'Vault')
  await writeFile(join(vault, 'Người', 'Hỏng.md'), '---\nho_ten: [oops\n---\ngiữ nguyên\n')
  await writeFile(join(vault, 'Người', 'Latin1.md'), Buffer.from([0x2d, 0x2d, 0x2d, 0x0a, 0x61, 0x3a, 0x20, 0xe9, 0x0a, 0x2d, 0x2d, 0x2d, 0x0a]))
  await writeFile(join(vault, 'Người', 'Bom.md'), '\uFEFF---\nho_ten: Bom\n---\n')
  const before = await Promise.all(['Hỏng.md', 'Latin1.md', 'Bom.md'].map(f => readFile(join(vault, 'Người', f))))
  const s = new VaultStore(vault); await s.load()
  show('note errors', s.list('Người').map(f => [f.rel, f.note?.error ? String(f.note.error).slice(0, 12) : null]))
  await markOutsideEdits(s, s.list('Người').map(f => f.rel), new Date(2026, 10, 28, 9, 5))
  const after = await Promise.all(['Hỏng.md', 'Latin1.md', 'Bom.md'].map(f => readFile(join(vault, 'Người', f))))
  show('broken, not-UTF-8 and BOM files byte-for-byte the same', before.every((b, i) => b.equals(after[i])))
  show('files in vault after', (await readdir(vault, { recursive: true })).filter(f => /\.(md|json|tmp)$/.test(String(f))).sort())
  show('log text', await readFile(join(vault, '_log', '2026-11.md'), 'utf8'))
} finally {
  await rm(dir, { recursive: true, force: true })
}
