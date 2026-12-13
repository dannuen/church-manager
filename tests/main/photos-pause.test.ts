// Plan 9 decision 9: the scan gives the main process a turn every 100 files (review T-367 optional 5). On a real disk every
// stat and read already waits for I/O, so the event loop runs anyway and a delay limit cannot tell whether the pause is
// there (T-369 measured 20 to 27 ms max delay with and without it). Here the file system answers at once (no I/O, as when
// everything is in the OS cache), so only the pause lets other work run: without it the whole scan is one block.
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { scanMedia } from '../../src/main/photos'
import { expectFast } from '../timing'

const N = 20_000
vi.mock('node:fs/promises', async importOriginal => {
  const real = await importOriginal<typeof import('node:fs/promises')>()
  const file = (name: string) => ({ name, isSymbolicLink: () => false, isDirectory: () => false, isFile: () => true })
  return {
    ...real,
    opendir: async () => (async function* () { for (let i = 0; i < N; i++) yield file(`ảnh ${i}.png`) })(),
    stat: async () => ({ size: 1, mtimeMs: 1 })
  }
})

test('a scan that never waits for I/O still lets other work run between batches of 100 files', async () => {
  let turns = 0, on = true
  const other = () => { if (on) { turns++; setImmediate(other) } } // other work of the main process
  const h = monitorEventLoopDelay({ resolution: 1 })
  h.enable(); setImmediate(other)
  const list = await scanMedia('Ảnh & Video', new Map())
  on = false; h.disable()
  expect(list).toHaveLength(N)
  expect(turns).toBeGreaterThanOrEqual(N / 100 - 1) // without the pause: 0 or 1
  expectFast(h.max / 1e6, 100, 'longest event loop delay during a scan of 20,000 files with no I/O')
})
