// T-42 Reviewer: new inputs against commit a26d477. Each test states what SHOULD happen.
// Run from the project folder: npx vitest run --config evidence/T-42/vitest.config.ts
// Fake data only, in a temp folder outside OneDrive.
import { mkdtemp, mkdir, rm, readFile, writeFile, readdir, symlink, realpath, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { createPackage, openPackage } from '../../src/main/package'
import { hubAddChurch, hubChurches } from '../../src/main/settings'

let tmp: string
beforeEach(async () => { tmp = await mkdtemp(join(tmpdir(), 'cm-t42 ')); expect(/onedrive/i.test(await realpath(tmp))).toBe(false) })
afterEach(() => rm(tmp, { recursive: true, force: true }))
const say = (...a: unknown[]) => console.log('T42', ...a)
const church = (i: number | string) => ({ id: 'c' + i, name: 'N' + i, dir: 'D' + i, archived: false })

// 1. Good names: made exactly at <parent>/Hội Thánh <NFC trimmed name>, and it opens with that name.
test.each([
  ['two words', 'Tam D\u00E2n', 'Tam D\u00E2n'],
  ['NFD typed', 'Tam Da\u0302n', 'Tam D\u00E2n'],
  ['NFD plus spaces around', '  An Bi\u0300nh  ', 'An B\u00ECnh'],
  ['inner double space', 'An  B\u00ECnh 2', 'An  B\u00ECnh 2'],
  ['dot inside', 'St. Paul v1.2', 'St. Paul v1.2'],
  ['leading dot', '.\u1EA9n', '.\u1EA9n'],
  ['CON', 'CON', 'CON'], ['NUL', 'NUL', 'NUL'], ['COM1', 'COM1', 'COM1'], ['LPT1.txt', 'LPT1.txt', 'LPT1.txt'], ['aux', 'aux', 'aux'],
  ['trailing NBSP', 'Ph\u00FA\u00A0', 'Ph\u00FA'],
  ['ampersand percent', 'A & B 100%', 'A & B 100%']
])('1 good name is made and opens: %s', async (_l, name, want) => {
  const parent = join(tmp, 'th\u01B0 m\u1EE5c cha'); await mkdir(parent)
  const dir = await createPackage(parent, name)
  expect(dir).toBe(join(resolve(parent), 'H\u1ED9i Th\u00E1nh ' + want))
  expect(await readdir(parent)).toEqual(['H\u1ED9i Th\u00E1nh ' + want])
  const p = await openPackage(dir)
  expect(p.info.name).toBe(want)
  expect((await stat(p.mediaDir)).isDirectory()).toBe(true)
  expect(await readdir(tmp)).toEqual(['th\u01B0 m\u1EE5c cha']) // nothing outside the parent
})

// 2. Bad names: refused with bad_name, nothing made anywhere.
test.each([
  ['dot then space', 'a. '], ['two dots', '..'], ['one dot', '.'], ['NBSP only', '\u00A0\u00A0'], ['NFD then dot', 'Da\u0302n.'],
  ['newline', 'a\nb'], ['DEL', 'a\u007Fb'], ['NUL byte', 'a\u0000b'], ['pipe', 'a|b'], ['quote', 'a"b'], ['drive', 'C:x'],
  ['UNC', '\\\\192.0.2.1\\share'], ['up', '..\\x'], ['star', '*'], ['lt', '<a>']
])('2 bad name is refused and leaves nothing: %s', async (_l, name) => {
  const parent = join(tmp, 'p1', 'p2'); await mkdir(parent, { recursive: true })
  await expect(createPackage(parent, name)).rejects.toThrow('bad_name')
  expect(await readdir(parent)).toEqual([]); expect(await readdir(join(tmp, 'p1'))).toEqual(['p2']); expect(await readdir(tmp)).toEqual(['p1'])
})

// 2b. Observations (not asserted as right or wrong): what happens with odd-but-accepted names.
test('2b OBSERVATION odd names', async () => {
  const odd: [string, string][] = [['zero-width space after dot', 'a.\u200B'], ['wide slash', 'a\uFF0Fb'], ['right-to-left mark', 'a\u202Eb'], ['300 letters', 'x'.repeat(300)], ['245 letters', 'x'.repeat(245)], ['OneDrive in name', 'my onedrive']]
  let n = 0
  for (const [label, name] of odd) {
    const parent = join(tmp, 'o' + n++); await mkdir(parent)
    const r = await createPackage(parent, name).then(d => 'made ' + JSON.stringify(basename(d)).slice(0, 40), e => 'refused: ' + String(e.message).slice(0, 60))
    say('name', label, '=>', r, '| left in parent:', (await readdir(parent)).length)
  }
  for (const v of [undefined, null, 5, {}, ['a']]) {
    const r = await (async () => createPackage(tmp, v as any))().then(() => 'made', e => 'refused: ' + e.message.slice(0, 50))
    say('name not text', JSON.stringify(v), '=>', r)
  }
  expect((await readdir(tmp)).filter(x => !/^o\d$/.test(x))).toEqual([])
})

// 3. A churches.json the app does not understand: hubAddChurch rejects, the bytes stay, no temp file is left, and the queue keeps working.
test.each([
  ['object', '{}'], ['object with list', '{"churches":[{"id":"a"}]}'], ['empty file', ''], ['spaces only', '  \n'], ['null', 'null'], ['text', '"x"'], ['number', '0'], ['true', 'true'],
  ['BOM + empty list', '\uFEFF[]'], ['BOM + real list', '\uFEFF[{"id":"old","name":"C\u0169","dir":"D:/x","archived":false}]'],
  ['cut off', '[{"id":"old","name":"C\u0169"'], ['junk entries', '[1,null,"x"]'], ['list of null', '[null]']
])('3 unknown churches.json is never overwritten: %s', async (label, before) => {
  const hub = join(tmp, 'Hub'); await mkdir(join(hub, '_app'), { recursive: true })
  const file = join(hub, '_app', 'churches.json'); await writeFile(file, before, 'utf8')
  const bytes = await readFile(file)
  const err = await hubAddChurch(hub, church('new')).then(() => null, e => e)
  say('churches.json', label, '=>', err ? 'refused: ' + String(err.message).slice(0, 50) : 'ACCEPTED, now: ' + (await readFile(file, 'utf8')).replace(/\s+/g, ' ').slice(0, 80))
  if (err) { expect((await readFile(file)).equals(bytes)).toBe(true) }
  else { // accepted is only fine when nothing that was there is lost
    const now = JSON.parse(await readFile(file, 'utf8')); const old = JSON.parse(before)
    expect(now.slice(0, -1)).toEqual(old)
  }
  expect(await readdir(join(hub, '_app'))).toEqual(['churches.json'])
  // the queue must still work for another Hub after a refusal
  const hub2 = join(tmp, 'Hub2'); await hubAddChurch(hub2, church(1)); expect(await hubChurches(hub2)).toHaveLength(1)
})

test('3b hubChurches: missing file is an empty list, a good list comes back as it is', async () => {
  const hub = join(tmp, 'Hub'); expect(await hubChurches(hub)).toEqual([])
  await hubAddChurch(hub, { id: 'a', name: 'Tam D\u00E2n', dir: 'D:\\H\u1ED9i Th\u00E1nh Tam D\u00E2n', archived: false })
  await hubAddChurch(hub, { id: 'a', name: 'Tam D\u00E2n 2', dir: 'D:\\x', archived: true })
  expect(await hubChurches(hub)).toEqual([{ id: 'a', name: 'Tam D\u00E2n 2', dir: 'D:\\x', archived: true }])
})

// 4. Many adds at once.
test('4a fifty adds at once, three rounds: all there, in call order, no temp files', async () => {
  const hub = join(tmp, 'Hub')
  for (let round = 0; round < 3; round++) {
    const r = await Promise.allSettled(Array.from({ length: 50 }, (_, i) => hubAddChurch(hub, church(round + '-' + i))))
    expect(r.filter(x => x.status === 'rejected')).toEqual([])
  }
  const list = await hubChurches(hub)
  expect(list.map(c => c.id)).toEqual([0, 1, 2].flatMap(r => Array.from({ length: 50 }, (_, i) => 'c' + r + '-' + i)))
  expect(await readdir(join(hub, '_app'))).toEqual(['churches.json'])
})
test('4b ten adds of the same id at once leave one entry, the last one', async () => {
  const hub = join(tmp, 'Hub')
  await Promise.all(Array.from({ length: 10 }, (_, i) => hubAddChurch(hub, { id: 'same', name: 'N' + i, dir: 'D', archived: false })))
  expect(await hubChurches(hub)).toEqual([{ id: 'same', name: 'N9', dir: 'D', archived: false }])
})
test('4c a bad Hub in the middle of ten adds fails alone; the nine others are saved and the bad file is untouched', async () => {
  const bad = join(tmp, 'Bad'); await mkdir(join(bad, '_app'), { recursive: true }); await writeFile(join(bad, '_app', 'churches.json'), '{"keep":"me"}')
  const good = join(tmp, 'Good')
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => hubAddChurch(i === 4 ? bad : good, church(i))))
  expect(r.map(x => x.status === 'fulfilled')).toEqual([true, true, true, true, false, true, true, true, true, true])
  expect((r[4] as PromiseRejectedResult).reason.message).toBe('bad_list')
  expect(await hubChurches(good)).toHaveLength(9)
  expect(await readFile(join(bad, '_app', 'churches.json'), 'utf8')).toBe('{"keep":"me"}')
})
test('4d an entry that cannot be saved fails alone and the list is kept', async () => {
  const hub = join(tmp, 'Hub'); await hubAddChurch(hub, church(1))
  const loop: any = church(2); loop.self = loop
  await expect(hubAddChurch(hub, loop)).rejects.toThrow()
  await hubAddChurch(hub, church(3))
  expect((await hubChurches(hub)).map(c => c.id)).toEqual(['c1', 'c3'])
  expect(await readdir(join(hub, '_app'))).toEqual(['churches.json'])
})

