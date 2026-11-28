// T-39 Reviewer: observation probes. They print what the code does (fake data, temp folder outside OneDrive).
// Output is saved to evidence/T-39/observe-output.txt.
import { mkdtemp, mkdir, rm, stat, readFile, writeFile, readdir, symlink, realpath, chmod, open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openPackage, createPackage } from '../../src/main/package'
import { loadSettings, hubChurches, hubAddChurch, hubLayout, hubSaveLayout, writeJson } from '../../src/main/settings'
import { isLocalUrl } from '../../src/main/local-url'
import { DEFAULT_LAYOUT } from '../../src/core/layout'

let tmp: string
const out: string[] = []
const say = (s: string) => { out.push(s.split(tmp).join('<tmp>')) }
const tryIt = async (label: string, f: () => Promise<unknown>) => {
  try { say(`${label} => OK ${JSON.stringify(await f())}`) } catch (e: any) { say(`${label} => THROWS ${e.code ?? ''} ${e.message}`) }
}
const exists = (p: string) => stat(p).then(() => true, () => false)
beforeEach(async () => { tmp = await mkdtemp(join(tmpdir(), 'cm-t39 ')); expect(/onedrive/i.test(await realpath(tmp))).toBe(false) })
afterEach(() => rm(tmp, { recursive: true, force: true }))
afterAll(() => writeFile(join(__dirname, 'observe-output.txt'), out.join('\n') + '\n'))

test('A isLocalUrl variants', () => {
  const urls = ['http://127.0.0.1:5173/', 'http://localhost:5173', 'https://localhost', 'http://LOCALHOST:1', 'http://127.0.0.1:65535/x',
    'http://127.0.0.1@evil.com', 'http://localhost@evil.com/', 'http://127.0.0.1:80@evil.com', 'http://user:pw@127.0.0.1:5173', 'http://evil.com@127.0.0.1',
    'http://evil.com#@127.0.0.1', 'http://evil.com/?@localhost', 'http://localhost\\@evil.com', 'http://127.0.0.1\\.evil.com', 'http://evil.com\\@127.0.0.1',
    'http://127.0.0.1.evil.com', 'http://localhost.evil.com', 'http://localhost.', 'http://127.0.0.1.', 'http://127.1', 'http://2130706433', 'http://0x7f.0.0.1', 'http://0177.0.0.1',
    'http://127.0.0.2', 'http://0.0.0.0:5173', 'http://[::1]:5173', 'http://[::ffff:127.0.0.1]', 'http://locaIhost', 'http://l\u043Ecalhost', 'http://127\u30020\u30020\u30021', 'http://\uFF11\uFF12\uFF17.0.0.1',
    'ws://127.0.0.1', 'file://localhost/C:/x.html', 'http://127.0.0.1:99999', ' http://127.0.0.1 ', 'http://127.0.0.1\n.evil.com', 'http://127.0.0.1%2eevil.com', 'http://127.0.0.1%00.evil.com', 'http:127.0.0.1', 'http:/evil.com', 'http:\\\\evil.com']
  for (const u of urls) {
    let h = ''
    try { const x = new URL(u); h = `${x.hostname} port=${x.port} user=${x.username}` } catch { h = '(invalid)' }
    say(`A ${JSON.stringify(u)} => ${isLocalUrl(u)} (host ${h})`)
  }
})

test('B hub id escape', async () => {
  for (const id of ['..', '.', '../x', '..\\x', 'a/b', 'a\\b', 'C:\\x', 'C:x', '/abs', '\\\\srv\\share\\x', 'a.b', 'a b', '', 'x\n', 'x\0', 'a:b', '%2e%2e', 'CON', 'NUL', '\uFF41', '\u00E9', '_', '-', 'x'.repeat(300)]) {
    await tryIt(`B save id=${JSON.stringify(id).slice(0, 40)}`, () => hubSaveLayout(join(tmp, 'Hub'), id, DEFAULT_LAYOUT))
  }
  say('B everything created: ' + JSON.stringify(await readdir(tmp, { recursive: true })))
})

