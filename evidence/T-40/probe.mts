import { mkdtemp, readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPackage, openPackage } from '../../src/main/package.ts'
import { loadSettings, saveSettings, hubChurches, hubAddChurch, hubLayout, hubSaveLayout } from '../../src/main/settings.ts'
const out: string[] = []
const log = (s: string, v?: unknown) => { const l = `${s}${v === undefined ? '' : ' => ' + (typeof v === 'string' ? v : JSON.stringify(v))}`; out.push(l); console.log(l) }
const t = async (s: string, f: () => Promise<unknown>) => { try { log(s, await f()) } catch (e: any) { log(s + ' THROWS', e.message) } }
const root = await mkdtemp(join(tmpdir(), 'cm t40 ')); log('root', root)
const p = join(root, 'parent với dấu'); await mkdir(p)
let dir = ''
await t('create Thử Nghiệm', async () => (dir = await createPackage(p, 'Thử Nghiệm')))
await t('ls dir', async () => (await readdir(dir)))
await t('ls vault', async () => (await readdir(join(dir, 'Vault'))))
await t('church.json', async () => (await readFile(join(dir, 'Vault/_app/church.json'), 'utf8')))
await t('open', async () => { const o = await openPackage(dir); return o })
await t('create again (exists)', () => createPackage(p, 'Thử Nghiệm'))
await t('create NFD same name (exists?)', () => createPackage(p, 'Thử Nghiệm'.normalize('NFD')))
await t('onedrive path', () => createPackage(join(root, 'OneDrive', 'x'), 'A'))
await t('onedrive lower', () => createPackage('C:/Users/x/onedrive - foo', 'A'))
for (const n of ['', '   ', 'a/b', 'a\b', 'a:b', 'a*b', 'a?b', 'a"b', 'a<b', 'a>b', 'a|b', 'a\tb', 'a\x00b', 'abc.', '..', '.', 'CON', 'a\u202eb', 'x'.repeat(300)])
  await t(`name ${JSON.stringify(n.slice(0,20))}`, async () => { const d = await createPackage(p, n); return 'CREATED ' + d.length })
await t('ls parent', async () => (await readdir(p)))
await t('name trimmed', async () => { const d = await createPackage(p, '  Sài Gòn  '); return (await readFile(join(d, 'Vault/_app/church.json'), 'utf8')) })
// open damaged
const info = join(dir, 'Vault/_app/church.json')
const good = await readFile(info, 'utf8')
for (const [k, v] of [['broken json', '{ not json'], ['empty file', ''], ['array', '[]'], ['null', 'null'], ['no id', '{"name":"x"}'], ['id number', '{"id":5,"name":"x"}'], ['empty name', '{"id":"a","name":""}'], ['media number', '{"id":"a","name":"x","media":5}'], ['media ../../..', '{"id":"a","name":"x","media":"../../.."}'], ['BOM', '\ufeff' + good]])
  { await writeFile(info, v); await t('open damaged: ' + k, () => openPackage(dir)) }
await writeFile(info, good)
await t('open nonexistent', () => openPackage(join(root, 'nope')))
await t('open empty dir', async () => { await mkdir(join(root, 'e')); return openPackage(join(root, 'e')) })
// hub
const hub = join(root, 'hub'); await mkdir(hub)
await t('hubChurches missing', () => hubChurches(hub))
const E = (i: string, n = i) => ({ id: i, name: n, dir: join(root, i), archived: false })
await t('add 1', () => hubAddChurch(hub, E('a1', 'Hội Thánh Một')))
await t('add 2', () => hubAddChurch(hub, E('b2')))
await t('add dup a1 renamed', () => hubAddChurch(hub, E('a1', 'Đổi Tên')))
await t('list', () => hubChurches(hub))
await t('private dir', async () => (await readdir(hub)))
await t('10 parallel', async () => { await Promise.all(Array.from({ length: 10 }, (_, i) => hubAddChurch(hub, E('p' + i)))); return (await hubChurches(hub)).length })
await t('leftover tmp', async () => (await readdir(join(hub, '_app'))))
const lf = join(hub, '_app/churches.json'); const gl = await readFile(lf, 'utf8')
for (const [k, v] of [['object', '{"a":1}'], ['string', '"x"'], ['broken', '{ nope'], ['empty', ''], ['null', 'null']]) {
  await writeFile(lf, v); await t('hub list damaged ' + k + ' read', () => hubChurches(hub))
  await t('hub list damaged ' + k + ' add', () => hubAddChurch(hub, E('z9'))); log('  file after', await readFile(lf, 'utf8'))
}
await writeFile(lf, gl)
await t('add after failure ok', () => hubAddChurch(hub, E('z9')))
// layout
await t('layout none', () => hubLayout(hub, 'a1'))
const lay: any = { tiles: [{ id: 'people', x: 0, y: 0, w: 2, h: 1 }] }
await t('save layout', () => hubSaveLayout(hub, 'a1', lay))
await t('reload layout', () => hubLayout(hub, 'a1'))
for (const id of ['../x', 'a/b', '', 'a b', '..\..\evil', 'ế', 'a.b', 'ok-id_1'])
  await t('layout id ' + JSON.stringify(id), async () => { await hubSaveLayout(hub, id, lay); return 'saved' })
await t('hub tree', async () => (await readdir(join(hub, '_app/layouts'))))
const ll = join(hub, '_app/layouts/a1.json')
for (const [k, v] of [['broken', '{ x'], ['empty', ''], ['no tiles', '{}'], ['tiles string', '{"tiles":"x"}'], ['tiles junk', '{"tiles":[1,null,"a"]}'], ['null', 'null']])
  { await writeFile(ll, v); await t('layout damaged ' + k, () => hubLayout(hub, 'a1')) }
// settings
const sf = join(root, 'settings.json')
await t('settings missing', () => loadSettings(sf))
await saveSettings(sf, { hubDir: join(root, 'hub'), lastChurch: 'a1' })
await t('settings reload', () => loadSettings(sf))
for (const [k, v] of [['broken', '{ x'], ['empty', ''], ['array', '[]'], ['null', 'null'], ['wrong types', '{"hubDir":5,"lastChurch":[]}'], ['extra', '{"hubDir":"x","lastChurch":null,"foo":1}'], ['BOM', '\ufeff{"hubDir":"x"}']])
  { await writeFile(sf, v); await t('settings damaged ' + k, () => loadSettings(sf)) }
await t('settings dir missing parent', async () => { await saveSettings(join(root, 'new/deep/s.json'), { hubDir: null, lastChurch: null }); return 'saved' })
await t('no tmp leftovers', async () => (await readdir(root)))
await writeFile(new URL('./probe-output.txt', import.meta.url), out.join('\n'))
await rm(root, { recursive: true, force: true }); log('removed', root)
