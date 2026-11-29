// T-100: time the main-side Lists rename of Tín hữu on the 1,000-person fake church, with per-phase counters.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { VaultStore } from '../../src/main/vault'
import { writeMany, listNotes } from '../../src/main/writer'
import { renameItem } from '../../src/core/lists'
import { watchVault } from '../../src/main/watch'

const dir = await mkdtemp(join(tmpdir(), 'cm-t100-prof-'))
try {
  const pkg = await makeFakeChurch(dir, { people: 1000 })
  const store = new VaultStore(join(pkg, 'Vault')); await store.load()
  const people = listNotes(store, 'Người'), list = listNotes(store, 'Danh sách').find(r => r.rel === 'Danh sách/Trạng thái.md')
  const plan = renameItem('trang_thai', list, people, 'Tín hữu', 'Tín hữu chính thức')
  const stop = process.env.WATCH ? watchVault(store, () => {}) : () => {}
  const t0 = performance.now()
  const n = await writeMany(store, plan.items, plan.logText)
  const t1 = performance.now(); stop()
  const r = await store.refresh()
  const t2 = performance.now()
  console.log(`items ${plan.items.length} written ${n} writeMany ${(t1 - t0).toFixed(0)} ms; refresh after ${(t2 - t1).toFixed(0)} ms (changed ${r.changed.length})`)
} finally { await rm(dir, { recursive: true, force: true }) }