// 5. Junctions (a folder that points to another folder).
test('5a junction to a normal folder: the package is made in the target and opens through the link', async () => {
  const real = join(tmp, 'th\u1EADt'); await mkdir(real); const link = join(tmp, 'link'); await symlink(real, link, 'junction')
  const dir = await createPackage(link, 'Qua Link')
  expect(await readdir(real)).toEqual(['H\u1ED9i Th\u00E1nh Qua Link'])
  expect((await openPackage(dir)).info.name).toBe('Qua Link')
})
test('5b a chain of two junctions that ends in OneDrive is refused, nothing made', async () => {
  const real = join(tmp, 'OneDrive - Fake', 'Docs'); await mkdir(real, { recursive: true })
  const l2 = join(tmp, 'l2'); await symlink(real, l2, 'junction'); const l1 = join(tmp, 'l1'); await symlink(l2, l1, 'junction')
  await expect(createPackage(l1, 'Chain')).rejects.toThrow('onedrive')
  expect(await readdir(real)).toEqual([])
})
test('5c a missing sub-folder under a junction into OneDrive is refused, nothing made', async () => {
  const real = join(tmp, 'ONEDRIVE', 'Docs'); await mkdir(real, { recursive: true })
  const link = join(tmp, 'link'); await symlink(real, link, 'junction')
  await expect(createPackage(join(link, 'ch\u01B0a c\u00F3', 'sub'), 'Deep')).rejects.toThrow('onedrive')
  expect(await readdir(real)).toEqual([])
})
test('5d the package folder itself already exists as a junction: refused, target untouched', async () => {
  const target = join(tmp, 'target'); await mkdir(target); await writeFile(join(target, 'keep.txt'), 'x')
  const parent = join(tmp, 'parent'); await mkdir(parent); await symlink(target, join(parent, 'H\u1ED9i Th\u00E1nh J'), 'junction')
  await expect(createPackage(parent, 'J')).rejects.toThrow('exists')
  expect(await readdir(target)).toEqual(['keep.txt'])
  const od = join(tmp, 'OneDrive'); await mkdir(od); await symlink(od, join(parent, 'H\u1ED9i Th\u00E1nh K'), 'junction')
  await expect(createPackage(parent, 'K')).rejects.toThrow(/onedrive|exists/)
  expect(await readdir(od)).toEqual([])
})
test('5e a dead junction as parent: refused, nothing made', async () => {
  const gone = join(tmp, 'gone'); await mkdir(gone); const link = join(tmp, 'link'); await symlink(gone, link, 'junction'); await rm(gone, { recursive: true })
  const r = await createPackage(link, 'Dead').then(d => 'made ' + d, e => 'refused: ' + e.message.slice(0, 60)); say('dead junction parent =>', r)
  expect(r.startsWith('refused')).toBe(true)
  expect(await readdir(tmp)).toEqual(['link'])
})
test('5f a normal parent that does not exist yet is not refused by mistake', async () => {
  const dir = await createPackage(join(tmp, 'ch\u01B0a c\u00F3', 'm\u1EDBi'), 'B\u00ECnh Th\u01B0\u1EDDng')
  expect((await openPackage(dir)).info.name).toBe('B\u00ECnh Th\u01B0\u1EDDng')
})

// 6. Observation: the same church made twice at the same moment (a double click).
test('6 OBSERVATION two createPackage calls at once with the same name', async () => {
  const r = await Promise.allSettled([createPackage(tmp, '\u0110\u00F4i'), createPackage(tmp, '\u0110\u00F4i')])
  say('double create =>', r.map(x => x.status === 'fulfilled' ? 'made' : 'refused: ' + x.reason.message).join(' | '), '| folders:', (await readdir(tmp)).length)
})
