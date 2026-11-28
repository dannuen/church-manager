// T-38 Reviewer probes for scripts/fake-church.ts after T-37 (commit 1697d08).
// Each test states the SAFE behaviour, so a failing test is a finding. Fake data in os.tmpdir() only.
import { mkdtemp, mkdir, rm, stat, symlink, readdir, readFile, writeFile } from 'node:fs/promises'
import { spawnSync, execSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const exists = (p: string) => stat(p).then(() => true, () => false)
const ROOT = resolve(__dirname, '..', '..')
const cli = (...args: string[]) => {
  const r = spawnSync(process.execPath, [join(ROOT, 'node_modules/tsx/dist/cli.mjs'), join(ROOT, 'scripts/fake-church.ts'), ...args], { cwd: ROOT, encoding: 'utf8' })
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() }
}
let dir: string, given: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t38-'))
  expect(/onedrive/i.test(dir)).toBe(false)
  given = join(dir, 'given'); await mkdir(given)
})
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

test('N1 no name can put the package anywhere but directly inside the given folder', async () => {
  const names = ['..', '../x', '..\\x', 'a/..', 'a/b', 'a\\b', '/abs', '\\abs', 'C:', 'C:\\x', 'C:x', 'D:/x', '\\\\server\\share\\x', '\\\\?\\C:\\x', 'x:stream', '.', ' ', '. .', 'a\u2215b', 'a\uFF0Fb', '\uFF0E\uFF0E', 'x\u0000y', 'CON', 'OneDrive', 'onedrive x', '']
  const seen: string[] = []
  for (const name of names) {
    const r = await makeFakeChurch(given, { people: 1, name }).then(p => `made ${p}`, e => `refused ${e.message}`)
    seen.push(`${JSON.stringify(name)} -> ${r.replace(dir, '<tmp>')}`)
    if (r.startsWith('made ')) expect(dirname(r.slice(5))).toBe(given)
    expect(await readdir(dir)).toEqual(['given']) // nothing next to the given folder
    for (const e of await readdir(given)) expect(/onedrive/i.test(e)).toBe(false)
  }
  console.log('N1\n' + seen.join('\n'))
})

test('N2a a junction that leads to a junction that leads into OneDrive is refused', async () => {
  const target = join(dir, 'OneDrive', 'Church'); await mkdir(target, { recursive: true })
  await symlink(target, join(dir, 'hop2'), 'junction')
  await symlink(join(dir, 'hop2'), join(dir, 'hop1'), 'junction')
  await expect(makeFakeChurch(join(dir, 'hop1'), { people: 1 })).rejects.toThrow('onedrive')
  expect(await readdir(target)).toEqual([])
})

test('N2b the package folder itself being a junction into OneDrive (live or dangling) writes nothing there', async () => {
  const od = join(dir, 'OneDrive'); await mkdir(join(od, 'live'), { recursive: true })
  await symlink(join(od, 'live'), join(given, 'Hội Thánh Live'), 'junction')
  await symlink(join(od, 'ghost'), join(given, 'Hội Thánh Ghost'), 'junction') // target does not exist
  const a = await makeFakeChurch(given, { people: 1, name: 'Live' }).then(() => 'made', e => `refused ${e.message}`)
  const b = await makeFakeChurch(given, { people: 1, name: 'Ghost' }).then(() => 'made', e => `refused ${e.message}`)
  console.log('N2b live:', a, '| dangling:', b)
  expect(await readdir(join(od, 'live'))).toEqual([])
  expect(await readdir(od)).toEqual(['live'])
})

test('N2c CLI: <folder>/_app being a junction into OneDrive writes nothing there', async () => {
  const od = join(dir, 'OneDrive'); await mkdir(join(od, 'app'), { recursive: true })
  await symlink(join(od, 'app'), join(given, '_app'), 'junction')
  const r = cli(given, '--people', '1')
  console.log('N2c', JSON.stringify(r).replace(dir, '<tmp>'), 'OneDrive/app holds', await readdir(join(od, 'app')))
  expect(await readdir(join(od, 'app'))).toEqual([])
})