test('C settings + church list: broken, missing, wrong shape', async () => {
  const f = join(tmp, 'settings.json')
  await writeFile(f, '{ broken'); await tryIt('C load broken settings', () => loadSettings(f)); say('C broken settings file still: ' + await readFile(f, 'utf8'))
  await writeFile(f, '[1,2]'); await tryIt('C load array settings', () => loadSettings(f))
  await writeFile(f, 'null'); await tryIt('C load null settings', () => loadSettings(f))
  await writeFile(f, '\uFEFF{"hubDir":"X","lastChurch":"y"}'); await tryIt('C load BOM settings', () => loadSettings(f))
  await writeFile(f, '{"hubDir":5,"lastChurch":{}}'); await tryIt('C load wrong types', () => loadSettings(f))
  await mkdir(f + '.d'); await tryIt('C load settings that is a folder', () => loadSettings(f + '.d'))
  const hub = join(tmp, 'Hub'); await mkdir(join(hub, '_app'), { recursive: true }); const lf = join(hub, '_app', 'churches.json')
  const e = { id: 'new', name: 'M\u1EDBi', dir: 'D', archived: false }
  await writeFile(lf, '[{"id":"old","name":"C\u0169","dir":"X","archived":false}') // cut off
  await tryIt('C hubChurches broken list', () => hubChurches(hub)); await tryIt('C hubAddChurch on broken list', () => hubAddChurch(hub, e)); say('C broken list file after: ' + await readFile(lf, 'utf8'))
  await writeFile(lf, '{"churches":[{"id":"old","name":"C\u0169","dir":"X","archived":false}]}')
  await tryIt('C hubChurches object list', () => hubChurches(hub)); await tryIt('C hubAddChurch on object list', () => hubAddChurch(hub, e)); say('C object list file after: ' + (await readFile(lf, 'utf8')).replace(/\s+/g, ' '))
  await writeFile(lf, '\uFEFF[{"id":"old","name":"C\u0169","dir":"X","archived":false}]')
  await tryIt('C hubChurches BOM list', () => hubChurches(hub)); await tryIt('C hubAddChurch on BOM list', () => hubAddChurch(hub, e)); say('C BOM list file after: ' + (await readFile(lf, 'utf8')).replace(/\s+/g, ' '))
  await writeFile(lf, '[null, 5, {"id":"old"}]'); await tryIt('C hubChurches junk items', () => hubChurches(hub)); await tryIt('C hubAddChurch on junk items', () => hubAddChurch(hub, e))
  await writeFile(lf, '[{"id":"a","name":"A","dir":"X","archived":false},{"id":"b","name":"B","dir":"Y","archived":true}]'); await hubAddChurch(hub, e); say('C keeps others: ' + JSON.stringify(await hubChurches(hub)))
  const ly = join(hub, '_app', 'layouts'); await mkdir(ly, { recursive: true }); await writeFile(join(ly, 'c1.json'), '{ broken')
  await tryIt('C hubLayout broken', () => hubLayout(hub, 'c1')); await writeFile(join(ly, 'c1.json'), '{"tiles":"x"}'); await tryIt('C hubLayout wrong shape', () => hubLayout(hub, 'c1'))
  await writeFile(join(ly, 'c1.json'), '{"tiles":[{"module":"<script>","col":99,"row":-1,"w":50,"h":0}]}'); await tryIt('C hubLayout unvalidated tiles', () => hubLayout(hub, 'c1'))
})

test('D writeJson: failed write keeps the old file; concurrent adds', async () => {
  const f = join(tmp, 'a.json'); await writeJson(f, { v: 1 })
  const circ: any = {}; circ.self = circ
  await tryIt('D writeJson circular', () => writeJson(f, circ)); say('D after failed stringify: ' + (await readFile(f, 'utf8')).trim() + ' | dir: ' + JSON.stringify(await readdir(tmp)))
  await tryIt('D writeJson undefined', () => writeJson(f, undefined)); say('D after undefined: ' + JSON.stringify(await readFile(f, 'utf8')))
  await writeJson(f, { v: 1 })
  await mkdir(join(tmp, 'dir.json')); await tryIt('D writeJson over a folder', () => writeJson(join(tmp, 'dir.json'), { v: 2 })); say('D dir after: ' + JSON.stringify(await readdir(tmp)))
  await chmod(f, 0o444); await tryIt('D writeJson over read-only file', () => writeJson(f, { v: 3 })); say('D read-only after: ' + (await readFile(f, 'utf8')).trim() + ' | dir: ' + JSON.stringify(await readdir(tmp))); await chmod(f, 0o666)
  await writeJson(f, { v: 1 })
  const h = await open(f, 'r'); await tryIt('D writeJson while file is open for read', () => writeJson(f, { v: 4 })); await h.close(); say('D open-handle after: ' + (await readFile(f, 'utf8')).trim() + ' | dir: ' + JSON.stringify(await readdir(tmp)))
  const hub = join(tmp, 'Hub')
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => hubAddChurch(hub, { id: 'c' + i, name: 'N' + i, dir: 'D' + i, archived: false })))
  say(`D 10 concurrent hubAddChurch: ${r.filter(x => x.status === 'fulfilled').length} ok, ${r.filter(x => x.status === 'rejected').length} rejected, list has ${(await hubChurches(hub)).length} | leftover tmp: ${JSON.stringify((await readdir(join(hub, '_app'))).filter(n => n.endsWith('.tmp')))}`)
})

