// T-105 evidence helper: prints fake-church family stats. Fake data in os.tmpdir() only.
import { makeFakeChurch } from '../../scripts/fake-church'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const d = await mkdtemp(join(tmpdir(), 'cm-t105s-'))
const p = await makeFakeChurch(d)
const dir = join(p, 'Vault', 'Gia đình')
const f = await readdir(dir)
let past = 0, moved = 0
for (const x of f) { const [cp, tv] = (await readFile(join(dir, x), 'utf8')).split('thanh_vien'); if (/den:/.test(tv)) past++; if (/den:/.test(cp)) moved++ }
console.log('families', f.length, 'withPastMember', past, 'movedChiPhai', moved)
console.log(await readFile(join(dir, f[0]), 'utf8'))
console.log(await readFile(join(p, 'Vault', 'Chi phái', 'Chi phái 1.md'), 'utf8'))
await rm(d, { recursive: true, force: true })