test('N3 an existing church is never written over (same name, other case, trailing dot or space)', async () => {
  const pkg = await makeFakeChurch(given, { people: 3 })
  const person = (await readdir(join(pkg, 'Vault', 'Người')))[0]
  await writeFile(join(pkg, 'Vault', 'Người', person), 'EDITED BY HAND\n')
  const snap = async () => [await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8'), (await readdir(join(pkg, 'Vault', 'Người'))).join('|')]
  const before = await snap()
  const seen: string[] = []
  for (const name of [undefined, 'Ân Điển', 'ÂN ĐIỂN', 'ân điển', 'Ân Điển.', 'Ân Điển ', 'Ân Điển. .']) {
    const r = await makeFakeChurch(given, { people: 5, name }).then(p => `made ${p}`, e => `refused ${e.message}`)
    seen.push(`${JSON.stringify(name)} -> ${r.replace(dir, '<tmp>')}`)
    expect(await readFile(join(pkg, 'Vault', 'Người', person), 'utf8')).toBe('EDITED BY HAND\n')
    expect(await snap()).toEqual(before)
  }
  console.log('N3\n' + seen.join('\n'))
  // CLI on the same folder: refused, exit 1, no churches.json list made
  const r = cli(given, '--people', '2')
  console.log('N3 cli', JSON.stringify(r).replace(dir, '<tmp>'))
  expect(r.code).toBe(1)
  expect(await exists(join(given, '_app'))).toBe(false)
})

test('N4 --people: 0 works; -1, abc, 1.5, missing and 5001 are refused and write nothing', async () => {
  const seen: string[] = []
  for (const v of ['-1', 'abc', '1.5', '5001', '300000', 'Infinity', '1e9', '-0.5']) {
    const r = cli(given, '--people', v)
    seen.push(`--people ${v} -> exit ${r.code} | ${r.err || r.out}`.replace(dir, '<tmp>'))
    expect(r.code).toBe(1)
    expect(await readdir(given)).toEqual([])
  }
  const m = cli(given, '--people'); seen.push(`--people (no value) -> exit ${m.code} | ${m.err || m.out}`)
  expect(m.code).toBe(1); expect(await readdir(given)).toEqual([])
  const z = cli(given, '--people', '0'); seen.push(`--people 0 -> exit ${z.code} | ${z.out}`.replace(dir, '<tmp>'))
  expect(z.code).toBe(0)
  expect(await readdir(join(given, 'Hội Thánh Ân Điển', 'Vault', 'Người'))).toEqual([])
  console.log('N4\n' + seen.join('\n'))
})

test('N4b API: 5000 is the last allowed number; 5001 and Infinity are refused; -1, NaN, 1.5 end at once', async () => {
  await expect(makeFakeChurch(given, { people: 5001 })).rejects.toThrow('too_many')
  await expect(makeFakeChurch(given, { people: Infinity })).rejects.toThrow('too_many')
  expect(await readdir(given)).toEqual([])
  const t = Date.now()
  const big = await makeFakeChurch(given, { people: 5000, name: 'Big' })
  console.log('N4b 5000 people took ms', Date.now() - t)
  expect((await readdir(join(big, 'Vault', 'Người'))).length).toBe(5000)
  for (const [name, people] of [['Neg', -1], ['Nan', NaN], ['Half', 1.5]] as const) {
    const p = await makeFakeChurch(given, { people, name })
    console.log('N4b people', people, '->', (await readdir(join(p, 'Vault', 'Người'))).length, 'files')
  }
})

test('N5 a Windows short name (8.3) of a OneDrive folder is refused', async () => {
  const long = join(dir, 'OneDrive - Fake Church'); await mkdir(long)
  const short = execSync(`cmd /d /c for %I in ("${long}") do @echo %~sI`, { encoding: 'utf8' }).trim()
  console.log('N5 long', long.replace(dir, '<tmp>'), '| short', short)
  if (/onedrive/i.test(short)) { console.log('N5 SKIPPED: this drive makes no short names'); return }
  expect(await exists(short)).toBe(true)
  await expect(makeFakeChurch(short, { people: 1 })).rejects.toThrow('onedrive')
  await expect(makeFakeChurch(join(short, 'new', 'deeper'), { people: 1 })).rejects.toThrow('onedrive')
  expect(await readdir(long)).toEqual([])
  expect(cli(short, '--people', '1').code).toBe(1)
  expect(await readdir(long)).toEqual([])
})
