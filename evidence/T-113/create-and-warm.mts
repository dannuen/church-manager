// Tester throwaway: createPackage in a temp folder, read Chi phái 1 back; warm-open time of a given vault.
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPackage, openPackage } from '../../src/main/package'
import { VaultStore } from '../../src/main/vault'
const d = await mkdtemp(join(tmpdir(), 'cm-t113-'))
const pkg = await createPackage(d, 'Thử Nghiệm Tester')
console.log('createPackage ->', pkg)
const raw = await readFile(join(pkg, 'Vault', 'Chi phái', 'Chi phái 1.md'), 'utf8')
console.log('Chi phái 1.md raw:\n' + raw)
const s = new VaultStore(join(pkg, 'Vault')); await s.load()
const cp = s.list('Chi phái'); console.log('store lists Chi phái:', JSON.stringify(cp.map((r: any) => ({ name: r.name, rel: r.rel, data: r.data, keys: Object.keys(r) }))))
console.log('openPackage ok:', (await openPackage(pkg)).info.name)
const big = process.argv[2]
if (big) {
  await new VaultStore(big).load() // cold
  for (let i = 0; i < 5; i++) { const t = performance.now(); const x = new VaultStore(big); await x.load(); console.log(`warm load ${i}: ${(performance.now() - t).toFixed(0)} ms, people=${x.list('Người').length}, families=${x.list('Gia đình').length}, chiphai=${x.list('Chi phái').length}`) }
}
