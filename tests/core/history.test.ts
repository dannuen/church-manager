// History versions and the video rule (docs/plans/plan-9.md decision 2). Pure core.
import { versions, newVersion, videoSource, mediaRel, histRel, pickYear, HIST_DIR } from '../../src/core/history'
import type { NoteRec } from '../../src/core/records'

const note = (name: string, data: Record<string, unknown> = {}, body = '', dir = HIST_DIR): NoteRec =>
  ({ rel: `${dir}/${name}.md`, name, data, body, mtimeMs: 1 })

test('versions: newest up_to first; a note with no up_to uses the year in its name; subfolders and other names last or out', () => {
  const list = versions([
    note('Lịch sử - đến 2020', { up_to: 2020 }), note('Lịch sử - đến 2026', { up_to: '2026' }), note('Lịch sử - đến 2023'),
    note('Ghi chép rời'), note('Lịch sử - đến 2030', { up_to: 2030 }, '', `${HIST_DIR}/cũ`)
  ])
  expect(list.map(v => v.upTo)).toEqual([2026, 2023, 2020, null])
  expect(list[3]!.rec.name).toBe('Ghi chép rời')
})

test('versions: up_to out of range falls back to the name; video is trimmed text', () => {
  const [v] = versions([note('Lịch sử - đến 2021', { up_to: 1800, video: '  Lịch sử/phim.webm ' })])
  expect(v!.upTo).toBe(2021)
  expect(v!.video).toBe('Lịch sử/phim.webm')
})

test('newVersion copies the body and the video of the newest into Lịch sử - đến <year>, keys up_to then video', () => {
  const [v2025] = versions([note('Lịch sử - đến 2025', { up_to: 2025, video: 'Lịch sử/phim.webm' }, '# Bài\nchữ')])
  const n = newVersion(v2025!, 2026)
  expect(n.rel).toBe('Lịch sử/Lịch sử - đến 2026.md')
  expect(n.rel).toBe(histRel(2026))
  expect(n.body).toBe('# Bài\nchữ')
  expect(Object.keys(n.data)).toEqual(['up_to', 'video'])
  expect(n.data).toEqual({ up_to: 2026, video: 'Lịch sử/phim.webm' })
  expect(newVersion(null, 2026)).toEqual({ rel: histRel(2026), data: { up_to: 2026, video: '' }, body: '' })
})

test('videoSource: file, outside, scheme, web, type, none', () => {
  expect(videoSource('Lịch sử/phim.webm')).toEqual({ kind: 'file', rel: 'Lịch sử/phim.webm' })
  expect(videoSource('Lịch sử\\phim.MP4')).toEqual({ kind: 'file', rel: 'Lịch sử/phim.MP4' })
  expect(videoSource('../../x.mp4')).toEqual({ kind: 'bad', why: 'outside' })
  expect(videoSource('/x.mp4')).toEqual({ kind: 'bad', why: 'outside' })
  expect(videoSource('.git/x.mp4')).toEqual({ kind: 'bad', why: 'outside' })
  expect(videoSource('javascript:alert(1)')).toEqual({ kind: 'bad', why: 'scheme' })
  expect(videoSource('file:///C:/x.mp4')).toEqual({ kind: 'bad', why: 'scheme' })
  expect(videoSource('C:\\Videos\\x.mp4')).toEqual({ kind: 'bad', why: 'scheme' })
  expect(videoSource('https://youtu.be/x')).toEqual({ kind: 'web', url: 'https://youtu.be/x' })
  expect(videoSource('Lịch sử/a.txt')).toEqual({ kind: 'bad', why: 'type' })
  expect(videoSource('')).toEqual({ kind: 'none' })
  expect(videoSource('   ')).toEqual({ kind: 'none' })
})

test('videoSource refuses a web link with a user name or password, as openWeb would (T-361 finding 6)', () => {
  for (const v of ['https://user:pw@example.org/', 'https://user@example.org/x', 'http://:pw@example.org/'])
    expect(videoSource(v)).toEqual({ kind: 'bad', why: 'scheme' })
})

test('mediaRel cleans a path inside the media folder or refuses it', () => {
  expect(mediaRel('Lịch sử/nhà thờ 1995.jpg'.normalize('NFD'))).toBe('Lịch sử/nhà thờ 1995.jpg')
  for (const bad of ['', '../x.jpg', 'a//b.jpg', './a.jpg', 'a/.hidden.jpg', '/a.jpg', 'a/\u0001.jpg']) expect(mediaRel(bad)).toBeNull()
})

test('pickYear (T-354): 4 digits 1900–2100, not a year a version already has (by up_to or by its file name)', () => {
  const all = versions([note('Lịch sử - đến 2025', { up_to: 2025 }), note('Lịch sử - đến 2019', { up_to: 'x' }), note('Lịch sử - đến 2030', { up_to: 2010 })])
  expect(pickYear('2026', all)).toEqual({ year: 2026 })
  expect(pickYear(' 2026 ', all)).toEqual({ year: 2026 })
  for (const bad of ['', '26', '20266', '1899', '2101', '2026.5', 'abc']) expect(pickYear(bad, all)).toEqual({ error: 'year' })
  expect(pickYear('2025', all)).toEqual({ error: 'exists', year: 2025 }) // by up_to
  expect(pickYear('2019', all)).toEqual({ error: 'exists', year: 2019 }) // up_to unreadable: the name's year
  expect(pickYear('2030', all)).toEqual({ error: 'exists', year: 2030 }) // up_to says 2010, but the file Lịch sử - đến 2030.md is taken
  expect(pickYear('2010', all)).toEqual({ error: 'exists', year: 2010 })
  expect(pickYear('2026', [])).toEqual({ year: 2026 })
})
