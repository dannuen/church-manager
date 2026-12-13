// Plan 9 decision 18: the fake church's Lịch sử (shared fake church, read only; CONSTITUTION 13).
import { inject } from 'vitest'
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { listNotes } from '../../src/main/writer'
import { versions, videoSource, HIST_DIR } from '../../src/core/history'
import { renderMarkdown, mediaImage } from '../../src/renderer/markdown'
import { FAKE_HIST_MISSING } from '../../scripts/fake-church'

test('two versions, đến 2025 then đến 2020; the newest has a video file, a table, tasks, a quote, links and a photo', async () => {
  const pkg = inject('fakeChurch'), vault = join(pkg, 'Vault')
  const s = new VaultStore(vault)
  await s.load()
  const vs = versions(await listNotes(s, HIST_DIR))
  expect(vs.map(v => [v.rec.name, v.upTo])).toEqual([['Lịch sử - đến 2025', 2025], ['Lịch sử - đến 2020', 2020]])
  expect(videoSource(vs[0]!.video)).toEqual({ kind: 'file', rel: 'Lịch sử/phim.webm' })
  expect(videoSource(vs[1]!.video)).toEqual({ kind: 'none' })
  const people = new Set((await listNotes(s, 'Người')).map(n => n.name))
  const html = renderMarkdown(vs[0]!.rec.body, { link: n => (people.has(n) ? { page: 'person', arg: n } : null), image: mediaImage })
  for (const tag of ['<h2', '<table>', 'type="checkbox"', '<blockquote>', 'class="note-link missing"', '<img']) expect(html).toContain(tag)
  expect(html.match(/data-page="person"/g)!.length).toBeGreaterThanOrEqual(3)
  expect(html).toContain(FAKE_HIST_MISSING)
  for (const f of ['nhà thờ 1995.jpg', 'phim.webm']) expect((await stat(join(pkg, 'Ảnh & Video', 'Lịch sử', f))).size).toBeGreaterThan(1000)
  expect((await readFile(join(pkg, 'Ảnh & Video', 'Lịch sử', 'phim.webm'))).subarray(0, 4)).toEqual(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
})