test('E createPackage: OneDrive, existing, junction, names', async () => {
  for (const p of ['OneDrive', 'onedrive', 'ONEDRIVE - Church', 'MyOneDriveBackup', 'One Drive', 'OneDriv\u0435'/* cyrillic e */]) await tryIt(`E parent=${p}`, () => createPackage(join(tmp, p), 'A').then(() => 'created'))
  await tryIt('E name contains OneDrive', () => createPackage(tmp, 'OneDrive').then(() => 'created'))
  const real = join(tmp, 'OneDrive', 'Docs'); await mkdir(real, { recursive: true }); const link = join(tmp, 'link'); await symlink(real, link, 'junction')
  await tryIt('E parent is a junction into OneDrive', () => createPackage(link, 'Qua Junction'))
  say('E inside the real OneDrive folder now: ' + JSON.stringify(await readdir(real)))
  await writeFile(join(tmp, 'H\u1ED9i Th\u00E1nh T\u1EC7p'), 'x'); await tryIt('E existing FILE with that name', () => createPackage(tmp, 'T\u1EC7p'))
  const tgt = join(tmp, 'elsewhere'); await mkdir(tgt); await writeFile(join(tgt, 'keep.txt'), 'keep'); await symlink(tgt, join(tmp, 'H\u1ED9i Th\u00E1nh N\u1ED1i'), 'junction')
  await tryIt('E existing JUNCTION with that name', () => createPackage(tmp, 'N\u1ED1i')); say('E junction target after: ' + JSON.stringify(await readdir(tgt)))
  const gone = join(tmp, 'gone'); await mkdir(gone); await symlink(gone, join(tmp, 'H\u1ED9i Th\u00E1nh Treo'), 'junction'); await rm(gone, { recursive: true })
  await tryIt('E existing DANGLING junction with that name', () => createPackage(tmp, 'Treo')); say('E "gone" exists after: ' + await exists(gone) + (await exists(gone) ? ' ' + JSON.stringify(await readdir(gone)) : ''))
  const tamDan = 'Tam D\u00E2n'
  await mkdir(join(tmp, ('H\u1ED9i Th\u00E1nh ' + tamDan).normalize('NFD'))); await tryIt('E existing NFD twin folder', () => createPackage(tmp, tamDan).then(() => 'created'))
  await createPackage(tmp, 'Hoa'); await tryIt('E existing, other case', () => createPackage(tmp, 'HOA')); await tryIt('E existing, NFD name typed', () => createPackage(tmp, tamDan.normalize('NFD')))
  const sub = join(tmp, 'parent', 'inner'); await mkdir(sub, { recursive: true })
  for (const n of ['..\\..\\thoat', '../../thoat2', 'a\\b', 'a/b', '', ' ', '.', '..', 'x.', 'x ', 'a:b', 'a?b', 'a*b', 'a<b', 'a"b', 'a|b', 'tab\tname', 'CON', 'x'.repeat(260)]) {
    await tryIt(`E name=${JSON.stringify(n).slice(0, 30)}`, () => createPackage(sub, n))
  }
  say('E tree under parent: ' + JSON.stringify((await readdir(join(tmp, 'parent'), { recursive: true })).filter(x => !/Vault[\\/]/.test(x) || /church\.json$/.test(x))))
  say('E top level: ' + JSON.stringify(await readdir(tmp)))
})

test('F openPackage: bad folders and media', async () => {
  await tryIt('F missing folder', () => openPackage(join(tmp, 'nope')))
  await writeFile(join(tmp, 'file.txt'), 'x'); await tryIt('F a file, not a folder', () => openPackage(join(tmp, 'file.txt')))
  await tryIt('F empty string', () => openPackage('').then(p => p.dir))
  const dir = await createPackage(tmp, 'Th\u1EED Nghi\u1EC7m'); const cj = join(dir, 'Vault', '_app', 'church.json'); const orig = await readFile(cj, 'utf8'); say('F church.json: ' + orig.replace(/\s+/g, ' '))
  say('F package tree: ' + JSON.stringify((await readdir(dir, { recursive: true })).sort()))
  await tryIt('F open the Vault folder itself', () => openPackage(join(dir, 'Vault')))
  const cases: [string, unknown, string?][] = [['null', null], ['array', []], ['string', 'x'], ['id number', { id: 5, name: 'x' }], ['empty name', { id: 'a', name: '' }], ['name spaces', { id: 'a', name: '   ' }],
    ['id traversal', { id: '../../x', name: 'x' }], ['BOM', null, '\uFEFF' + orig], ['empty file', null, ''], ['huge name', { id: 'a', name: 'x'.repeat(100000) }], ['html name', { id: 'a', name: '<img src=x onerror=alert(1)>' }]]
  for (const [label, v, raw] of cases) {
    const text = raw ?? JSON.stringify(v)
    await writeFile(cj, text); await tryIt(`F church.json ${label}`, () => openPackage(dir).then(p => ({ id: p.info.id.slice(0, 20), name: p.info.name.slice(0, 40) })))
    if (await readFile(cj, 'utf8') !== text) say('F !! church.json was changed by openPackage')
  }
  for (const m of ['../\u1EA2nh & Video', '..\\..\\..\\..\\..\\..\\..\\Windows', 'C:\\Windows\\System32', '\\\\192.0.2.1\\share\\x', '//192.0.2.1/share', '/abs', '', 5, null, '.', '..', 'C:rel', '~', '%USERPROFILE%', 'x\0y']) {
    await writeFile(cj, JSON.stringify({ id: 'a', name: 'x', media: m })); await tryIt(`F media=${JSON.stringify(m)}`, () => openPackage(dir).then(p => p.mediaDir))
  }
  say('F _app after opens (no new files expected): ' + JSON.stringify(await readdir(join(dir, 'Vault', '_app'))))
})
